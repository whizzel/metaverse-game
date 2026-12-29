import data from "./campus.json" with { type: "json" };
import { BODY, dice, type Landmark, type Plan, type Pose, type Spot } from "./plan.ts";

/** The campus: buildings, roads and hills from OpenStreetMap and height data (see scripts/build-campus.mjs). x is east, z is south. */

type P = [number, number];
export type Building = { id: number; p: P[]; area: number; floors: number; college: boolean; mid: Spot };
export const CREDIT = data.credit;
export const ROADS = data.roads as { w: number; p: P[]; path?: number }[];
export const FIELDS = data.fields as { id: number; p: P[] }[];
export const BORDER = data.border as P[];
export const GROUND = data.ground;
export const FLOOR_H = 3.3;
const EDGE = 30; // the mapped boundary is rough, so you can go this far past it

// Names as people say them. OpenStreetMap has most of these with typos.
const NAMES: [id: number, name: string][] = [
  [360291921, "SCOE Main Building"],
  [360291919, "SCOE C2"],
  [360291915, "Electronics & Telecom"],
  [360303602, "Mechanical"],
  [360303604, "Civil"],
  [360291726, "Dental College"],
  [359998115, "Kashibai Navale College of Engineering"],
];
// ponytail: the map only has a "Sinhgad Canteen Road", so the canteen is my guess at a building on it.
const CANTEEN = [-205, 178];

const middle = (p: P[]): Spot => ({ x: p.reduce((s, q) => s + q[0], 0) / p.length, z: p.reduce((s, q) => s + q[1], 0) / p.length });

export function inside(p: P[], x: number, z: number) {
  let is = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i];
    const [bx, bz] = p[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is;
  }
  return is;
}
/** The closest point on an outline (or a line, when it isn't closed). */
function nearest(p: P[], x: number, z: number, closed = true) {
  let best = { x: 0, z: 0, d: Infinity };
  for (let i = closed ? 0 : 1; i < p.length; i++) {
    const [ax, az] = p[(i || p.length) - 1];
    const [bx, bz] = p[i];
    const [ex, ez] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    const d = Math.hypot(x - ax - ex * t, z - az - ez * t);
    if (d < best.d) best = { x: ax + ex * t, z: az + ez * t, d };
  }
  return best;
}
export const edgeNear = (b: Building, s: Spot) => nearest(b.p, s.x, s.z);

export const inBounds = (x: number, z: number) => inside(BORDER, x, z) || nearest(BORDER, x, z).d < EDGE;

export const BUILDINGS: Building[] = data.buildings.map((b) => {
  const p = b.p as P[];
  const college = NAMES.some(([id]) => id === b.id);
  // Only a few buildings have their floors on the map. The rest is a guess from the size.
  return { id: b.id, p, area: b.area, college, mid: middle(p), floors: b.floors ?? (college ? 5 : b.area > 700 ? 4 : b.area > 220 ? 3 : 1 + (b.id % 3)) };
});

/* ---------- hills ---------- */

const { x0, z0, step: S, nx, nz, h } = GROUND;
const spline = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
export function height(x: number, z: number) {
  const fx = Math.max(0, Math.min(nx - 1.001, (x - x0) / S));
  const fz = Math.max(0, Math.min(nz - 1.001, (z - z0) / S));
  const [ix, iz] = [Math.floor(fx), Math.floor(fz)];
  const [wx, wz] = [spline(fx - ix), spline(fz - iz)];
  let y = 0;
  for (let j = 0; j < 4; j++) {
    const row = Math.max(0, Math.min(nz - 1, iz + j - 1)) * nx;
    for (let i = 0; i < 4; i++) y += wx[i] * wz[j] * h[row + Math.max(0, Math.min(nx - 1, ix + i - 1))];
  }
  return y;
}

/* ---------- what is where ---------- */

const CELL = 12;
const key = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
const grid = new Map<number, { b: Building[]; t: Spot[] }>();
const cell = (k: number) => grid.get(k) ?? (grid.set(k, { b: [], t: [] }), grid.get(k)!);
for (const b of BUILDINGS) {
  const [xs, zs] = [b.p.map((q) => q[0]), b.p.map((q) => q[1])];
  for (let x = Math.min(...xs) - CELL; x < Math.max(...xs) + CELL * 2; x += CELL) for (let z = Math.min(...zs) - CELL; z < Math.max(...zs) + CELL * 2; z += CELL) cell(key(x, z)).b.push(b);
}
const around = (x: number, z: number) => grid.get(key(x, z));
export const buildingAt = (x: number, z: number) => around(x, z)?.b.find((b) => inside(b.p, x, z));

