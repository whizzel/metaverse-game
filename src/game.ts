import { useSyncExternalStore } from "react";
import type { FromClient, FromServer, Person } from "../shared/protocol.ts";
import { DOOR, route, SEATS, SPEED, step, type Pose, type Spot } from "../shared/room.ts";

/** Everything the café knows, outside React. Things that move every frame are read straight from here by the scene. */

export type Guest = Omit<Person, "x" | "z" | "r"> & {
  at: Pose;
  /** where the server said they were, and when: others are drawn a moment late, so they can glide between two updates */
  trail: (Pose & { time: number })[];
  waved: number;
  bubble: { text: string; until: number } | null;
};
export type Line = { n: number; name: string; shirt: number; text: string; mine: boolean };
type Status = "outside" | "entering" | "inside" | "lost" | "full";

export const room = new URLSearchParams(location.search).get("room") ?? "cafe";
export const outfit = { name: "", shirt: 0, look: 0, ...stored() };
export const guests = new Map<string, Guest>();
export const keys = new Set<string>();
export const game = {
  status: "outside" as Status,
  me: null as Guest | null,
  path: [] as Spot[],
  /** chair to sit on when the path ends */
  goal: -1,
  /** which way the camera looks: "up" on the keyboard means away from it */
  yaw: 0,
  lines: [] as Line[],
  /** people close enough to hear me */
  near: 0,
  typing: false,
};

let version = 0;
const watchers = new Set<() => void>();
export const changed = () => {
  version++;
  watchers.forEach((w) => w());
};
/** Re-renders when something React shows has changed: who is here, who sits, what was said. */
export const useGame = () =>
  useSyncExternalStore(
    (w) => (watchers.add(w), () => watchers.delete(w)),
    () => version,
  );

