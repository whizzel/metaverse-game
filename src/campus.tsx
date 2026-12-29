import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, BoxGeometry, BufferGeometry, type CanvasTexture, Color, ConeGeometry, CylinderGeometry, type DirectionalLight, DoubleSide, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry, ShaderMaterial, Shape, ShapeUtils, Vector2 } from "three";
import { BANK, baseOf, BLOCK_H, BUILDINGS, type Building, CRICKET, doorway, edgeNear, FIELDS, FLOOR_H, GATE, GATE_PARTS, GROUND, height, HOSTEL, inBounds, land, porch, ROADS, roofOf, STEPS, worked } from "../shared/campus.ts";
import type { Spot } from "../shared/plan.ts";
import { type Guest, game, plan, useGame } from "./game.ts";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { boards, concrete, facade, gateBoard, gravel, grit, masonry, nameBoard, plazaSlabs, SKIN, stageDoor, stageFascia, stageSign } from "./paint.ts";
import { Bank, FoodRow, Gate, Marathi, Mart } from "./fronts.tsx";
import { Avenue } from "./avenue.tsx";
import { Cars } from "./cars.tsx";
import { Hostel } from "./hostel.tsx";
import { South } from "./south.tsx";
import { North } from "./north.tsx";
import { Parking } from "./parking.tsx";
import { type Place as Named, sees } from "./sight.ts";
import { Hedge, Plants } from "./plants.tsx";

export const HAZE = "#cfdfe2";

