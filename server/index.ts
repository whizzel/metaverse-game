import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type RequestListener } from "node:http";
import { extname, join, normalize } from "node:path";
import { createGzip } from "node:zlib";
import { type WebSocket, WebSocketServer } from "ws";
import { type PlaceName, PLANS } from "../shared/plans.ts";
import { read } from "../shared/protocol.ts";
import { Place } from "./place.ts";

const PORT = Number(process.env.PORT ?? 5200);
const ROOMS_MAX = 200;
const SOCKETS_MAX = 600;
const SOCKETS_EACH = 160; // from one address. High, because a whole campus can share one
const places = new Map<string, Place>();

/** Every group has its own campus and its own café: "campus/main", "cafe/main"… */
const placeOf = (url: URL) => {
  const place = url.searchParams.get("place") ?? "campus";
  const room = url.searchParams.get("room") ?? "main";
  return Object.hasOwn(PLANS, place) && /^[a-z0-9-]{1,24}$/.test(room) ? { plan: PLANS[place as PlaceName], name: `${place}/${room}`, room } : null;
};

let page: RequestListener;
const http = createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/count") return page(req, res);
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify({ inside: Object.keys(PLANS).reduce((n, p) => n + (places.get(`${p}/${placeOf(url)?.room}`)?.guests.size ?? 0), 0) }));
});

/* ---------- sockets ---------- */

const wss = new WebSocketServer({ noServer: true, maxPayload: 2048 });
const alive = new WeakSet<WebSocket>();
const from = new Map<string, number>();

/** A page on another website can't open a connection in the name of its visitors. */
const ours = (origin: string | undefined, host: string | undefined) => {
  if (!origin) return true; // not a browser
  try { return new URL(origin).host === host; } catch { return false; }
};

http.on("upgrade", (req, socket, head) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (url.pathname !== "/ws") return; // Vite's own reload socket in development
  const to = placeOf(url);
  // On Fly.io everyone arrives through its proxy, which says who it was. Anywhere else that header could be made up.
  const who = (process.env.FLY_APP_NAME && String(req.headers["fly-client-ip"] ?? "")) || req.socket.remoteAddress || "";
  if (!ours(req.headers.origin, req.headers.host) || wss.clients.size >= SOCKETS_MAX || (from.get(who) ?? 0) >= SOCKETS_EACH) return void socket.destroy();
  if (!to || (!places.has(to.name) && places.size >= ROOMS_MAX)) return void socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => {
    if (!places.has(to.name)) places.set(to.name, new Place(to.plan));
    const place = places.get(to.name)!;
    let id: string | null = null;
    alive.add(ws);
    from.set(who, (from.get(who) ?? 0) + 1);
    ws.on("close", () => { const n = from.get(who)! - 1; if (n) from.set(who, n); else from.delete(who); });
    ws.on("pong", () => alive.add(ws));
    ws.on("error", () => ws.terminate());
    ws.on("close", () => id && place.leave(id));
    ws.on("message", (raw) => {
      const m = read(String(raw));
      if (!m) return;
      if (id) place.hear(id, m);
      else if (m.t === "join") id = place.join(m, (out) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(out)));
    });
  });
});

setInterval(() => places.forEach((p) => p.tick()), 1000 / 15);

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
  for (const [name, place] of places) {
    if (place.guests.size) emptySince.delete(name);
    else if (!emptySince.has(name)) emptySince.set(name, Date.now());
    else if (Date.now() - emptySince.get(name)! > 60_000) {
      places.delete(name);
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
    const text = createReadStream(file).on("error", () => res.writeHead(404).end("Run npm run build first."));
    if (!/\.(html|js|css|svg)$/.test(file)) return void text.pipe(res);
    res.setHeader("vary", "accept-encoding");
    if (!/\bgzip\b/.test(String(req.headers["accept-encoding"]))) return void text.pipe(res);
    res.setHeader("content-encoding", "gzip");
    text.pipe(createGzip()).pipe(res);
  };
} else {
  const { createServer: createVite } = await import("vite");
  // "native" writes no temporary file: that file would make `npm run dev` restart again and again
  const vite = await createVite({ configLoader: "native", server: { middlewareMode: true, hmr: { server: http } } });
  page = vite.middlewares;
}

http.on("error", (e: NodeJS.ErrnoException) => {
  console.error(e.code === "EADDRINUSE" ? `Port ${PORT} is busy. Try: PORT=${PORT + 1} npm run dev` : e);
  process.exit(1);
});
http.listen(PORT, () => console.log(`The campus is open: http://localhost:${PORT}`));

// A new version is coming. Browsers connect again by themselves.
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => {
  for (const ws of wss.clients) ws.close(1012);
  setTimeout(() => process.exit(0), 500);
});
