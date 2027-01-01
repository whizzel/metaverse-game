import type { Pose, Spot } from "../plan.ts";
import { along, ARCH, BLOCK_H, type Building, BUILDINGS, CLIMB, DENTAL_PARKING, doorway, FIELDS, FLIGHT, FLOOR_H, G1, G2, GARDEN, GIRLS, GROUND, HOSTEL, inBounds, inFrame, inside, IRON, IRON_END, LANE, lane, LINK, LODGE, nearest, onPlaza, type P, PG, PHARMACY, PIT, PLAZA, RACING, racingStep, RED, ROADS, SUNSET, TOWER } from "./map.ts";

/** How high the ground is: hills, level roads, and every flight of steps. */

export const { x0, z0, step: S, nx, nz, h } = GROUND;
const spline = (t: number) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
/** Ground that was made level: every road, and the strip from the road to the wall a door is in. `y` at the start, the middle and the end. */
type Level = { a: P; b: P; half: number; y: number[] };
const SHOULDER = 1.6; // level this far past the edge of the road
const SLOPE = 7; // and back to the hill over this distance
/** Places that are flat, whatever the height data says: a smoothed satellite picture knows no cliffs. `skirt` is how far the slope around it reaches. */
/** People who study here say the hills in the height data are too steep. North of C3 everything comes closer to the height of the main road, most of all around Dental. */
const ROAD_Y = 47;
const EASE = 0.6;
const fade = (t: number) => smooth(Math.max(0, Math.min(1, t)));
/** Across the road from C3 the ground climbs half as much as the height data says, all the way to the building behind the hostels. */
function eased(y: number, x: number, z: number): number {
  const [s, c] = [-0.2124, 0.9772]; // the direction of LANE
  const [dx, dz] = [x - LANE[0][0], z - LANE[0][1]];
  const [far, down] = [dx * c - dz * s, dx * s + dz * c];
  if (far > 0 && far < 85 && down > -45 && down < 145) {
    const [rx, rz] = [x - far * c, z + far * s];
    const road = general(measured(rx, rz), rx, rz);
    return road + (general(y, x, z) - road) * (1 - 0.5 * fade((85 - far) / 33) * fade((down + 45) / 20) * fade((145 - down) / 20));
  }
  return general(y, x, z);
}
function general(y: number, x: number, z: number) {
  const north = smooth(Math.max(0, Math.min(1, (-60 - z) / 110)));
  const dental = 1 - smooth(Math.max(0, Math.min(1, (Math.hypot(x - 95, z + 360) - 42) / 55)));
  // the court between C1 and C2 is flat, so the road at D1 behind it cannot be much higher
  const court = fade((x - 165) / 25) * fade((300 - x) / 35) * fade((z + 335) / 45) * fade((-172 - z) / 33);
  return ROAD_Y + (y - ROAD_Y) * (1 - north * (1 - EASE) - dental * 0.35) * (1 - court * 0.3);
}
const YARD_Y = 60.6;
type Flat = { p: P[]; y: number; skirt: number; /** climbs this much per metre to the east, from x = 150 */ tilt?: number };
export const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const FLATS = ([
  // the road from the parking of Dental goes on at that height, and then slowly down
  { p: [[84, -303], [96, -303], [97, -255], [86, -252]], y: PIT, skirt: 24 },
  { p: FIELDS.find((f) => f.id === 218834889)!.p, y: 37.4, skirt: 14 },
  { p: rect(-74, -396, 27, -362), y: 38.3, skirt: 14 },
  { p: FIELDS.find((f) => f.id === 1160822415)!.p, y: 50.2, skirt: 12 },
  { p: rect(205, -368, 234, -339), y: 55.3, skirt: 3 },
  // the yard of STES Racing
  { p: rect(255, -273, 281, -230), y: racingStep(RACING.end) - 0.1, skirt: 12 },
  { p: TOWER.yard, y: TOWER.low, skirt: 1.4 },
  { p: GARDEN.p, y: GARDEN.y, skirt: 1.8 },
  // the yard behind the gate of the girls hostels
  { p: [[3, 66], [22, 66], [22, 74], [3, 74]].map(([x, z]): P => { const s = lane(x, z); return [s.x, s.z]; }), y: YARD_Y, skirt: 4 },
  { p: rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1), y: PLAZA.y + PLAZA.rise * 2 - 0.04, skirt: 10 },
  // and its round lower part
  { p: [[PLAZA.x0, PLAZA.z + 9.9], ...Array.from({ length: 17 }, (_, i): P => [PLAZA.x + Math.sin((i * Math.PI) / 16) * 9.9, PLAZA.z + Math.cos((i * Math.PI) / 16) * 9.9]), [PLAZA.x0, PLAZA.z - 9.9]], y: PLAZA.y - 0.04, skirt: 0.4 },
  { p: BUILDINGS.find((b) => b.id === HOSTEL.id)!.p, y: 44.05, skirt: 5 },
  // the road behind Kashibai Navale, then the college itself on its terrace, then the parking in front
  { p: rect(152, 123.5, 248, 139), y: 55.3, skirt: 30, tilt: 0.034 },
  { p: rect(152, 79, 230, 121.5), y: 57.4, skirt: 6, tilt: 0.02 },
  { p: [[150, 72], [158, 2], [184, -8], [214, -8], [214, 79], [184, 79]], y: 59.2, skirt: 7 },
] as Flat[]).map((f) => ({ ...f, x0: Math.min(...f.p.map((q) => q[0])) - f.skirt, x1: Math.max(...f.p.map((q) => q[0])) + f.skirt, z0: Math.min(...f.p.map((q) => q[1])) - f.skirt, z1: Math.max(...f.p.map((q) => q[1])) + f.skirt }));
/** The coloured steps: so many, so high each, and where the last one ends. */
export const COLOURED = { x: 161.3, tread: 0.3, low: 47.5, walk: 10, first: 6, rest: 3, second: 10 };
const colouredSteps = () => {
  const { low, walk, first, rest, second } = COLOURED;
  return Array.from({ length: walk + first + rest + second }, (_, i) => low + ((PLAZA.y - low) * (Math.max(0, Math.min(first, i + 1 - walk)) + Math.max(0, i + 1 - walk - first - rest))) / (first + second));
};
const levels = new Map<number, Level[]>();
const LEVEL_CELL = 16;
const levelKey = (x: number, z: number) => Math.floor(x / LEVEL_CELL) * 4096 + Math.floor(z / LEVEL_CELL);
function level(a: P, b: P, half: number, y: (p: P) => number) {
  const made = { a, b, half, y: [y(a), y([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), y(b)] };
  const reach = half + SLOPE;
  for (let i = Math.floor((Math.min(a[0], b[0]) - reach) / LEVEL_CELL); i <= (Math.max(a[0], b[0]) + reach) / LEVEL_CELL; i++)
    for (let j = Math.floor((Math.min(a[1], b[1]) - reach) / LEVEL_CELL); j <= (Math.max(a[1], b[1]) + reach) / LEVEL_CELL; j++) {
      const k = i * 4096 + j;
      levels.get(k)?.push(made) ?? levels.set(k, [made]);
    }
}
const STREETS = ROADS.filter((r) => !r.path && r.p.some(([x, z]) => inBounds(x, z)));
for (const { p, w } of STREETS) for (let i = 1; i < p.length; i++) level(p[i - 1], p[i], w / 2 + SHOULDER, p === LINK ? ([x, z]) => PIT + (47 - PIT) * smooth(Math.max(0, Math.min(1, (z + 268) / 25))) : ([x, z]) => hill(x, z));
for (const b of BUILDINGS) if (b.block) {
  const { door } = b.block;
  const onto = (x: number, z: number) => STREETS.map((r) => ({ ...nearest(r.p, x, z, false), w: r.w })).sort((m, n) => m.d - n.d)[0];
  const road = onto(door.x, door.z);
  const { wall } = doorway(b);
  const near = road.d < 15;
  // close to the road the ground is as high as the road, further away it is a terrace in front of the door
  level(b.p[wall], b.p[(wall + 1) % b.p.length], near ? Math.max(3, road.d - road.w / 2) : 6, near ? ([x, z]) => { const n = onto(x, z); return hill(n.x, n.z); } : () => hill(door.x, door.z));
}
// the wide tar in front of Dental, as high as the road
const FRONT = STREETS.find((r) => r.p.some(([x, z]) => Math.hypot(x - 108, z + 326) < 1))!;
level([113, -330], [101, -400], 7, ([x, z]) => { const n = nearest(FRONT.p, x, z, false); return hill(n.x, n.z); });
// the ground beside the way to STES Racing goes up with it
for (const [a, b] of [[0.5, 5], [5, 23], [23, 29], [29, 39], [39, 50]]) {
  const [p, q] = [a, b].map((d) => along(RACING.line, d, 0));
  const [low, high] = [racingStep(a) - (a < 1 ? 0.25 : 0.2), racingStep(b - 0.01) - 0.2];
  level([p.x, p.z], [q.x, q.z], 4.6, ([x]) => low + ((high - low) * (x - p.x)) / (q.x - p.x));
}
// a level place to stand at the sunset point
const view = hill(112, -318);
level([115.3, -311.5], [109.5, -314.5], 3, () => view);
// the garden of the bank, and the low building across the road, are as high as the road between them
const kerb = hill(152.6, -297);
level([170.4, -300], [170.4, -291], 7, () => kerb);
level([LODGE.yard.x, LODGE.z], [LODGE.x + LODGE.w / 2, LODGE.z], LODGE.d / 2 + 4, () => kerb);
level([COLOURED.x, PLAZA.z], [PLAZA.x0, PLAZA.z], 2.6, ([x]) => COLOURED.low - 0.3 + (Math.max(0, x - COLOURED.x - 3) / (PLAZA.x0 - COLOURED.x - 3)) * (PLAZA.y - COLOURED.low));
/** Has the ground been changed within `gap` of here? */
export const worked = (x: number, z: number, gap: number) =>
  (x > 78 - gap && x < 168 + gap && z > -300 - gap && z < -54 + gap) ||
  FLATS.some((f) => x > f.x0 - gap && x < f.x1 + gap && z > f.z0 - gap && z < f.z1 + gap && nearest(f.p, x, z).d < f.skirt + gap) || !!levels.get(levelKey(x, z))?.some((l) => nearest([l.a, l.b], x, z, false).d < l.half + SLOPE + gap);
/** The hill with everything level cut into it. */
function graded(x: number, z: number) {
  const here = levels.get(levelKey(x, z));
  if (!here) return hill(x, z);
  let [sum, all, most] = [0, 0, 0];
  for (const { a, b, half, y } of here) {
    const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)));
    const [dx, dz] = [x - a[0] - ex * t, z - a[1] - ez * t];
    const d = Math.sqrt(dx * dx + dz * dz) - half;
    if (d >= SLOPE) continue;
    const w = d <= 0 ? 1 : 1 - smooth(d / SLOPE);
    const k = w ** 4; // where two meet, the closer one counts far more
    sum += k * (y[0] * (1 - t) * (1 - 2 * t) + y[1] * 4 * t * (1 - t) + y[2] * t * (2 * t - 1));
    all += k;
    most = Math.max(most, w);
  }
  return all ? hill(x, z) * (1 - most) + (sum / all) * most : hill(x, z);
}

