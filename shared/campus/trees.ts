import { dice, type Spot } from "../plan.ts";
import { ENTRIES, HUT, PARKING, rect, STEPS } from "./ground.ts";
import { along, BANK, BEND, BUILDINGS, CLIMB, COMPOUND, COURTS, DENTAL_PARKING, FIELDS, GANPATI, GARDEN, inBounds, inFrame, inside, lane, NAMES, nearest, type P, PATHWAY, PG, PIT_WALL, PLAZA, RACING, ROAD_WALL, ROADS, SNACKS, SUNSET, TEMPLE, TOWER, TUNNEL } from "./map.ts";
import { around, BALLS, cell, CURB, GATE, key, PARAPET, PLANTERS, YARD } from "./obstacles.ts";

/** Where the trees stand. */

export const TRUNK = 0.35;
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
