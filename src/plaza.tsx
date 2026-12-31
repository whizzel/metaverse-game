import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, DoubleSide, TorusGeometry } from "three";
import { COLOURED, height, land, PLAZA, PLAZA_BEDS, PLAZA_THINGS, STEPS } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { gravel } from "./parking.tsx";
import { plazaSlabs } from "./paint.ts";
import { Hedge } from "./plants.tsx";
import { rail, treads } from "./rails.tsx";

/** The court between C1 and C2, after a photo: grey stone from wall to wall, two low round steps, a black railing with palms and bamboo behind it. */

const STONE = 4.2; // metres per picture, which has four by four stones
const { x0, x1, z0, z1, x: cx, z: cz, y, rise, r: rings } = PLAZA;
const FACE = [0.08, 0.08, 0.17, 0.17]; // the middle of one stone, for everything upright
const HIGH = y + rise * rings.length;
function ground() {
  const pile = new Pile();
  const [grey, edge, wall] = [new Color("#a9b8d2"), new Color("#a9a59e"), new Color("#a39d92")];
  const stone = (a: number[], b: number[], c: number[], d: number[]) => {
    pile.quad(a, b, c, d, grey);
    pile.uv.splice(-12, 12, ...[a, b, c, a, c, d].flatMap((p) => [p[0] / STONE, p[2] / STONE]));
  };
  const n = 84;
  // where each round step crosses this line, or the edge of the court when it does not
  const arcs = (z: number) => [x0, ...rings.map((r) => Math.max(x0, cx + Math.sqrt(Math.max(0, r * r - (z - cz) ** 2)))), x1];
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    const [p, q] = [arcs(a), arcs(b)];
    const outside = Math.abs((a + b) / 2 - cz) > rings[0];
    for (let k = outside ? 2 : 0; k < 3; k++) {
      const up = y + k * rise + 0.015;
      const [from, to] = outside ? [x0, x0] : [p[k], q[k]];
      stone([to, up, b], [q[k + 1], up, b], [p[k + 1], up, a], [from, up, a]);
      if (k && !outside) pile.quad([from, up - rise - 0.05, a], [to, up - rise - 0.05, b], [to, up, b], [from, up, a], edge, FACE);
    }
    // the edge above the road
    const top = (outside ? HIGH : y) + 0.015;
    if (Math.abs((a + b) / 2 - cz) > 2.2) pile.quad([x0, y - 3.4, a], [x0, y - 3.4, b], [x0, top, b], [x0, top, a], wall, FACE);
  }
  return pile.done();
}

/** The same thing on the other side of the court, at C2. */
const over = (v: number) => 2 * cz - v;
const curve = (line: number[][], up: number) => line.map(([a, b]) => [a, up, b]);
/** Black pipes on posts: three rails around the palms on both sides, and on the round beds at the steps. */
const railing = () => join([
  ...PLAZA_THINGS.rails.flatMap(([a, b, c, d]) => [[a, b, c, d], [a, over(b), c, over(d)]]).flatMap(([a, b, c, d]) => rail([[a, HIGH, b], [c, HIGH, d]], [0.3, 0.68, 1.05])),
  // the sloping ends at the round steps
  ...[PLAZA_THINGS.rails[0][1], over(PLAZA_THINGS.rails[0][1])].flatMap((b) => rail([[PLAZA_THINGS.rails[0][0] - 1.3, HIGH - 0.4, b], [PLAZA_THINGS.rails[0][0], HIGH, b]], [0.3, 0.68, 1.05])),
  ...PLAZA_BEDS.flatMap((line) => rail(curve(line, HIGH + 0.3), [0.3, 0.6], 1.4)),
  // along the flat way to the steps
  ...[-1, 1].flatMap((s) => rail([[COLOURED.x + 0.1, coloured.levels[0], cz + s * 2.17], [COLOURED.x + COLOURED.walk * COLOURED.tread, coloured.levels[0], cz + s * 2.17]], [0.55, 1.0], 1.5)),
]);

