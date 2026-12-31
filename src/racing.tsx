import { useMemo } from "react";
import { BoxGeometry, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry } from "three";
import { along, FLOOR_H, RACING, RACING_WALLS, racingStep, SHEDS } from "../shared/campus.ts";
import { dice } from "../shared/plan.ts";
import { Pile } from "./campus.tsx";
import { join, type Part, type Place } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { plate, plazaSlabs, shutter } from "./paint.ts";
import { Hedge } from "./plants.tsx";

/** The way up to STES Racing between D1 and D2, after a photo: red tiles, low walls with black pipes, bushes and palms. Measured along its line: x to the left (north), z on and up. */

const { line, walk, foot, landing, end, half, rise } = RACING;
const { x: X, z: Z, r: TURN } = along(line, 0, 0);
const MID = racingStep(foot + 1);
const TOP = racingStep(end);
const FACE = [0.08, 0.08, 0.17, 0.17]; // the middle of one stone, for everything upright

function tiles() {
  const pile = new Pile();
  const [red, worn, edge, stone, plain] = ["#c4705a", "#b0604c", "#7d4a3c", "#a39d92", "#b9b2a6"].map((c) => new Color(c));
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, c: Color) => pile.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, [x0 / 2.4, z1 / 2.4, x1 / 2.4, z0 / 2.4]);
  for (let d = 0; d < end; d++) {
    const y = racingStep(d + 0.5) + 0.01;
    const wide = d >= foot && d < foot + landing ? 4.7 : half;
    flat(-wide, wide, d, d + 1, y, d < walk ? plain : d % 3 ? red : worn);
    const before = d ? racingStep(d - 0.5) : y - rise - 0.3;
    if (y - before > 0.05) pile.quad([half, before - 0.05, d], [-half, before - 0.05, d], [-half, y, d], [half, y, d], edge, FACE);
  }
  // the place in front of the first shed
  flat(-half, half, end, end + 2.4, TOP + 0.01, red);
  // the walls: they go up in a straight line, not in steps
  for (const [a, b] of RACING_WALLS) for (const s of [-1, 1]) {
    const [x0, x1] = [s * half, s * (half + 0.32)].sort((p, q) => p - q);
    const up = (d: number) => racingStep(Math.max(0.1, d - 0.5)) + 0.42;
    for (let d = a; d < b - 0.01; d += (b - a) / 17) {
      const e = d + (b - a) / 17;
      const [p, q] = [up(d), up(e)];
      for (const x of [x0, x1]) pile.quad([x, p - 1.4, d], [x, q - 1.4, e], [x, q, e], [x, p, d], stone, FACE);
      pile.quad([x0, p, d], [x0, q, e], [x1, q, e], [x1, p, d], stone, FACE);
    }
    for (const d of [a, b]) pile.quad([x0, up(d) - 1.4, d], [x1, up(d) - 1.4, d], [x1, up(d), d], [x0, up(d), d], stone, FACE);
  }
  return pile.done();
}

const pipes = join(RACING_WALLS.flatMap(([a, b]) => [-1, 1].flatMap((s) => {
  const parts: Part[] = [];
  const x = s * (half + 0.16);
  const n = Math.round((b - a) / 2.8);
  const at = (i: number) => a + 0.2 + ((b - a - 0.4) * i) / n;
  const y = (d: number) => racingStep(Math.max(0.1, d - 0.5)) + 0.42;
  for (let i = 0; i <= n; i++) {
    parts.push([new CylinderGeometry(0.035, 0.035, 0.9, 8), x, y(at(i)) + 0.45, at(i)]);
    if (i === n) continue;
    const [p, q] = [at(i), at(i + 1)];
    for (const up of [0.42, 0.88]) parts.push([new CylinderGeometry(0.03, 0.03, Math.hypot(q - p, y(q) - y(p)) + 0.04, 8), x, (y(p) + y(q)) / 2 + up, (p + q) / 2, Math.PI / 2 - Math.atan2(y(q) - y(p), q - p)]);
  }
  return parts;
})));

