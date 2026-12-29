import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, BufferGeometry, Color, ConeGeometry, CylinderGeometry, type DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry, ShaderMaterial, Shape, ShapeUtils, Vector2 } from "three";
import { BUILDINGS, type Building, CRICKET, doorway, edgeNear, FIELDS, FLOOR_H, GATE, GATE_PARTS, GROUND, height, inBounds, land, porch, ROADS, STEPS, TREES } from "../shared/campus.ts";
import { dice, type Spot } from "../shared/plan.ts";
import { type Guest, game, plan, useGame } from "./game.ts";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { boards, facade, gateBoard, grit, nameBoard, stageDoor } from "./paint.ts";

export const HAZE = "#cfdfe2";

/** Collects triangles, then hands them over as one mesh. */
class Pile {
  at: number[] = [];
  uv: number[] = [];
  tint: number[] = [];
  /** four corners, counter-clockwise when seen from the front */
  quad(a: number[], b: number[], c: number[], d: number[], tint: Color, uv = [0, 0, 1, 1]) {
    this.at.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [u0, v0, u1, v1] = uv;
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  tri(a: number[], b: number[], c: number[], tint: Color) {
    this.at.push(...a, ...b, ...c);
    this.uv.push(0, 0, 0, 0, 0, 0);
    for (let i = 0; i < 3; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  done() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.at, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new Float32BufferAttribute(this.tint, 3));
    g.computeVertexNormals();
    return g;
  }
}

/* ---------- ground ---------- */

const W = (GROUND.nx - 1) * GROUND.step;
const D = (GROUND.nz - 1) * GROUND.step;
const wave = (x: number, z: number) => Math.sin(x * 0.031 + Math.sin(z * 0.023) * 2) * 0.5 + Math.sin(z * 0.047 + Math.sin(x * 0.039) * 1.7) * 0.5;

function hills() {
  const g = new PlaneGeometry(W, D, W / 6, D / 6).rotateX(-Math.PI / 2).translate(GROUND.x0 + W / 2, 0, GROUND.z0 + D / 2);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const [grass, dry, earth, town, c] = ["#7f9a4c", "#b3a764", "#b98d5e", "#b9aa8d", "#fff"].map((v) => new Color(v));
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    p.setY(i, land(x, z));
    const n = wave(x, z);
    c.copy(grass).lerp(dry, Math.max(0, Math.min(1, 0.45 + n * 0.6))).lerp(earth, Math.max(0, wave(z * 1.7, x * 1.3) - 0.35) * 0.9);
    if (!inBounds(x, z)) c.lerp(town, 0.65);
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Strips laid over the hills, `wider` than the road itself. */
function strips(wider: number, lift: number, color: (path: boolean) => string) {
  const pile = new Pile();
  const on = (x: number, z: number) => [x, height(x, z) + lift, z];
  for (const r of ROADS) {
    const tint = new Color(color(!!r.path));
    const half = r.w / 2 + wider;
    r.p.forEach(([x, z], i) => {
      for (let a = 0; a < 12; a++) {
        const [s, e] = [(a * Math.PI) / 6, ((a + 1) * Math.PI) / 6];
        pile.tri(on(x, z), on(x + Math.sin(s) * half, z + Math.cos(s) * half), on(x + Math.sin(e) * half, z + Math.cos(e) * half), tint);
      }
      if (!i) return;
      const [px, pz] = r.p[i - 1];
      const len = Math.hypot(x - px, z - pz);
      const [ex, ez] = [(x - px) / len, (z - pz) / len];
      const n = Math.ceil(len / 3);
      const p = (d: number, side: number) => on(px + ex * d - ez * side, pz + ez * d + ex * side);
      for (let k = 0; k < n; k++) for (const [from, to] of [[-half, 0], [0, half]]) pile.quad(p((k * len) / n, to), p(((k + 1) * len) / n, to), p(((k + 1) * len) / n, from), p((k * len) / n, from), tint);
    });
  }
  return pile.done();
}

function lawns() {
  const pile = new Pile();
  for (const f of FIELDS) {
    const mid = f.p.reduce((s, [x, z]) => ({ x: s.x + x / f.p.length, z: s.z + z / f.p.length }), { x: 0, z: 0 });
    const at = ([x, z]: number[], k: number) => {
      const [px, pz] = [mid.x + (x - mid.x) * k, mid.z + (z - mid.z) * k];
      return [px, height(px, pz) + 0.05, pz];
    };
    const rings = 16;
    for (let i = 0; i < rings; i++) {
      const tint = new Color(f.id !== CRICKET.id ? "#b98f61" : i === rings - 1 ? "#a7b06a" : i % 2 ? "#6f9a45" : "#7ba84d");
      f.p.forEach((q, j) => {
        const next = f.p[(j + 1) % f.p.length];
        pile.quad(at(next, i / rings), at(q, i / rings), at(q, (i + 1) / rings), at(next, (i + 1) / rings), tint);
      });
    }
  }
  return pile.done();
}

const PAINTED = ["#e0a526", "#c8372d", "#2f8fa3", "#efe9dc", "#d9632b", "#4c9a4a", "#7b57a6"];
function stairs() {
  const pile = new Pile();
  const [tread, riser, wall, iron, brick] = ["#8d8a84", "#66615a", "#7a6f63", "#25272a", "#a8604a"].map((c) => new Color(c));
  for (const f of STEPS) {
    const [s, c] = [Math.sin(f.r), Math.cos(f.r)];
    const at = (side: number, up: number, y: number) => [f.x + s * up + c * side, y, f.z + c * up - s * side];
    const box = (a0: number, a1: number, u0: number, u1: number, y0: number, y1: number, t: Color) => {
      pile.quad(at(a0, u0, y1), at(a0, u1, y1), at(a1, u1, y1), at(a1, u0, y1), t);
      pile.quad(at(a1, u0, y0), at(a0, u0, y0), at(a0, u0, y1), at(a1, u0, y1), t);
      pile.quad(at(a0, u1, y0), at(a1, u1, y0), at(a1, u1, y1), at(a0, u1, y1), t);
      pile.quad(at(a0, u0, y0), at(a0, u1, y0), at(a0, u1, y1), at(a0, u0, y1), t);
      pile.quad(at(a1, u1, y0), at(a1, u0, y0), at(a1, u0, y1), at(a1, u1, y1), t);
    };
    const w = f.width / 2;
    f.levels.forEach((y, i) => {
      const [u0, u1] = [i * f.tread, (i + 1) * f.tread];
      box(-w, w, u0, u1, y - 3, y, tread);
      const low = i ? f.levels[i - 1] : land(f.x, f.z) - 0.3;
      pile.quad(at(w, u0 - 0.012, low), at(-w, u0 - 0.012, low), at(-w, u0 - 0.012, y - 0.03), at(w, u0 - 0.012, y - 0.03), f.walls ? new Color(PAINTED[i % PAINTED.length]) : riser);
      if (!f.walls) return;
      for (const side of [-1, 1]) {
        const [a, b] = [side * w, side * (w + 0.34)].sort((p, q) => p - q);
        box(a, b, u0, u1, y - 3, y + 0.42, wall);
        if (i % 5) continue;
        // a post every fifth step, and rails up to the next one
        const m = side * (w + 0.17);
        const j = Math.min(f.levels.length - 1, i + 5);
        box(m - 0.03, m + 0.03, u0, u0 + 0.06, y, y + 1.2, iron);
        for (const h of [0.75, 1.17]) {
          const [p, q, y1] = [u0, j * f.tread, f.levels[j]];
          pile.quad(at(m, p, y + h), at(m, q, y1 + h), at(m, q, y1 + h + 0.06), at(m, p, y + h + 0.06), iron);
          pile.quad(at(m - 0.03, p, y + h + 0.06), at(m - 0.03, q, y1 + h + 0.06), at(m + 0.03, q, y1 + h + 0.06), at(m + 0.03, p, y + h + 0.06), iron);
        }
      }
    });
    if (!f.walls) continue;
    // red paving at the bottom
    const on = (side: number, up: number) => at(side, up, height(at(side, up, 0)[0], at(side, up, 0)[2]) + 0.07);
    for (let u = -8; u < 0; u++) for (let a = -3; a < 3; a++) pile.quad(on(a, u), on(a, u + 1 - 0.001), on(a + 1, u + 1 - 0.001), on(a + 1, u), brick.clone().multiplyScalar((a + u) % 2 ? 0.94 : 1.04));
  }
  return pile.done();
}
/** Round beds with a clipped hedge, left and right of the coloured steps. */
const beds: Place[] = STEPS.filter((f) => f.walls).flatMap((f) => [-1, 1].map((side) => {
  const [x, z] = [f.x + Math.cos(f.r) * side * 4.1 - Math.sin(f.r) * 0.9, f.z - Math.sin(f.r) * side * 4.1 - Math.cos(f.r) * 0.9];
  return { x, z, y: land(x, z) };
}));
const bed = new CylinderGeometry(1.25, 1.25, 2.2, 22).translate(0, -0.3, 0);
const hedge = join([[new IcosahedronGeometry(1.15, 2).scale(1, 0.6, 1), 0, 1.05, 0]]);

/* ---------- buildings ---------- */

const PAINT = ["#ecd9b6", "#e8c9a4", "#dfe0cf", "#f0e3cb", "#d9b79a", "#cfd6cb", "#e6bfae", "#efe6d6", "#c9d4da", "#e9d58f"];
const BAY = 3.4;
const RIM = 0.9; // the low wall around a flat roof

const BLOCK_H = 3.8; // floors of the college blocks are taller
const baseOf = (b: Building) => (b.block ? height(b.block.door.x, b.block.door.z) + 0.08 : Math.min(...b.p.map(([x, z]) => height(x, z))) + 0.4);
export const roofOf = (b: Building) => baseOf(b) + b.floors * (b.block ? BLOCK_H : FLOOR_H);

const [WHITE, SLAB, FIN, STAIN, TILE, DARK, FRAME, PIER] = ["#efece4", "#cfcabd", "#dedad0", "#b9b1a1", "#5b4238", "#8a7d6a", "#7f8a92", "#eee3b4"].map((c) => new Color(c));
const GLASS = [48 / 256, 72 / 256, 208 / 256, 194 / 256]; // the window in the facade picture

/** One wall of a building we have photos of. */
function blockWall(b: Building, [ax, az]: number[], [bx, bz]: number[], walls: Pile, plain: Pile) {
  const { style, code, door, out: slab } = b.block!;
  const base = baseOf(b);
  const top = roofOf(b);
  const len = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
  const at = (d: number, out: number, y: number) => [ax + ux * d - uz * out, y, az + uz * d + ux * out];
  const flat = (d0: number, d1: number, y0: number, y1: number, out: number, c: Color, pile = plain, uv?: number[]) => pile.quad(at(d0, out, y0), at(d1, out, y0), at(d1, out, y1), at(d0, out, y1), c, uv);
  const box = (d0: number, d1: number, y0: number, y1: number, out: number, c: Color) => {
    flat(d0, d1, y0, y1, out, c);
    plain.quad(at(d0, out, y1), at(d1, out, y1), at(d1, 0, y1), at(d0, 0, y1), c);
    plain.quad(at(d0, 0, y0), at(d1, 0, y0), at(d1, out, y0), at(d0, out, y0), c);
    plain.quad(at(d0, 0, y0), at(d0, out, y0), at(d0, out, y1), at(d0, 0, y1), c);
    plain.quad(at(d1, out, y0), at(d1, 0, y0), at(d1, 0, y1), at(d1, out, y1), c);
  };
  const tiled = style === "fins" && code?.[0] !== "D"; // brown tiles along the roof
  flat(0, len, base - 14, base + 0.7, 0, STAIN);
  flat(0, len, base + 0.7, top + (tiled ? 0.55 : RIM), 0, WHITE);
  if (tiled) {
    plain.quad(at(0, 0.95, top), at(len, 0.95, top), at(len, 0, top + 0.6), at(0, 0, top + 0.6), TILE);
    plain.quad(at(0, 0, top - 0.05), at(len, 0, top - 0.05), at(len, 0.95, top - 0.05), at(0, 0.95, top - 0.05), TILE);
  }
  const mid = (door.x - ax) * ux + (door.z - az) * uz;
  const here = mid > 0 && mid < len && Math.abs((door.x - ax) * -uz + (door.z - az) * ux) < 0.5;
  if (style === "framed" && len > 40) {
    // a yellow pier between the windows, and a grey frame around each
    const n = Math.round(len / 3.4);
    const w = len / n;
    for (let i = 0; i <= n; i++) {
      const d = Math.min(len - 0.2, Math.max(0.2, i * w));
      box(d - 0.2, d + 0.2, base - 6, top + 0.4, 0.3, PIER);
      if (i === n) continue;
      const [l, r] = [d + w / 2 - 1.05, d + w / 2 + 1.05];
      for (let f = 0; f < b.floors; f++) {
        const y = base + f * BLOCK_H + 0.9;
        const at = here && !f && mid > d && mid < d + w;
        if (at) continue;
        flat(l, r, y, y + 1.6, 0.03, WHITE, walls, GLASS);
        box(l - 0.12, r + 0.12, y - 0.12, y, 0.55, FRAME);
        box(l - 0.12, r + 0.12, y + 1.6, y + 1.72, 0.55, FRAME);
        box(l - 0.12, l, y, y + 1.6, 0.55, FRAME);
        box(r, r + 0.12, y, y + 1.6, 0.55, FRAME);
        flat(l + 0.2, r - 0.2, y + 2.2, y + 2.36, 0.03, DARK);
      }
    }
  }
  const balcony = here && len < 6; // C blocks have a plain wall here, D blocks an open stairwell
  if (here) {
    const half = style === "ledge" ? 4.9 : style === "framed" ? 2 : 4;
    if (style !== "hall") box(mid - half, mid + half, base + 2.75, base + 3.7, slab, SLAB);
    if (style !== "hall") flat(mid - 1.5, mid + 1.5, base, base + 2.6, 0.03, DARK);
    if (!balcony && style !== "framed" && style !== "hall") for (const s of [-1, 1]) flat(mid + s * 2.6 - 0.95, mid + s * 2.6 + 0.95, base + 0.8, base + 2.5, 0.03, WHITE, walls, GLASS);
  }
  if (style === "hall" || (style === "framed" && len > 40)) return;
  if (style !== "fins") {
    // plain windows, and a ledge that runs the whole wall
    const n = Math.round(len / BAY);
    for (let f = 0; f < b.floors; f++) {
      const y = base + f * BLOCK_H + 1;
      box(0, len, y + 1.75, y + 1.9, 0.55, SLAB);
      for (let i = 0; i < n; i++) {
        const d = ((i + 0.5) * len) / n;
        if (!(here && !f && Math.abs(d - mid) < 4.6)) flat(d - 0.95, d + 0.95, y, y + 1.65, 0.03, WHITE, walls, GLASS);
      }
    }
    return;
  }
  for (let f = 0; f < b.floors; f++) {
    const y = base + f * BLOCK_H + 1.15;
    if (balcony) {
      if (f) {
        flat(0, len, y, y + 1.9, 0.03, DARK);
        box(0, len, y - 1.05, y, 0.3, SLAB);
      }
      continue;
    }
    if (len < 5) continue;
    const spans = here && !f ? [[0.4, mid - 4.1], [mid + 4.1, len - 0.4]] : [[0.4, len - 0.4]];
    for (const [from, to] of spans) {
      const n = Math.round((to - from) / 1.65);
      if (n < 1) continue;
      const w = (to - from) / n;
      box(from, to, y - 0.14, y, 0.75, SLAB);
      box(from, to, y + 1.4, y + 1.52, 0.75, SLAB);
      for (let i = 0; i <= n; i++) {
        const d = from + i * w;
        box(d - 0.06, d + 0.06, y, y + 1.4, 0.72, FIN);
        if (i < n) flat(d + 0.2, d + w - 0.2, y + 0.05, y + 1.35, 0.03, WHITE, walls, GLASS);
      }
    }
  }
}

function blocks() {
  const walls = new Pile();
  const plain = new Pile(); // roofs, ledges, plinths
  for (const b of BUILDINGS) {
    const tint = new Color(b.college ? "#efdcb8" : PAINT[b.id % PAINT.length]);
    const trim = b.college ? new Color("#a4472f") : tint.clone().multiplyScalar(0.72);
    const roof = new Color("#b9ada0");
    const top = roofOf(b);
    const base = baseOf(b);
    const rim = top + RIM;
    const n = b.p.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = b.p[(i + 1) % n]; // the outline runs clockwise from above
      const [bx, bz] = b.p[i];
      if (b.block) {
        blockWall(b, [ax, az], [bx, bz], walls, plain);
        continue;
      }
      const len = Math.hypot(bx - ax, bz - az);
      const [ox, oz] = [(az - bz) / len, (bx - ax) / len]; // out of the wall
      const bays = Math.round(len / BAY);
      const wall = (y0: number, y1: number, pile: Pile, c: Color, uv?: number[]) => pile.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], c, uv);
      if (bays) wall(base, top, walls, tint, [0, 0, bays, b.floors]);
      else wall(base, top, plain, tint);
      wall(base - 14, base, plain, trim); // down into the slope
      wall(top, rim, plain, trim);
      if (b.area < 220 || len < 2) continue;
      // a concrete ledge over every row of windows keeps the rain and sun out
      const out = b.college ? 0.75 : 0.5;
      const [ex, ez] = [ox * out, oz * out];
      for (let f = 0; f < b.floors; f++) {
        const y = base + (f + 0.8) * FLOOR_H;
        const [lo, hi] = [y - 0.06, y + 0.06];
        plain.quad([ax, hi, az], [ax + ex, lo, az + ez], [bx + ex, lo, bz + ez], [bx, hi, bz], b.college ? trim : tint);
        plain.quad([ax + ex, lo - 0.1, az + ez], [bx + ex, lo - 0.1, bz + ez], [bx + ex, lo, bz + ez], [ax + ex, lo, az + ez], trim);
        plain.quad([bx, hi - 0.2, bz], [bx + ex, lo - 0.1, bz + ez], [ax + ex, lo - 0.1, az + ez], [ax, hi - 0.2, az], trim);
      }
    }
    for (const [i, j, k] of ShapeUtils.triangulateShape(b.p.map(([x, z]) => new Vector2(x, z)), [])) {
      const [p, q, r] = [i, j, k].map((v) => [b.p[v][0], top, b.p[v][1]]);
      plain.tri(r, q, p, roof);
    }
  }
  return { walls: walls.done(), plain: plain.done() };
}