/** The coloured steps: a way of light blue tiles, six worn steps, a landing with the same tiles, ten more. Walls of concrete beside them go up in blocks. */
const coloured = STEPS[0];
function blue() {
  const pile = new Pile();
  const { walk, first, rest } = COLOURED;
  const [tile, worn, dark] = ["#b4d4ea", "#cbd9e2", "#93a1ab"].map((c) => new Color(c));
  treads(pile, coloured, (i) => (i < walk || (i >= walk + first - 1 && i < walk + first + rest) || i === coloured.levels.length - 1 ? tile : worn), dark, 1.5);
  return pile.done();
}
const blocks = (() => {
  const { x, tread, walk, first, rest, second } = COLOURED;
  const at = (i: number) => x + i * tread;
  const part = (from: number, to: number, step: number) => [-1, 1].map((s) => box(at(from), at(to), coloured.levels[from] - 2, coloured.levels[Math.min(coloured.levels.length - 1, step)] + 0.5, cz + s * 2.17 - 0.17, cz + s * 2.17 + 0.17));
  const top = walk + first + rest;
  return join([...part(walk, walk + first, walk + first), ...part(walk + first, top, top), ...part(top, top + 4, top + 4), ...part(top + 4, top + 7, top + 7), ...part(top + 7, top + second, top + second),
    // the thick ends at the road
    ...[-1, 1].map((s) => box(x + 0.1, x + 0.9, coloured.levels[0] - 1, coloured.levels[0] + 0.8, cz + s * 2.85 - 0.5, cz + s * 2.85 + 0.5))]);
})();
/** Low round walls, filled with earth. */
function beds() {
  const pile = new Pile();
  const [side, top, soil] = ["#b3ada2", "#8f8a80", "#6e5b3f"].map((c) => new Color(c));
  for (const line of PLAZA_BEDS) line.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = line[i];
    const [len, up] = [Math.hypot(bx - ax, bz - az), HIGH + 0.32];
    const [ox, oz] = [((bz - az) / len) * 0.15, (-(bx - ax) / len) * 0.15];
    for (const k of [-1, 1]) pile.quad([ax + ox * k, y - 0.3, az + oz * k], [bx + ox * k, y - 0.3, bz + oz * k], [bx + ox * k, up, bz + oz * k], [ax + ox * k, up, az + oz * k], side);
    pile.quad([ax - ox, up, az - oz], [bx - ox, up, bz - oz], [bx + ox, up, bz + oz], [ax + ox, up, az + oz], top);
    pile.quad([ax, up - 0.08, az], [bx, up - 0.08, bz], [x0, up - 0.08, bz], [x0, up - 0.08, az], soil);
  });
  return pile.done();
}
const green: Place[] = PLAZA_BEDS.flatMap((line, k) => Array.from({ length: 9 }, (_, i) => ({ x: x0 + 0.7 + (i % 3) * 0.62, z: cz + (k ? 1 : -1) * (4.7 + Math.floor(i / 3) * 1.7), y: HIGH + 0.55, r: i * 1.7, s: 0.8 + (i % 4) * 0.12, color: ["#5f9136", "#7fae3a", "#4c7a33"][i % 3] }))).filter((p) => p.x < 172.4);

/** The side door of C1: a folding grille in a white frame, two steps up from the court. */
const { door, bed } = PLAZA_THINGS;
const front = door.z + door.d / 2;
const slat = (x: number, turn: number): Part => [new BoxGeometry(0.025, 0.62, 0.02), x, 0, 0, 0, 0, turn];
const grille = join(Array.from({ length: 5 }, (_, j) => Array.from({ length: 9 }, (_, i) => [0.45, -0.45].map((t): Part => { const [g, x, , , , , r] = slat((i - 4) * 0.27, t); return [g, x, 0.3 + j * 0.54, 0, 0, 0, r]; }))).flat(2).concat(Array.from({ length: 10 }, (_, i): Part => [new BoxGeometry(0.03, 2.75, 0.03), (i - 4.5) * 0.27, 1.38, 0])));

