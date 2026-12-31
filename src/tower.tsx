import { useMemo } from "react";
import { type CanvasTexture, ConeGeometry, CylinderGeometry, DoubleSide } from "three";
import { BLOCK_H, baseOf, BUILDINGS, C3_BACK, GARDEN, height, inFrame, land, ROCKETRY, TOWER, wallAt } from "../shared/campus.ts";
import { dice } from "../shared/plan.ts";
import { folded } from "./fronts.tsx";
import { join, type Part, type Place } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { Box } from "./north.tsx";
import { honeycomb, plate } from "./paint.ts";
import { gravel } from "./parking.tsx";
import { Hedge } from "./plants.tsx";
import { rail } from "./rails.tsx";

/** Between C3, the Cultural Center and C2, after a walk with a phone: the round tower with its bridge, the white balconies, the paved garden, and STES Rocketry at the bottom of C2. */

const { x: X, z: Z, r: R, y: UP, low: LOW } = TOWER;
const ring = (from: number, to: number, r = R - 0.1) => Array.from({ length: 15 }, (_, i) => { const a = from + ((to - from) * i) / 14; return [X + Math.sin(a) * r, UP, Z + Math.cos(a) * r]; });
const railing = join([
  ...rail(ring(Math.PI * 1.27, Math.PI * 1.02), [0.3, 0.55, 0.8, 1.05], 1.3), ...rail(ring(Math.PI * 0.9, Math.PI * 0.62), [0.3, 0.55, 0.8, 1.05], 1.3), ...rail(ring(Math.PI * 1.27, Math.PI * 1.75), [0.3, 0.55, 0.8, 1.05], 1.3),
  // the bridge to the Cultural Center is locked
  ...[X - 0.35, X + 0.85].flatMap((x) => rail([[x, UP, Z - R + 0.1], [x, UP, -162.6]], [0.3, 0.55, 0.8, 1.05], 1.2)),
  ...rail([[X - 0.35, UP, Z - R + 0.1], [X + 0.85, UP, Z - R + 0.1]], [0.3, 0.55, 0.8, 1.05], 0.3),
  // the way from the tower up to the road
  ...rail([[TOWER.back, UP, Z - 1.5], [175.3, land(175.3, Z - 1.5), Z - 1.5]], [0.35, 0.7, 1.05]),
]);
const bridge = join([box(X - 0.4, X + 0.9, UP - 0.12, UP, -162.9, Z - R + 0.2), ...[X - 0.4, X + 0.8].map((x) => box(x, x + 0.1, UP - 0.32, UP, -162.9, Z - R + 0.2))]);

/** The Cultural Center from behind: white bands that go around its corner, dark windows between them. Three walls, each with its left end first. */
const cc = BUILDINGS.find((b) => b.id === 360291921)!;
const walls = [[[188, -175.6], [176.3, -184]], [[176.3, -184], [165.7, -183.7]], [[165.7, -183.7], [161.6, -171.8]], [[161.6, -171.8], [169, -162.8]]].map(([a, b]) => wallAt(a as [number, number], b as [number, number]));
const [first, top] = [baseOf(cc) - BLOCK_H, baseOf(cc) + cc.floors * BLOCK_H];
const balconies = walls.map((w) => {
  const bands: Part[] = [box(0, w.long, LOW - 1, top + 0.9, 0, 0.04)];
  const glass: Part[] = [];
  const n = Math.round(w.long / 2.5);
  for (let y = first; y < top + 0.1; y += BLOCK_H) {
    bands.push(box(-0.45, w.long + 0.45, y - 0.25, y - 0.05, 0, 1.3), box(-0.45, w.long + 0.45, y - 0.25, y + 1, 1.18, 1.3));
    if (y < top - 1) for (let i = 0; i < n; i++) glass.push(box(((i + 0.5) * w.long) / n - 0.7, ((i + 0.5) * w.long) / n + 0.7, y + 1.1, y + 2.5, 0.04, 0.07));
  }
  for (let i = 0; i <= n; i += 2) bands.push(box((i * w.long) / n - 0.15, (i * w.long) / n + 0.15, first, top, 0.04, 0.4));
  // small windows downstairs
  for (let i = 0; i < n; i++) glass.push(box(((i + 0.5) * w.long) / n - 0.55, ((i + 0.5) * w.long) / n + 0.55, LOW + 1.5, LOW + 2.4, 0.04, 0.07));
  return { ...w, bands: join(bands), glass: join(glass) };
});