const tank = join([[new CylinderGeometry(0.75, 0.8, 1.5, 18), 0, 0.95, 0], [new CylinderGeometry(0.3, 0.7, 0.25, 18), 0, 1.82, 0], [new CylinderGeometry(0.9, 0.9, 0.2, 12), 0, 0.1, 0]]);
const tanks: Place[] = BUILDINGS.filter((b) => b.id % 4).map((b) => {
  const [x, z] = b.p[b.id % b.p.length];
  const k = Math.min(0.6, 2.2 / Math.hypot(b.mid.x - x, b.mid.z - z)); // just inside a corner
  return { x: x + (b.mid.x - x) * k, z: z + (b.mid.z - z) * k, y: roofOf(b) };
});

/* ---------- trees ---------- */

const trunk = join([[new CylinderGeometry(0.13, 0.24, 3, 8), 0, 1.4, 0], [new CylinderGeometry(0.06, 0.11, 1.6, 6), 0.35, 3, 0.1, 0, 0, -0.6], [new CylinderGeometry(0.06, 0.1, 1.5, 6), -0.3, 3, -0.1, 0.2, 0, 0.6]]);
function crown(seed: number, puffs: number, wide: number, high: number) {
  const roll = dice(seed);
  return join(
    Array.from({ length: puffs }, (_, i): Part => {
      const g = new IcosahedronGeometry(0.75 + roll() * 0.55, 1);
      const a = i * 2.4;
      const d = i ? wide * (0.5 + roll() * 0.5) : 0;
      return [g.scale(1.25, 0.85, 1.25), Math.sin(a) * d, high + (i ? roll() * 1.3 : 0.9), Math.cos(a) * d];
    }),
  );
}
const CROWNS = [crown(3, 8, 1.7, 3.6), crown(17, 6, 1.1, 4), crown(41, 10, 2.3, 3.5)];
const LEAVES = [["#4f7a35", "#5d8a3c", "#6b9440"], ["#7d9a45", "#6a8d3f", "#8aa24e"], ["#3f6b38", "#4a783d", "#577f3a"]];
const planted = (kind?: number): Place[] => TREES.map((t, i) => ({ t, i })).filter(({ t }) => kind === undefined || t.kind === kind).map(({ t, i }) => ({ x: t.x, z: t.z, y: height(t.x, t.z) - 0.1, r: i, s: t.s * 1.15, color: kind === undefined ? undefined : LEAVES[kind][i % 3] }));