/** A door in the side of D1 or D2, with three steps up to it. x is along the wall, z out of it. */
const portal = {
  white: join([box(-1.4, 1.4, -1, 3.5, -2.2, 0), box(-1.7, 1.7, 3.3, 3.45, -2.2, 0.7)]),
  steps: join([0, 1].map((i) => box(-1.5, 1.5, -0.6, 0.17 * (i + 1), 0, 0.8 - i * 0.38))),
  dark: join([box(-1, 1, 0.34, 2.75, 0, 0.03)]),
  bars: join(Array.from({ length: 9 }, (_, i) => box(-0.98 + i * 0.24, -0.95 + i * 0.24, 0.34, 2.75, 0.04, 0.07)).concat([box(-1, 1, 1.5, 1.56, 0.04, 0.08)])),
};

const bushes: Place[] = (() => {
  const roll = dice(173);
  const out: Place[] = [];
  for (const [a, b] of RACING_WALLS) for (let d = a + 0.5; d < b; d += 1.05) for (const s of [-1, 1]) {
    const spot = along(line, d, s * (half + 0.85 + roll() * 0.25));
    out.push({ x: spot.x, z: spot.z, y: racingStep(d) + 0.4, r: roll() * 6, s: [0.95, 0.9 + roll() * 0.5, 0.95], color: ["#7fae3a", "#9cbb3e", "#5f9136", "#b3c74a"][Math.floor(roll() * 4)] });
  }
  return out;
})();

/** Sheds with sheet roofs. ponytail: only their roofs are known, from above; redo the front from a photo */
const sheds = SHEDS.map(([x0, z0, x1, z1], i) => {
  const [w, d] = [x1 - x0, z1 - z0];
  const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const slope = Math.atan2(1.5, w / 2);
  const sheet = (s: number, up: number, h: number, long: number, at: number): Part => [new BoxGeometry(w / 2 / Math.cos(slope) + 0.5, h, long), cx + (s * w) / 4, FLOOR_H + 0.95 + up, at, 0, 0, -s * slope];
  return {
    walls: join([box(x0, x1, -3, FLOOR_H + 0.2, z0, z1)]),
    roof: join([-1, 1].flatMap((s) => [sheet(s, 0, 0.06, d + 0.8, cz), ...Array.from({ length: Math.floor(d / 0.8) }, (_, k) => sheet(s, 0.05, 0.06, 0.1, z0 + 0.4 + k * 0.8))])),
    gable: join([-1, 1].flatMap((s) => Array.from({ length: 5 }, (_, k): Part => { const half = (w / 2) * (1 - k / 5); return box(cx - half, cx + half, FLOOR_H + 0.15 + k * 0.29, FLOOR_H + 0.46 + k * 0.29, s < 0 ? z0 : z1 - 0.1, s < 0 ? z0 + 0.1 : z1); }))),
    color: i ? "#6d6460" : "#8b4a3b",
  };
});
const tyre = join([0, 1, 2, 3].map((i): Part => [new CylinderGeometry(0.3, 0.3, 0.2, 16), 0, 0.1 + i * 0.21, (i % 2) * 0.04]));