/** The parking across the road from the C blocks, traced from a satellite picture. */
export const PARKING: P[] = [[121, -274], [142, -272], [148.5, -251], [149, -204], [143.5, -188], [134, -173], [134.5, -145], [129, -137], [127, -86], [105, -82], [96, -91], [110, -120], [113, -172], [125, -186], [119, -199], [110.5, -230], [109, -246], [114, -262]];
/** Ways through the wall along the road into the parking: opposite the coloured steps and opposite C3. */
export const ENTRIES: Spot[] = [{ x: 153, z: -247 }, { x: 142, z: -152 }];
/** The small house with a tiled roof behind the parking. */
export const HUT = { x: 100, z: -121, r: Math.PI / 2, w: 6, d: 5 };
/** The road in front of the C blocks, from north to south. */
export const AVENUE = ROADS.find((r) => r.p[0][0] === 151.7 && r.p[0][1] === -314.5)!;
/** The parking is three steps lower than the road next to it (seen in a photo), whatever the height data says. Every 4 metres from z = -320. */
const BELOW = 0.6;
const shelf = Array.from({ length: 72 }, (_, i) => {
  const near = [-8, -4, 0, 4, 8].map((d) => nearest(AVENUE.p, 150, -320 + i * 4 + d, false));
  return near.reduce((sum, n) => sum + hill(n.x, n.z), 0) / near.length - BELOW;
});
const beside7 = ROADS.filter((r) => r.p.some(([x, z]) => x > 40 && x < 175 && z > -320 && z < -40));
/** The ground, without the steps built on it. The parking is a flat shelf cut into it. */
export function land(x: number, z: number) {
  const y = shelved(x, z);
  if (x > COLOURED.x && x < PLAZA.x0 && Math.abs(z - PLAZA.z) < 2.8) return Math.min(y, colouredSteps()[Math.min(28, Math.floor((x - COLOURED.x) / COLOURED.tread))] - 0.16);
  if (x > 206 && x < 258 && z > -260 && z < -243) {
    // never through the steps to STES Racing
    const [[ax, az], [bx, bz]] = RACING.line;
    const d = ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / Math.hypot(bx - ax, bz - az);
    return d > 0 && d < RACING.end ? Math.min(y, racingStep(d) - 0.18) : y;
  }
  if (x < 87 || x > 119 || z < -315 || z > -276) return y;
  // the parking of Dental is cut into the slope last, with steep banks
  const d = inside(DENTAL_PARKING, x, z) ? 0 : nearest(DENTAL_PARKING, x, z).d / 3.2;
  return d < 1 ? PIT + (y - PIT) * smooth(d) : y;
}
function shelved(x: number, z: number) {
  if (x < 70 || x > 165 || z < -300 || z > -55) return graded(x, z);
  // the small house stands on the same level
  const d = inside(PARKING, x, z) ? 0 : Math.max(0, Math.min(nearest(PARKING, x, z).d - 1.5, Math.hypot(x - HUT.x, z - HUT.z) - 9));
  if (d > 18) return graded(x, z);
  const road = d && Math.max(0, Math.min(...beside7.map((r) => nearest(r.p, x, z, false).d - r.w / 2 - 1.5)));
  const t = d && d / Math.min(18, d + road);
  const i = (z + 320) / 4;
  const y = shelf[Math.floor(i)] * (1 - (i % 1)) + shelf[Math.floor(i) + 1] * (i % 1);
  return graded(x, z) * smooth(t) + y * (1 - smooth(t));
}
function smooth(t: number) { return t * t * (3 - 2 * t); }
function hill(x: number, z: number) {
  let y = eased(measured(x, z), x, z);
  for (const f of FLATS) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
    const t = inside(f.p, x, z) ? 0 : nearest(f.p, x, z).d / f.skirt;
    const flat = f.y + (f.tilt ?? 0) * (x - 150);
    if (t < 1) y = flat + (y - flat) * smooth(t);
  }
  return y;
}
function measured(x: number, z: number) {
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

/* ---------- steps ---------- */

export const CC = BUILDINGS.find((b) => b.id === 360291921)!;
/** The stage: half its width, how deep, the edge in front, and the stairs. Measured from the middle of the front wall. */
export const OPEN_STAGE = { half: 5.6, deep: 6.2, front: 0.9, stairs: [-4.6, 4.6], rise: 0.24, tread: 0.32 };
export function ccSpot(x: number, z: number): Spot {
  const { door } = CC.block!;
  const { r } = doorway(CC);
  return { x: door.x + x * Math.cos(r) + z * Math.sin(r), z: door.z - x * Math.sin(r) + z * Math.cos(r) };
}

/** Steps going up from the middle of the lowest one, in the direction of `r`. */
export type Steps = Spot & { name?: string; r: number; width: number; tread: number; levels: number[]; walls: boolean; /** where each one ends on the left, when the side is round */ ends?: number[]; /** drawn somewhere else */ own?: true };
function flight(name: string, x: number, z: number, r: number, width: number, tread: number, count: number, walls: boolean, from: number, rise: number): Steps {
  const [s, c] = [Math.sin(r), Math.cos(r)];
  let y = from;
  // every step lies just above the hill under it, and never below the one before
  const levels = Array.from({ length: count }, (_, i) => {
    for (let a = 0; a <= 2; a++) for (let b = -4; b <= 4; b++) y = Math.max(y, land(x + s * tread * (i + a / 2) + (c * width * b) / 8, z + c * tread * (i + a / 2) - (s * width * b) / 8) + 0.1);
    // the first ones climb by themselves, until they meet the hill
    return (y = Math.max(y, from + (i + 1) * rise));
  });
  return { name, x, z, r, width, tread, levels, walls };
}
// ponytail: both places are worked out from photos and the slope, nobody has confirmed them yet
export const STEPS = [
  { name: "Coloured Steps", x: COLOURED.x, z: PLAZA.z, r: Math.PI / 2, width: 4, tread: COLOURED.tread, levels: colouredSteps(), walls: true, own: true } as Steps,
  amphitheatre(),
  link(134.4, -152, 16),
  ...BUILDINGS.filter((b) => b.block?.raise).map(terrace),
  ...openStage(),
  hostelSteps(),
  ...racingWay(),
  redSteps(),
  ...raisedWays(),
];
function racingWay(): Steps[] {
  const { line, end, half, foot, landing } = RACING;
  const [a, b] = [along(line, 0, 0), along(line, foot, 0)];
  return [
    { ...a, name: "Way to STES Racing", width: half * 2, tread: 1, levels: Array.from({ length: end }, (_, i) => racingStep(i + 0.5)), walls: false, own: true },
    { ...b, width: 9.4, tread: landing, levels: [racingStep(foot + 1)], walls: false, own: true },
  ];
}
function redSteps(): Steps {
  const { x, z, width, tread, up, landing, rise } = RED;
  // a landing is never lower than the hill under it
  const hill = (from: number, to: number) => Math.max(...Array.from({ length: to - from + 1 }, (_, i) => [-1, 0, 1].map((s) => land(x + (from + i) * tread, z + (s * width) / 2))).flat()) + 0.06;
  const foot = land(x, z);
  const first = Math.max(foot + up * rise, hill(up, up + landing));
  const second = Math.max(first + up * rise, hill(2 * up + landing, 2 * (up + landing)));
  return { x, z, r: Math.PI / 2, width, tread, walls: false, own: true, levels: Array.from({ length: 2 * (up + landing) }, (_, i) => i < up + landing ? foot + (first - foot) * Math.min(1, (i + 1) / up) : first + (second - first) * Math.min(1, (i + 1 - up - landing) / up)) };
}
export const RED_STEPS = STEPS.find((s) => s.x === RED.x && s.z === RED.z)!;
export const RED_BENCHES = [172.75, 174.75, 179.8, 182].map((x) => ({ x, z: RED.z + RED.width / 2 - 0.42, r: Math.PI }));
/** What was built after the walk of 31 December: the way along Architecture, the one along Pharmacy, the stairs next to C3, those in the garden, and those of Post Graduate Studies. */
function raisedWays(): Steps[] {
  const along = (f: Pose) => f.r + Math.PI / 2;
  const { steps, tread, from, to, deep, up } = ARCH;
  const door = BUILDINGS.find((b) => b.id === 360291920)!.block!.door;
  const top = land(door.x, door.z) + up;
  const foot = land(inFrame(ARCH, from, 1.4).x, inFrame(ARCH, from, 1.4).z);
  const arch: Steps = { ...inFrame(ARCH, from, 0.1 + deep / 2), r: along(ARCH), width: deep, tread, walls: false, own: true, levels: Array.from({ length: Math.round((to - from) / tread) }, (_, i) => foot + (top - foot) * Math.min(1, (i + 1) / steps)) };
  let y = 0;
  const pharmacy: Steps = { ...inFrame(PHARMACY, 0.4, PHARMACY.deep / 2), r: along(PHARMACY), width: PHARMACY.deep, tread: 0.5, walls: false, own: true, levels: Array.from({ length: Math.floor((PHARMACY.long - 0.8) * 2) }, (_, i) => (y = Math.max(y, ...[0.2, 1, 2].map((out) => { const s = inFrame(PHARMACY, 0.65 + i / 2, out); return land(s.x, s.z) + PHARMACY.up; })))) };
  // five steps, then a landing of three, and a longer one when it is ahead of the hill
  const { x, z, r, width, count, walk } = CLIMB;
  const hill = (i: number) => Math.max(...[-1.5, 0, 1.5].map((side) => { const [d, s, c] = [(i + 0.5) * CLIMB.tread, Math.sin(r), Math.cos(r)]; return land(x + s * d + c * side, z + c * d - s * side); }));
  let at = hill(0) + 0.12;
  let [left, rest] = [0, 0];
  const climb: Steps = { x, z, r, width, tread: CLIMB.tread, walls: true, own: true, levels: Array.from({ length: count }, (_, i) => {
    if (i < walk) return (at = Math.max(at, hill(i) + 0.12));
    if (!left && !rest && at < hill(i + 4) + 0.3) left = 5;
    if (left) { at += 0.17; if (!--left) rest = 3; } else if (rest) rest--;
    return (at = Math.max(at, hill(i) + 0.1));
  }) };
  const garden: Steps = { ...flight("", 176.4, -192.15, Math.PI / 2, 1.7, 0.32, 18, false, GARDEN.y, 0.16), name: undefined, own: true };
  const s = inFrame(PG, PG.stairs, PG.width / 2 + 0.02);
  const start = land(s.x, s.z);
  const pg: Steps = { ...s, r: along(PG) + Math.PI, width: PG.width, tread: PG.tread, walls: false, own: true, levels: Array.from({ length: PG.count + 4 }, (_, i) => start + (PG.y - start) * Math.min(1, (i + 1) / PG.count)) };
  return [arch, pharmacy, climb, garden, pg];
}
/** Wide low steps of stone that look at the stage across the road. They are round on the north side. */
function amphitheatre(): Steps {
  const { x, z, r } = lane(4, -13.6);
  const count = 15;
  const f = flight("Open Amphitheatre", x, z, r + Math.PI / 2, 27, 1.6, count, false, land(x, z), 0.18);
  return { ...f, own: true, ends: Array.from({ length: count }, (_, i) => roundEnd((i + 0.5) * 1.6)) };
}
/** How far the steps reach to the north, so far from the lowest edge. */
export function roundEnd(up: number) { return 1.4 + 12 * Math.sqrt(Math.max(0, 1 - ((up - 12) / 12) ** 2)); }
/** Two small stairs up to the open stage of the Cultural Center, and its floor. */
function openStage(): Steps[] {
  const { block } = CC;
  const r = doorway(CC).r;
  const base = land(block!.door.x, block!.door.z) + 0.08;
  const make = (x: number, z: number, width: number, tread: number, levels: number[]): Steps => ({ ...ccSpot(x, z), r: r + Math.PI, width, tread, levels, walls: false, own: true });
  const { stairs, rise, tread, front, half, deep } = OPEN_STAGE;
  return [...stairs.map((x) => make(x, front + tread * 5, 1.8, tread, [1, 2, 3, 4, 5].map((i) => base + rise * i))), make(0, front, half * 2, front + deep - 0.1, [base + rise * 5])];
}
/** From the yard up to the doors of both girls hostels. */
function hostelSteps(): Steps {
  const { x, end, up, rise, tread } = GIRLS.porch;
  const s = lane(x, 70);
  return { x: s.x, z: s.z, r: s.r + Math.PI / 2, width: 7.9, tread, levels: Array.from({ length: Math.round((end - x) / tread) }, (_, i) => YARD_Y + rise * Math.min(up, i + 1)), walls: false };
}
{
  const of = (id: number) => BUILDINGS.find((b) => b.id === id)!;
  const [arch, pharmacy] = STEPS.slice(-5);
  of(360291920).base = arch.levels.at(-1)! + 0.02;
  of(360291918).base = pharmacy.levels[Math.round(((100.3 - 86.6) / 22.8) * pharmacy.levels.length)] + 0.02;
  of(PG.id).base = PG.y;
}
// the door of G1 is at the top of the open steps, both others are on the porch
G1.base = STEPS[1].levels[11];
G2.base = STEPS.find((f) => f.width === 7.9)!.levels.at(-1)!;
/** Five steps up to a porch, and its floor. */
function terrace(b: Building): Steps {
  const { door, out, raise, steps = 5 } = b.block!;
  const { r } = doorway(b);
  const long = out + 1.4;
  const count = Math.ceil(long / 0.3);
  const low = land(door.x, door.z);
  return { x: door.x + Math.sin(r) * long, z: door.z + Math.cos(r) * long, r: r + Math.PI, width: b.block!.steps ? 8 : 10.6, ...(b.block!.steps && { own: true as const }), tread: long / count, levels: Array.from({ length: count }, (_, i) => low + 0.06 + raise! * Math.min(1, (i + 1) / steps)), walls: false };
}
/** Three steps up from the parking, and a path to the road in front of C3. */
function link(x: number, z: number, count: number): Steps {
  const [low, high] = [land(x - 1, z), land(x + count * 0.55 + 0.5, z) + 0.04];
  return { x, z, r: Math.PI / 2, width: 3.2, tread: 0.55, levels: Array.from({ length: count }, (_, i) => low + (high - low) * Math.min(1, (i + 1) / 3)), walls: false };
}
/** How high the iron stairs are, so far from the top. */
export const ironStep = (down: number) => {
  const top = view + SUNSET.rise * 2;
  const n = Math.floor(down / FLIGHT) * IRON.steps + Math.min(IRON.steps, Math.floor((down % FLIGHT) / IRON.tread) + 1);
  return top - ((top - PIT) * n) / (IRON.steps * IRON.flights);
};
const onDeck = (x: number, z: number) => {
  const [dx, dz, s, c] = [x - SUNSET.x, z - SUNSET.z, Math.sin(SUNSET.r), Math.cos(SUNSET.r)];
  const out = dx * s + dz * c;
  return Math.abs(dx * c - dz * s) > SUNSET.w / 2 || out > 0.15 || out < -SUNSET.d ? 0 : out < 0.4 - SUNSET.d ? 1 : 2;
};
/** The top of the round tower, and the way from there along the wall of C3. */
const onTower = (x: number, z: number) => Math.hypot(x - TOWER.x, z - TOWER.z) < TOWER.r || (x > TOWER.x && x < 175 && z > TOWER.z - 1.4 && z < -152);
export function height(x: number, z: number) {
  if (onTower(x, z)) return Math.max(TOWER.y, land(x, z) + 0.06);
  const deck = onDeck(x, z);
  if (deck) return view + deck * SUNSET.rise;
  const down = z - SUNSET.z;
  if (Math.abs(x - IRON.x) < IRON.w / 2 && down > 0 && z < IRON_END) return ironStep(down);
  for (const f of STEPS) {
    const [dx, dz, s, c] = [x - f.x, z - f.z, Math.sin(f.r), Math.cos(f.r)];
    const i = Math.floor((dx * s + dz * c) / f.tread);
    if (i >= 0 && i < f.levels.length && dx * c - dz * s >= -f.width / 2 && dx * c - dz * s <= (f.ends?.[i] ?? f.width / 2)) return f.levels[i];
  }
  const step = onPlaza(x, z);
  return step === undefined ? land(x, z) : PLAZA.y + step * PLAZA.rise;
}

export const baseOf = (b: Building) => b.base ?? (b.block ? land(b.block.door.x, b.block.door.z) + 0.08 + (b.block.raise ?? 0) : Math.min(...b.p.map(([x, z]) => height(x, z))) + 0.4);
export const roofOf = (b: Building) => baseOf(b) + b.floors * (b.block ? BLOCK_H : FLOOR_H);