const PLAIN = [0, SKIN.plain[0], 0.3, SKIN.plain[1]];
/** Collects triangles, then hands them over as one mesh. */
export class Pile {
  at: number[] = [];
  uv: number[] = [];
  tint: number[] = [];
  /** four corners, counter-clockwise when seen from the front */
  quad(a: number[], b: number[], c: number[], d: number[], tint: Color, uv = PLAIN) {
    this.at.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [u0, v0, u1, v1] = uv;
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  tri(a: number[], b: number[], c: number[], tint: Color) {
    this.at.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.uv.push(0.1, PLAIN[1]);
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

const COARSE = 6;
/** The ground in squares of 6 metres, and of 1.5 where a road or a shelf is cut into it. */
function hills() {
  const [at, uv, colors, index]: number[][] = [[], [], [], []];
  const [rock, grass, dry, earth, town, c] = ["#8f755a", "#7f9a4c", "#b3a764", "#b98d5e", "#b9aa8d", "#fff"].map((v) => new Color(v));
  const made = new Map<number, number>();
  const corner = (i: number, j: number) => {
    const k = i * 4096 + j;
    if (made.has(k)) return made.get(k)!;
    const [x, z] = [GROUND.x0 + (i * COARSE) / 4, GROUND.z0 + (j * COARSE) / 4];
    c.copy(grass).lerp(dry, Math.max(0, Math.min(1, 0.45 + wave(x, z) * 0.6))).lerp(earth, Math.max(0, wave(z * 1.7, x * 1.3) - 0.35) * 0.9);
    if (!inBounds(x, z)) c.lerp(town, 0.65);
    const y = land(x, z);
    // where it is too steep for grass, the rock shows
    const steep = i % 4 && j % 4 || worked(x, z, 0) ? Math.hypot(land(x + 0.7, z) - y, land(x, z + 0.7) - y) / 0.7 : 0;
    if (steep > 0.6) c.lerp(rock.clone().multiplyScalar(0.72 + 0.5 * Math.abs(Math.sin(y * 1.9 + Math.sin(x * 0.7 + z * 0.4) * 1.6))), Math.min(1, (steep - 0.6) * 2.6) * (0.7 + 0.3 * Math.abs(wave(x * 6, z * 6))));
    at.push(x, y, z);
    uv.push((x - GROUND.x0) / W, (z - GROUND.z0) / D); // the picture is stretched over all of the ground
    colors.push(c.r, c.g, c.b);
    made.set(k, made.size);
    return made.size - 1;
  };
  for (let i = 0; i < W / COARSE; i++) for (let j = 0; j < D / COARSE; j++) {
    const by = worked(GROUND.x0 + (i + 0.5) * COARSE, GROUND.z0 + (j + 0.5) * COARSE, COARSE * 0.75) ? 1 : 4;
    for (let a = i * 4; a < i * 4 + 4; a += by) for (let b = j * 4; b < j * 4 + 4; b += by) {
      const [p, q, r, s] = [corner(a, b), corner(a, b + by), corner(a + by, b + by), corner(a + by, b)];
      index.push(p, q, r, p, r, s);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Lets a picture lie flat on the ground, once every 5 metres. */
export function world(g: BufferGeometry) {
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5);
  return g;
}

/** Strips laid over the hills, `wider` than the road itself. */
function strips(wider: number, lift: number, color: (path: boolean) => string) {
  const pile = new Pile();
  // the road in front of Kashibai Navale passes under its steps, not over them
  const on = (x: number, z: number) => [x, (z > 78 && z < 95 ? land : height)(x, z) + lift, z];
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
      const n = Math.ceil(len / 1.5);
      const p = (d: number, side: number) => on(px + ex * d - ez * side, pz + ez * d + ex * side);
      for (let k = 0; k < n; k++) for (const [from, to] of [[-half, -half / 2], [-half / 2, 0], [0, half / 2], [half / 2, half]]) pile.quad(p((k * len) / n, to), p(((k + 1) * len) / n, to), p(((k + 1) * len) / n, from), p((k * len) / n, from), tint);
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
      const tint = new Color(f.id !== CRICKET.id ? "#b98f61" : i === rings - 1 ? "#a99f62" : i % 2 ? "#8a994a" : "#93a251");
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
  const [pale, tread, riser, wall, iron, brick] = ["#aaa59b", "#8d8a84", "#66615a", "#7a6f63", "#25272a", "#a8604a"].map((c) => new Color(c));
  for (const f of STEPS) {
    const path = !f.name;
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
      box(-w, w, u0, u1, y - 3, y, path ? pale : tread);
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
const OWN: Record<number, string> = { 360497263: "#dd9f8c", 360291860: "#e9ebec", 360291901: "#e9ebec", 360291819: "#e9ebec", 360291864: "#e9ebec", 365522063: "#e9e0c6", 365522069: "#e9e5dc", 360291913: "#dcd7cc", 360291728: "#d9d3c8", 360291766: "#ddd7cc", 360291738: "#dcd7cd", 360291879: "#d6d1c6", 360497336: "#dcd6c6" };
const BAY = 3.4;
const RIM = 0.9; // the low wall around a flat roof


const [WHITE, SLAB, FIN, STAIN, TILE, DARK, FRAME, PIER] = ["#efece4", "#cfcabd", "#dedad0", "#b9b1a1", "#5b4238", "#8a7d6a", "#6c7278", "#ecdc9a"].map((c) => new Color(c));
const GLASS = [48 / 256, 72 / 256, 208 / 256, 194 / 256]; // the window in the facade picture

/** One wall of a building we have photos of. */
export function blockWall(b: Building, [ax, az]: number[], [bx, bz]: number[], walls: Pile, plain: Pile, only?: number) {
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
  const back = style === "framed" && len < 40; // the curved side of Dental, which goes on down the cliff
  if (only === undefined) flat(0, len, base - 14, base + 0.7, 0, back ? WHITE : STAIN);
  flat(0, len, base + (only ? only * BLOCK_H : 0.7), top + (tiled ? 0.55 : RIM), 0, WHITE);
  if (tiled) {
    plain.quad(at(0, 0.95, top), at(len, 0.95, top), at(len, 0, top + 0.6), at(0, 0, top + 0.6), TILE);
    plain.quad(at(0, 0, top - 0.05), at(len, 0, top - 0.05), at(len, 0.95, top - 0.05), at(0, 0.95, top - 0.05), TILE);
  }
  const mid = (door.x - ax) * ux + (door.z - az) * uz;
  const here = only === undefined && mid > 0 && mid < len && Math.abs((door.x - ax) * -uz + (door.z - az) * ux) < 0.5;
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
        const door = here && !f && mid > d && mid < d + w;
        const wz = at(d + w / 2, 0, 0)[2];
        // the post office below, a wall of pierced blocks at the end
        if (door || wz < -376 || (!f && wz > -374.2 && wz < -367.4)) continue;
        flat(l, r, y, y + 1.6, 0.03, WHITE, walls, GLASS);
        box(l - 0.2, r + 0.2, y - 0.2, y, 0.95, FRAME);
        box(l - 0.2, r + 0.2, y + 1.6, y + 1.8, 0.95, FRAME);
        box(l - 0.2, l, y, y + 1.6, 0.95, FRAME);
        box(r, r + 0.2, y, y + 1.6, 0.95, FRAME);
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
    for (let f = only ?? (back ? -3 : 0); f < b.floors; f++) {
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

const C3 = { WHITE: new Color("#f6f5f1"), SLAB: new Color("#cfccc5"), FIN: new Color("#e9e7e1"), STAIN: new Color("#d6d2c8") };
const [INNER, DIM] = ["#8f8b83", "#b9b9b4"].map((c) => new Color(c));
/** One wall of C3, close to the photo: stained plaster, deep window boxes on slopes of concrete, brown steel windows. */
function photoWall(b: Building, [ax, az]: number[], [bx, bz]: number[], plain: Pile) {
  const { door, out: slab } = b.block!;
  const base = baseOf(b);
  const top = roofOf(b);
  const len = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
  const at = (d: number, out: number, y: number) => [ax + ux * d - uz * out, y, az + uz * d + ux * out];
  const flat = (d0: number, d1: number, y0: number, y1: number, out: number, c: Color, pile = plain, uv?: number[]) => pile.quad(at(d0, out, y0), at(d1, out, y0), at(d1, out, y1), at(d0, out, y1), c, uv);
  /** plaster over one storey, with the rain marks starting at its top */
  const plaster = (d0: number, d1: number, y0: number, y1: number, out: number, c = C3.WHITE, full = BLOCK_H) => flat(d0, d1, y0, y1, out, c, plain, [d0 / 16 + (b.id % 7) / 7, SKIN.wall[1] - (SKIN.wall[1] - SKIN.wall[0]) * Math.min(1, (y1 - y0) / full), d1 / 16 + (b.id % 7) / 7, SKIN.wall[1]]);
  const edge = (d0: number, d1: number, y0: number, y1: number, out: number, c: Color) => flat(d0, d1, y0, y1, out, c, plain, [d0 / 16, SKIN.edge[0], d1 / 16, SKIN.edge[1]]);
  /** a brown steel window, one of four */
  const pane = (d0: number, d1: number, y0: number, y1: number, out: number, k: number, c = C3.WHITE) => flat(d0, d1, y0, y1, out, c, plain, [SKIN.windows[k % 4][0], SKIN.glass[0], SKIN.windows[k % 4][1], SKIN.glass[1]]);
  const box = (d0: number, d1: number, y0: number, y1: number, out: number, c: Color) => {
    flat(d0, d1, y0, y1, out, c);
    plain.quad(at(d0, out, y1), at(d1, out, y1), at(d1, 0, y1), at(d0, 0, y1), c);
    plain.quad(at(d0, 0, y0), at(d1, 0, y0), at(d1, out, y0), at(d0, out, y0), c);
    plain.quad(at(d0, 0, y0), at(d0, out, y0), at(d0, out, y1), at(d0, 0, y1), c);
    plain.quad(at(d1, out, y0), at(d1, 0, y0), at(d1, 0, y1), at(d1, out, y1), c);
  };
  for (let y = base; y > base - 14; y -= BLOCK_H) plaster(0, len, y - BLOCK_H, y, 0, C3.STAIN);
  for (let f = 0; f < b.floors; f++) plaster(0, len, base + f * BLOCK_H, base + (f + 1) * BLOCK_H, 0);
  flat(0, len, top, top + 0.55, 0, C3.WHITE);
  plain.quad(at(0, 0.95, top), at(len, 0.95, top), at(len, 0, top + 0.6), at(0, 0, top + 0.6), TILE);
  plain.quad(at(0, 0, top - 0.05), at(len, 0, top - 0.05), at(len, 0.95, top - 0.05), at(0, 0.95, top - 0.05), TILE);
  const mid = (door.x - ax) * ux + (door.z - az) * uz;
  const here = mid > 0 && mid < len && Math.abs((door.x - ax) * -uz + (door.z - az) * ux) < 0.5;
  const balcony = here && len < 6; // C blocks have a plain wall here, D blocks an open stairwell
  const wide = b.block!.code === "C-1" ? 5.4 : 4;
  if (here) box(mid - wide, mid + wide, base + 2.75, base + 3.7, slab, C3.SLAB);
  // the bank has its own door in C1
  const bank = b.block!.code === "C-1" && Math.abs((BANK.x - ax) * -uz + (BANK.z - az) * ux) < 0.6 ? (BANK.x - ax) * ux + (BANK.z - az) * uz : undefined;
  for (let f = 0; f < b.floors; f++) {
    const y = base + f * BLOCK_H + 1.15;
    if (balcony) {
      if (f) {
        flat(0, len, y, y + 1.9, 0.03, DARK);
        box(0, len, y - 1.05, y, 0.3, C3.SLAB);
      }
      continue;
    }
    if (len < 5) continue;
    const spans = here && !f ? [[0.4, mid - wide - 0.1], [mid + wide + 0.1, len - 0.4]] : bank && !f ? [] : [[0.4, len - 0.4]];
    // upstairs the boxes are deep and stand on a slope of concrete, downstairs they sit on a thick wall
    const deep = f ? 1.15 : 0.55;
    const [lip, head] = [y - 0.16, y + 1.62];
    for (const [from, to] of spans) {
      const n = Math.round((to - from) / 1.75);
      if (n < 1) continue;
      const w = (to - from) / n;
      if (f) {
        plain.quad(at(from, 0.02, y - 1.15), at(to, 0.02, y - 1.15), at(to, deep, lip), at(from, deep, lip), C3.WHITE, [from / 16, SKIN.wall[0] + 0.005, to / 16, SKIN.wall[1] - 0.2]);
        for (const [d, k] of [[from, 1], [to, -1]]) plain.tri(at(d, 0, y - 1.15), at(d, k > 0 ? deep : 0, lip), at(d, k > 0 ? 0 : deep, lip), C3.FIN);
      } else {
        plaster(from, to, base - 4, lip, deep - 0.06, C3.WHITE, 6);
        for (const [d, k] of [[from, 1], [to, -1]]) plain.quad(...(k > 0 ? [at(d, 0, base - 4), at(d, deep - 0.06, base - 4), at(d, deep - 0.06, lip), at(d, 0, lip)] : [at(d, deep - 0.06, base - 4), at(d, 0, base - 4), at(d, 0, lip), at(d, deep - 0.06, lip)]) as [number[], number[], number[], number[]], C3.WHITE);
      }
      for (const [y0, y1] of [[lip, y], [head - 0.16, head]]) {
        box(from, to, y0, y1, deep, C3.SLAB);
        edge(from, to, y0, y1, deep + 0.006, C3.SLAB);
      }
      flat(from, to, y, head - 0.16, 0.02, INNER);
      for (let i = 0; i <= n; i++) {
        // every fifth fin is a thick one, like on the real thing
        const thick = i % 5 && i < n ? 0.065 : 0.15;
        const d = Math.min(to - thick, Math.max(from + thick, from + i * w));
        box(d - thick, d + thick, y, head - 0.16, deep - 0.03, C3.FIN);
        if (i < n) pane(d + thick + 0.14, d + w - 0.24, y + 0.04, head - 0.26, 0.05, (b.id + f * 5 + i * 3) % 7, f ? DIM : C3.WHITE);
      }
    }
  }
}

function blocks() {
  const walls = new Pile();
  const plain = new Pile(); // roofs, ledges, plinths
  const photo = new Pile();
  for (const b of BUILDINGS) {
    if (b.id === HOSTEL.id) continue;
    const tint = new Color(b.college ? "#efdcb8" : OWN[b.id] ?? PAINT[b.id % PAINT.length]);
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
        if (b.block.photo) photoWall(b, [ax, az], [bx, bz], photo);
        else blockWall(b, [ax, az], [bx, bz], walls, plain);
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
  return { walls: walls.done(), plain: plain.done(), photo: photo.done() };
}

const tank = join([[new CylinderGeometry(0.75, 0.8, 1.5, 18), 0, 0.95, 0], [new CylinderGeometry(0.3, 0.7, 0.25, 18), 0, 1.82, 0], [new CylinderGeometry(0.9, 0.9, 0.2, 12), 0, 0.1, 0]]);
const tanks: Place[] = BUILDINGS.filter((b) => b.id % 4 && b.floors > 1 && b.id !== HOSTEL.id).map((b) => {
  const [x, z] = b.p[b.id % b.p.length];
  const k = Math.min(0.6, 2.2 / Math.hypot(b.mid.x - x, b.mid.z - z)); // just inside a corner
  return { x: x + (b.mid.x - x) * k, z: z + (b.mid.z - z) * k, y: roofOf(b) };
});

/* ---------- all of it ---------- */

const sky = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: { top: { value: new Color("#6fa8cf") }, low: { value: new Color(HAZE) } },
  vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .55, normalize(p).y)), 1.);\n#include <colorspace_fragment>\n}",
});

export function Campus({ onWalk }: { onWalk: (e: ThreeEvent<MouseEvent>) => void }) {
  const made = useMemo(() => ({ ground: hills(), dust: strips(1.3, 0.03, () => "#b89a72"), tar: world(strips(0, 0.12, (path) => (path ? "#c4a982" : "#8a8681"))), lawn: lawns(), stairs: stairs(), ...blocks() }), []);
  const bay = useMemo(facade, []);
  const speck = useMemo(() => {
    const t = grit();
    t.repeat.set(W / 7, D / 7);
    return t;
  }, []);
  const [skin, stones] = useMemo(() => [concrete(), gravel()], []);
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
      <mesh geometry={made.tar} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-8} /></mesh>
      <mesh geometry={made.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <mesh geometry={made.photo} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.9} side={DoubleSide} /></mesh>
      <Many geometry={tank} at={tanks}><meshStandardMaterial color="#23262a" roughness={0.5} /></Many>
      <Plants />
      <Avenue stones={stones} skin={skin} />
      <Parking stones={stones} skin={skin} />
      <Many geometry={bed} at={beds}><meshStandardMaterial color="#6f6358" roughness={1} /></Many>
      <Many geometry={hedge} at={beds}><meshStandardMaterial color="#a9b93a" roughness={1} flatShading /></Many>
      <Bank />
      <Mart />
      <FoodRow />
      <North stones={stones} />
      <South stones={stones} bay={bay} />
      <Cars />
      <Hostel bay={bay} />
      <Wicket />
      <MainGate />
      <Boards stones={stones} skin={skin} />
      <Signs />
    </>
  );
}

/** The name over each door, and for the college blocks the department above it. */
function Boards({ stones, skin }: { stones: CanvasTexture; skin: CanvasTexture }) {
  const made = useMemo(() => BUILDINGS.filter((b) => b.block).map((b) => {
    const k = b.block!;
    const maroon = k.style === "framed";
    const blue = k.board.startsWith("SMT");
    return { k, y: baseOf(b), r: doorway(b).r, name: k.style === "hall" ? undefined : nameBoard(k.board, maroon ? "#7c1f2c" : blue ? "#27468f" : undefined), side: k.style === "fins" && k.out < 3 ? nameBoard(k.board, undefined, true) : undefined, depts: k.code ? boards(k.code, k.depts!) : undefined };
  }), []);
  return made.map(({ k, y, r, name, side, depts }) => (
    <group key={k.door.x} position={[k.door.x, y, k.door.z]} rotation-y={r}>
      {/* the maroon one hangs on the wall next to the door */}
      {name && <mesh position={k.style === "framed" ? [8, 3.25, 0.66] : [0, 3.22, k.out + 0.06]}><planeGeometry args={k.style === "ledge" ? [9.6, 0.95] : k.style === "framed" ? [11, 1.2] : k.code === "C-1" ? [10.4, 0.95] : [7.6, 0.95]} /><meshStandardMaterial map={name} roughness={0.7} /></mesh>}
      {side && [-1, 1].map((s) => <mesh key={s} position={[s * (k.code === "C-1" ? 5.46 : 4.06), 3.22, k.out / 2]} rotation-y={(s * Math.PI) / 2}><planeGeometry args={[k.out - 0.1, 0.95]} /><meshStandardMaterial map={side} roughness={0.7} /></mesh>)}
      {depts && <mesh position={[k.aside ?? 0, k.out > 3 ? 4.12 : 4.28, k.out > 3 ? k.out : 0.06]}><planeGeometry args={[1 + 3.6 * k.depts!.length, 0.8]} /><meshStandardMaterial map={depts} roughness={0.7} /></mesh>}
      {k.style === "ledge" && porch(k).map(([x, z, w]) => <mesh key={x} position={[x, 0.4, z]} castShadow receiveShadow><boxGeometry args={[w, 4.8, w]} /><meshStandardMaterial color="#efece4" roughness={0.9} /></mesh>)}
      {k.code === "C-3" && <Doors />}
      {k.photo && k.code !== "C-3" && <Gate block={k} />}
      {k.marathi && <Marathi text={k.marathi} />}
      {k.style === "hall" && <Stage doorPos={k.door} r={r} base={y} stones={stones} skin={skin} />}
    </group>
  ));
}

const posts = join([-3.7, -1.5, 1.5, 3.7].map((x): Part => [new BoxGeometry(0.34, 2.75, 0.3), x, 1.37, 0.17]));
const panes = join([[-2.6, 1.86], [2.6, 1.86], [-0.68, 1.26], [0.68, 1.26]].map(([x, w]): Part => [new BoxGeometry(w, 2.5, 0.06), x, 1.3, 0.09]));
const rims = join([[-2.6, 1.9], [2.6, 1.9], [-0.68, 1.3], [0.68, 1.3]].flatMap(([x, w]): Part[] => [0.06, 2.6].map((y): Part => [new BoxGeometry(w, 0.1, 0.12), x, y, 0.1]).concat([-1, 1].map((s): Part => [new BoxGeometry(0.07, 2.6, 0.12), x + (s * w) / 2, 1.3, 0.1]))));
const papers = join([[-0.42, 0.12, 0.3], [-0.12, 0.08, 0.24], [0.16, 0.14, 0.26], [0.45, 0.02, 0.3], [-0.3, -0.24, 0.26], [0.1, -0.22, 0.3]].map(([x, y, w]): Part => [new PlaneGeometry(w, w * 1.3), x, y, 0]));
const pot = join([[new CylinderGeometry(0.2, 0.14, 0.32, 14), 0, 0.16, 0]]);
const shrub = join(Array.from({ length: 9 }, (_, i): Part => [new IcosahedronGeometry(0.15, 0), Math.sin(i * 2.4) * 0.2, 0.44 + (i % 4) * 0.13, Math.cos(i * 2.4) * 0.2]));
/** Glass doors between wooden posts, a notice board and two plants. */
function Doors() {
  return (
    <>
      <mesh geometry={posts} castShadow receiveShadow><meshStandardMaterial color="#8a5a34" roughness={0.6} /></mesh>
      <mesh geometry={panes}><meshStandardMaterial color="#1c2628" roughness={0.12} metalness={0.3} /></mesh>
      <mesh geometry={rims}><meshStandardMaterial color="#d8d2c2" roughness={0.5} /></mesh>
      <mesh position={[0, 0.03, 1.1]} receiveShadow><boxGeometry args={[8, 0.1, 2.2]} /><meshStandardMaterial color="#8f8c86" roughness={0.9} /></mesh>
      <group position={[3, 1.55, 0.62]} rotation-y={-0.12}>
        <mesh castShadow><boxGeometry args={[1.5, 0.95, 0.06]} /><meshStandardMaterial color="#1d1c1b" roughness={0.8} /></mesh>
        <mesh geometry={papers} position-z={0.036}><meshStandardMaterial color="#e9dfe2" roughness={0.9} /></mesh>
        {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, -0.75, 0]} castShadow><boxGeometry args={[0.05, 1.5, 0.05]} /><meshStandardMaterial color="#1d1c1b" /></mesh>)}
      </group>
      {[-1.5, 1.9].map((x) => (
        <group key={x} position={[x, 0.08, 0.62]}>
          <mesh geometry={pot} castShadow><meshStandardMaterial color="#8f4a30" roughness={0.9} /></mesh>
          <mesh geometry={shrub} castShadow><meshStandardMaterial color="#3f6b35" roughness={0.9} flatShading /></mesh>
        </group>
      ))}
    </>
  );
}