/* ---------- all of it ---------- */

const sky = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: { top: { value: new Color("#6fa8cf") }, low: { value: new Color(HAZE) } },
  vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .55, normalize(p).y)), 1.);\n#include <colorspace_fragment>\n}",
});

export function Campus({ onWalk }: { onWalk: (e: ThreeEvent<MouseEvent>) => void }) {
  const made = useMemo(() => ({ ground: hills(), dust: strips(1.3, 0.05, () => "#b89a72"), tar: strips(0, 0.08, (path) => (path ? "#c4a982" : "#66625f")), lawn: lawns(), stairs: stairs(), ...blocks() }), []);
  const bay = useMemo(facade, []);
  const speck = useMemo(() => {
    const t = grit();
    t.repeat.set(W / 7, D / 7);
    return t;
  }, []);
  const trunks = useMemo(() => planted(), []);
  const crowns = useMemo(() => CROWNS.map((_, k) => planted(k)), []);
  const dome = useRef<import("three").Mesh>(null);
  useFrame(({ camera }) => { dome.current!.position.copy(camera.position); });
  return (
    <>
      <mesh ref={dome} material={sky} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[700, 32, 16]} /></mesh>
      <group onClick={onWalk}>
        <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={speck} roughness={1} /></mesh>
        <mesh geometry={made.stairs} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
        <mesh geometry={made.walls} castShadow receiveShadow><meshStandardMaterial vertexColors map={bay} roughness={0.85} /></mesh>
      </group>
      <mesh geometry={made.lawn} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-2} /></mesh>
      <mesh geometry={made.dust} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-4} /></mesh>
      <mesh geometry={made.tar} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-8} /></mesh>
      <mesh geometry={made.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <Many geometry={tank} at={tanks}><meshStandardMaterial color="#23262a" roughness={0.5} /></Many>
      <Many geometry={trunk} at={trunks}><meshStandardMaterial color="#6b5140" roughness={1} /></Many>
      {CROWNS.map((g, k) => <Many key={k} geometry={g} at={crowns[k]}><meshStandardMaterial roughness={0.95} flatShading /></Many>)}
      <Many geometry={bed} at={beds}><meshStandardMaterial color="#6f6358" roughness={1} /></Many>
      <Many geometry={hedge} at={beds}><meshStandardMaterial color="#a9b93a" roughness={1} flatShading /></Many>
      <Wicket />
      <MainGate />
      <Boards />
      <Signs />
    </>
  );
}

