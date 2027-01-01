import data from "./map.json" with { type: "json" };
import type { Pose, Spot } from "../plan.ts";

/** The campus: buildings, roads and hills from OpenStreetMap and height data (see scripts/build-campus.mjs). x is east, z is south. */

export type P = [number, number];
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
export const NAMES: [id: number, name: string, block: Block][] = [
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
export const FOOD = [31, 84];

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
export const onPlaza = (x: number, z: number) => {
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
export const FLIGHT = IRON.steps * IRON.tread + IRON.landing;
export const IRON_END = SUNSET.z + FLIGHT * IRON.flights - IRON.landing;
/** Next to it, after a photo and satellite pictures: a low wall with a fence, up to the corner of the yard. */
export const SUNSET_WALL: P[] = [[115.2, -311.8], [118.3, -309.6], [118.3, -306.6]];
/** The transformer stands inside the yard of the low building, which is always locked. */
export const TRANSFORMER = { x: 120.8, z: -303.6 };
export const DENTAL_PARKING: P[] = [[95.6, -311.2], [101, -311.4], [103.6, -306.6], [107.6, -304.4], [111.8, -308.8], [115.1, -308.8], [115.3, -286], [106, -284.5], [98.3, -280.5], [90.8, -280.5], [91.2, -300]];
/** It lies a whole floor lower than the road at the sunset point: a photo from the stairs looks down on the roofs of the two sheds. */
export const PIT = 43.3;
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

export const middle = (p: P[]): Spot => ({ x: p.reduce((s, q) => s + q[0], 0) / p.length, z: p.reduce((s, q) => s + q[1], 0) / p.length });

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
export function nearest(p: P[], x: number, z: number, closed = true) {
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