const gable = (() => {
  const shape = new Shape();
  shape.moveTo(-9.8, 0);
  shape.lineTo(9.8, 0);
  shape.lineTo(9.8, 0.95);
  for (let i = 1; i <= 24; i++) {
    const x = 9.8 - (19.6 * i) / 24;
    shape.lineTo(x, 0.95 + 1.0 * (1 - (x / 9.8) ** 2));
  }
  shape.closePath();
  const g = new ExtrudeGeometry(shape, { depth: 2.05, bevelEnabled: false });
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 9.8) / 19.6, pos.getY(i) / 1.95);
  return g;
})();
/** Conforms a local rectangle over the terrain around the Cultural Center. */
function localGround(doorPos: Spot, r: number, base: number, x0: number, x1: number, z0: number, z1: number, lift: number, step = 1.2, tint = "#fff", uvScale = 5) {
  const pile = new Pile();
  const c = new Color(tint);
  const [sn, cs] = [Math.sin(r), Math.cos(r)];
  const pt = (lx: number, lz: number) => {
    const [wx, wz] = [doorPos.x + lx * cs + lz * sn, doorPos.z - lx * sn + lz * cs];
    return [lx, height(wx, wz) - base + lift, lz];
  };
  const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / step)), Math.max(1, Math.round((z1 - z0) / step))];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, d, e] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    pile.quad(pt(a, e), pt(b, e), pt(b, d), pt(a, d), c, [a / uvScale, d / uvScale, b / uvScale, e / uvScale]);
  }
  return pile.done();
}
const pine = join([
  [new CylinderGeometry(0.16, 0.34, 15.5, 8), 0, 7.6, 0],
  ...Array.from({ length: 9 }, (_, i): Part => [new ConeGeometry(2.7 - i * 0.24, 2.2 - i * 0.08, 9), 0, 4.2 + i * 1.45, 0]),
]);
/** The front of the Cultural Center and its open amphitheatre plaza, built after street photos. */
function Stage({ doorPos, r, base, stones, skin }: { doorPos: Spot; r: number; base: number; stones: CanvasTexture; skin: CanvasTexture }) {
  const [sn, cs] = [Math.sin(r), Math.cos(r)];
  const relY = (lx: number, lz: number) => land(doorPos.x + lx * cs + lz * sn, doorPos.z - lx * sn + lz * cs) - base;
  const { sign, fascia, door, slabs, stone, plaza, apron, rightHedge, backHedge, backBox, kerbSlope } = useMemo(() => {
    const st = masonry();
    st.repeat.set(3.4, 0.8);
    const sl = plazaSlabs();
    const box = new Pile();
    const [w, d, y0, y1] = [13.2, 9.2, 7.45, 11.6];
    const [cx, cz] = [1, -7.5];
    const [x0, x1, z0, z1] = [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2];
    const white = new Color("#e7e5de");
    const face = (a: number[], b: number[], cc: number[], dd: number[], uv: number[]) => box.quad(a, b, cc, dd, white, uv);
    // lower weathered wall + stained parapet band
    face([x0, y0, z1], [x1, y0, z1], [x1, y1 - 0.85, z1], [x0, y1 - 0.85, z1], [0, SKIN.wall[0], 1.6, SKIN.wall[1]]);
    face([x0, y1 - 0.85, z1], [x1, y1 - 0.85, z1], [x1, y1, z1], [x0, y1, z1], [0, SKIN.edge[0], 1.6, SKIN.edge[1]]);
    face([x1, y0, z1], [x1, y0, z0], [x1, y1 - 0.85, z0], [x1, y1 - 0.85, z1], [0, SKIN.wall[0], 1.1, SKIN.wall[1]]);
    face([x1, y1 - 0.85, z1], [x1, y1 - 0.85, z0], [x1, y1, z0], [x1, y1, z1], [0, SKIN.edge[0], 1.1, SKIN.edge[1]]);
    face([x0, y0, z0], [x0, y0, z1], [x0, y1 - 0.85, z1], [x0, y1 - 0.85, z0], [0, SKIN.wall[0], 1.1, SKIN.wall[1]]);
    face([x0, y1 - 0.85, z0], [x0, y1 - 0.85, z1], [x0, y1, z1], [x0, y1, z0], [0, SKIN.edge[0], 1.1, SKIN.edge[1]]);
    face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, SKIN.wall[0], 1.6, SKIN.wall[1]]);
    face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, SKIN.plain[0], 1, SKIN.plain[1]]);
    // right-side upper cantilever overhang seen behind the fascia
    const [ox0, ox1, oy0, oy1] = [x1 - 0.1, x1 + 1.1, y0 + 2.1, y1 - 0.05];
    face([ox0, oy0, z1], [ox1, oy0, z1], [ox1, oy1, z1], [ox0, oy1, z1], [0, SKIN.edge[0], 0.3, SKIN.edge[1]]);
    face([ox1, oy0, z1], [ox1, oy0, z0 + 1.2], [ox1, oy1, z0 + 1.2], [ox1, oy1, z1], [0, SKIN.edge[0], 1, SKIN.edge[1]]);
    face([ox0, oy1, z1], [ox1, oy1, z1], [ox1, oy1, z0 + 1.2], [ox0, oy1, z0 + 1.2], [0, SKIN.plain[0], 0.5, SKIN.plain[1]]);
    face([ox1, oy0, z1], [ox0, oy0, z1], [ox0, oy0, z0 + 1.2], [ox1, oy0, z0 + 1.2], [0, SKIN.plain[0], 0.5, SKIN.plain[1]]);
    const yStart = relY(10.2, 12.6);
    const yEnd = relY(10.2, 17.2);
    const rh: Place[] = Array.from({ length: 6 }, (_, i) => {
      const lz = 12.9 + i * 0.8;
      return { x: 10.2, z: lz, y: relY(10.2, lz) + 0.36, r: i * 1.4, s: [0.9, 1.05, 0.9] as [number, number, number], color: ["#a8ba3b", "#b6c444", "#92a935"][i % 3] };
    });
    const bh: Place[] = Array.from({ length: 7 }, (_, i) => {
      const lx = 11.4 + i * 1;
      return { x: lx, z: -0.65, y: relY(lx, -0.65) + 0.65, r: i * 2.1, s: [1.35, 1.7 + (i % 2) * 0.35, 1.25] as [number, number, number], color: ["#4a7335", "#5a823f", "#3f652e"][i % 3] };
    });
    return {
      sign: stageSign(),
      fascia: stageFascia(),
      door: stageDoor(),
      slabs: sl,
      stone: st,
      plaza: localGround(doorPos, r, base, -9.8, 9.8, 8.2, 18.0, 0.08, 1.2, "#d8cfbc", 5.2),
      apron: localGround(doorPos, r, base, -10.5, 11.2, 0.5, 8.3, 0.07, 1.5, "#74716d", 5),
      rightHedge: rh,
      backHedge: bh,
      backBox: box.done(),
      kerbSlope: -Math.atan2(yEnd - yStart, 4.6),
    };
  }, [doorPos, r, base]);
  return (
    <>
      {/* Main grey front building shell with recessed shutter bay */}
      <mesh position={[0, -0.35, 0.35]} castShadow receiveShadow><boxGeometry args={[18.4, 2.4, 1.1]} /><meshStandardMaterial color="#8f9397" roughness={0.92} /></mesh>
      <mesh position={[0, 4.2, 0.12]} castShadow receiveShadow><boxGeometry args={[18.4, 6.7, 1.0]} /><meshStandardMaterial color="#a6abb0" roughness={0.78} /></mesh>
      <mesh position={[-8.25, 3.3, 0.76]} castShadow receiveShadow><boxGeometry args={[1.9, 4.9, 0.34]} /><meshStandardMaterial color="#b1b6bb" roughness={0.7} /></mesh>
      <mesh position={[8.25, 3.3, 0.76]} castShadow receiveShadow><boxGeometry args={[1.9, 4.9, 0.34]} /><meshStandardMaterial color="#b1b6bb" roughness={0.7} /></mesh>
      <mesh position={[0, 6.64, 0.76]} castShadow receiveShadow><boxGeometry args={[18.4, 1.78, 0.34]} /><meshStandardMaterial color="#b1b6bb" roughness={0.7} /></mesh>
      {/* Signage painted directly on the grey spandrel band */}
      <mesh position={[0, 6.64, 0.94]}><planeGeometry args={[18.4, 1.78]} /><meshStandardMaterial map={sign} roughness={0.62} /></mesh>
      {/* Recessed folding shutter grid inside a dark steel frame */}
      <mesh position={[0, 3.28, 0.64]}><planeGeometry args={[14.4, 4.82]} /><meshStandardMaterial map={door} roughness={0.58} metalness={0.08} /></mesh>
      <mesh position={[0, 5.74, 0.78]} castShadow><boxGeometry args={[14.7, 0.16, 0.32]} /><meshStandardMaterial color="#24282c" roughness={0.5} /></mesh>
      <mesh position={[0, 0.85, 0.78]} castShadow><boxGeometry args={[14.7, 0.1, 0.32]} /><meshStandardMaterial color="#24282c" roughness={0.5} /></mesh>
      {[-7.28, 7.28].map((x) => <mesh key={x} position={[x, 3.28, 0.78]} castShadow><boxGeometry args={[0.16, 4.95, 0.32]} /><meshStandardMaterial color="#24282c" roughness={0.5} /></mesh>)}
      {/* Arched cantilevered aluminum fascia */}
      <mesh geometry={gable} position={[0, 7.5, -0.3]} castShadow receiveShadow><meshStandardMaterial map={fascia} roughness={0.45} metalness={0.18} /></mesh>
      {/* Small electrical box and wall lamp on the right pier */}
      <mesh position={[8.15, 1.65, 0.98]} castShadow><boxGeometry args={[0.58, 0.72, 0.2]} /><meshStandardMaterial color="#595e63" roughness={0.6} /></mesh>
      <mesh position={[8.42, 3.1, 0.96]}><cylinderGeometry args={[0.025, 0.025, 2.3, 6]} /><meshStandardMaterial color="#6d7277" roughness={0.6} /></mesh>
      <mesh position={[8.42, 4.45, 1.05]} castShadow><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#ebe9e2" roughness={0.4} /></mesh>
      <mesh position={[-8.35, 3.4, 0.96]}><cylinderGeometry args={[0.025, 0.025, 4.9, 6]} /><meshStandardMaterial color="#6d7277" roughness={0.6} /></mesh>
      {/* Left and right concrete entry steps aligned with columns 2 and 9 */}
      {[-5.04, 5.04].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0, i * 0.22 - 0.14, 1.98 - i * 0.3]} castShadow receiveShadow>
              <boxGeometry args={[1.48, 0.56, 0.36 + (i === 3 ? 0.26 : 0)]} />
              <meshStandardMaterial color={i % 2 ? "#c8c5bd" : "#bebbb2"} roughness={0.92} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Taller weathered concrete upper story behind the fascia */}
      <mesh geometry={backBox} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.92} side={DoubleSide} /></mesh>
      {[-3.9, -0.9, 2.1, 5.1].map((x) => (
        <group key={x} position={[x, 9.95, -2.86]}>
          <mesh><planeGeometry args={[1.15, 0.9]} /><meshStandardMaterial color="#2c3135" roughness={0.4} /></mesh>
          <mesh position-z={0.02}><boxGeometry args={[0.06, 0.92, 0.03]} /><meshStandardMaterial color="#ecebe5" roughness={0.6} /></mesh>
          <mesh position-z={0.02}><boxGeometry args={[1.16, 0.06, 0.03]} /><meshStandardMaterial color="#ecebe5" roughness={0.6} /></mesh>
        </group>
      ))}
      {/* Rooftop lightning arrester mast on the right upper corner */}
      <group position={[6.3, 11.6, -4.3]}>
        <mesh position-y={1.55} castShadow><cylinderGeometry args={[0.035, 0.055, 3.1, 6]} /><meshStandardMaterial color="#55595e" roughness={0.45} metalness={0.5} /></mesh>
        <mesh position-y={3.15}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#3c4044" roughness={0.35} metalness={0.6} /></mesh>
        {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.sin(a) * 0.25, 0.55, Math.cos(a) * 0.25]} rotation={[Math.cos(a) * 0.36, 0, -Math.sin(a) * 0.36]}><cylinderGeometry args={[0.02, 0.02, 1.25, 5]} /><meshStandardMaterial color="#55595e" roughness={0.5} /></mesh>)}
      </group>
      {/* White foundation plaque monument next to the front-right corner */}
      <group position={[10.2, relY(10.2, 0.55), 0.55]}>
        <mesh position-y={0.95} castShadow receiveShadow><boxGeometry args={[1.45, 2.2, 0.48]} /><meshStandardMaterial color="#e6e4de" roughness={0.9} /></mesh>
        <mesh position={[0, 1.15, 0.25]}><planeGeometry args={[0.88, 1.05]} /><meshStandardMaterial color="#2a2a2d" roughness={0.35} /></mesh>
      </group>
      {/* Rubble-stone retaining wall continuing right past the plaque monument */}
      <group position={[14.2, relY(14.2, 0.3), 0.3]}>
        <mesh position-y={0.45} castShadow receiveShadow><boxGeometry args={[6.4, 1.35, 0.45]} /><meshStandardMaterial map={stone} roughness={0.95} /></mesh>
        <mesh position-y={1.18} castShadow receiveShadow><boxGeometry args={[6.48, 0.12, 0.56]} /><meshStandardMaterial color="#cfcbc2" roughness={0.9} /></mesh>
      </group>
      <Hedge at={backHedge} />
      {/* Low kerb parapet with golden duranta hedge flanking the right edge of the stone plaza */}
      <mesh position={[10.2, relY(10.2, 14.9) + 0.04, 14.9]} rotation-x={kerbSlope} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.9, 4.7]} />
        <meshStandardMaterial color="#b4b0a7" roughness={0.95} />
      </mesh>
      <Hedge at={rightHedge} />
      {/* Tall columnar conifer standing beside the left corner */}
      <mesh geometry={pine} position={[-11.6, relY(-11.6, -4), -4]} castShadow receiveShadow><meshStandardMaterial color="#2f4f2b" roughness={0.95} flatShading /></mesh>
      {/* Asphalt apron right in front of the Cultural Center and stone-slab amphitheatre plaza */}
      <mesh geometry={apron} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.96} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <mesh geometry={plaza} receiveShadow><meshStandardMaterial vertexColors map={slabs} roughness={0.95} polygonOffset polygonOffsetUnits={-7} /></mesh>
      {/* Black-and-yellow striped speed bump crossing the curving road NE of the plaza */}
      <group position={[12.8, relY(12.8, 9.5) + 0.14, 9.5]} rotation-y={-0.73}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, 0, (i - 4.5) * 0.48]} receiveShadow>
            <boxGeometry args={[0.58, 0.08, 0.46]} />
            <meshStandardMaterial color={i % 2 ? "#d5b23c" : "#2b2c2e"} roughness={0.8} />
          </mesh>
        ))}
      </group>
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