/** The name over each door, and for the college blocks the department above it. */
function Boards() {
  const made = useMemo(() => BUILDINGS.filter((b) => b.block).map((b) => {
    const k = b.block!;
    const maroon = k.style === "framed";
    const blue = k.board.startsWith("SMT");
    return { k, y: baseOf(b), r: doorway(b).r, name: k.style === "hall" ? undefined : nameBoard(k.board, maroon ? "#7c1f2c" : blue ? "#27468f" : undefined), side: k.style === "fins" && k.out < 3 ? nameBoard(k.board, undefined, true) : undefined, depts: k.code ? boards(k.code, k.depts!) : undefined };
  }), []);
  return made.map(({ k, y, r, name, side, depts }) => (
    <group key={k.door.x} position={[k.door.x, y, k.door.z]} rotation-y={r}>
      {/* the maroon one hangs on the wall next to the door */}
      {name && <mesh position={k.style === "framed" ? [8, 3.25, 0.66] : [0, 3.22, k.out + 0.06]}><planeGeometry args={k.style === "ledge" ? [9.6, 0.95] : k.style === "framed" ? [11, 1.2] : [7.6, 0.95]} /><meshStandardMaterial map={name} roughness={0.7} /></mesh>}
      {side && [-1, 1].map((s) => <mesh key={s} position={[s * 4.06, 3.22, k.out / 2]} rotation-y={(s * Math.PI) / 2}><planeGeometry args={[k.out - 0.1, 0.95]} /><meshStandardMaterial map={side} roughness={0.7} /></mesh>)}
      {depts && <mesh position={[k.aside ?? 0, k.out > 3 ? 4.12 : 4.28, k.out > 3 ? k.out : 0.06]}><planeGeometry args={[1 + 3.6 * k.depts!.length, 0.8]} /><meshStandardMaterial map={depts} roughness={0.7} /></mesh>}
      {k.style === "ledge" && porch(k).map(([x, z, w]) => <mesh key={x} position={[x, 0.4, z]} castShadow receiveShadow><boxGeometry args={[w, 4.8, w]} /><meshStandardMaterial color="#efece4" roughness={0.9} /></mesh>)}
      {k.style === "hall" && <Stage />}
    </group>
  ));
}

