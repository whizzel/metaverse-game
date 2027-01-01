import { BODY, type Spot } from "../plan.ts";
import { nx, nz, S, x0, z0 } from "./ground.ts";
import { inBounds, inside, nearest } from "./map.ts";
import { around } from "./obstacles.ts";
import { TRUNK } from "./trees.ts";

/** Where you can stand, and the way from one spot to another. */

export function free(x: number, z: number, r = BODY) {
  if (!inBounds(x, z)) return false;
  const c = around(x, z);
  return !c || (!c.t.some((t) => Math.hypot(t.x - x, t.z - z) < TRUNK + r) && !c.b.some((b) => inside(b.p, x, z) || nearest(b.p, x, z).d < r));
}

export function clear(a: Spot, b: Spot, r = BODY) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15);
  for (let i = 1; i <= n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false;
  return true;
}

export function step(from: Spot, dx: number, dz: number): Spot {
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

/** The open square closest to a spot you can't stand on, like the inside of a building. */
function beside(to: Spot): Spot {
  let best = { ...to, d: Infinity };
  for (let ring = 1; ring < 60 && ring - 1 < best.d; ring++)
    for (let i = -ring; i <= ring; i++)
      for (const [dx, dz] of [[i, -ring], [i, ring], [-ring, i], [ring, i]]) {
        const [cx, cz] = [Math.floor(to.x + dx - x0), Math.floor(to.z + dz - z0)];
        if (cx < 0 || cz < 0 || cx >= COLS || cz >= ROWS || !open(cz * COLS + cx)) continue;
        const s = at(cz * COLS + cx);
        const d = Math.hypot(s.x - to.x, s.z - to.z);
        if (d < best.d) best = { ...s, d };
      }
  return { x: best.x, z: best.z };
}

export function route(from: Spot, to: Spot): Spot[] {
  // Without this a click on a building searches half the campus for a way in.
  if (!free(to.x, to.z)) to = beside(to);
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
