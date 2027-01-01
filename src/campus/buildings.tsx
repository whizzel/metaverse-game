import { Color, CylinderGeometry, ShapeUtils, Vector2 } from "three";
import { BANK, baseOf, BLOCK_H, type Building, BUILDINGS, FLOOR_H, G1, G2, HOSTEL, RACING_SHEDS, roofOf } from "../../shared/campus/index.ts";
import { join, Pile, type Place } from "../parts/mesh.tsx";
import { SKIN } from "../parts/paint.ts";

/** The walls of every building: plain ones from the map, and the blocks there are photos of. */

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
  if (style === "hall" && uz < -0.9) return; // the open front of the stage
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
    const tones = f ? b.block!.colours?.map((c) => new Color(c)) : undefined;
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
      if (!tones) flat(from, to, y, head - 0.16, 0.02, INNER);
      for (let i = 0; i <= n; i++) {
        // every fifth fin is a thick one, like on the real thing
        const thick = i % 5 && i < n ? 0.065 : 0.15;
        const d = Math.min(to - thick, Math.max(from + thick, from + i * w));
        box(d - thick, d + thick, y, head - 0.16, deep - 0.03, C3.FIN);
        if (i < n && tones) {
          // Architecture: every box is painted inside, one colour after the other
          const c = tones[(i + f) % tones.length];
          const [l, r, top] = [d + thick + 0.008, from + (i + 1) * w - 0.075, head - 0.168];
          flat(l, r, y, top, 0.02, c);
          for (const s of [l, r]) plain.quad(at(s, 0, y), at(s, deep - 0.05, y), at(s, deep - 0.05, top), at(s, 0, top), c);
          plain.quad(at(l, 0, top), at(r, 0, top), at(r, deep - 0.05, top), at(l, deep - 0.05, top), c);
        }
        if (i < n) pane(d + thick + 0.14, d + w - 0.24, y + 0.04, head - 0.26, 0.05, (b.id + f * 5 + i * 3) % 7, f ? DIM : C3.WHITE);
      }
    }
  }
}

export function blocks() {
  const walls = new Pile();
  const plain = new Pile(); // roofs, ledges, plinths
  const photo = new Pile();
  for (const b of BUILDINGS) {
    if (b.id === HOSTEL.id || b === G1 || b === G2 || RACING_SHEDS.includes(b)) continue;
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

export const tank = join([[new CylinderGeometry(0.75, 0.8, 1.5, 18), 0, 0.95, 0], [new CylinderGeometry(0.3, 0.7, 0.25, 18), 0, 1.82, 0], [new CylinderGeometry(0.9, 0.9, 0.2, 12), 0, 0.1, 0]]);
export const tanks: Place[] = BUILDINGS.filter((b) => b.id % 4 && b.floors > 1 && b.id !== HOSTEL.id).map((b) => {
  const [x, z] = b.p[b.id % b.p.length];
  const k = Math.min(0.6, 2.2 / Math.hypot(b.mid.x - x, b.mid.z - z)); // just inside a corner
  return { x: x + (b.mid.x - x) * k, z: z + (b.mid.z - z) * k, y: roofOf(b) };
});