const gable = new ExtrudeGeometry(new Shape([[-9.5, 0], [9.5, 0], [9.5, 0.9], [5, 1.6], [0, 1.9], [-5, 1.6], [-9.5, 0.9]].map(([x, y]) => new Vector2(x, y))), { depth: 1.5, bevelEnabled: false });
/** The front of the Cultural Center. */
function Stage() {
  const door = useMemo(stageDoor, []);
  return (
    <>
      <mesh position={[0, 3.6, 0.35]} castShadow receiveShadow><boxGeometry args={[18, 9, 0.9]} /><meshStandardMaterial color="#b4b8bd" roughness={0.6} /></mesh>
      <mesh geometry={gable} position={[0, 7.7, -0.3]} castShadow receiveShadow><meshStandardMaterial color="#cdd0d3" roughness={0.6} /></mesh>
      <mesh position={[0, 4.35, 0.82]}><planeGeometry args={[14.4, 6.4]} /><meshStandardMaterial map={door} roughness={0.6} /></mesh>
      <mesh position={[0, 0.1, 0.6]} castShadow receiveShadow><boxGeometry args={[18, 1.9, 1.2]} /><meshStandardMaterial color="#a3a6a8" roughness={0.9} /></mesh>
      {[-5, 5].map((x) => [0, 1, 2].map((i) => <mesh key={`${x}${i}`} position={[x, i * 0.25 - 0.1, 1.95 - i * 0.3]} castShadow receiveShadow><boxGeometry args={[1.6, 0.9, 0.5]} /><meshStandardMaterial color="#e3dfd4" roughness={0.9} /></mesh>))}
    </>
  );
}