const bench = (() => {
  const iron: Part[] = [-0.72, 0.72].flatMap((x): Part[] => [
    [new TorusGeometry(0.19, 0.022, 6, 16, 4.6).rotateY(Math.PI / 2), x, 0.2, 0.18],
    [new TorusGeometry(0.13, 0.02, 6, 14, 4.8).rotateY(Math.PI / 2), x, 0.6, 0.2],
    [new CylinderGeometry(0.022, 0.022, 0.5, 6), x, 0.22, -0.2, -0.15], [new CylinderGeometry(0.022, 0.022, 0.52, 6), x, 0.42, 0, Math.PI / 2],
    [new CylinderGeometry(0.022, 0.022, 0.55, 6), x, 0.68, -0.3, -0.22], [new TorusGeometry(0.07, 0.02, 6, 12, 5).rotateY(Math.PI / 2), x, 0.95, -0.41],
  ]);
  const slats: Part[] = [-0.16, -0.05, 0.06, 0.17].map((z): Part => [new BoxGeometry(1.5, 0.03, 0.08), 0, 0.45, z]);
  for (const [up, z] of [[0.62, -0.27], [0.75, -0.3], [0.88, -0.33]]) slats.push([new BoxGeometry(1.5, 0.08, 0.025), 0, up, z, -0.22]);
  return { iron: join(iron), slats: join(slats) };
})();

/** Tall bare canes that lean apart, like the ones behind the notice board. */
const bamboo: BufferGeometry = join(Array.from({ length: 17 }, (_, i): Part[] => {
  const [turn, lean, long] = [i * 2.4, 0.05 + (i % 5) * 0.035, 7 + (i % 4) * 0.9];
  const [sx, sz] = [Math.sin(turn), Math.cos(turn)];
  const at = 0.12 + (i % 6) * 0.08;
  const cane: Part = [new CylinderGeometry(0.018, 0.045, long, 6), sx * (at + (lean * long) / 2), (Math.cos(lean) * long) / 2 - 0.3, sz * (at + (lean * long) / 2), lean, turn];
  const twigs = [0.55, 0.7, 0.85].map((t, k): Part => [new CylinderGeometry(0.004, 0.012, 1.3, 4), sx * (at + lean * long * t) + Math.sin(turn + k * 2) * 0.45, long * t, sz * (at + lean * long * t) + Math.cos(turn + k * 2) * 0.45, 1.05, turn + k * 2]);
  return [cane, ...twigs];
}).flat());

/** The way from the court up to the road at D1. */
const WAY = [[x1 - 0.1, cz - 4.6], [x1 - 0.1, cz + 1.4], [202, cz - 0.4], [202, cz - 5.8]];