const { bed } = GARDEN;
const bushes: Place[] = (() => {
  const roll = dice(281);
  return [[2.05, 14, 0.75], [1.35, 9, 1.05], [0.6, 5, 1.4]].flatMap(([r, n, up]) => Array.from({ length: n }, (_, i) => ({ x: bed.x + Math.sin((i / n) * 6.283) * r, z: bed.z + Math.cos((i / n) * 6.283) * r, y: GARDEN.y + up, r: roll() * 6, s: [0.75, 0.6 + roll() * 0.3, 0.75] as [number, number, number], color: ["#9cbb3e", "#c2c24a", "#6f9a3a", "#5f8f3c"][Math.floor(roll() * 4)] })));
})();
const gardenRail = join([...rail([[177.2, GARDEN.y + 0.4, -191.2], [181.4, height(181.4, -192), -191.2]], [0.4, 0.75, 1.1], 1.2)]);

/** The rocket next to the door: a tube, a nose, four fins. x along the wall, y from the ground. */
const rocket = join([[new CylinderGeometry(0.15, 0.15, 1.7, 16), 0, 1.35, 0], [new ConeGeometry(0.15, 0.55, 16), 0, 2.47, 0], [new CylinderGeometry(0.1, 0.13, 0.18, 14), 0, 0.42, 0], ...[0, 1, 2, 3].map((i): Part => { const [p] = box(-0.02, 0.02, 0, 0.45, 0, 0.24); return [p, Math.sin((i * Math.PI) / 2 + 0.78) * 0.22, 0.75, Math.cos((i * Math.PI) / 2 + 0.78) * 0.22, 0, (i * Math.PI) / 2 + 0.78]; })]);