export function Racing() {
  const m = useMemo(() => ({ tiles: tiles(), slabs: plazaSlabs(), shutter: shutter(), board: plate(1024, 192, "#17233f", "#f4f4ef", [["STES RACING", 118, 102]]) }), []);
  const look = (color: string, roughness = 0.9) => <meshStandardMaterial color={color} roughness={roughness} />;
  const [x0, z0, , z1] = SHEDS[0];
  const face = -Math.PI / 2;
  return (
    <>
      <group position={[X, 0, Z]} rotation-y={TURN}>
        <mesh geometry={m.tiles} castShadow receiveShadow><meshStandardMaterial vertexColors map={m.slabs} roughness={0.7} side={DoubleSide} /></mesh>
        <mesh geometry={pipes} castShadow>{look("#1c1d1f", 0.5)}</mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 3.95, MID, foot + landing / 2]} rotation-y={(-s * Math.PI) / 2}>
            <mesh geometry={portal.white} castShadow receiveShadow>{look("#e9e6de")}</mesh>
            <mesh geometry={portal.steps} castShadow receiveShadow>{look("#a8604e")}</mesh>
            <mesh geometry={portal.dark}>{look("#1c1a19")}</mesh>
            <mesh geometry={portal.bars}>{look("#33302d", 0.5)}</mesh>
          </group>
        ))}
      </group>
      <Hedge at={bushes} />
      <group position-y={TOP}>
        {sheds.map((s, i) => (
          <group key={i}>
            <mesh geometry={s.walls} castShadow receiveShadow>{look("#d8d0bf")}</mesh>
            <mesh geometry={s.gable}>{look("#cfc6b4")}</mesh>
            <mesh geometry={s.roof} castShadow receiveShadow>{look(s.color, 0.7)}</mesh>
          </group>
        ))}
        {[-253.1, -259.5, -266].map((z) => <mesh key={z} position={[x0 - 0.03, 1.5, z]} rotation-y={face}><planeGeometry args={[3.8, 3]} /><meshStandardMaterial map={m.shutter} roughness={0.6} metalness={0.2} /></mesh>)}
        <mesh position={[x0 - 0.5, 3.65, (z0 + z1) / 2 + 7.2]} rotation-y={face} castShadow><boxGeometry args={[5.2, 1, 0.08]} />{look("#17233f")}</mesh>
        <mesh position={[x0 - 0.55, 3.65, (z0 + z1) / 2 + 7.2]} rotation-y={face}><planeGeometry args={[5.1, 0.95]} /><meshStandardMaterial map={m.board} roughness={0.5} /></mesh>
        {[-256.1, -256.8].map((z) => <mesh key={z} geometry={tyre} position={[x0 - 0.45, 0, z]} castShadow>{look("#1a1a1b")}</mesh>)}
      </group>
    </>
  );
}

/** The entrance of D2, after a photo: nine wide steps with painted squares under the porch, a door you can look through, and the names on the balconies. Measured from the door; the floor is y = 0. */
const UP = 1.5;
const COUNT = 9;
const TREAD = 0.3;
const FOOT = 6.3;
function painted() {
  const pile = new Pile();
  const roll = dice(89);
  const [pale, dark, green, orange, tan, top] = ["#cfc3a4", "#23262b", "#4fae3f", "#d9764a", "#b9a878", "#a29a87"].map((c) => new Color(c));
  for (let i = 0; i < COUNT; i++) {
    const [z, y0, y1] = [FOOT - i * TREAD, -UP - 0.08 + (UP * i) / COUNT, -UP - 0.08 + (UP * (i + 1)) / COUNT];
    pile.quad([-4, y1 + 0.01, z], [4, y1 + 0.01, z], [4, y1 + 0.01, i === COUNT - 1 ? 0 : z - TREAD], [-4, y1 + 0.01, i === COUNT - 1 ? 0 : z - TREAD], top);
    // the lowest three are bare, the squares are worn
    for (let k = 0; k < 24; k++) {
      const n = roll();
      const c = i < 3 ? top.clone().multiplyScalar(0.8) : n < 0.34 ? dark : n < 0.5 ? green : n < 0.6 ? orange : n < 0.7 ? tan : pale;
      const [a, b] = [-4 + k / 3, -4 + (k + 1) / 3];
      pile.quad([a, y0 - 0.1, z + 0.004], [b, y0 - 0.1, z + 0.004], [b, y1 + 0.01, z + 0.004], [a, y1 + 0.01, z + 0.004], c.clone().multiplyScalar(0.9 + roll() * 0.15));
    }
  }
  return pile.done();
}
const cheeks = join([-4.15, 4.15].map((x) => box(x - 0.15, x + 0.15, -UP - 1, 2.8, 3.4, 5)));
const frames = join([
  box(-0.95, -0.75, 0, 2.5, 0.05, 0.14), box(0.75, 0.95, 0, 2.5, 0.05, 0.14), box(-0.95, 0.95, 2.38, 2.55, 0.05, 0.14),
  ...[-1.55, 1.55].flatMap((x) => [...[-0.48, 0, 0.48].map((d) => box(x + d - 0.02, x + d + 0.02, 1.05, 2.4, 0.05, 0.1)), ...[1.05, 1.5, 1.95, 2.4].map((y) => box(x - 0.5, x + 0.5, y - 0.02, y + 0.02, 0.05, 0.1))]),
]);
const potted = join(Array.from({ length: 10 }, (_, i): Part => [new IcosahedronGeometry(0.13, 0), (i < 6 ? -0.45 : 0.35) + Math.sin(i * 2.4) * 0.15, 0.2 + (i % 6) * 0.17, 0.09, i, i]));