const bars = join(Array.from({ length: 15 }, (_, i): Part => [new CylinderGeometry(0.022, 0.022, 2.1, 6), 0, 1.2, -1.82 + i * 0.26]));
/** ponytail: the place is right, the look is made up. Rebuild it from a photo when there is one. */
function MainGate() {
  const board = useMemo(gateBoard, []);
  const y = height(GATE.x, GATE.z);
  const { pillars, leaves, walls, cabin: [[cx, cz, cw]] } = GATE_PARTS;
  const paint = <meshStandardMaterial color="#efece4" roughness={0.9} />;
  const stone = <meshStandardMaterial color="#8d3b2a" roughness={0.9} />;
  const iron = <meshStandardMaterial color="#1d1f21" roughness={0.6} />;
  return (
    <group position={[GATE.x, y, GATE.z]} rotation-y={GATE.r}>
      {pillars.map(([x, z, w]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position-y={2.4} castShadow receiveShadow><boxGeometry args={[w, 6.4, w]} />{paint}</mesh>
          <mesh position-y={0.1} castShadow receiveShadow><boxGeometry args={[w + 0.16, 2.2, w + 0.16]} />{stone}</mesh>
        </group>
      ))}
      <mesh position-y={5.9} castShadow receiveShadow><boxGeometry args={[11.6, 1.5, 0.9]} />{paint}</mesh>
      <mesh position-y={6.72} castShadow><boxGeometry args={[12, 0.16, 1.3]} />{stone}</mesh>
      {[0, Math.PI].map((r) => <mesh key={r} rotation-y={r} position={[0, 5.9, r ? -0.47 : 0.47]}><planeGeometry args={[10.6, 1.25]} /><meshStandardMaterial map={board} roughness={0.7} /></mesh>)}
      {leaves.map(([x, z, , d]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh geometry={bars} castShadow>{iron}</mesh>
          {[0.3, 1.2, 2.2].map((h) => <mesh key={h} position-y={h} castShadow><boxGeometry args={[0.06, 0.07, d]} />{iron}</mesh>)}
        </group>
      ))}
      {walls.map(([x, z, w, d]) => <mesh key={x} position={[x, 0.4, z]} castShadow receiveShadow><boxGeometry args={[w, 3, d]} />{paint}</mesh>)}
      <group position={[cx, 0, cz]}>
        <mesh position-y={1} castShadow receiveShadow><boxGeometry args={[cw, 3.4, cw]} />{paint}</mesh>
        <mesh position-y={2.76} castShadow><boxGeometry args={[cw + 0.8, 0.14, cw + 0.8]} />{stone}</mesh>
        <mesh position-y={1.6}><boxGeometry args={[cw + 0.04, 0.95, cw - 0.7]} /><meshStandardMaterial color="#33454d" roughness={0.25} /></mesh>
        <mesh position-y={1.6}><boxGeometry args={[cw - 0.7, 0.95, cw + 0.04]} /><meshStandardMaterial color="#33454d" roughness={0.25} /></mesh>
      </group>
    </group>
  );
}

