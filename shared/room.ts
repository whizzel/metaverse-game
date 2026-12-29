/** The café floor plan. The browser and the server both use it, so they agree on every wall and chair. Metres. */

export type Spot = { x: number; z: number };
export type Pose = Spot & { /** facing, 0 looks at +z */ r: number };

export const HALF = { x: 12, z: 5 }; // the room runs from -12 to 12 and from -5 to 5
export const SPEED = 3.2;
export const BODY = 0.25; // radius of a person
export const HEAR = 4; // how far a voice carries
export const SEATS_MAX = 24;
export const DOOR: Pose = { x: -10.4, z: 0.6, r: Math.PI / 2 };

export const TABLES: Spot[] = [-7.4, -3, 1.4, 5.8].flatMap((x) => [{ x, z: -2.8 }, { x, z: 2.7 }]);
export const TABLE_R = 0.52;
const CHAIR_R = 0.2;

/** Three chairs to a table. `out` is where you end up when you stand. */
export const SEATS: (Pose & { out: Spot })[] = TABLES.flatMap((t, i) =>
  [0, 1, 2].map((n) => {
    const a = (n * Math.PI * 2) / 3 + (i % 2 ? 0.5 : -0.4);
    const at = (d: number) => ({ x: t.x + Math.sin(a) * d, z: t.z + Math.cos(a) * d });
    return { ...at(0.86), r: a + Math.PI, out: at(1.42) };
  }),
);

export const COUNTER = { x: 9, z: -1.4, w: 0.8, d: 7.2 };
export const SHELVES = { x: 11.75, z: -0.6, w: 0.5, d: 7 };
export const RADIO = { x: -11.65, z: 3.3, w: 0.6, d: 1.3 };
export const PLANTS: Spot[] = [{ x: -11.4, z: -4.4 }, { x: 11.3, z: 4.3 }, { x: 7.9, z: -4.4 }];
export const COATS: Spot = { x: -11.4, z: -2 };

type Box = { x: number; z: number; w: number; d: number };
const BOXES: Box[] = [COUNTER, SHELVES, RADIO];
const ROUND: (Spot & { r: number })[] = [
  ...TABLES.map((t) => ({ ...t, r: TABLE_R })),
  ...SEATS.map(({ x, z }) => ({ x, z, r: CHAIR_R })),
  ...PLANTS.map((p) => ({ ...p, r: 0.3 })),
  { ...COATS, r: 0.22 },
];

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Is there room for a body of radius `r` here? */
export function free(x: number, z: number, r = BODY) {
  if (Math.abs(x) > HALF.x - r || Math.abs(z) > HALF.z - r) return false;
  if (ROUND.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r)) return false;
  return !BOXES.some((b) => Math.hypot(x - clamp(x, b.x - b.w / 2, b.x + b.w / 2), z - clamp(z, b.z - b.d / 2, b.z + b.d / 2)) < r);
}

/** Can a body go straight from a to b? */
export function clear(a: Spot, b: Spot, r = BODY) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
  for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false;
  return true;
}

/** Walks from a spot by dx, dz and slides along whatever is in the way. */
export function step(from: Spot, dx: number, dz: number): Spot {
  let x = from.x + dx;
  let z = from.z + dz;
  for (let pass = 0; pass < 3; pass++) {
    for (const o of ROUND) {
      const d = Math.hypot(x - o.x, z - o.z);
      const min = o.r + BODY + 1e-4;
      if (d < min && d > 0) {
        x = o.x + ((x - o.x) / d) * min;
        z = o.z + ((z - o.z) / d) * min;
      }
    }
    for (const b of BOXES) {
      const px = x - clamp(x, b.x - b.w / 2, b.x + b.w / 2);
      const pz = z - clamp(z, b.z - b.d / 2, b.z + b.d / 2);
      const d = Math.hypot(px, pz);
      const min = BODY + 1e-4;
      if (d < min && d > 0) {
        x += (px / d) * (min - d);
        z += (pz / d) * (min - d);
      }
    }
    x = clamp(x, -HALF.x + BODY, HALF.x - BODY);
    z = clamp(z, -HALF.z + BODY, HALF.z - BODY);
  }
  return free(x, z, BODY - 0.001) ? { x, z } : { x: from.x, z: from.z };
}

const CELL = 0.2;
const COLS = Math.round((HALF.x * 2) / CELL);
const ROWS = Math.round((HALF.z * 2) / CELL);
const cellAt = (s: Spot) => clamp(Math.floor((s.z + HALF.z) / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor((s.x + HALF.x) / CELL), 0, COLS - 1);
const middle = (c: number): Spot => ({ x: ((c % COLS) + 0.5) * CELL - HALF.x, z: (Math.floor(c / COLS) + 0.5) * CELL - HALF.z });
const OPEN = Array.from({ length: COLS * ROWS }, (_, c) => free(middle(c).x, middle(c).z, BODY + 0.02));

/** The way from one spot to another around the furniture. If you can't stand on `to`, it ends as close as possible. */
export function route(from: Spot, to: Spot): Spot[] {
  if (free(to.x, to.z) && clear(from, to)) return [to];
  const start = cellAt(from);
  const came = new Map([[start, start]]);
  const queue = [start];
  const gap = (c: number) => Math.hypot(middle(c).x - to.x, middle(c).z - to.z);
  let best = start;
  for (const c of queue) {
    if (gap(c) < gap(best)) best = c;
    const col = c % COLS;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = c + dx + dz * COLS;
      if (col + dx < 0 || col + dx >= COLS || n < 0 || n >= OPEN.length || !OPEN[n] || came.has(n)) continue;
      came.set(n, c);
      queue.push(n);
    }
  }
  const cells: Spot[] = free(to.x, to.z) && gap(best) < CELL ? [to] : [];
  for (let c = best; c !== start; c = came.get(c)!) cells.unshift(middle(c));
  // Cut the corners: always head for the furthest point in a straight line.
  const path: Spot[] = [];
  for (let at = from, i = 0; i < cells.length; ) {
    let far = i;
    for (let j = cells.length - 1; j > i; j--) if (clear(at, cells[j])) { far = j; break; }
    path.push((at = cells[far]));
    i = far + 1;
  }
  return path;
}