export function D2Front() {
  const m = useMemo(() => ({
    steps: painted(),
    production: plate(512, 128, "#e8ecef", "#24407f", [["DEPARTMENT OF", 40, 40], ["PRODUCTION ENGINEERING", 40, 88]]),
    mechanical: plate(512, 128, "#e8ecef", "#24407f", [["DEPARTMENT OF", 40, 40], ["MECHANICAL ENGINEERING", 40, 88]]),
    big: plate(1024, 128, "#c9c6ba", "#3a5290", [["MECHANICAL ENGINEERING", 78, 68]]),
    chemical: plate(1024, 192, "#c9c6ba", "#8395b8", [["DEPT OF", 62, 52], ["CHEMICAL ENGINEERING", 70, 130]]),
    inside: plate(512, 512, "#dfe6e4", "#24407f", [["DEPARTMENT OF", 34, 70], ["PRODUCTION ENGINEERING", 34, 110], ["SINHGAD COLLEGE OF ENGINEERING", 24, 220]]),
  }), []);
  const sign = (map: ReturnType<typeof plate>, w: number, h: number, y: number, z: number) => <mesh position={[0, y, z]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} roughness={0.7} /></mesh>;
  return (
    <>
      <mesh geometry={m.steps} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <mesh geometry={cheeks} castShadow receiveShadow><meshStandardMaterial color="#d3cdbf" roughness={0.95} /></mesh>
      <mesh position={[0, 1.35, 0.04]}><planeGeometry args={[4.4, 2.7]} /><meshStandardMaterial color="#6f625a" roughness={0.95} /></mesh>
      {/* the light court behind the open door */}
      <mesh position={[0, 1.2, 0.06]}><planeGeometry args={[1.6, 2.4]} /><meshStandardMaterial map={m.inside} emissive="#5a5f5c" emissiveMap={m.inside} roughness={0.9} /></mesh>
      {[-1.55, 1.55].map((x) => <mesh key={x} position={[x, 1.72, 0.05]}><planeGeometry args={[1, 1.35]} /><meshStandardMaterial color="#b9c1bf" roughness={0.3} /></mesh>)}
      <mesh geometry={potted}><meshStandardMaterial color="#4c8a3c" roughness={0.9} flatShading /></mesh>
      <mesh geometry={frames}><meshStandardMaterial color="#17181a" roughness={0.6} /></mesh>
      {sign(m.big, 4.2, 0.52, 8.02, 0.32)}
      {sign(m.production, 2, 0.5, 8.6, 0.34)}
      {sign(m.mechanical, 2, 0.5, 12.2, 0.34)}
      {sign(m.chemical, 4.2, 0.6, 14.84, 0.05)}
    </>
  );
}
