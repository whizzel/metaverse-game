import { dice, type Spot } from "../plan.ts";
import { AVENUE, CC, ccSpot, ENTRIES, HUT, OPEN_STAGE, PARKING, RED_BENCHES, STEPS } from "./ground.ts";
import { along, ARCH, ARROWS, BANK, BARRIERS, BEND, BIKE_SHEDS, type Building, BUILDINGS, C3_BACK, CANTEEN, CHITALE, COMPOUND, doorway, FIELDS, GANPATI, GARDEN, GATES, GIRLS, HALL, HOSTEL, inFrame, inside, IRON, IRON_END, lane, LEDGE_D, LINK, LODGE, middle, nearest, type P, PG, PIT_WALL, PLAZA, POOL, POOL_WALL, porch, RACING, RED, ROAD_WALL, ROADS, ROCKETRY, SHED, SHOP_D, SHOPS, SIOM_SIDE, SNACKS, SPRINGDALE_WALL, STAIR, SUNSET_WALL, SVCP, TEMPLE, TERRACE_WALL, TOWER, TUNNEL, wallAt } from "./map.ts";

/** What is solid, kept in squares so a step only looks at what is near. */

const CELL = 12;
export const key = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
const grid = new Map<number, { b: Building[]; t: Spot[] }>();
export const cell = (k: number) => grid.get(k) ?? (grid.set(k, { b: [], t: [] }), grid.get(k)!);
for (const b of BUILDINGS) {
  if (b.id === HOSTEL.id) continue; // its wings follow below, with a way in
  const [xs, zs] = [b.p.map((q) => q[0]), b.p.map((q) => q[1])];
  const { half, deep } = OPEN_STAGE;
  // the stage is open: a bite out of the front
  const solidly = b === CC ? { ...b, p: b.p.flatMap((q, i): P[] => i === 4 ? [[half, 0], [half, -deep], [-half, -deep], [-half, 0]].map(([x, z]): P => { const s = ccSpot(x, z); return [s.x, s.z]; }) : [q]) } : b;
  for (let x = Math.min(...xs) - CELL; x < Math.max(...xs) + CELL * 2; x += CELL) for (let z = Math.min(...zs) - CELL; z < Math.max(...zs) + CELL * 2; z += CELL) cell(key(x, z)).b.push(solidly);
}
export const around = (x: number, z: number) => grid.get(key(x, z));
export const buildingAt = (x: number, z: number) => around(x, z)?.b.find((b) => inside(b.p, x, z));
/** The main gate, across Sinhgad Institute Road. `r` looks into the campus. */
export const GATE = { x: 211, z: 287, r: Math.atan2(3, -18) };
/** Its solid parts: middle and size, measured from the gate. x is to the left as you walk in, z is further in. */
export const GATE_PARTS = {
  pillars: [[4.6, 0, 1.2, 1.2], [-4.6, 0, 1.2, 1.2]],
  leaves: [[4.1, 2.6, 0.12, 3.8], [-4.1, 2.6, 0.12, 3.8]],
  walls: [[7.7, 0, 5, 0.35]],
  cabin: [[-7, 0.6, 2.6, 2.6]],
};
function solid(from: Spot, r: number, parts: number[][], low = false, of?: Building) {
  const [s, c] = [Math.sin(r), Math.cos(r)];
  for (const [x, z, w, d] of parts) {
    const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]): P => {
      const [lx, lz] = [x + (i * w) / 2, z + (j * d) / 2];
      return [from.x + lx * c + lz * s, from.z - lx * s + lz * c];
    });
    const [mid, reach] = [middle(p), Math.hypot(w, d) / 2 + CELL];
    const b: Building = { id: of?.id ?? 0, p, area: 0, floors: of?.floors ?? 1, college: false, mid, low };
    for (let i = Math.floor((mid.x - reach) / CELL); i <= (mid.x + reach) / CELL; i++) for (let j = Math.floor((mid.z - reach) / CELL); j <= (mid.z + reach) / CELL; j++) cell(i * 4096 + j).b.push(b);
  }
}
solid(GATE, GATE.r, Object.values(GATE_PARTS).flat());
for (const f of STEPS) if (f.walls) {
  const long = f.tread * f.levels.length;
  solid(f, f.r, [-1, 1].flatMap((s) => [[s * (f.width / 2 + 0.17), long / 2, 0.34, long]]));
}
for (const b of BUILDINGS) if (b.block) solid(b.block.door, doorway(b).r, porch(b.block));
/** Cultural Center surroundings, measured from its door (x right facing the front, z out toward the plaza). */
// ponytail: placed by eye from street photos and the road curve; not surveyed
export const CC_PARTS = [
  [10.2, 0.55, 1.5, 0.55],   // foundation plaque monument
  [14.2, 0.3, 6.4, 0.55],    // rubble-stone retaining wall
  [0, 0.7, 7, 0.4],          // the edge of the stage between the stairs
  [-11.6, -4, 0.7, 0.7],     // conifer beside the left corner
];
{
  const cc = BUILDINGS.find((b) => b.id === 360291921)!;
  solid(cc.block!.door, doorway(cc).r, CC_PARTS, true);
}
/** The gate of the girls hostels, the wall at the back of their yard, the planter, and the canteen. On the road side of the lane frame. */
export const LANE_PARTS = {
  gate: [[GIRLS.gate.x, (66 + GIRLS.gate.z0) / 2, 0.2, GIRLS.gate.z0 - 66], [GIRLS.gate.x, (GIRLS.gate.z1 + 74.6) / 2, 0.2, 74.6 - GIRLS.gate.z1]],
  back: [[23.2, 70, 0.3, 8]],
  planter: [[8.4, 66.9, 3.4, 1.4]],
};
{
  const { x, z, r } = lane(0, 0);
  solid({ x, z }, r, Object.values(LANE_PARTS).flat(), true);
  solid({ x, z }, r, [[(SVCP.x0 + SVCP.x1) / 2, (SVCP.z0 + SVCP.z1) / 2, SVCP.x1 - SVCP.x0, SVCP.z1 - SVCP.z0], [4.6, 1, 0.6, 0.6]]);
}
/** The low walls beside the way to STES Racing, open at the landing, and the two side walls at the steps of D2. */
export const RACING_WALLS = [[0.6, 22.6], [29.4, 46]];
for (const [a, b] of RACING_WALLS) for (const s of [-1, 1]) {
  const m = along(RACING.line, (a + b) / 2, s * (RACING.half + 0.16));
  solid(m, m.r, [[0, 0, 0.32, b - a]], true);
}
{
  const d2 = BUILDINGS.find((b) => b.block?.code === "D-2")!;
  solid(d2.block!.door, doorway(d2).r, [-4.15, 4.15].map((x) => [x, 4.2, 0.3, 1.6]));
}
/** On the stone court: x, z, turn. Railings (from, to) stand along its edge above the road, and in front of the palms at the wall of C1. */
export const PLAZA_THINGS = {
  bench: { x: 177.4, z: -253.6, r: -0.35 }, board: { x: 187.6, z: -254.2, r: 0 }, lamp: { x: 189.6, z: -238.4, r: Math.PI },
  door: { x: 175.6, z: -257.2, w: 3, d: 1.4 }, bed: [179, -257.9, 186.7, -254.4],
  rails: [[179, -254.4, 186.7, -254.4], [186.7, -257.4, 186.7, -254.4], [179, -257.4, 179, -254.4]],
};
solid(PLAZA_THINGS.bench, PLAZA_THINGS.bench.r, [[0, 0, 1.6, 0.6]], true);
solid(PLAZA_THINGS.board, PLAZA_THINGS.board.r, [[0, 0, 1.5, 0.4]], true);
solid(PLAZA_THINGS.lamp, 0, [[0, 0, 0.2, 0.2]], true);
for (const [a, b, c, d] of PLAZA_THINGS.rails) solid({ x: (a + c) / 2, z: (b + d) / 2 }, 0, [[0, 0, c - a + 0.1, d - b + 0.1]], true);
{
  const { x, z, w, d } = PLAZA_THINGS.door;
  solid({ x, z }, 0, [[0, 0, w, d]]);
}
{
  // the same on the side of C2
  const t = PLAZA_THINGS;
  const over = (z: number) => 2 * PLAZA.z - z;
  solid({ x: t.door.x, z: over(t.door.z) }, 0, [[0, 0, t.door.w, t.door.d]]);
  for (const [a, b, c, d] of t.rails) solid({ x: (a + c) / 2, z: over((b + d) / 2) }, 0, [[0, 0, c - a + 0.1, d - b + 0.1]], true);
  solid({ x: t.board.x, z: over(t.board.z) }, 0, [[0, 0, 1.5, 0.4]], true);
}
/** Round beds with a railing where the coloured steps end: from the last step into the court, then along it to the side doors. */
export const PLAZA_BEDS = [-1, 1].map((s) => [...Array.from({ length: 7 }, (_, i): P => [170.2 + Math.sin((i * Math.PI) / 12) * 2.6, PLAZA.z + s * (5.1 - Math.cos((i * Math.PI) / 12) * 2.6)]), [172.8, PLAZA.z + s * 9.6] as P]);
for (const line of PLAZA_BEDS) for (const [i, b] of line.slice(1).entries()) {
  const f = wallAt(line[i], b);
  solid(f, f.r, [[f.long / 2, 0, f.long + 0.1, 0.3]], true);
}
/** Low walls and railings around what was built after the walk of 31 December. Pieces of a wall go from one point to the next. */
export const LOW_WALLS: P[][] = [
  // between the road and the yard at C3, and the garden, each with a way in
  [[153.9, -157.6], [156.4, -163.4]], [[157.4, -165.8], [159.2, -170]],
  [[164.6, -190.4], [163.4, -185.9]],
  // on both sides of the way to STES Racing, along the road
  [[205.4, -253.2], [205.1, -262]], [[205.7, -246.8], [206.3, -237.5]],
  // under the trees across from Post Graduate Studies
  [[151.6, 38], [148.2, 57]], [[156.6, 10], [152.2, 34.6]],
];
for (const line of LOW_WALLS) for (const w of line.slice(1).map((b, i) => ({ a: line[i], b }))) {
  const f = wallAt(w.a, w.b);
  solid(f, f.r, [[f.long / 2, 0, f.long, 0.3]], true);
}
{
  const { from, to, deep, side } = ARCH;
  solid(ARCH, ARCH.r, [[(from + to) / 2, deep + 0.15, to - from, 0.12], [to + 0.05, deep / 2, 0.12, deep]], true);
  solid(side, side.r, [[9.6, 1.4, 1.5, 2.8]]);
  // the tower: walls all around, but for the side where the way to the road begins
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const [sx, sz] = [Math.sin(a), Math.cos(a)];
    if (sx > 0.8 || sz > 0.75) continue;
    solid({ x: TOWER.x + sx * TOWER.r, z: TOWER.z + sz * TOWER.r }, a, [[0, 0, 1.06, 0.14]], true);
  }
  solid({ x: TOWER.back, z: -161.6 }, 0, [[0, 0, 0.3, 3.4]]);
  solid({ x: 173, z: TOWER.z - 1.5 }, 0, [[0, 0, 4.6, 0.12]], true);
  solid({ x: GARDEN.back, z: -187.6 }, 0, [[0, 0, 0.4, 7.2]]);
  solid({ x: 179.4, z: -191.2 }, 0, [[0, 0, 4.4, 0.1]], true);
  solid(GARDEN.bed, 0, [[0, 0, 4.6, 2.2], [0, 0, 2.2, 4.6]], true);
  solid(GARDEN.bed, Math.PI / 4, [[0, 0, 4.6, 2.2], [0, 0, 2.2, 4.6]], true);
  const { at, w, deep: thick, path } = ROCKETRY;
  solid(ROCKETRY, ROCKETRY.r, [[at, thick / 2, w, thick]]);
  solid(ROCKETRY, ROCKETRY.r, [-1.35, 1.35].map((x) => [at + x, thick + path / 2, 0.24, path]), true);
  solid(HALL, HALL.r, [HALL.wing / 2, HALL.long - HALL.wing / 2].map((x) => [x, HALL.out / 2, HALL.wing, HALL.out]));
  solid(PG, PG.r, [[PG.stairs - 1.6, PG.width + 0.1, 3.4, 0.08], [PG.stairs - PG.tread * (PG.count + 4) - 0.1, PG.width / 2, 0.1, PG.width]], true);
  // the red steps: benches, bins, the bushes behind them
  for (const b of RED_BENCHES) solid(b, 0, [[0, 0, 1.7, 0.6]], true);
  solid({ x: (RED.bins[0] + RED.bins[1]) / 2, z: RED.z + 1.4 }, 0, [[0, 0, 1.1, 0.5]], true);
  solid({ x: RED.x + 7.7, z: RED.z + 2.2 }, 0, [[0, 0, 12.6, 0.8]], true);
  solid(RED.entry, 0, [[0, 0, 0.6, 0.12]], true);
  // the gate of Architecture, the board with arrows, the block in front of the door of C3, the stair tower and shop
  solid(ARCH, ARCH.r, [[from - 1, deep + 0.15, 1.9, 0.1]], true);
  solid(ARROWS, ARROWS.r, [[0, 0, 2.2, 0.2]], true);
  solid(C3_BACK, C3_BACK.r, [[C3_BACK.at, 0.6, 3.4, 1.2]]);
  solid(SIOM_SIDE, SIOM_SIDE.r, [[SIOM_SIDE.at, 0.9, 3, 1.8]]);
  solid(BUILDINGS.find((b) => b.id === 360291726)!.block!.door, doorway(BUILDINGS.find((b) => b.id === 360291726)!).r, [[CHITALE.x, 0.6, CHITALE.w, 1.2]]);
  for (const g of GATES) solid(g, g.r, [-1, 1].flatMap((s) => [[s * 3.3, 0, 0.3, 0.3], [s * 3.3, 1.5, 0.12, 2.8]]));
}
/** The corner of C1 and D1: benches on red paving, a low white wall in front of D1, a gate that stands open, a board with arrows. */
export const CORNER = {
  benches: [-309.4, -307.1, -304.8].map((z) => ({ x: 195.3, z, r: Math.PI / 2 })),
  wall: [[204.3, -312.6], [203.9, -298.4]] as P[],
  posts: [{ x: 197, z: -302.4 }, { x: 203, z: -302.4 }],
  board: { x: 205.3, z: -313.2, r: -2.3 },
};
for (const b of CORNER.benches) solid(b, b.r, [[0, 0, 1.7, 0.6]], true);
for (const b of CORNER.posts) solid(b, 0, [[0, 0.8, 0.3, 1.9]], true);
solid({ x: 204.1, z: -305.5 }, 0.028, [[0, 0, 0.4, 14.2]], true);
solid(CORNER.board, CORNER.board.r, [[0, 0, 2, 0.2]], true);
/** A line next to the avenue, in pieces of about `piece` metres. Above 0 is the side of the buildings. `r` points along it. */
export function alongAvenue(off: number, piece: number, keep: (x: number, z: number) => boolean = () => true): (Spot & { r: number; long: number })[] {
  const { p } = AVENUE;
  const side = p.map(([x, z], i): P => {
    const [a, b] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [x + ((b[1] - a[1]) / len) * off, z - ((b[0] - a[0]) / len) * off];
  });
  const out = [];
  for (let i = 1; i < side.length; i++) {
    const [[ax, az], [bx, bz]] = [side[i - 1], side[i]];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / piece));
    for (let k = 0; k < n; k++) {
      const [x, z] = [ax + ((bx - ax) * (k + 0.5)) / n, az + ((bz - az) * (k + 0.5)) / n];
      if (z < -298 || z > -60 || !keep(x, z)) continue;
      out.push({ x, z, r: Math.atan2(bx - ax, bz - az), long: Math.hypot(bx - ax, bz - az) / n });
    }
  }
  return out;
}
/** The low wall between the road and the parking. */
export const CURB = alongAvenue(-4, 3, (x, z) => z > -288 && !ENTRIES.some((e) => Math.hypot(e.x - x, e.z - z) < (e.z < -200 ? 5.5 : 3.2)));
/** How far a piece next to the avenue is from the wall of a college block, looking away from the road. */
export function toWall(c: Spot & { r: number }, far = 14) {
  for (let d = 0; d < far; d += 0.25) {
    const b = buildingAt(c.x + Math.cos(c.r) * d, c.z - Math.sin(c.r) * d);
    if (b?.block) return { d, b };
  }
}
/** The low wall with plants behind it, between the blocks. */
export const PLANTERS = alongAvenue(5.6, 3, (x, z) => {
  const free = ROADS.every((r) => r === AVENUE || nearest(r.p, x, z, false).d > r.w / 2 + 2);
  return free && !(z > -193 && z < -153) && !STEPS.some((f) => Math.hypot(f.x - x, f.z - z) < 9) && !BUILDINGS.some((b) => b.block && (inside(b.p, x, z) || nearest(b.p, x, z).d < 3));
}).filter((c) => !toWall(c));
for (const c of PLANTERS) solid(c, c.r, [[0, 0, 0.4, c.long]], true);
for (const c of CURB) solid(c, c.r, [[0, 0, 0.45, c.long]], true);
/** The low wall between the parking and the green strip, open at the ways in. */
export const LEDGE = PARKING.slice(2, 8).flatMap(([ax, az], i, side) => {
  if (!i) return [];
  const [bx, bz] = side[i - 1];
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2));
  return Array.from({ length: n }, (_, k) => ({ x: ax + ((bx - ax) * (k + 0.5)) / n, z: az + ((bz - az) * (k + 0.5)) / n, r: Math.atan2(bx - ax, bz - az), long: Math.hypot(bx - ax, bz - az) / n }));
}).filter((c) => ENTRIES.every((e) => Math.abs(c.z - e.z) > (e.z < -200 ? 4 : 2.7)));
for (const c of LEDGE) solid(c, c.r, [[0, 0, 0.35, c.long]], true);
/** The low walls beside the path to the bank and around its garden. Measured from the door: x to the left, z out of the wall. */
export const BANK_WALLS = [[1.55, 2.1, 0.5, 3.4], [-1.55, 2.1, 0.5, 3.4], [3.2, 9.6, 2.9, 0.4], [-3, 9.6, 2.5, 0.4]];
solid(BANK, BANK.r, BANK_WALLS, true);
/** Clipped hedges: middle, half length along x and z. */
export const HEDGES = [[166.6, -299.4, 3, 0.7], [166.6, -292.2, 2.6, 0.5], [163, -302.4, 0.6, 1.4], [169, -303.2, 4, 0.7]];
for (const [x, z, w, d] of HEDGES) solid({ x, z }, 0, [[0, 0, w * 2, d * 2]], true);
/** Trees clipped into a ball. */
export const BALLS: Spot[] = [{ x: 162.2, z: -299.2 }, { x: 162.2, z: -292.2 }, { x: 149.6, z: -292.6 }, { x: 149.6, z: -307 }];
/** Parked cars: along the wall of Dental, and a few on the parking. */
export const CARS: (Spot & { r: number; look: number })[] = [];
{
  const roll = dice(97);
  const park = (x: number, z: number, r: number) => {
    CARS.push({ x, z, r, look: Math.floor(roll() * 7) });
    solid({ x, z }, r, [[0, 0, 1.75, 4]], true);
  };
  const [[ax, az], [bx, bz]] = [[91, -384], [105, -317]];
  const len = Math.hypot(bx - ax, bz - az);
  const [ex, ez] = [(bx - ax) / len, (bz - az) / len];
  for (let d = 2.8; d < 62; d += 4.9) if (Math.abs(d - 35.4) > 5 && Math.abs(d - 13.5) > 4 && roll() < 0.85) park(ax + ex * d - ez * -1.9, az + ez * d + ex * -1.9, Math.atan2(ex, ez) + (roll() < 0.4 ? Math.PI : 0));
  for (let i = 0; i < 9; i++) for (const [x, r] of [[189.5, 1], [201.5, -1]]) if (roll() < 0.8) park(x, 45 + i * 2.7, (r * Math.PI) / 2 + (roll() - 0.5) * 0.08);
  for (const [x, z] of [[131, -262], [134, -262.3], [137.2, -262], [143, -230], [143.2, -226.5], [122, -170], [126, -176], [128.6, -176.3], [100.6, -303.2]]) park(x, z, x > 142 ? Math.PI / 2 : roll() * 0.12);
  // white cars in the shade between C1 and D1
  for (const z of [-291, -286.2, -277]) {
    CARS.push({ x: 199.6 - (z + 315) * -0.06, z, r: 0.06, look: z % 2 ? 0 : 3 });
    solid(CARS.at(-1)!, 0.06, [[0, 0, 1.75, 4]], true);
  }
  park(200.4, -257, 0.07); // the one at the foot of the way to STES Racing
  // in front of the multipurpose hall
  for (const d of [5.4, 8.2, 11]) { const s = inFrame(HALL, d, 4.6); park(s.x, s.z, HALL.r + 0.06); }
  // four cars parked in the lane east of the swimming pool, seen in the satellite photo
  for (const z of [-341, -345, -349, -353]) park(237.2, z, Math.PI / 2);
  // under the wall of C3 and Pharmacy, across the road from the girls hostels
  for (const [i, z] of [14, 19.5, 33, 39, 57, 62.5, 100, 106].entries()) { const s = lane(-4.4, z); park(s.x, s.z, s.r + (i % 3 ? 0 : Math.PI)); }
}
/** Tar from the wall of Dental to the temple and the trees across the road. */
export const FORECOURT: P[] = [[93, -384], [105.5, -318], [118, -322], [113, -360], [109, -390], [108, -402], [97, -402]];
/** Tar between the red-roofed hall and the hill, up to the steps of Kashibai Navale. */
export const YARD: P[] = [[184, -7], [213, -7], [213.5, 79.5], [228, 81], [228, 92.5], [152.5, 88.5], [152.5, 80], [172, 79], [174.5, 64], [183.5, 8]];
/** The wall around the cricket ground, open towards the road and the courts. */
export const RING = (() => {
  const { p } = FIELDS.find((f) => f.id === 218834889)!;
  const m = middle(p);
  const out = p.map(([x, z]): P => { const d = Math.hypot(x - m.x, z - m.z); return [x + ((x - m.x) / d) * 3, z + ((z - m.z) / d) * 3]; });
  return out.flatMap(([ax, az], i) => {
    const [bx, bz] = out[(i + 1) % out.length];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3));
    return Array.from({ length: n }, (_, k) => ({ x: ax + ((bx - ax) * (k + 0.5)) / n, z: az + ((bz - az) * (k + 0.5)) / n, r: Math.atan2(bx - ax, bz - az), long: Math.hypot(bx - ax, bz - az) / n }));
  }).filter((c) => [[-20, -214], [2, -362]].every(([x, z]) => Math.hypot(c.x - x, c.z - z) > 5));
})();
for (const c of RING) solid(c, c.r, [[0, 0, 0.3, c.long]], true);
/** Solid parts of the temple, from the middle of its front. x is to the left coming out, z out of the front. */
export const TEMPLE_PARTS = { hall: [0, -1.9, 5, 5.4], stairs: [-3.4, -0.6, 1.8, 2.8], pillar: [-5.9, 0.2, 1.9, 0.6], fill: [-4.6, 0.2, 1, 0.3], fence: [8.7, -0.1, 12.4, 0.3] };
solid(TEMPLE, TEMPLE.r, Object.values(TEMPLE_PARTS));
/** The rails of the sunset point and the stairs. */
export const RAILS: P[][] = [
  [[110.35, -313.2], [110.35, -310.6], [IRON.x - IRON.w / 2, -310.6], [IRON.x - IRON.w / 2, IRON_END]],
  [[115.1, -313.2], [115.1, -310.6], [IRON.x + IRON.w / 2, -310.6], [IRON.x + IRON.w / 2, IRON_END]],
];
for (const l of RAILS) l.slice(1).forEach(([bx, bz], i) => solid({ x: (l[i][0] + bx) / 2, z: (l[i][1] + bz) / 2 }, 0, [[0, 0, Math.abs(bx - l[i][0]) + 0.12, Math.abs(bz - l[i][1]) + 0.12]], true));
solid(SNACKS, SNACKS.r, [[0, -SNACKS.d / 2, SNACKS.w, SNACKS.d]]);
solid(GANPATI, GANPATI.r, [[0, -GANPATI.d / 2, GANPATI.w, GANPATI.d]]);
for (const b of BIKE_SHEDS) solid(b, 0, [[0, 0, b.w, b.d]]);
/** Pieces of wall along a line. */
const pieces = (line: P[], long: number) => line.slice(1).flatMap(([bx, bz], i) => {
  const [ax, az] = line[i];
  const len = Math.hypot(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / long));
  return Array.from({ length: n }, (_, k) => ({ x: ax + ((bx - ax) * (k + 0.5)) / n, z: az + ((bz - az) * (k + 0.5)) / n, r: Math.atan2(bx - ax, bz - az), long: len / n }));
});
export const LOW_WALL_PIECES = LOW_WALLS.flatMap((line) => pieces(line, 2));
export const COMPOUND_WALL = COMPOUND.flatMap((line) => pieces(line, 3));
export const LOOKOUT_WALL = pieces(SUNSET_WALL, 1.4);
/** Stone against the bank on the inside of the bend, and a low white wall on the far side of the road. */
export const BANK_WALL = pieces(PIT_WALL, 2);
export const EDGE_WALL = pieces(ROAD_WALL, 2.5);
/** Kerbs in black and yellow along the trees. */
export const KERBS = [-3.7, 3.7].flatMap((off) => Array.from({ length: 33 }, (_, i) => ({ ...along(TUNNEL, 6 + i * 1.15, off), long: 1.15 })));
/** At the bend: a low stone wall in front of the flowers of Sada Sundaram, and a white one under the palms. */
export const GARDEN_WALL = pieces([along(BEND, 2, -4.6), along(BEND, 12, -4.3), along(BEND, 26, -4.3)].map(({ x, z }): P => [x, z]), 2);
export const PALM_WALL = pieces([along(BEND, 9, 4.2), along(BEND, 35, 4.2)].map(({ x, z }): P => [x, z]), 2.6);
for (const c of [...COMPOUND_WALL, ...LOOKOUT_WALL, ...BANK_WALL, ...EDGE_WALL, ...KERBS, ...GARDEN_WALL, ...PALM_WALL]) solid(c, c.r, [[0, 0, 0.3, c.long]], true);
export const BUS = along(TUNNEL, 27, 2.3);
solid(BUS, BUS.r, [[0, 0, 2.4, 8.6]], true);
export const SHADE_BENCHES = [12, 19, 31, 37].map((d) => { const b = along(TUNNEL, d, -5.2); return { ...b, r: b.r - Math.PI / 2 }; });
for (const b of SHADE_BENCHES) solid(b, b.r, [[0, 0, 1.7, 0.6]], true);
solid(POOL, 0, [[0, 0, POOL.w, POOL.d]], true);
solid(POOL.round, 0, [[0, 0, 8.4, 8.4]], true);
for (const [x, z, w, d] of [...POOL_WALL, ...SPRINGDALE_WALL]) solid({ x, z }, 0, [[0, 0, w, d]], true);
{
  const { w, d, wing, way } = HOSTEL;
  const [left, right] = [way.x - way.w / 2 + w / 2, w / 2 - way.x - way.w / 2];
  solid(HOSTEL, HOSTEL.r, [
    [-w / 2 + left / 2, -wing / 2, left, wing], [w / 2 - right / 2, -wing / 2, right, wing], [0, wing / 2 - d, w, wing],
    ...[-1, 1].map((s) => [(s * (w - wing)) / 2, -d / 2, wing, d]),
  ], false, BUILDINGS.find((b) => b.id === HOSTEL.id));
  solid(HOSTEL, HOSTEL.r, [[5.4, 2.9, 1.3, 0.8], [9.2, 2.9, 6, 0.4], [-2.1, 3, 1.9, 0.2], [-0.9, 2.2, 0.8, 1.7]], true); // the pillar, the wall and the gate
}
solid(CANTEEN, 0, [[0, 0, CANTEEN.w, CANTEEN.d]]);
solid(STAIR, 0, [[0, 0, 4.4, 4.4]]);
solid(TERRACE_WALL, 0, [[0, 0, TERRACE_WALL.w, TERRACE_WALL.d]], true);
for (const b of BARRIERS) solid(b, b.r, [[0, 0, 2.2, 0.4]], true);
solid(SHED, SHED.r, [[0, 0, SHED.w, SHED.d]]);
solid({ x: 208, z: -320 }, 0.036, [[3.2, 0.3, 6, 0.8]]); // the front of the bank in the hall
for (const b of SHOPS) solid(b, 0, [[0, (LEDGE_D - SHOP_D) / 2, b.w, SHOP_D + LEDGE_D]]);
{
  const { x, z, w, d, strip, yard, annex } = LODGE;
  solid({ x: x - strip / 2, z }, 0, [[0, 0, w + strip, d]]);
  solid(annex, 0, [[0, 0, annex.w, annex.d]]);
  // the yard is shut on all sides
  solid({ x: yard.x, z }, 0, [[0, 0, yard.w, yard.d]], true);
}
/** Concrete benches in front of C1 and C2, looking at the road. */
export const BENCHES = [-284, -261, -229, -198].map((z) => {
  const c = CURB.reduce((m, n) => (Math.abs(n.z - z) < Math.abs(m.z - z) ? n : m));
  return { x: c.x + Math.cos(c.r) * 7.4, z: c.z - Math.sin(c.r) * 7.4, r: c.r - Math.PI / 2 };
});
for (const b of BENCHES) solid(b, b.r, [[0, 0, 1.7, 0.6]], true);
/** The painted wall on the far side, open in front of the hut. */
export const PARAPET = PARKING.slice(10).flatMap(([ax, az], i, side) => {
  if (!i) return [];
  const [bx, bz] = side[i - 1];
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 3));
  return Array.from({ length: n }, (_, k) => ({ x: ax + ((bx - ax) * (k + 0.5)) / n, z: az + ((bz - az) * (k + 0.5)) / n, r: Math.atan2(bx - ax, bz - az), long: Math.hypot(bx - ax, bz - az) / n }));
}).filter((c) => Math.hypot(c.x - 110, c.z + 121) > 4 && Math.hypot(c.x - LINK[3][0], c.z - LINK[3][1]) > 4.4);
for (const c of PARAPET) solid(c, c.r, [[0, 0, 0.35, c.long]], true);
solid(HUT, HUT.r, [[0, 0, HUT.w, HUT.d]]);
/** Rows of parked motorbikes: middle of the row and how many. */
const ROWS_OF_BIKES = [[119.5, -240, 40], [128, -238, 48], [137, -240, 44], [118.5, -104, 30], [189, 21, 34], [193.4, 21, 34], [197.8, 21, 34], [202.2, 21, 34], [206.6, 21, 34], [92.4, -293, 9], [100.2, -293.6, 13], [104, -294.6, 16], [105.9, -294.6, 16], [109.9, -302.2, 4]];
export const BIKES = ROWS_OF_BIKES.flatMap(([x, z, n], row) => {
  solid({ x, z }, 0, [[0, 0, 1.9, n * 0.85]], true);
  return Array.from({ length: n }, (_, i) => ({ x, z: z + (i - (n - 1) / 2) * 0.85, r: (row % 2 ? 1 : -1) * (Math.PI / 2 + 0.18), look: (i * 7 + row * 3) % 11 })).filter((b) => b.look !== 4);
});
// along the trees across the road from the canteen
for (let i = 0; i < 62; i++) if (i % 9 !== 4) BIKES.push({ x: 160 + i * 0.95, z: 131.6 + i * 0.95 * 0.075, r: Math.PI + 0.3, look: (i * 5) % 11 });
for (const [i, x] of [160.6, 161.9, 163.4, 164.5].entries()) {
  // along the road below the red steps
  BIKES.push({ x, z: -311.6, r: 0.5 + i * 0.05, look: [0, 9, 2, 6][i] });
  solid({ x, z: -311.6 }, 0.5, [[0, 0, 0.7, 1.9]], true);
}
BIKES.push({ ...lane(2.1, 76.4), r: lane(0, 0).r + 0.5, look: 4 }); // a black scooter in front of the canteen
solid({ x: 189, z: 133.8 }, -0.075, [[0, 0, 59, 1.9]], true);
/** A building at this spot, or a wall within `gap`. Not the low ones. */
export const wallNear = (x: number, z: number, gap: number) => around(x, z)?.b.find((b) => !b.low && (inside(b.p, x, z) || nearest(b.p, x, z).d < gap));
