import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { CRICKET, FIELDS, GROUND, height, inBounds, land, ROADS, STEPS, worked } from "../../shared/campus/index.ts";
import { Pile } from "../parts/mesh.tsx";

/** The ground: hills, roads, lawns and plain steps. */

export const W = (GROUND.nx - 1) * GROUND.step;
export const D = (GROUND.nz - 1) * GROUND.step;
const wave = (x: number, z: number) => Math.sin(x * 0.031 + Math.sin(z * 0.023) * 2) * 0.5 + Math.sin(z * 0.047 + Math.sin(x * 0.039) * 1.7) * 0.5;

const COARSE = 6;
/** The ground in squares of 6 metres, and of 1.5 where a road or a shelf is cut into it. */
export function hills() {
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

/** Strips laid over the hills, `wider` than the road itself. */
export function strips(wider: number, lift: number, color: (path: boolean) => string) {
  const pile = new Pile();
  // the road in front of Kashibai Navale, at the coloured steps, along Architecture and Pharmacy, at the stairs of Post Graduate Studies, at D2 and at the way to STES Racing passes under the steps, not over them
  const on = (x: number, z: number) => [x, ((z > 78 && z < 95) || (x > 160 && x < 163 && Math.abs(z + 247) < 4) || (x > 204 && x < 212 && z > -254 && z < -210) || (x > 118 && x < 146 && z > -118 && z < -22) || (x > 169 && x < 185 && z > -313 && z < -307) || (x > 150 && x < 163 && z > 40 && z < 58) ? land : height)(x, z) + lift, z];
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

export function lawns() {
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
export function stairs() {
  const pile = new Pile();
  const [pale, tread, riser, wall, iron] = ["#aaa59b", "#8d8a84", "#66615a", "#7a6f63", "#25272a"].map((c) => new Color(c));
  for (const f of STEPS) {
    if (f.own) continue;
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
  }
  return pile.done();
}
