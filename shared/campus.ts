import data from "./campus.json" with { type: "json" };
import { BODY, dice, type Landmark, type Plan, type Pose, type Spot } from "./plan.ts";

/** The campus: buildings, roads and hills from OpenStreetMap and height data (see scripts/build-campus.mjs). x is east, z is south. */

type P = [number, number];
/** What is known about a building from photos: how it is built, what its boards say and where its door is. */
export type Block = {
  /** fins: rows of concrete window boxes. ledge: plain windows under a ledge, with a porch. framed: a frame around every window. hall: the stage. */
  style: "fins" | "ledge" | "framed" | "hall";
  board: string;
  code?: string;
  depts?: string[];
  door: Spot;
  /** how far the slab over the door sticks out */
  out: number;
  /** the department board hangs this far to the side of the door */
  aside?: number;
  /** the best place to see it from, when that isn't just across the road */
  from?: Spot;
  /** the ground floor lies this much above the ground in front, with steps up to it */
  /** steps up to the door, five when not given */ steps?: number; raise?: number;
  /** a second board on the wall, in Marathi */
  marathi?: string;
  /** walls redone closely after a photo */
  photo?: boolean;
  /** colours inside the window boxes, one after the other */
  colours?: string[];
};
export type Building = { /** its floor, when it does not follow the ground */ base?: number; id: number; p: P[]; area: number; floors: number; college: boolean; mid: Spot; block?: Block; /** you can look over it */ low?: boolean };
export const CREDIT = data.credit;
/** From the road below the sunset point up to the college parking. Not on the map: a student told us, and the satellite picture shows bare earth there. */
export const LINK: P[] = [[92.6, -270.7], [95.5, -259], [101.5, -249.5], [110.6, -243]];
export const ROADS = [...data.roads, { w: 5, p: LINK }] as { w: number; p: P[]; path?: number }[];
/** Cuts every corner twice, so a rough outline becomes round. */
const round = (p: P[]) => [0, 1].reduce((q) => q.flatMap(([x, z], i): P[] => { const [a, b] = q[(i + 1) % q.length]; return [[x * 0.75 + a * 0.25, z * 0.75 + b * 0.25], [x * 0.25 + a * 0.75, z * 0.25 + b * 0.75]]; }), p);
export const FIELDS = (data.fields as { id: number; p: P[] }[]).map((f) => (f.p.length < 20 ? { ...f, p: round(f.p) } : f));
export const BORDER = data.border as P[];
export const GROUND = data.ground;
export const FLOOR_H = 3.3;
export const BLOCK_H = 3.8; // floors of the college blocks are taller
const EDGE = 30; // the mapped boundary is rough, so you can go this far past it

// Names as people say them. OpenStreetMap has most of these with typos.
const SCOE = "SINHGAD COLLEGE OF ENGINEERING";
const NAMES: [id: number, name: string, block: Block][] = [
  [360291915, "C1 Electronics & Telecom", { style: "fins", board: SCOE, code: "C-1", depts: ["Electronics & Telecommunication"], door: { x: 166.4, z: -275 }, out: 2.4, photo: true }],
  [360291919, "C2 Engineering Sciences", { style: "fins", board: SCOE, code: "C-2", depts: ["Engineering Sciences"], door: { x: 168.8, z: -212 }, out: 2.4, photo: true }],
  [360291923, "C3 Computer & IT", { style: "fins", board: SCOE, code: "C-3", depts: ["Information Technology", "Computer Engineering"], door: { x: 149.4, z: -135 }, out: 2.4, aside: -8, from: { x: 144, z: -156 }, photo: true }],
  [360303604, "D1 Civil & Biotech", { style: "fins", board: SCOE, code: "D-1", depts: ["Civil Engineering"], door: { x: 205.45, z: -285 }, out: 3.1, photo: true }],
  [360303602, "D2 Mechanical", { style: "fins", board: SCOE, code: "D-2", door: { x: 215.45, z: -216.7 }, out: 4.9, raise: 1.5, steps: 9, from: { x: 205.6, z: -216.4 }, photo: true }],
  [360291921, "Cultural Center", { style: "hall", board: "SINHGAD CULTURAL CENTER", door: { x: 190.7, z: -165.6 }, out: 1.2, from: { x: 209, z: -160 } }],
  [360291918, "College of Pharmacy", { style: "fins", board: "SINHGAD COLLEGE OF PHARMACY", door: { x: 140.9, z: -86.6 }, out: 2.4, marathi: "सिंहगड कॉलेज ऑफ फार्मसी", photo: true }],
  [360291920, "College of Architecture", { style: "fins", board: "SINHGAD COLLEGE OF ARCHITECTURE", door: { x: 130.193, z: -35.129 }, out: 2.4, marathi: "सिंहगड कॉलेज ऑफ आर्किटेक्चर", from: { x: 121, z: -46 }, photo: true, colours: ["#d3a03c", "#8c2f35", "#c9ccc8", "#3f9c86"] }],
  [360291726, "Dental College", { style: "framed", board: "SINHGAD DENTAL COLLEGE AND HOSPITAL", door: { x: 98.4, z: -349.3 }, out: 2, from: { x: 106.5, z: -364 } }],
  [359998114, "Institute of Management", { style: "ledge", board: "SINHGAD INSTITUTE OF MANAGEMENT", door: { x: 100, z: 87.3 }, out: 3 }],
  // the compass in the street picture of its back side looks west with the building on the right: the back is south, so the porch looks north at the parking
  [359998115, "Kashibai Navale College of Engineering", { style: "ledge", board: "SMT. KASHIBAI NAVALE COLLEGE OF ENGINEERING", door: { x: 191, z: 91.09 }, out: 3.4, raise: 0.9, from: { x: 186, z: 70 } }],
];
// Read off a satellite map, so it can be a building off.
const FOOD = [31, 84];

