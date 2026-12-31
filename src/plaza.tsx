import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, TorusGeometry } from "three";
import { height, land, PLAZA, PLAZA_THINGS } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, Many, type Part } from "./furniture.tsx";
import { gravel } from "./parking.tsx";
import { plazaSlabs } from "./paint.ts";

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

/** Black pipes on posts: three rails. */
function railing() {
  const pipe = (long: number) => new CylinderGeometry(0.028, 0.028, long, 7);
  const parts: Part[] = [];
  for (const [a, b, c, d] of PLAZA_THINGS.rails) {
    const long = Math.hypot(c - a, d - b);
    const low = Math.min(height(a, b), height(c, d));
    const turn = Math.atan2(c - a, d - b);
    for (const up of [0.3, 0.68, 1.05]) parts.push([pipe(long), (a + c) / 2, low + up, (b + d) / 2, Math.PI / 2, turn]);
    const posts = Math.round(long / 1.7);
    for (let i = 0; i <= posts; i++) parts.push([pipe(1.2), a + ((c - a) * i) / posts, low + 0.48, b + ((d - b) * i) / posts]);
  }
  // the sloping end at the round steps
  const [a, b] = PLAZA_THINGS.rails[2];
  for (const up of [0.3, 0.68, 1.05]) parts.push([pipe(1.38), a - 0.65, HIGH + up - 0.2, b, 0, 0, Math.PI / 2 + 0.3]);
  parts.push([pipe(0.8), a - 1.3, HIGH + 0.28, b]);
  return join(parts);
}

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
  const made = useMemo(() => ({ ground: ground(), slabs: plazaSlabs(), rails: railing() }), []);
  const { bench: b, board, lamp } = PLAZA_THINGS;
  const on = (p: { x: number; z: number }) => [p.x, height(p.x, p.z), p.z] as [number, number, number];
  const sill = HIGH + 0.4;
  const dark = <meshStandardMaterial color="#1c1d1f" roughness={0.5} metalness={0.3} />;
  return (
    <>
      <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={made.slabs} roughness={0.92} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={path} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={made.rails} castShadow>{dark}</mesh>
      <mesh position={[(bed[0] + bed[2]) / 2, HIGH + 0.04, (bed[1] + bed[3]) / 2]} receiveShadow><boxGeometry args={[bed[2] - bed[0], 0.1, bed[3] - bed[1]]} /><meshStandardMaterial color="#6e5b3f" roughness={1} /></mesh>
      <group position={[door.x, sill, front]}>
        <mesh position={[0, 1.2, -0.75]} castShadow receiveShadow><boxGeometry args={[door.w, 4, 1.3]} /><meshStandardMaterial color="#ebe8e0" roughness={0.9} /></mesh>
        <mesh position={[0, 3.25, -0.55]} castShadow><boxGeometry args={[door.w + 0.5, 0.14, 1.9]} /><meshStandardMaterial color="#cfccc5" roughness={0.9} /></mesh>
        <mesh position={[0, 1.4, -0.09]}><planeGeometry args={[2.5, 2.8]} /><meshStandardMaterial color="#1c1a19" roughness={0.9} /></mesh>
        <mesh geometry={grille} position-z={-0.05}>{dark}</mesh>
        {[0, 1].map((i) => <mesh key={i} position={[0, (HIGH - sill) * (i ? 0.75 : 0.25) - 0.3, 0.3 + i * 0.35]} castShadow receiveShadow><boxGeometry args={[door.w + 0.2, 0.6, 0.7]} /><meshStandardMaterial color="#b5b0a6" roughness={0.9} /></mesh>)}
      </group>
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
      <group position={on(lamp)} rotation-y={lamp.r}>
        <mesh position-y={2.6} castShadow><cylinderGeometry args={[0.045, 0.07, 5.2, 8]} />{dark}</mesh>
        <mesh position={[0, 5.15, 0.4]} rotation-x={1.2} castShadow><cylinderGeometry args={[0.03, 0.03, 0.9, 6]} />{dark}</mesh>
        <mesh position={[0, 5.3, 0.85]} rotation-x={0.2}><boxGeometry args={[0.26, 0.16, 0.5]} /><meshStandardMaterial color="#c9ccca" roughness={0.4} /></mesh>
      </group>
      <Many geometry={bamboo} at={[[186, -255.8], [179.6, -256.6], [168.6, -239]].map(([x, z], i) => ({ x, z, y: land(x, z), r: i * 1.3 }))}><meshStandardMaterial color="#a8894a" roughness={0.7} /></Many>
    </>
  );
}
