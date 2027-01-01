import type { Landmark, Pose, Spot } from "../plan.ts";
import { STEPS } from "./ground.ts";
import { along, BANK, BEND, BUILDINGS, CANTEEN, COMPOUND_GATE, FIELDS, FOOD, G1, G2, GANPATI, HALL, HOSTEL, inFrame, lane, middle, NAMES, nearest, PG, POOL, RACING, RACING_SHEDS, ROADS, ROCKETRY, SHOPS, SNACKS, SUNSET, TEMPLE, TOWER } from "./map.ts";
import { buildingAt, GATE } from "./obstacles.ts";
import { free } from "./walking.ts";

/** The places people know, and where you arrive when you go there. */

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

export const LANDMARKS: Landmark[] = [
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