/** Things the map does not have, placed with a satellite picture. `r` is the way you look coming out. */
/** The bank is in the corner of C1. */
export const BANK = { x: 170.5, z: -295.5, r: -Math.PI / 2 };
/**
 * Sinhgad Shopping Complex: low shops in a row on the north side of the road, each a step lower than the one east of it.
 * z is the shop front, looking south at the road; the raised path in front of it is LEDGE_D deep.
 */
export const SHOPS = [[137, 148, -319.6], [148, 159, -319.6], [164.5, 172.5, -320.6], [172.5, 180.5, -320.6], [182.5, 190.5, -321.8], [190.5, 198.3, -321.8]].map(([x0, x1, z]) => ({ x: (x0 + x1) / 2, z, w: x1 - x0 }));
export const SHOP_D = 6;
export const LEDGE_D = 1.3;
/** The low building across the road from C1, from a satellite picture: a hipped roof, a flat strip next to it, and a yard with a low wall. */
export const LODGE = { x: 142.3, z: -301, w: 8.6, d: 10.4, strip: 2.8, yard: { x: 126.75, w: 16.9, d: 11.2 }, annex: { x: 129.3, z: -293.5, w: 11.8, d: 3.6 } };
/** The flat court of grey stone between C1 and C2, at the top of the coloured steps. Its lower part is round, circles around x, z, and two low steps go up from there. */
export const PLAZA = { x: 171.5, z: -247, y: 50.3, rise: 0.15, r: [9.2, 9.85], x0: 169.98, x1: 191, z0: -257.6, z1: -236.7 };
const onPlaza = (x: number, z: number) => {
  if (x < PLAZA.x0 || x > PLAZA.x1 || z < PLAZA.z0 || z > PLAZA.z1) return;
  const d = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  return PLAZA.r.filter((r) => d > r).length;
};