const TRUNK = 0.28;
/** The map has no trees, so these are planted: along the roads, and loosely over open ground. */
export const TREES: (Spot & { s: number; kind: number })[] = (() => {
  const roll = dice(29);
  const out: (Spot & { s: number; kind: number })[] = [];
  const plant = (x: number, z: number, gap: number) => {
    if (!inBounds(x, z) || FIELDS.some((f) => inside(f.p, x, z) || nearest(f.p, x, z).d < 6)) return;
    if (around(x, z)?.b.some((b) => inside(b.p, x, z) || nearest(b.p, x, z).d < 3.4)) return;
    if (ROADS.some((r) => nearest(r.p, x, z, false).d < r.w / 2 + 1.6)) return;
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < gap)) return;
    out.push({ x, z, s: 0.8 + roll() * 0.6, kind: Math.floor(roll() * 3) });
  };
  for (const r of ROADS)
    for (let i = 1; i < r.p.length; i++) {
      const [[ax, az], [bx, bz]] = [r.p[i - 1], r.p[i]];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 6; d < len; d += 13)
        for (const side of [-1, 1]) {
          const off = side * (r.w / 2 + 2.4 + roll());
          plant(ax + ((bx - ax) * d) / len - ((bz - az) / len) * off, az + ((bz - az) * d) / len + ((bx - ax) / len) * off, 7);
        }
    }
  for (let i = 0; i < 2600; i++) plant(-250 + roll() * 590, -600 + roll() * 1070, 11);
  return out;
})();
for (const t of TREES) for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
  const c = cell(key(t.x + dx, t.z + dz));
  if (!c.t.includes(t)) c.t.push(t);
}

/* ---------- walking ---------- */

function free(x: number, z: number, r = BODY) {
  if (!inBounds(x, z)) return false;
  const c = around(x, z);
  return !c || (!c.t.some((t) => Math.hypot(t.x - x, t.z - z) < TRUNK + r) && !c.b.some((b) => inside(b.p, x, z) || nearest(b.p, x, z).d < r));
}

function clear(a: Spot, b: Spot, r = BODY) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15);
  for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false;
  return true;
}

function step(from: Spot, dx: number, dz: number): Spot {
  let x = from.x + dx;
  let z = from.z + dz;
  const min = BODY + 1e-3;
  for (let pass = 0; pass < 3; pass++) {
    const c = around(x, z);
    if (!c) break;
    for (const t of c.t) {
      const d = Math.hypot(x - t.x, z - t.z);
      if (d < TRUNK + min && d > 0) {
        x = t.x + ((x - t.x) / d) * (TRUNK + min);
        z = t.z + ((z - t.z) / d) * (TRUNK + min);
      }
    }
    for (const b of c.b) {
      const n = nearest(b.p, x, z);
      const within = inside(b.p, x, z);
      if ((!within && n.d >= min) || !n.d) continue;
      const s = (within ? -min : min) / n.d;
      x = n.x + (x - n.x) * s;
      z = n.z + (z - n.z) * s;
    }
  }
  return free(x, z, BODY - 0.001) ? { x, z } : { x: from.x, z: from.z };
}

// Finding a way: a search over squares of one metre. Squares are checked once, the first time someone comes near.
const COLS = (nx - 1) * S;
const ROWS = (nz - 1) * S;
const known = new Int8Array(COLS * ROWS);
const open = (c: number) => (known[c] ||= free((c % COLS) + x0 + 0.5, Math.floor(c / COLS) + z0 + 0.5, BODY + 0.15) ? 1 : -1) > 0;
const at = (c: number): Spot => ({ x: (c % COLS) + x0 + 0.5, z: Math.floor(c / COLS) + z0 + 0.5 });
const AROUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([dx, dz]) => ({ by: dx + dz * COLS, cost: Math.hypot(dx, dz), dx, dz }));

