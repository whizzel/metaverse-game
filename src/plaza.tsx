import { useMemo } from "react";
import { BoxGeometry, type BufferGeometry, Color, CylinderGeometry, TorusGeometry } from "three";
import { height, land, PLAZA, PLAZA_THINGS, STEPS } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, Many, type Part } from "./furniture.tsx";
import { gravel } from "./parking.tsx";
import { plazaSlabs } from "./paint.ts";

/** The foot of the coloured steps, after a photo: grey stone, two low round steps, a black railing with palms and bamboo behind it. */

const STONE = 4.2; // metres per picture, which has four by four stones
const { x0, x1, z0, z1, x: cx, z: cz, y, rise, r: rings } = PLAZA;
function ground() {
  const pile = new Pile();
  const [grey, edge] = [new Color("#a9b8d2"), new Color("#a9a59e")];
  const stone = (a: number[], b: number[], c: number[], d: number[]) => {
    pile.quad(a, b, c, d, grey);
    pile.uv.splice(-12, 12, ...[a, b, c, a, c, d].flatMap((p) => [p[0] / STONE, p[2] / STONE]));
  };
  // the lower part goes on to the walls of C1 and C2
  for (let z = z0 - 2.8; z < z1 + 1.7; z += 0.5) for (let x = x0; x < x1 - 0.1; x += 0.88) {
    const at = (x: number, z: number) => [x, land(x, z) + 0.09, z];
    if (x + 0.88 > 167 && (z < z0 || z >= z1 - 0.01)) continue;
    stone(at(x, z + 0.5), at(x + 0.88, z + 0.5), at(x + 0.88, z), at(x, z));
  }
  const n = 30;
  const zs = Array.from({ length: n + 1 }, (_, i) => z0 + ((z1 - z0) * i) / n);
  for (let i = 0; i < n; i++) {
    const [a, b] = [zs[i], zs[i + 1]];
    rings.forEach((r, k) => {
      const arc = (z: number) => cx - Math.sqrt(r * r - (z - cz) ** 2);
      const up = y + (k + 1) * rise + 0.012;
      const [m, w] = [arc(a), arc(b)];
      stone([w, up, b], [x1, up, b], [x1, up, a], [m, up, a]);
      pile.quad([m, up - rise - 0.1, a], [w, up - rise - 0.1, b], [w, up, b], [m, up, a], edge);
    });
  }
  return pile.done();
}

/** Black pipes on posts: three rails, and a lower end that leans down to the first step. */
function railing() {
  const x = x1 - 0.2;
  const top = y + rise * 2;
  const pipe = (long: number) => new CylinderGeometry(0.028, 0.028, long, 7);
  const parts: Part[] = [];
  PLAZA_THINGS.rails.forEach(([a, b]) => {
    for (const up of [0.3, 0.68, 1.05]) parts.push([pipe(b - a), x, top + up, (a + b) / 2, Math.PI / 2]);
    const posts = Math.round((b - a) / 1.7);
    for (let i = 0; i <= posts; i++) parts.push([pipe(1.1), x, top + 0.52, a + ((b - a) * i) / posts]);
    // the sloping end, next to the flight
    const [s, e] = cz - b > 0 ? [b, 1] : [a, -1];
    for (const up of [0.3, 0.68, 1.05]) parts.push([pipe(1.38), x - 0.65, top + up - 0.2, s + e * 0.02, 0, 0, Math.PI / 2 + 0.3]);
    parts.push([pipe(0.75), x - 1.3, top + 0.32, s + e * 0.02]);
  });
  return join(parts);
}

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

/** The way from the top of the coloured steps to the road at D1. */
const top = STEPS[0].x + STEPS[0].levels.length * STEPS[0].tread;
const WAY = [[top - 0.1, cz - 1.7], [top - 0.1, cz + 1.7], [204, cz + 1.7], [204, cz - 1.7]];

export function Plaza() {
  const path = useMemo(() => gravel(WAY, "#8f8a82", 0.05, 5), []);
  const made = useMemo(() => ({ ground: ground(), slabs: plazaSlabs(), rails: railing() }), []);
  const { bench: b, board, lamp } = PLAZA_THINGS;
  const on = (p: { x: number; z: number }) => [p.x, height(p.x, p.z), p.z] as [number, number, number];
  const dark = <meshStandardMaterial color="#1c1d1f" roughness={0.5} metalness={0.3} />;
  return (
    <>
      <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={made.slabs} roughness={0.92} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={path} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-14} polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={made.rails} castShadow>{dark}</mesh>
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
      <Many geometry={bamboo} at={[[171.2, -241.6], [172, -254.4]].map(([x, z], i) => ({ x, z, y: land(x, z), r: i * 1.3 }))}><meshStandardMaterial color="#a8894a" roughness={0.7} /></Many>
    </>
  );
}