const stumps = join([-0.11, 0, 0.11].map((x): Part => [new CylinderGeometry(0.02, 0.02, 0.72, 8), x, 0.36, 0]));
const cone = new ConeGeometry(0.16, 0.4, 14);
function Wicket() {
  const { x, z } = CRICKET.mid;
  const strip = useMemo(() => {
    const pile = new Pile();
    const on = (px: number, pz: number) => [px, height(px, pz) + 0.09, pz];
    for (let i = 0; i < 11; i++) pile.quad(on(x - 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2), on(x - 1.5, z - 11 + i * 2), new Color("#c9b083"));
    return pile.done();
  }, [x, z]);
  const rope = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const [px, pz] = [x + Math.sin((i * Math.PI) / 20) * 64, z + Math.cos((i * Math.PI) / 20) * 64];
    return { x: px, z: pz, y: height(px, pz) + 0.2 };
  }), [x, z]);
  return (
    <>
      <mesh geometry={strip} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <Many geometry={stumps} at={[-10, 10].map((d) => ({ x, z: z + d, y: height(x, z + d) }))}><meshStandardMaterial color="#e9c98d" /></Many>
      <Many geometry={cone} at={rope}><meshStandardMaterial color="#e2562f" /></Many>
    </>
  );
}

/** Names over the places people know, when you are near enough to care. */
function Signs() {
  useGame();
  const me = game.me;
  if (!me) return null;
  return plan().landmarks.map((l) => {
    const b = BUILDINGS.find((x) => x.mid === l.at);
    // on the wall that faces the road, about where a real board would hang
    const at = b ? edgeNear(b, l) : l.at;
    return <Sign key={l.name} name={l.name} at={at} y={b?.block ? roofOf(b) + 1.6 : height(at.x, at.z) + (l.at === GATE ? 7.6 : 5.6)} me={me} />;
  });
}
function Sign({ name, at, y, me }: { name: string; at: Spot; y: number; me: Guest }) {
  const el = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    const d = Math.hypot(at.x - me.at.x, at.z - me.at.z);
    if (el.current) el.current.style.opacity = String(Math.max(0, Math.min(1, (190 - d) / 40)));
  });
  return <Html center position={[at.x, y, at.z]} zIndexRange={[10, 0]} pointerEvents="none"><span ref={el} className="sign">{name}</span></Html>;
}

/** The sun, with shadows that follow you around. */
export function Daylight({ around }: { around: () => Spot }) {
  const sun = useRef<DirectionalLight>(null);
  useFrame(() => {
    const l = sun.current!;
    const { x, z } = around();
    // whole steps, or the edges of shadows shimmer while you walk
    const [sx, sz] = [Math.round(x / 4) * 4, Math.round(z / 4) * 4];
    const y = height(sx, sz);
    l.target.position.set(sx, y, sz);
    l.position.set(sx - 70, y + 95, sz + 60);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={["#dcecf5", "#a08a62", 1.7]} />
      <directionalLight ref={sun} intensity={3.4} color="#ffe8c2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.12}>
        <orthographicCamera attach="shadow-camera" args={[-75, 75, 75, -75, 1, 300]} />
      </directionalLight>
    </>
  );
}
