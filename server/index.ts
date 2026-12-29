import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type RequestListener } from "node:http";
import { extname, join, normalize } from "node:path";
import { WebSocketServer, type WebSocket } from "ws";
import { read } from "../shared/protocol.ts";
import { Cafe } from "./cafe.ts";

const PORT = Number(process.env.PORT ?? 5200);
const ROOMS_MAX = 200;
const cafes = new Map<string, Cafe>();

const roomOf = (url: URL) => {
  const name = url.searchParams.get("room") ?? "cafe";
  return /^[a-z0-9-]{1,24}$/.test(name) ? name : null;
};

let page: RequestListener;
const http = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/count") return page(req, res);
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ inside: cafes.get(roomOf(url) ?? "")?.guests.size ?? 0 }));
});

/* ---------- sockets ---------- */

const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
const alive = new WeakSet<WebSocket>();

http.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/ws") return; // Vite's own reload socket in development
  const room = roomOf(url);
  if (!room || (!cafes.has(room) && cafes.size >= ROOMS_MAX)) return void socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    if (!cafes.has(room)) cafes.set(room, new Cafe());
    const cafe = cafes.get(room)!;
    let id: string | null = null;
    alive.add(ws);
    ws.on("pong", () => alive.add(ws));
    ws.on("error", () => ws.terminate());
    ws.on("close", () => id && cafe.leave(id));
    ws.on("message", (raw) => {
      const m = read(String(raw));
      if (!m) return;
      if (id) cafe.hear(id, m);
      else if (m.t === "join") id = cafe.join(m, (out) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(out)));
    });
  });
});

setInterval(() => cafes.forEach((c) => c.tick()), 1000 / 15);

// Someone who closed the laptop never says goodbye. No answer to a ping in 10 seconds: they left.
setInterval(() => {
  for (const ws of wss.clients) {
    if (!alive.delete(ws)) ws.terminate();
    else ws.ping();
  }
}, 10_000);

// An empty room stays a while, so that a dropped guest finds the same place.
const emptySince = new Map<string, number>();
setInterval(() => {
  for (const [name, cafe] of cafes) {
    if (cafe.guests.size) emptySince.delete(name);
    else if (!emptySince.has(name)) emptySince.set(name, Date.now());
    else if (Date.now() - emptySince.get(name)! > 60_000) {
      cafes.delete(name);
      emptySince.delete(name);
    }
  }
}, 15_000);

/* ---------- page ---------- */

if (process.env.NODE_ENV === "production") {
  const dist = join(import.meta.dirname, "../dist");
  const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff" };
  page = async (req, res) => {
    let path = "/index.html";
    try {
      path = normalize(decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname));
    } catch { /* a broken address gets the page */ }
    let file = join(dist, path);
    if (!file.startsWith(dist) || !(await stat(file).catch(() => null))?.isFile()) file = join(dist, "index.html");
    res.setHeader("content-type", types[extname(file)] ?? "application/octet-stream");
    res.setHeader("cache-control", file.includes("/assets/") ? "public, max-age=31536000, immutable" : "no-cache");
    createReadStream(file).on("error", () => res.writeHead(404).end("Run npm run build first.")).pipe(res);
  };
} else {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server: http } } });
  page = vite.middlewares;
}

http.on("error", (e: NodeJS.ErrnoException) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${PORT} is busy. Try: PORT=${PORT + 1} npm run dev` : e);
  process.exit(1);
});
http.listen(PORT, () => console.log(`The café is open: http://localhost:${PORT}`));