/** Hanuman temple, on the road in front of Dental, with the second ground behind it. */
export const TEMPLE = { x: 109.5, z: -396, r: -Math.PI / 2 - 0.12 };
/** S.T.E. Society's Snacks Centre: a shed with a sheet roof against the north end of Dental. x, z is the middle of the front. */
export const SNACKS = { x: 89.7, z: -390.2, r: 1.773, w: 11, d: 7.5 };
/** Ganpati temple next to it, across the road from the Hanuman temple, on a white platform with steps at its north end. */
export const GANPATI = { x: 87.6, z: -400.9, r: 1.85, w: 9.4, d: 5.6, high: 0.95 };
/** Where people watch the sun go down: a floor two steps up from the road, and the top of the iron stairs. x, z is the middle of the far edge; you look south. */
export const SUNSET = { x: 112.7, z: -310.6, r: 0, w: 4.8, d: 2.7, rise: 0.15 };
/** The iron stairs from there down to the parking of Dental: three flights with a landing after each. */
export const IRON = { x: 113.7, w: 2.5, flights: 3, steps: 9, tread: 0.34, landing: 4.4 };
const FLIGHT = IRON.steps * IRON.tread + IRON.landing;
export const IRON_END = SUNSET.z + FLIGHT * IRON.flights - IRON.landing;
/** Next to it, after a photo and satellite pictures: a low wall with a fence, up to the corner of the yard. */
export const SUNSET_WALL: P[] = [[115.2, -311.8], [118.3, -309.6], [118.3, -306.6]];
/** The transformer stands inside the yard of the low building, which is always locked. */
export const TRANSFORMER = { x: 120.8, z: -303.6 };
export const DENTAL_PARKING: P[] = [[95.6, -311.2], [101, -311.4], [103.6, -306.6], [107.6, -304.4], [111.8, -308.8], [115.1, -308.8], [115.3, -286], [106, -284.5], [98.3, -280.5], [90.8, -280.5], [91.2, -300]];
/** It lies a whole floor lower than the road at the sunset point: a photo from the stairs looks down on the roofs of the two sheds. */
const PIT = 43.3;
export const BIKE_SHEDS = [{ x: 110, z: -297.2, w: 3.6, d: 5 }, { x: 98.9, z: -309.1, w: 4, d: 3.8 }];
export const PIT_WALL: P[] = [[115.5, -291.6], [115.4, -285.2], [106, -283.7], [99.2, -279.6], [97.7, -272.5]];
export const ROAD_WALL: P[] = [[90.6, -281.2], [88.2, -260.4], [81.9, -244.7], [76, -200.2]];
/** The road that goes on after the temples, between two rows of trees, and the bend at the end of it. */
export const TUNNEL: P[] = [[89, -409], [51, -438]];
export const BEND: P[] = [[51, -438], [21, -460]];
/** This far along a line, and this far to its right. */
export const along = ([[ax, az], [bx, bz]]: P[], d: number, off: number): Spot & { r: number } => {
  const len = Math.hypot(bx - ax, bz - az);
  const [ux, uz] = [(bx - ax) / len, (bz - az) / len];
  return { x: ax + ux * d - uz * off, z: az + uz * d + ux * off, r: Math.atan2(ux, uz) };
};
/** The road between C3 and the girls hostels. Everything on its east side is measured from here: x across the road to the east, z along it to the south. */
export const LANE: P[] = [[194, -148.7], [164.4, -12.5]];
export const lane = (x: number, z: number) => along(LANE, z, -x);
/** The girls hostels are not on the map: read off a satellite picture. Both have the same width, and one gate between them. */
export const GIRLS = { x0: 7, x1: 28, g1: [0, 66], g2: [74, 134], door: 20, gate: { z0: 68.2, z1: 71.4, x: 3.2 }, porch: { x: 11, end: 23, up: 8, rise: 0.17, tread: 0.32 } };
/** A long low shed on the road, just south of the gate. */
export const SVCP = { x0: 2.9, x1: 6.95, z0: 74.6, z1: 94.6 };
/** From the road between D1 and D2 up to STES Racing: a flat path, a flight, a landing with a way into both buildings, and another flight. Every step is a metre deep. `foot` is where the landing begins. */
export const RACING = { line: [[206.4, -250.1], [258, -253.1]] as P[], y: 51.92, rise: 0.17, walk: 5, low: 18, foot: 23, landing: 6, high: 10, end: 50, half: 1.8 };
export const racingStep = (d: number) => {
  const { y, rise, walk, low, foot, landing, high } = RACING;
  const n = d < foot + landing ? Math.min(low, Math.floor(d - walk) + 1) : low + Math.min(high, Math.floor(d - foot - landing) + 1);
  return y + rise * Math.max(0, n);
};
/** The sheds of STES Racing, from a satellite picture: x0, z0, x1, z1. The way ends at the first one. */
export const SHEDS = [[259, -271, 279.5, -249.6], [261, -248.6, 276, -231]];
/** A wall seen from outside: `x` and `z` are its left end, x runs along it to the right, z comes out of it. */
export const wallAt = (a: P, b: P) => ({ x: a[0], z: a[1], r: Math.atan2(a[1] - b[1], b[0] - a[0]), long: Math.hypot(b[0] - a[0], b[1] - a[1]) });
export const inFrame = (f: Pose, x: number, z: number): Spot => ({ x: f.x + x * Math.cos(f.r) + z * Math.sin(f.r), z: f.z - x * Math.sin(f.r) + z * Math.cos(f.r) });
/** College of Architecture: a raised way along its front, with stairs at the north end. The path next to it climbs to the road at the girls hostels. */
export const ARCH = { ...wallAt([133.2, -48.8], [127.9, -24.7]), up: 1.5, steps: 12, tread: 0.3, from: -0.6, to: 22, deep: 2.5, side: wallAt([131.9, -14.4], [155.6, -9.1]) };
export const PATHWAY: P[] = [[131, -57], [136, -58.6], [141.5, -62], [147, -60.3], [153, -58.3], [159, -59], [165.5, -56.4], [171, -56.6]];
export const PHARMACY = { ...wallAt([144, -100.3], [138.8, -77.5]), deep: 2.1, up: 0.26 };
/** Stairs through the palms between Pharmacy and C3, as long as it takes to reach the road at the top. */
export const CLIMB = { x: 145, z: -114.6, r: Math.atan2(0.9676, 0.2523), width: 3, tread: 0.36, walk: 7, count: 97 };
/** Between C3 and the Cultural Center: a yard as low as the road, and a round tower of stone in it. From its top you walk into C3. */
export const TOWER = { x: 168.4, z: -157.5, r: 2.9, y: 50.3, low: 47.1, yard: [[158.8, -170.4], [161.6, -171.6], [168.8, -162.6], [170.4, -162.2], [169.4, -154.6], [157.9, -157.6], [155.6, -160]] as P[], back: 170.6 };
/** The paved garden north of the Cultural Center: a round bed, a wall of stone at the back and stairs next to it. */
export const GARDEN = { y: 48.2, p: [[166.2, -198.6], [173, -199], [175.3, -193.4], [181, -193.4], [181, -184.4], [176.3, -184.4], [165.7, -184.1], [163.6, -185.6]] as P[], bed: { x: 172.6, z: -188, r: 2.5 }, back: 181.2 };
/** STES Rocketry, at the bottom of C2. */
export const ROCKETRY = { ...wallAt([167.9, -228.2], [169.3, -202.7]), at: 2.9, w: 5.4, deep: 0.8, path: 3.6 };
/** The multipurpose hall: glass between two wings. */
export const HALL = { ...wallAt([122.9, -5], [118.3, 12.9]), wing: 3.6, out: 1.6, id: 360291845 };
/** Post Graduate Studies of the College of Architecture: one floor on a base of stone, with stairs along it. */
export const PG = { ...wallAt([163.6, 5.85], [155.1, 61.05]), id: 365522063, y: 60.7, stairs: 46, count: 10, tread: 0.3, width: 1.05, landing: 1.3 };
/** Iron gates that stand open: the middle of the road, and which way you go through. */
export const GATES = [{ x: 153.4, z: 77.6, r: 1.424 }, { x: 160.9, z: 4, r: Math.PI + 0.17 }];
/** The red board with arrows on the way to the Institute of Management. */
export const ARROWS = { x: 158.6, z: -4.9, r: Math.PI + 0.2 };
/** The upper door of C3 at the round tower, the side of the Institute of Management with its stair tower, and the sweet shop in Dental (measured from its door). */
export const C3_BACK = { ...wallAt([173.8, -152.8], [157.7, -157.3]), at: 6.46 };
export const SIOM_SIDE = { ...wallAt([135.1, 114.3], [136.7, 89.6]), at: 19 };
export const CHITALE = { x: -6.6, w: 6.4 };
/** Red steps beside the road between the shops and the bank: four up, a landing with two benches, four more, another landing. `x` and `z` are the middle of the lowest step. */
export const RED = { x: 170, z: -310.1, width: 3.6, tread: 0.35, up: 4, landing: 16, rise: 0.15, bins: [175.85, 176.75], entry: { x: 170.6, z: -307.4 } };
/** The wall around SpringDale: ground, pool and school. The only way in is the gate next to Manju. */
export const COMPOUND: P[][] = [
  [[107.8, -381.3], [110, -379], [114.9, -370], [115.6, -350], [116.6, -333], [121, -328.4], [199.7, -328.4], [199.7, -323.2]],
  [[110.1, -402.8], [111, -412], [116, -430], [128, -439.5], [198, -417], [200, -428.5], [236, -414.5], [244, -405], [244, -377.5]],
  [[242.6, -356.8], [242.6, -336.8], [234.6, -336.8]],
  [[204.9, -323.2], [208, -323.2]],
];
export const COMPOUND_GATE = { x: 202.3, z: -323.2, w: 5.2 };
/** Courts between the white blocks and the cliff, north of the cricket ground. */
export const COURTS = [{ x: 0, z: -379, w: 15, d: 28 }, { x: 17, z: -379, w: 15, d: 28 }];
export const POOL = { x: 226, z: -353, w: 11, d: 27, round: { x: 211.5, z: -346, r: 5 } };
/** Low perimeter walls flanking the road between SpringDale football ground and the pool compound. */
// ponytail: traced from satellite photo; wall gaps keep the pool and ground landmarks reachable
export const POOL_WALL = [
  [205.6, -342.5, 0.35, 13],  // south-west wall beside round pool
  [205.6, -361, 0.35, 12],    // north-west wall beside pool entrance
  [220.5, -367.5, 29.8, 0.35], // north wall separating pool from Spring Dale school
];
export const SPRINGDALE_WALL = [
  [197.6, -357.5, 0.4, 9],
  [197.6, -393, 0.4, 46],
];
/**
 * A block of the boys hostel: four wings around a courtyard that you can walk into. x, z is the middle of its front, on the road.
 * ponytail: a link gave only how far east it is. This is the one block there that is big enough for a courtyard, so it is a guess.
 */
