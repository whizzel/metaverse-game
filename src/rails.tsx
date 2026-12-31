import { BoxGeometry, Color, CylinderGeometry } from "three";
import type { Steps } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import type { Part } from "./furniture.tsx";

/** Pipes and steps that are used in several places. */

const FACE = [0.08, 0.08, 0.17, 0.17]; // the middle of one stone, for everything upright

/** Pipes on posts along a line of points: [x, y of the ground, z]. */
export function rail(line: number[][], ups = [0.32, 0.68, 1.04], gap = 1.7, thick = 0.028): Part[] {
  const parts: Part[] = [];
  const post = ([x, y, z]: number[]) => parts.push([new CylinderGeometry(thick, thick, ups.at(-1)! + 0.3, 7), x, y + ups.at(-1)! / 2 - 0.15, z]);
  line.slice(1).forEach(([bx, by, bz], i) => {
    const [ax, ay, az] = line[i];
    const flat = Math.hypot(bx - ax, bz - az);
    for (const up of ups) parts.push([new CylinderGeometry(thick, thick, Math.hypot(flat, by - ay) + thick, 7), (ax + bx) / 2, (ay + by) / 2 + up, (az + bz) / 2, Math.PI / 2 - Math.atan2(by - ay, flat), Math.atan2(bx - ax, bz - az)]);
    const n = Math.max(1, Math.round(flat / gap));
    for (let k = i ? 1 : 0; k <= n; k++) post([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, az + ((bz - az) * k) / n]);
  });
  return parts;
}

/** Steps as they are walked on, each level one slab. `x` is across, `up` along them. */
export function treads(pile: Pile, s: Steps, top: (step: number) => Color, riser: Color, deep = 1.2) {
  const [sin, cos, w] = [Math.sin(s.r), Math.cos(s.r), s.width / 2];
  const at = (side: number, d: number, y: number) => [s.x + sin * d + cos * side, y, s.z + cos * d - sin * side];
  for (let i = 0, j = 0; i < s.levels.length; i = j) {
    const y = s.levels[i];
    while (j < s.levels.length && Math.abs(s.levels[j] - y) < 0.004 && j - i < 12) j++;
    const [a, b] = [i * s.tread, j * s.tread];
    pile.quad(at(-w, b, y + 0.012), at(w, b, y + 0.012), at(w, a, y + 0.012), at(-w, a, y + 0.012), top(i), [-w / 2.4, b / 2.4, w / 2.4, a / 2.4]);
    const low = i ? s.levels[i - 1] : y - 0.5;
    if (y - low > 0.02) pile.quad(at(w, a, low - 0.03), at(-w, a, low - 0.03), at(-w, a, y + 0.012), at(w, a, y + 0.012), riser, FACE);
    for (const side of [-w, w]) pile.quad(at(side, a, y - deep), at(side, b, y - deep), at(side, b, y + 0.012), at(side, a, y + 0.012), riser, FACE);
  }
}
/** A flat bar. */
export const bar = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): Part => [new BoxGeometry(w, h, d), x, y, z, rx, ry, rz];