export function Tower({ stones }: { stones: CanvasTexture }) {
  const m = useMemo(() => {
    const comb = honeycomb();
    const tiled = (x: number, y: number) => { const t = comb.clone(); t.repeat.set(x, y); return t; };
    return {
      yard: gravel(TOWER.yard, "#b3a898", 0.06, 3), garden: gravel(GARDEN.p, "#a89c92", 0.06, 3),
      round: tiled(6.5, 1.4), back: tiled(1.2, 1.5), wide: tiled(2.6, 1.3), ring: tiled(5, 0.3),
      scoe: plate(1536, 128, "#cfd8e0", "#24407f", [["SINHGAD COLLEGE OF ENGINEERING", 82, 68]]),
      c3: plate(256, 160, "#21407c", "#f2f4f6", [["C - 3", 100, 84]]),
      depts: plate(384, 512, "#21407c", "#e8ecf2", [["SINHGAD COLLEGE", 36, 60], ["OF ENGINEERING", 36, 104], ["DEPARTMENT OF", 32, 200], ["INFORMATION TECHNOLOGY", 28, 244], ["DEPARTMENT OF", 32, 330], ["COMPUTER ENGINEERING", 28, 374]]),
      rocketry: plate(1024, 192, "#b7231f", "#fdf6ee", [["STES ROCKETRY", 118, 102]]),
      two: plate(128, 128, "#f0eee6", "#1d1d1d", [["02", 84, 68]]),
    };
  }, []);
  const floor = (g: ReturnType<typeof gravel>) => <mesh geometry={g} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-10} /></mesh>;
  const flat = (map: CanvasTexture, at: [number, number, number], w: number, h: number, r = 0) => <mesh position={at} rotation-y={r}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} roughness={0.8} side={DoubleSide} /></mesh>;
  const black = <meshStandardMaterial color="#232527" roughness={0.5} metalness={0.3} />;
  const by = height(TOWER.back, Z);
  const spot = inFrame(ROCKETRY, ROCKETRY.at, 2);
  const ground = land(spot.x, spot.z);
  const { at, w, deep, path } = ROCKETRY;
  return (
    <>
      {floor(m.yard)}
      {floor(m.garden)}
      {/* the tower */}
      <mesh position={[X, (UP + LOW) / 2 - 0.3, Z]} castShadow receiveShadow><cylinderGeometry args={[R, R, UP - LOW + 0.5, 40, 1, true]} /><meshStandardMaterial map={m.round} roughness={0.95} /></mesh>
      <mesh position={[X, UP - 0.03, Z]} castShadow receiveShadow><cylinderGeometry args={[R + 0.09, R + 0.09, 0.16, 40]} /><meshStandardMaterial color="#a39c90" roughness={0.95} /></mesh>
      <mesh geometry={railing} castShadow>{black}</mesh>
      <mesh geometry={bridge} castShadow receiveShadow>{black}</mesh>
      {/* the high wall at the back of the yard */}
      <group position={[TOWER.back, (by + LOW) / 2, -161.6]}>
        <mesh castShadow receiveShadow><boxGeometry args={[0.3, by - LOW + 0.6, 3.4]} /><meshStandardMaterial map={m.back} roughness={0.95} /></mesh>
      </group>
      {/* the upper door of C3 */}
      <group position={[C3_BACK.x, UP, C3_BACK.z]} rotation-y={C3_BACK.r}>
        <group position-x={C3_BACK.at}>
          <Box at={[0, 1.35, 0.6]} size={[3.5, 3.7, 1.3]} color="#ece9e1" />
          <Box at={[0, 3.15, 0.95]} size={[3.9, 0.14, 1.9]} color="#cfccc5" />
          <mesh position={[0, 1.25, 1.26]}><planeGeometry args={[1.7, 2.4]} /><meshStandardMaterial color="#1c1a19" roughness={0.9} /></mesh>
          <mesh geometry={folded} position={[0, 0.05, 1.29]} scale={[0.56, 0.94, 1]}>{black}</mesh>
          {flat(m.c3, [1.35, 2.6, 1.27], 0.62, 0.4)}
          {flat(m.depts, [-1.3, 1.95, 1.27], 0.72, 0.98)}
        </group>
      </group>
      {balconies.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]} rotation-y={b.r}>
          <mesh geometry={b.bands} castShadow receiveShadow><meshStandardMaterial color="#f0eee8" roughness={0.9} /></mesh>
          <mesh geometry={b.glass}><meshStandardMaterial color="#2a3034" roughness={0.25} /></mesh>
          {i === 2 && flat(m.scoe, [4.4, first + 0.4, 1.32], 7.4, 0.62)}
        </group>
      ))}
      {/* the garden: a round bed, the wall under the road, a rail along the stairs */}
      <mesh position={[bed.x, GARDEN.y + 0.25, bed.z]} castShadow receiveShadow><cylinderGeometry args={[bed.r, bed.r, 0.9, 36]} /><meshStandardMaterial map={m.ring} roughness={0.95} /></mesh>
      <mesh position={[bed.x, GARDEN.y + 0.72, bed.z]} castShadow receiveShadow><cylinderGeometry args={[bed.r + 0.06, bed.r + 0.06, 0.08, 36]} /><meshStandardMaterial color="#a69f93" roughness={0.95} /></mesh>
      <Hedge at={bushes} />
      <mesh position={[GARDEN.back, GARDEN.y + 1.4, -187.6]} castShadow receiveShadow><boxGeometry args={[0.4, 4, 7.2]} /><meshStandardMaterial map={m.wide} roughness={0.95} /></mesh>
      <mesh geometry={gardenRail} castShadow>{black}</mesh>
      {/* STES Rocketry */}
      <group position={[ROCKETRY.x, ground, ROCKETRY.z]} rotation-y={ROCKETRY.r}>
        <group position-x={at}>
          <Box at={[0, 1.1, deep / 2]} size={[w, 4.2, deep]} color="#eeebe3" />
          <Box at={[0, 3.24, deep / 2 + 0.2]} size={[w + 0.3, 0.13, deep + 0.7]} color="#cfccc5" />
          <mesh position={[0, 1.08, deep + 0.02]}><planeGeometry args={[1.5, 2.16]} /><meshStandardMaterial color="#191817" roughness={0.9} /></mesh>
          {[-0.8, 0.8].map((x) => <Box key={x} at={[x, 1.1, deep + 0.03]} size={[0.1, 2.24, 0.08]} color="#6f6a60" />)}
          <Box at={[0.95, 1.08, deep + 0.42]} size={[0.06, 2.1, 0.78]} color="#5d5145" />
          {flat(m.rocketry, [0, 2.62, deep + 0.05], 2.7, 0.5)}
          {flat(m.two, [-1.25, 2.02, deep + 0.03], 0.32, 0.32)}
          <mesh geometry={rocket} position={[1.85, 0.15, deep + 0.32]} castShadow><meshStandardMaterial color="#2c4a35" roughness={0.45} /></mesh>
          <Box at={[1.85, 0.12, deep + 0.32]} size={[0.6, 0.5, 0.5]} color="#b9b3a7" />
          <Box at={[0, 0.12, deep + path / 2]} size={[2.5, 0.12, path]} color="#b3ada1" />
          {[-1.35, 1.35].map((x) => <Box key={x} at={[x, 0.2, deep + path / 2]} size={[0.24, 0.95, path]} color="#d8d3c7" />)}
        </group>
      </group>
    </>
  );
}