export const HOSTEL = { id: 1526029180, x: -62.35, z: 132.5, r: 2.9, w: 24.2, d: 32.4, wing: 6.2, way: { x: 2, w: 3.4 }, floors: 4 };
/** The canteen behind Kashibai Navale, above a stone wall along the road. */
export const CANTEEN = { x: 183, z: 118.6, w: 22, d: 5 };
/** The round stairwell next to it. */
export const STAIR = { x: 169.3, z: 114.6 };
export const TERRACE_WALL = { x: 191, z: 122.2, w: 70, d: 0.5 };
/** Steel barriers that stand around on the parking. */
export const BARRIERS = [[186, 77, 0.1], [189.4, 77.6, -0.1], [205, 72, 1.4], [205.4, 69, 1.6], [187.5, 60, 1.5], [207.6, -315.6, 0.5], [169.4, -308.6, Math.PI / 2]].map(([x, z, r]) => ({ x, z, r }));
export const SHED = { x: 59, z: -405, r: -0.62, w: 32, d: 9 };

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
  let [bx, bz, best] = [0, 0, Infinity];
  for (let i = closed ? 0 : 1; i < p.length; i++) {
    const a = p[(i || p.length) - 1];
    const ex = p[i][0] - a[0];
    const ez = p[i][1] - a[1];
    const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)));
    const px = a[0] + ex * t;
    const pz = a[1] + ez * t;
    const d = (x - px) * (x - px) + (z - pz) * (z - pz); // this runs a lot, and Math.hypot is slow
    if (d < best) [bx, bz, best] = [px, pz, d];
  }
  return { x: bx, z: bz, d: Math.sqrt(best) };
}
export const edgeNear = (b: Building, s: Spot) => nearest(b.p, s.x, s.z);

export const inBounds = (x: number, z: number) => inside(BORDER, x, z) || nearest(BORDER, x, z).d < EDGE;

export const BUILDINGS: Building[] = data.buildings.map((b) => {
  const p = b.p as P[];
  const known = NAMES.find(([id]) => id === b.id);
  const college = !!known;
  const block = known?.[2];
  // Only a few buildings have their floors on the map. The rest is a guess from the size.
  // the pink building and the white blocks at the cricket ground are counted on photos
  const counted = { 360497263: 5, 360291860: 5, 360291901: 5, 360291819: 5, 360291864: 5, 365522063: 1, 365522069: 2 }[b.id];
  // the map draws it up to the tar
  if (b.id === PG.id) { p[0] = [PG.x, PG.z]; p[4] = (({ x, z }): P => [x, z])(inFrame(PG, PG.long, 0)); }
  return { id: b.id, p, area: b.area, college, block, mid: middle(p), floors: counted ?? (block ? (block.style === "hall" ? 2 : 4) : b.floors ?? (college ? 5 : b.area > 700 ? 4 : b.area > 220 ? 3 : 1 + (b.id % 3))) };
});

const hostel = (id: number, [z0, z1]: number[], floors: number): Building => {
  const p = [[GIRLS.x0, z0], [GIRLS.x1, z0], [GIRLS.x1, z1], [GIRLS.x0, z1]].map(([x, z]): P => { const s = lane(x, z); return [s.x, s.z]; });
  return { id, p, area: 1300, floors, college: false, mid: middle(p) };
};
export const G1 = hostel(1, GIRLS.g1, 5);
export const G2 = hostel(2, GIRLS.g2, 4);
BUILDINGS.push(G1, G2);
// ids that end up without a water tank on the roof
export const RACING_SHEDS = SHEDS.map(([a, b, c, d], i): Building => ({ id: 4 + i * 4, base: racingStep(RACING.end), p: [[a, b], [c, b], [c, d], [a, d]], area: (c - a) * (d - b), floors: 1, college: false, mid: { x: (a + c) / 2, z: (b + d) / 2 } }));
BUILDINGS.push(...RACING_SHEDS);

/* ---------- hills ---------- */

const { x0, z0, step: S, nx, nz, h } = GROUND;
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
const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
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