function stored(): Partial<Pick<Person, "name" | "shirt" | "look">> {
  try {
    return JSON.parse(localStorage.getItem("corner-table") ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/* ---------- connection ---------- */

const LATE = 130; // ms
let ws: WebSocket | null = null;
let key: string | undefined;
let tries = 0;
let heardAt = 0;
let retry = 0;

const send = (m: FromClient) => ws?.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m));

export function enter() {
  try {
    localStorage.setItem("corner-table", JSON.stringify(outfit));
  } catch { /* private window */ }
  game.status = "entering";
  changed();
  connect();
}

function connect() {
  clearTimeout(retry);
  const socket = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws?room=${encodeURIComponent(room)}`);
  ws = socket;
  heardAt = performance.now();
  socket.onopen = () => send({ t: "join", name: outfit.name, shirt: outfit.shirt, look: outfit.look, key });
  socket.onmessage = (e) => {
    heardAt = performance.now();
    receive(JSON.parse(e.data));
  };
  socket.onclose = () => {
    if (ws !== socket || game.status === "full") return;
    if (game.status === "inside") {
      game.status = "lost";
      game.path = [];
      changed();
    }
    // Quickly at first, then every 5 seconds.
    retry = window.setTimeout(connect, Math.min(5000, 300 * 2 ** tries++));
  };
}

setInterval(() => {
  if (!ws || ws.readyState > WebSocket.OPEN) return;
  if (performance.now() - heardAt > 9000) {
    const dead = ws;
    dead.onclose?.(new CloseEvent("close"));
    if (ws === dead) ws = null;
    dead.close();
  } else send({ t: "ping" });
}, 3000);
addEventListener("online", () => game.status === "lost" && connect());

const settle = (p: Person): Guest => ({ ...p, at: { x: p.x, z: p.z, r: p.r }, trail: [], waved: -1e9, bubble: null });

function receive(m: FromServer) {
  const now = performance.now();
  switch (m.t) {
    case "welcome":
      key = m.key;
      tries = 0;
      guests.clear();
      m.people.forEach((p) => guests.set(p.id, settle(p)));
      game.me = settle(m.you);
      guests.set(m.you.id, game.me);
      game.status = "inside";
      return changed();
    case "full":
      game.status = "full";
      ws?.close();
      return changed();
    case "joined":
      guests.set(m.person.id, settle(m.person));
      return changed();
    case "left":
      guests.delete(m.id);
      return changed();
    case "moved":
      for (const [id, x, z, r] of m.list) if (id !== game.me?.id) guests.get(id)?.trail.push({ x, z, r, time: now });
      return;
    case "sat":
    case "stood": {
      const g = guests.get(m.id);
      if (!g) return;
      const seat = m.t === "sat" ? m.seat : -1;
      if (g !== game.me) {
        g.seat = seat;
        const { x, z } = m.t === "sat" ? SEATS[m.seat] : m;
        g.trail.push({ x, z, r: m.t === "sat" ? SEATS[m.seat].r : g.at.r, time: now });
      } else if (m.t === "sat") {
        g.seat = seat;
        Object.assign(g.at, { x: SEATS[seat].x, z: SEATS[seat].z, r: SEATS[seat].r });
      }
      return changed();
    }
    case "said": {
      const g = guests.get(m.id);
      if (!g) return;
      g.bubble = { text: m.text, until: now + 4000 + m.text.length * 50 };
      const n = (game.lines.at(-1)?.n ?? 0) + 1;
      game.lines = [...game.lines, { n, name: g.name, shirt: g.shirt, text: m.text, mine: g === game.me }].slice(-30);
      return changed();
    }
    case "waved": {
      const g = guests.get(m.id);
      if (g) g.waved = now;
      return;
    }
    case "snap":
      if (!game.me) return;
      Object.assign(game.me.at, { x: m.x, z: m.z });
      game.path = [];
      game.goal = -1;
  }
}

/* ---------- what you can do ---------- */

export const say = (text: string) => send({ t: "say", text });
export const wave = () => send({ t: "wave" });

export function stand() {
  const me = game.me;
  if (!me || me.seat < 0) return;
  Object.assign(me.at, SEATS[me.seat].out);
  me.seat = -1;
  send({ t: "stand" });
  changed();
}

export function walkTo(to: Spot, seat = -1) {
  const me = game.me;
  if (!me || game.status !== "inside" || (seat >= 0 && seat === me.seat)) return;
  stand();
  game.path = route(me.at, to);
  game.goal = seat;
}

export const takenBy = (seat: number) => [...guests.values()].find((g) => g.seat === seat);

/* ---------- every frame ---------- */

const turn = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const KEYS: Record<string, [number, number]> = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
let sentAt = 0;
let sent: Pose = { ...DOOR };

export function frame(dt: number) {
  const now = performance.now();
  const me = game.me;
  if (me && game.status === "inside") walk(me, dt, now);
  for (const g of guests.values()) {
    if (g !== me) glide(g, now);
    if (g.bubble && g.bubble.until < now) {
      g.bubble = null;
      changed();
    }
  }
}

function walk(me: Guest, dt: number, now: number) {
  let kx = 0;
  let kz = 0;
  for (const k of keys) if (KEYS[k]) { kx += KEYS[k][0]; kz += KEYS[k][1]; }
  let dx = 0;
  let dz = 0;
  if (kx || kz) {
    stand();
    game.path = [];
    game.goal = -1;
    const [s, c, d] = [Math.sin(game.yaw), Math.cos(game.yaw), Math.hypot(kx, kz)];
    dx = (((kx * c + kz * s) / d) * SPEED * dt);
    dz = (((kz * c - kx * s) / d) * SPEED * dt);
  } else if (game.path.length) {
    const [to] = game.path;
    dx = to.x - me.at.x;
    dz = to.z - me.at.z;
    const left = Math.hypot(dx, dz);
    if (left < SPEED * dt) game.path.shift();
    else {
      dx *= (SPEED * dt) / left;
      dz *= (SPEED * dt) / left;
    }
  }
  if (dx || dz) {
    Object.assign(me.at, step(me.at, dx, dz));
    me.at.r = turn(me.at.r, Math.atan2(dx, dz), 1 - Math.exp(-14 * dt));
  }
  const still = !dx && !dz;
  const news = Math.hypot(me.at.x - sent.x, me.at.z - sent.z) > 0.001 || Math.abs(me.at.r - sent.r) > 0.01;
  if (me.seat < 0 && news && (now - sentAt > 66 || still)) {
    sent = { ...me.at };
    sentAt = now;
    send({ t: "move", ...sent });
  }
  if (still && game.goal >= 0 && !game.path.length) {
    send({ t: "sit", seat: game.goal });
    game.goal = -1;
  }
}

function glide(g: Guest, now: number) {
  const t = now - LATE;
  while (g.trail.length > 1 && g.trail[1].time <= t) g.trail.shift();
  const [a, b] = g.trail;
  if (!a || a.time > t && !b) return;
  if (!b) {
    if (a.time <= t) Object.assign(g.at, { x: a.x, z: a.z, r: a.r });
    return;
  }
  const k = Math.min(1, Math.max(0, (t - a.time) / (b.time - a.time)));
  g.at.x = a.x + (b.x - a.x) * k;
  g.at.z = a.z + (b.z - a.z) * k;
  g.at.r = turn(a.r, b.r, k);
}