export function Plaza() {
  const path = useMemo(() => gravel(WAY, "#8f8a82", 0.05, 5), []);
  const made = useMemo(() => ({ ground: ground(), slabs: plazaSlabs(), rails: railing(), blue: blue(), beds: beds() }), []);
  const { bench: b, board, lamp } = PLAZA_THINGS;
  const on = (p: { x: number; z: number }) => [p.x, height(p.x, p.z), p.z] as [number, number, number];
  const sill = HIGH + 0.4;
  const dark = <meshStandardMaterial color="#1c1d1f" roughness={0.5} metalness={0.3} />;
  return (
    <>
      <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={made.slabs} roughness={0.92} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={path} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={made.rails} castShadow>{dark}</mesh>
      <mesh geometry={made.blue} castShadow receiveShadow><meshStandardMaterial vertexColors map={made.slabs} roughness={0.85} side={DoubleSide} /></mesh>
      <mesh geometry={blocks} castShadow receiveShadow><meshStandardMaterial color="#a79e92" roughness={0.95} /></mesh>
      <mesh geometry={made.beds} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <Hedge at={green} />
      {[0, 1].map((k) => { const z = (bed[1] + bed[3]) / 2; return <mesh key={k} position={[(bed[0] + bed[2]) / 2, HIGH + 0.04, k ? over(z) : z]} receiveShadow><boxGeometry args={[bed[2] - bed[0], 0.1, bed[3] - bed[1]]} /><meshStandardMaterial color="#6e5b3f" roughness={1} /></mesh>; })}
      {[0, 1].map((k) => (
      <group key={k} position={[door.x, sill, k ? over(front) : front]} rotation-y={k ? Math.PI : 0}>
        <mesh position={[0, 1.2, -0.75]} castShadow receiveShadow><boxGeometry args={[door.w, 4, 1.3]} /><meshStandardMaterial color="#ebe8e0" roughness={0.9} /></mesh>
        <mesh position={[0, 3.25, -0.55]} castShadow><boxGeometry args={[door.w + 0.5, 0.14, 1.9]} /><meshStandardMaterial color="#cfccc5" roughness={0.9} /></mesh>
        <mesh position={[0, 1.4, -0.09]}><planeGeometry args={[2.5, 2.8]} /><meshStandardMaterial color="#1c1a19" roughness={0.9} /></mesh>
        <mesh geometry={grille} position-z={-0.05}>{dark}</mesh>
        {[0, 1].map((i) => <mesh key={i} position={[0, (HIGH - sill) * (i ? 0.75 : 0.25) - 0.3, 0.3 + i * 0.35]} castShadow receiveShadow><boxGeometry args={[door.w + 0.2, 0.6, 0.7]} /><meshStandardMaterial color="#b5b0a6" roughness={0.9} /></mesh>)}
      </group>
      ))}
      <group position={on(b)} rotation-y={b.r}>
        <mesh geometry={bench.iron} castShadow><meshStandardMaterial color="#6d2a1c" roughness={0.6} /></mesh>
        <mesh geometry={bench.slats} castShadow receiveShadow><meshStandardMaterial color="#4b2f22" roughness={0.75} /></mesh>
      </group>
      {/* notice board: brown frame on two legs, white papers over a dark panel */}
      <group position={on(board)} rotation-y={board.r}>
        {[-0.66, 0.66].map((x) => <mesh key={x} position={[x, 0.95, 0]} castShadow><boxGeometry args={[0.08, 1.9, 0.08]} /><meshStandardMaterial color="#8a4a2c" roughness={0.7} /></mesh>)}
        <mesh position-y={1.28} castShadow><boxGeometry args={[1.4, 1.36, 0.07]} /><meshStandardMaterial color="#8a4a2c" roughness={0.7} /></mesh>
        <mesh position={[0, 1.28, 0.04]}><planeGeometry args={[1.24, 1.2]} /><meshStandardMaterial color="#1d222b" roughness={0.4} /></mesh>
        {[[-0.38, 1.6], [0, 1.58], [0.38, 1.61], [-0.36, 1.2], [0.05, 1.18]].map(([x, up], i) => <mesh key={i} position={[x, up, 0.046]} rotation-z={(i % 3 - 1) * 0.03}><planeGeometry args={[0.3, 0.38]} /><meshStandardMaterial color={i % 2 ? "#eeeae0" : "#f7f6f2"} roughness={0.9} /></mesh>)}
      </group>
      {/* the red board at C2 */}
      <group position={[board.x, HIGH, over(board.z)]} rotation-y={Math.PI}>
        {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 0.95, 0]} castShadow><boxGeometry args={[0.08, 1.9, 0.08]} /><meshStandardMaterial color="#4b5157" roughness={0.6} /></mesh>)}
        <mesh position-y={1.32} castShadow><boxGeometry args={[1.48, 1.2, 0.07]} /><meshStandardMaterial color="#4b5157" roughness={0.6} /></mesh>
        <mesh position={[0, 1.32, 0.04]}><planeGeometry args={[1.34, 1.06]} /><meshStandardMaterial color="#6d1d22" roughness={0.9} /></mesh>
        <mesh position={[-0.3, 1.52, 0.046]}><planeGeometry args={[0.3, 0.22]} /><meshStandardMaterial color="#eeeae0" roughness={0.9} /></mesh>
      </group>
      <group position={on(lamp)} rotation-y={lamp.r}>
        <mesh position-y={2.6} castShadow><cylinderGeometry args={[0.045, 0.07, 5.2, 8]} />{dark}</mesh>
        <mesh position={[0, 5.15, 0.4]} rotation-x={1.2} castShadow><cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />{dark}</mesh>
        <mesh position={[0, 5.3, 0.85]} rotation-x={0.2}><boxGeometry args={[0.26, 0.16, 0.5]} /><meshStandardMaterial color="#c9ccca" roughness={0.4} /></mesh>
      </group>
      <Many geometry={bamboo} at={[[186, -255.8], [179.6, -256.6], [168.6, -239], [181.5, -238], [185.6, -238.4]].map(([x, z], i) => ({ x, z, y: land(x, z), r: i * 1.3 }))}><meshStandardMaterial color="#a8894a" roughness={0.7} /></Many>
    </>
  );
}