function route(from: Spot, to: Spot): Spot[] {
  if (free(to.x, to.z) && clear(from, to)) return [to];
  const first = Math.floor(from.z - z0) * COLS + Math.floor(from.x - x0);
  const gap = (c: number) => Math.hypot(at(c).x - to.x, at(c).z - to.z);
  const cost = new Map([[first, 0]]);
  const came = new Map<number, number>();
  const done = new Set<number>();
  // a small binary heap of [guess, square]
  const heap: [number, number][] = [[gap(first), first]];
  const push = (v: [number, number]) => {
    let i = heap.push(v) - 1;
    for (let up; i && heap[(up = (i - 1) >> 1)][0] > v[0]; i = up) [heap[i], heap[up]] = [heap[up], heap[i]];
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let k = i * 2 + 1;
        if (k >= heap.length) break;
        if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++;
        if (heap[k][0] >= heap[i][0]) break;
        [heap[i], heap[k]] = [heap[k], heap[i]];
        i = k;
      }
    }
    return top[1];
  };
  let best = first;
  while (heap.length && done.size < 90_000) {
    const c = pop();
    if (done.has(c)) continue;
    done.add(c);
    if (gap(c) < gap(best)) best = c;
    if (gap(c) < 0.8) break;
    for (const n of AROUND) {
      const next = c + n.by;
      if (next < 0 || next >= known.length || done.has(next) || !open(next) || (n.dx && n.dz && !(open(c + n.dx) && open(c + n.dz * COLS)))) continue;
      const g = cost.get(c)! + n.cost;
      if (g >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, g);
      came.set(next, c);
      push([g + gap(next), next]);
    }
  }
  const squares: Spot[] = free(to.x, to.z) && gap(best) < 1 ? [to] : [];
  for (let c = best; c !== first; c = came.get(c)!) squares.unshift(at(c));
  const path: Spot[] = [];
  for (let here = from, i = 0; i < squares.length; ) {
    let far = i;
    for (const jump of [48, 32, 20, 12, 7, 4, 2, 1]) {
      const j = Math.min(squares.length - 1, i + jump);
      if (clear(here, squares[j])) { far = j; break; }
    }
    path.push((here = squares[far]));
    i = far + 1;
  }
  return path;
}

/* ---------- places people know ---------- */

/** Stand on the nearest road and look down it, whichever way you can see furthest. */
function front(target: Spot): Pose {
  const near = ROADS.filter((r) => !r.path).map((r) => nearest(r.p, target.x, target.z, false)).sort((a, b) => a.d - b.d).find((n) => free(n.x, n.z, 1))!;
  let best = { r: 0, view: 0 };
  for (let i = 0; i < 24; i++) {
    const r = (i * Math.PI) / 12;
    const open = (from: number) => {
      let d = 0;
      while (d < 70 && !buildingAt(near.x + Math.sin(r) * (d + 2) * from, near.z + Math.cos(r) * (d + 2) * from)) d += 2;
      return d;
    };
    // Room behind you counts too: that is where the camera is. And the place itself should be in the picture.
    const toward = Math.cos(r - Math.atan2(target.x - near.x, target.z - near.z));
    const view = open(1) + Math.min(14, open(-1)) * 3 + toward * 22;
    if (view > best.view) best = { r, view };
  }
  return { x: near.x, z: near.z, r: best.r };
}
const landmark = (name: string, mid: Spot, door?: "cafe"): Landmark => ({ ...front(mid), name, at: mid, ...(door && { door }) });
const canteen = BUILDINGS.map((b) => ({ b, d: Math.hypot(b.mid.x - CANTEEN[0], b.mid.z - CANTEEN[1]) })).sort((a, b) => a.d - b.d)[0].b;
export const CRICKET = FIELDS.map((f) => ({ ...f, mid: middle(f.p) })).find((f) => f.id === 218834889)!;

const LANDMARKS: Landmark[] = [
  ...NAMES.map(([id, name]) => landmark(name, BUILDINGS.find((b) => b.id === id)!.mid)),
  { ...landmark("Cricket Ground", CRICKET.mid), x: CRICKET.mid.x, z: CRICKET.mid.z + 16, r: Math.PI },
  landmark("Canteen", canteen.mid, "cafe"),
];

export const campus: Plan = { start: LANDMARKS[0], seats: [], landmarks: LANDMARKS, room: 150, walk: 3.6, run: 8, sight: 90, height, free, clear, step, route };