/** Names over the places people know, but only while you can really see the place. */
function Signs() {
  useGame();
  const me = game.me;
  const named = useMemo(() => plan().landmarks.map((l): Named & { name: string } => {
    const b = BUILDINGS.find((x) => x.mid === l.at);
    // on the wall that faces the road, about where a real board would hang
    const at = b ? edgeNear(b, l) : l.at;
    return { name: l.name, b, x: at.x, z: at.z, y: b?.block ? roofOf(b) + 1.6 : height(at.x, at.z) + (l.at === GATE ? 7.6 : 5.6) };
  }), []);
  return me && named.map((p, i) => <Sign key={p.name} place={p} turn={i} me={me} />);
}
const NEAR = 110;
function Sign({ place, turn, me }: { place: Named & { name: string }; turn: number; me: Guest }) {
  const el = useRef<HTMLSpanElement>(null);
  const frames = useRef(turn);
  useFrame(({ camera }) => {
    if (frames.current++ % 16 || !el.current) return; // a few times a second is enough, and never all signs at once
    const on = Math.hypot(place.x - me.at.x, place.z - me.at.z) < NEAR && sees(camera.position, place);
    el.current.style.opacity = on ? "1" : "0";
  });
  return <Html center position={[place.x, place.y, place.z]} zIndexRange={[10, 0]} pointerEvents="none"><span ref={el} className="sign" style={{ opacity: 0 }}>{place.name}</span></Html>;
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