const CC = BUILDINGS.find((b) => b.id === 360291921)!;
/** The stage: half its width, how deep, the edge in front, and the stairs. Measured from the middle of the front wall. */
export const OPEN_STAGE = { half: 5.6, deep: 6.2, front: 0.9, stairs: [-4.6, 4.6], rise: 0.24, tread: 0.32 };
function ccSpot(x: number, z: number): Spot {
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

/* ---------- what is where ---------- */

const CELL = 12;
const key = (x: number, z: number) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
const grid = new Map<number, { b: Building[]; t: Spot[] }>();
const cell = (k: number) => grid.get(k) ?? (grid.set(k, { b: [], t: [] }), grid.get(k)!);
for (const b of BUILDINGS) {
  if (b.id === HOSTEL.id) continue; // its wings follow below, with a way in
  const [xs, zs] = [b.p.map((q) => q[0]), b.p.map((q) => q[1])];
  const { half, deep } = OPEN_STAGE;
  // the stage is open: a bite out of the front
  const solidly = b === CC ? { ...b, p: b.p.flatMap((q, i): P[] => i === 4 ? [[half, 0], [half, -deep], [-half, -deep], [-half, 0]].map(([x, z]): P => { const s = ccSpot(x, z); return [s.x, s.z]; }) : [q]) } : b;
  for (let x = Math.min(...xs) - CELL; x < Math.max(...xs) + CELL * 2; x += CELL) for (let z = Math.min(...zs) - CELL; z < Math.max(...zs) + CELL * 2; z += CELL) cell(key(x, z)).b.push(solidly);
}
const around = (x: number, z: number) => grid.get(key(x, z));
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
/** The wall a door is in, and which way you look coming out of it. */
export function doorway({ p, block }: Building) {
  const { x, z } = block!.door;
  const gaps = p.map((q, i) => nearest([q, p[(i + 1) % p.length]], x, z, false).d);
  const wall = gaps.indexOf(Math.min(...gaps));
  const [[bx, bz], [ax, az]] = [p[wall], p[(wall + 1) % p.length]];
  return { wall, r: Math.atan2(az - bz, bx - ax) };
}
/** Pillars of a porch, or the front of the stage, measured from the door. */
export const porch = ({ style, out }: Block) => (style === "ledge" ? [-4.4, -1.8, 1.8, 4.4].map((x) => [x, out - 0.35, 0.5, 0.5]) : style === "hall" ? [-7.4, 7.4].map((x) => [x, 0.2, 3.6, 2]) : []);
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

const TRUNK = 0.35;
/** kind: 0 a wide rain tree, 1 a tall narrow one, 2 a dense dark ficus, 3 a royal palm, 4 a clump of small palms, 5 clipped into a ball. */
/** Nothing is planted here. */
const BARE: P[][] = [rect(168.5, -313, 185.5, -307.4), TOWER.yard, GARDEN.p, rect(164, -160, 190, -151), rect(176, -196, 190, -184), rect(162, -233, 169, -221), [[122, -21], [127, -14], [122.9, -5], [118.3, 12.9], [104, 9], [106, -14]], rect(150, 72, 158, 84)];
export type Tree = Spot & { s: number; kind: number };
/** The map has no trees, so these are planted: along the roads, between the road and the parking, and loosely over open ground. */
export const TREES: Tree[] = (() => {
  const roll = dice(29);
  const out: Tree[] = [];
  const plant = (x: number, z: number, gap: number, kind = roll() < 0.1 ? 3 : Math.floor(roll() * 3), view = 17, grown = 0) => {
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < gap)) return;
    if (!inBounds(x, z) || FIELDS.some((f) => inside(f.p, x, z) || nearest(f.p, x, z).d < 6)) return;
    if (inside(PARKING, x, z) || nearest(PARKING, x, z).d < 0.8 || ENTRIES.some((e) => Math.hypot(e.x - x, e.z - z) < 6)) return;
    let room = 9;
    for (const b of around(x, z)?.b ?? []) {
      const d = inside(b.p, x, z) ? 0 : nearest(b.p, x, z).d;
      if (d < 1) return;
      if (!b.low) room = Math.min(room, d);
    }
    if (room < 3.4) return;
    if (NAMES.some(([, , b]) => b.from && Math.hypot(b.from.x - x, b.from.z - z) < (grown && kind < 4 ? 7 : 12))) return;
    if (nearest(PATHWAY, x, z, false).d < 2.4 || BARE.some((p) => inside(p, x, z))) return;
    if (ROADS.some((r) => nearest(r.p, x, z, false).d < r.w / 2 + 1.6)) return;
    if (STEPS.some((f) => {
      const [dx, dz, s, c] = [x - f.x, z - f.z, Math.sin(f.r), Math.cos(f.r)];
      const up = dx * s + dz * c;
      return up > -10 && up < f.tread * f.levels.length + 2 && Math.abs(dx * c - dz * s) < f.width / 2 + 2.5;
    })) return;
    if (inside(YARD, x, z) || inside(DENTAL_PARKING, x, z) || nearest(DENTAL_PARKING, x, z).d < 1.5 || nearest(PIT_WALL, x, z, false).d < 1.2 || nearest(ROAD_WALL, x, z, false).d < 1.2 || (x > 116 && x < 137 && z > -315 && z < -290) || (x > 108 && x < 126 && z > -316 && z < -307)) return;
    if (COMPOUND.some((l) => nearest(l, x, z, false).d < 1.5) || nearest(TUNNEL, x, z, false).d < 10 || nearest(BEND, x, z, false).d < 7.5 || Math.hypot(SNACKS.x - x, SNACKS.z - z) < 9 || Math.hypot(GANPATI.x + 3 - x, GANPATI.z - z) < 9) return;
    if (COURTS.some((c) => Math.abs(c.x - x) < c.w / 2 + 2 && Math.abs(c.z - z) < c.d / 2 + 2) || Math.hypot(TEMPLE.x - 4 - x, TEMPLE.z - z) < 9 || Math.hypot(SUNSET.x - 6 - x, SUNSET.z + 6 - z) < 14 || (x > 203 && x < 236 && z > -370 && z < -337)) return;
    // keep the doors, the bank, the shops and the gate in sight
    if (Math.hypot(BANK.x - 5 - x, BANK.z - z) < 13 || (x > 123 && x < 149 && z > -308 && z < -294) || (x > 134 && x < 207 && z > -328 && z < -312) || (x > 135 && x < 150 && z > -313 && z < -305) || (x > 192 && x < 207 && z < -297 && z > -313) || (x > 159 && x < 203 && z > PLAZA.z0 - 1 && z < PLAZA.z1 + 1)) return;
    if (Math.hypot(GATE.x - x, GATE.z - z) < 15 || NAMES.some(([, , b]) => Math.hypot(b.door.x - x, b.door.z - z) < (b.code?.[0] === "D" ? 25 : view))) return;
    // next to a building there is less room for the crown
    out.push({ x, z, s: Math.min(0.85 + grown + roll() * 0.5, kind > 2 ? 9 : 0.35 + room * 0.11), kind });
  };
  // the green strip under the tall trees, along the wall of the parking
  CURB.forEach((c, i) => {
    const [ox, oz] = [-Math.cos(c.r), Math.sin(c.r)];
    plant(c.x + ox * 2.6, c.z + oz * 2.6, 3, [1, 4, 3, 0, 4, 1][i % 6], 9, 0.3);
    plant(c.x + ox * 5.4, c.z + oz * 5.4, 4, [4, 2, 4, 1][i % 4], 9, 0.25);
  });
  // palms behind the low wall between the blocks
  PLANTERS.forEach((c, i) => plant(c.x + Math.cos(c.r) * 1.5, c.z - Math.sin(c.r) * 1.5, 2.5, i % 4 === 2 ? 3 : 4, 7, 0.3));
  // behind the painted wall: a dark row of ficus, and palms around the hut
  PARAPET.forEach((c, i) => plant(c.x + Math.cos(c.r) * 3.2, c.z - Math.sin(c.r) * 3.2, 4, Math.hypot(c.x - HUT.x, c.z - HUT.z) < 28 ? [3, 3, 4][i % 3] : [2, 4, 2, 3][i % 4], 17, 0.6));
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
// tall dark trees between the road and the girls hostels, and around their gate
for (let i = 0; i < 10; i++) TREES.push({ ...lane(4.7, 6 + i * 6), s: 0.62 + (i % 3) * 0.08, kind: [1, 2, 1, 0][i % 4] });
for (const [x, z, s, kind] of [[6.3, 72.9, 0.5, 1], [4, 96.2, 0.6, 2], [3.6, 98, 0.4, 4], [4.7, 104, 0.7, 1], [4.7, 111, 0.65, 0], [4.7, 118, 0.7, 2], [4.7, 126, 0.7, 1], [30.6, -22, 0.8, 2], [33.4, -30, 0.9, 0]]) TREES.push({ ...lane(x, z), s, kind });
// palms on both sides of the way to STES Racing, and the tall one at the entrance of D2
for (const [i, d] of [3, 7, 11.5, 16, 20.6, 31.5, 35.5, 40, 44].entries()) for (const s of [-1, 1]) TREES.push({ ...along(RACING.line, d + (s > 0 ? 1.1 : 0), s * 3.1), s: 0.62 + ((i * 2 + s) % 3) * 0.1, kind: 4 });
TREES.push({ x: 210.4, z: -211.2, s: 0.55, kind: 3 });
// palms around the path at Architecture, along the stairs next to C3, and on both sides of the steps
for (let i = 1; i < PATHWAY.length - 1; i++) for (const s of [-1, 1]) {
  const [a, b] = [PATHWAY[i], PATHWAY[i + 1]];
  const p = along([a, b], (i % 2) + 1, s * 2.5);
  if (!BUILDINGS.some((q) => inside(q.p, p.x, p.z) || nearest(q.p, p.x, p.z).d < 1)) TREES.push({ x: p.x, z: p.z, s: 0.7 + ((i + s) % 3) * 0.12, kind: 4 });
}
for (let d = 3; d < 34; d += 3.4) for (const s of [-1, 1]) {
  const p = inFrame({ ...CLIMB, r: CLIMB.r - Math.PI / 2 }, d, s * (2.7 + (d % 2) * 0.2));
  if (!BUILDINGS.some((q) => inside(q.p, p.x, p.z) || nearest(q.p, p.x, p.z).d < 0.9)) TREES.push({ ...p, s: 0.62 + (d % 3) * 0.12, kind: 4 });
}
for (const [x, z, s, kind] of [[109, -8.5, 1.35, 1], [113, 13.5, 0.9, 1], [124.6, -9.4, 0.6, 4], [174.5, -186.2, 0.35, 5], [180, -240.6 + 2.6, 0.95, 4], [182.6, -237.8, 0.8, 4], [185, -238, 0.95, 4]]) TREES.push({ x, z, s, kind });
// tall trees across from Post Graduate Studies
for (let i = 0; i < 12; i++) { const p = inFrame(PG, 3 + i * 4.4, 8.4 + (i % 2) * 2.4); if (!BUILDINGS.some((q) => inside(q.p, p.x, p.z) || nearest(q.p, p.x, p.z).d < 1)) TREES.push({ ...p, s: 0.95 + (i % 3) * 0.12, kind: i % 3 === 1 ? 0 : 1 }); }
for (const t of BALLS) TREES.push({ ...t, s: 1, kind: 5 });
// palms along the front of Kashibai Navale
for (let x = 154; x < 219; x += 4.4) if (Math.abs(x - 191) > 8) TREES.push({ x, z: 89 + (x - 151) * 0.058 - 1.9, s: 0.75, kind: 4 });
// palms and hedges at the coloured steps, on the corner of C1, in front of D1 and around the low building
for (const [x, z, s, kind] of [[167.4, -254, 0.95, 4], [168.3, -251.2, 0.7, 4], [168.2, -242.8, 0.7, 4], [167.2, -240.2, 0.95, 4], [180.4, -256, 0.95, 4], [182.8, -255.7, 0.8, 4], [185, -256.2, 0.95, 4],
  ...[158.6, 161, 163.4].map((x, i) => [x, -309.4 + (i % 2) * 0.9, 0.95 + (i % 2) * 0.1, 4]),
  ...[172, 176, 180, 184, 188, 191.6].map((x, i) => [x, -305.6 - (i % 2) * (x < 185 ? 0.6 : 1.4), 0.85 + (i % 3) * 0.12, 4]),
  ...[-311, -308.4, -305.6, -302.4, -299.6].map((z, i) => [205.1, z, 0.6 + (i % 2) * 0.12, 4]),
  ...[-308.6, -302, -297.4, -293.4].map((z) => [148.6, z, 0.72, 4]), ...[128, 134, 140, 145].map((x, i) => [x, i < 2 ? -290.2 : -292.6, 0.75, i % 2 ? 4 : 2]),
]) TREES.push({ x, z, s, kind });
TREES.push(...[[184.5, 40], [213, 30], [213, 52], [212.5, 66]].map(([x, z], i) => ({ x, z, s: 0.8 + i * 0.05, kind: i % 3 })));
// a row of tall trees on both sides of the road after the temples
for (const side of [-1, 1]) for (let i = 0; i < 11; i++) {
  TREES.push({ ...along(TUNNEL, 7 + i * 3.6, side * (6.2 + (i % 2) * 1.2)), s: 1.15 + (i % 3) * 0.12, kind: i % 3 === 1 ? 0 : 1 });
  if (i % 3 === 0) TREES.push({ ...along(TUNNEL, 8.6 + i * 3.6, side * 4.7), s: 0.5, kind: 4 });
}
for (let i = 0; i < 9; i++) TREES.push({ ...along(BEND, 10 + i * 2.9, 5.8 + (i % 2) * 1.3), s: 1 + (i % 3) * 0.15, kind: 4 });
for (const d of [5, 14, 22]) TREES.push({ ...along(BEND, d, -8), s: 0.9, kind: d === 14 ? 3 : 2 });
// around the locked yard, on the bank next to the sunset point, and behind the stone wall
for (const [x, z, s, kind] of [[104, -310.4, 0.6, 2], [116.7, -304, 0.5, 2], [116.6, -299.5, 0.6, 1], [116.8, -295.5, 0.55, 2], [116.9, -290, 0.6, 1], [124.5, -309, 0.7, 2], [128.6, -309.4, 0.75, 0], [132.8, -309, 0.7, 2], [137, -309.6, 0.75, 1], [141.6, -309.2, 0.7, 2], [148.9, -306, 0.6, 2], [149, -299.5, 0.6, 0]]) TREES.push({ x, z, s, kind });
for (let i = 1; i < 9; i++) TREES.push({ x: 104 + i * 4.8, z: -279.6 + (i > 2 ? -0.8 : 0) - (i % 2) * 1.6, s: 0.9 + (i % 3) * 0.12, kind: [2, 0, 1][i % 3] }, { x: 120 + i * 3.5, z: -286.8 - (i % 2) * 1.5, s: 0.7 + (i % 3) * 0.08, kind: i % 3 });
// behind both temples, and along the wall of SpringDale
TREES.push({ x: 79.5, z: -400, s: 1.2, kind: 1 }, { x: 81, z: -405.5, s: 1.15, kind: 0 }, { x: 78, z: -394.5, s: 1.1, kind: 2 }, { x: 115.6, z: -391, s: 1.1, kind: 1 }, { x: 115.2, z: -400.5, s: 1.15, kind: 0 });
for (let i = 0; i < 13; i++) TREES.push({ x: 124 + i * 5.9, z: -332 - (i % 2) * 1.4, s: 1 + (i % 3) * 0.12, kind: i % 3 }, { x: 127 + i * 5.7, z: -339 - (i % 3), s: 0.95 + (i % 2) * 0.2, kind: (i + 1) % 3 });
for (let i = 0; i < 6; i++) TREES.push({ x: 119 + (i % 2) * 1.6, z: -336 - i * 6.6, s: 1 + (i % 3) * 0.1, kind: (i * 2) % 3 });
for (let i = 0; i < 11; i++) TREES.push({ x: 126 + i * 6.4, z: -435.2 + i * 2.05, s: 1 + (i % 3) * 0.1, kind: i % 3 });
for (let i = 0; i < 4; i++) TREES.push({ x: 115 + i * 2.6, z: -412 - i * 6, s: 1.05, kind: i % 3 });
for (let i = 0; i < 9; i++) if (i !== 6) TREES.push({ x: 194.6, z: -411 + i * 7.6, s: 0.8 + (i % 2) * 0.15, kind: i % 3 });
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

function route(from: Spot, to: Spot): Spot[] {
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
/** Stand on the road a little to the side of a door, so you see it and the wall it is in. */
function facing(door: Spot): Pose {
  let best = { x: 0, z: 0, off: Infinity };
  for (const { p, path } of ROADS)
    for (let i = 1; i < p.length && !path; i++) {
      const [[ax, az], [bx, bz]] = [p[i - 1], p[i]];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < len; d++) {
        const [x, z] = [ax + ((bx - ax) * d) / len, az + ((bz - az) * d) / len];
        const [dx, dz] = [door.x - x, door.z - z];
        const far = Math.hypot(dx, dz);
        const off = Math.abs(far - 17);
        if (off > 6 || off >= best.off || !free(x, z, 1)) continue;
        // nothing between you and the door, and room behind you for the camera
        let seen = true;
        for (let k = -8; k < far - 0.6 && seen; k += 0.5) seen = !buildingAt(x + (dx / far) * k, z + (dz / far) * k);
        if (seen) best = { x, z, off };
      }
    }
  return best.off < Infinity ? { x: best.x, z: best.z, r: Math.atan2(door.x - best.x, door.z - best.z) } : front(door);
}
const landmark = (name: string, mid: Spot, door?: "cafe"): Landmark => ({ ...front(mid), name, at: mid, ...(door && { door }) });
const food = BUILDINGS.map((b) => ({ b, d: Math.hypot(b.mid.x - FOOD[0], b.mid.z - FOOD[1]) })).sort((a, b) => a.d - b.d)[0].b;
export const CRICKET = FIELDS.map((f) => ({ ...f, mid: middle(f.p) })).find((f) => f.id === 218834889)!;

const LANDMARKS: Landmark[] = [
  ...NAMES.map(([id, name, block]) => {
    const { mid } = BUILDINGS.find((b) => b.id === id)!;
    const { door, from } = block;
    return { ...(from ? { ...from, r: Math.atan2(door.x - from.x, door.z - from.z) } : facing(door)), name, at: mid };
  }),
  { ...landmark("Cricket Ground", CRICKET.mid), x: CRICKET.mid.x, z: CRICKET.mid.z + 16, r: Math.PI },
  landmark("Polyhub Foodcourt", food.mid, "cafe"),
  { name: "Parking", at: { x: 130, z: -215 }, x: 144, z: -212, r: -2.1 },
  { name: "Hanuman Temple", at: TEMPLE, x: 98.5, z: -394.5, r: Math.PI / 2 },
  { name: "Ganpati Temple", at: GANPATI, x: 94.4, z: -402.8, r: GANPATI.r + Math.PI },
  { name: "Sunset Point", at: SUNSET, x: 112.7, z: -315, r: SUNSET.r },
  { name: "Dental Parking", at: { x: 104, z: -296 }, x: 108.5, z: -288.6, r: -2.6 },
  { name: "Sada Sundaram", at: BUILDINGS.find((b) => b.id === 360497263)!.mid, ...along(BEND, 1, 0) },
  { name: "SpringDale Gate", at: COMPOUND_GATE, x: 202.3, z: -316.5, r: Math.PI },
  { name: "Boys Hostel, A Block", at: { x: HOSTEL.x, z: HOSTEL.z }, x: -62.7, z: 125.7, r: HOSTEL.r + Math.PI },
  { name: "A Block Courtyard", at: { x: -66.2, z: 148.2 }, x: -67.2, z: 143.8, r: HOSTEL.r + Math.PI },
  { name: "Canteen", at: { x: CANTEEN.x, z: CANTEEN.z + 3 }, x: 168, z: 127, r: 2 },
  { name: "College Parking", at: { x: 199, z: 40 }, x: 196, z: 70, r: Math.PI },
  { name: "SpringDale Football Ground", at: { x: 151, z: -390 }, x: 150, z: -366, r: Math.PI },
  { name: "Swimming Pool", at: POOL, x: 216.5, z: -352, r: Math.PI / 2 },
  { name: "Spring Dale School", at: BUILDINGS.find((b) => b.id === 360291913)!.mid, x: 202.4, z: -392, r: Math.PI / 2 },
  { name: "North Block", at: BUILDINGS.find((b) => b.id === 360291879)!.mid, x: 286, z: -319.8, r: Math.PI - 0.25 },
  { name: "Central Bank", at: BANK, x: 160, z: -295.5, r: Math.PI / 2 },
  { name: "Snacks Centre", at: SNACKS, x: 96.8, z: -391.7, r: SNACKS.r + Math.PI },
  { name: "Shopping Complex", at: SHOPS[4], x: 188, z: -315.6, r: Math.PI },
  ...STEPS.filter((f) => f.name).map((f) => {
    const back = f.walls ? 5.5 : 1;
    return { name: f.name!, at: { x: f.x + Math.sin(f.r) * 6, z: f.z + Math.cos(f.r) * 6 }, x: f.x - Math.sin(f.r) * back, z: f.z - Math.cos(f.r) * back, r: f.r };
  }),
  { name: "Girls Hostel G1", at: G1.mid, ...lane(17, -15), r: lane(0, 0).r },
  { name: "Girls Hostel G2", at: G2.mid, ...lane(8, 70), r: lane(0, 0).r + Math.PI / 2 },
  { name: "S.V.C.P. Canteen", at: lane(3, 84), ...lane(-1.9, 73), r: lane(0, 0).r + 0.62 },
  { name: "SKN Main Office", at: BUILDINGS.find((b) => b.id === 360497336)!.mid, ...lane(31.8, -6), r: lane(0, 0).r + 0.35 },
  { name: "STES Rocketry", at: inFrame(ROCKETRY, ROCKETRY.at, 0), ...inFrame(ROCKETRY, ROCKETRY.at, 7), r: ROCKETRY.r + Math.PI },
  { name: "Multipurpose Hall", at: BUILDINGS.find((b) => b.id === HALL.id)!.mid, ...inFrame(HALL, HALL.long / 2 + 5, 11), r: HALL.r + Math.PI - 0.35 },
  { name: "Post Graduate Studies", at: BUILDINGS.find((b) => b.id === PG.id)!.mid, ...inFrame(PG, PG.stairs + 3, 3.6), r: PG.r + Math.PI + 0.45 },
  { name: "Round Tower", at: TOWER, x: 153.2, z: -164.5, r: 1.15 },
  { name: "STES Racing", at: RACING_SHEDS[0].mid, ...along(RACING.line, 44, 0) },
  { name: "Main Gate", at: GATE, x: GATE.x - Math.sin(GATE.r) * 11, z: GATE.z - Math.cos(GATE.r) * 11, r: GATE.r },
];

export const campus: Plan = { start: LANDMARKS[0], seats: [], landmarks: LANDMARKS, room: 150, walk: 3.6, run: 8, sight: 90, height, free, clear, step, route };
