import { type Building, buildingAt, height, roofOf, TREES } from "../../shared/campus/index.ts";

/** Can you see a place from here, or is there a building, a hill or a tree in between? */

type Point = { x: number; y: number; z: number };
export type Place = Point & { b?: Building };

/** The leaves of the big trees as an egg: how high its middle is, how wide and how tall. Palms hide nothing. */
const CROWNS = [[9.2, 4.4, 2.6], [10, 2.3, 3.6], [8.2, 3.5, 3.6]];

function solid(a: Point, to: Point, own?: Building) {
  const n = Math.ceil(Math.hypot(to.x - a.x, to.z - a.z) / 1.5);
  for (let i = 1; i < n; i++) {
    const [x, y, z] = [a.x + ((to.x - a.x) * i) / n, a.y + ((to.y - a.y) * i) / n, a.z + ((to.z - a.z) * i) / n];
    if (y < height(x, z)) return true;
    const b = buildingAt(x, z);
    if (b && b !== own && b.id && y < roofOf(b)) return true;
  }
  return false;
}
function leaves(a: Point, to: Point) {
  const [dx, dy, dz] = [to.x - a.x, to.y - a.y, to.z - a.z];
  return TREES.some(({ x, z, s, kind }) => {
    if (kind > 2) return false;
    const flat = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1);
    if (flat <= 0 || flat >= 1) return false;
    const [up, wide, tall] = CROWNS[kind];
    const off = Math.hypot(a.x + dx * flat - x, a.z + dz * flat - z) / (wide * s);
    return off < 1 && off * off + ((a.y + dy * flat - height(x, z) - up * s) / (tall * s)) ** 2 < 1;
  });
}

/** The name itself must be in the open, and at least one part of the place too. */
export function sees(from: Point, place: Place) {
  const { b } = place;
  if (solid(from, place, b)) return false;
  const ground = height(place.x, place.z);
  const parts = b
    ? [[place.x, place.z], ...b.p].flatMap(([x, z]) => [2.5, roofOf(b) - height(x, z) - 1.5].map((up) => ({ x, y: height(x, z) + up, z })))
    : [1.5, 3].map((up) => ({ x: place.x, y: ground + up, z: place.z }));
  return parts.some((p) => !leaves(from, p) && !solid(from, p, b));
}
