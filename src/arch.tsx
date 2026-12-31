import { useMemo } from "react";
import { type CanvasTexture, CatmullRomCurve3, Color, DoubleSide, TorusGeometry, Vector3 } from "three";
import { ARCH, CLIMB, height, inFrame, LOW_WALL_PIECES, PATHWAY, PHARMACY, STEPS } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, type Part } from "./furniture.tsx";
import { masonry, mural, plazaSlabs } from "./paint.ts";
import { wall } from "./parking.tsx";
import { bar, rail, treads } from "./rails.tsx";

/** The College of Architecture and what lies next to it, after a walk with a phone: the raised way with its railing and gate, the curved path between the palms, the way along Pharmacy and the stairs up to C3. */

const [arch, pharmacy, climb, garden] = STEPS.slice(-5);
const TOP = arch.levels.at(-1)!;
const { from, to, deep, steps, tread } = ARCH;
const start = from + steps * tread;
const EDGE = deep + 0.15;

/** The black railing: three pipes, with half circles between them. x along the wall. */
const railing = join([
  ...rail([[from, arch.levels[0], EDGE], [start, TOP, EDGE], [to, TOP, EDGE], [to, TOP, 0.2]], [0.16, 0.72, 1.05]),
  ...Array.from({ length: Math.floor((to - start) / 1.7) }, (_, i): Part => [new TorusGeometry(0.44, 0.02, 5, 14, Math.PI), start + 0.85 + i * 1.7, TOP + 0.6, EDGE, 0, 0, i % 2 ? Math.PI / 2 : -Math.PI / 2]),
  // the wall side of the stairs
  ...rail([[from, arch.levels[0], 0.14], [start, TOP, 0.14]], [0.55, 0.95]),
]);
/** The gate at the foot of the stairs stands open. */
const gate = join([...Array.from({ length: 13 }, (_, i) => bar(0.03, 1.9, 0.03, from - 1.9 + i * 0.15, arch.levels[0] + 0.9, EDGE)), ...[0.12, 1, 1.75].map((y) => bar(1.9, 0.05, 0.05, from - 1, arch.levels[0] + y, EDGE)), bar(0.12, 2.3, 0.12, from, arch.levels[0] + 0.95, EDGE)]);
/** Iron stairs on the south side, up to a door on the first floor. x along that wall. */
const SIDE = (() => { const s = inFrame(ARCH.side, 9.6, 2); return height(s.x, s.z); })();
const iron = join([
  ...Array.from({ length: 10 }, (_, i) => bar(1.2, 0.05, 0.27, 9.6, SIDE + 0.24 * (i + 1), 2.7 - i * 0.2)),
  bar(1.4, 0.06, 0.95, 9.6, SIDE + 2.42, 0.45),
  ...[-0.66, 0.66].flatMap((x) => rail([[9.6 + x, SIDE, 2.8], [9.6 + x, SIDE + 2.42, 0.9], [9.6 + x, SIDE + 2.42, 0.1]], [0.5, 0.95], 1.2)),
]);

function stone() {
  const pile = new Pile();
  const [concrete, worn, slab, dirt] = ["#d2cdc2", "#c4bcb0", "#b9babb", "#a39a8d"].map((c) => new Color(c));
  treads(pile, arch, () => concrete, worn, 2);
  treads(pile, pharmacy, (i) => (i % 2 ? slab : slab.clone().multiplyScalar(0.95)), worn);
  treads(pile, climb, (i) => (i < CLIMB.walk ? concrete : worn), dirt, 1.6);
  treads(pile, garden, () => concrete, worn);
  // the curved path: smooth between its points, a little rough
  const curve = new CatmullRomCurve3(PATHWAY.map(([x, z]) => new Vector3(x, 0, z)));
  const n = 90;
  const at = (i: number, side: number) => {
    const [p, t] = [curve.getPointAt(i / n), curve.getTangentAt(i / n)];
    const [x, z] = [p.x + t.z * side, p.z - t.x * side];
    return [x, height(x, z) + 0.09, z];
  };
  for (let i = 0; i < n; i++) for (const [a, b] of [[-1.25, 0], [0, 1.25]]) pile.quad(at(i, a), at(i + 1, a), at(i + 1, b), at(i, b), concrete.clone().multiplyScalar(0.92 + ((i * 7) % 5) * 0.02), [(i * 0.46) / 2.4, a / 2.4, ((i + 1) * 0.46) / 2.4, b / 2.4]);
  const line = Array.from({ length: 31 }, (_, i) => at(i * 3, 1.4)).slice(2, 28);
  return { stone: pile.done(), pipe: join([...rail(line, [0.45, 0.72, 1.0], 1.5), ...climbing()]) };
}
/** Rails on both sides of the stairs at C3, from landing to landing. */
function climbing() {
  const { x, z, r, width, count } = CLIMB;
  return [-1, 1].flatMap((s) => rail(Array.from({ length: Math.ceil(count / 8) + 1 }, (_, k) => {
    const i = Math.min(count - 1, k * 8);
    const [d, off] = [i * CLIMB.tread, s * (width / 2 + 0.17)];
    return [x + Math.sin(r) * d + Math.cos(r) * off, climb.levels[i] + 0.2, z + Math.cos(r) * d - Math.sin(r) * off];
  }), [0.5, 0.85], 3));
}
/** Low walls beside those stairs. */
function cheeks() {
  const pile = new Pile();
  const c = new Color("#a59d90");
  const { x, z, r, width, count } = CLIMB;
  for (const s of [-1, 1]) for (let i = 0; i < count - 4; i += 4) {
    const at = (off: number, k: number, up: number) => [x + Math.sin(r) * k * CLIMB.tread + Math.cos(r) * s * (width / 2 + off), climb.levels[Math.min(count - 1, k)] + up, z + Math.cos(r) * k * CLIMB.tread - Math.sin(r) * s * (width / 2 + off)];
    const j = i + 4;
    pile.quad(at(0, i, 0.22), at(0, j, 0.22), at(0.34, j, 0.22), at(0.34, i, 0.22), c);
    for (const off of [0, 0.34]) pile.quad(at(off, i, -1.6), at(off, j, -1.6), at(off, j, 0.22), at(off, i, 0.22), c);
    if (!i) pile.quad(at(0, 0, -1), at(0.34, 0, -1), at(0.34, 0, 0.22), at(0, 0, 0.22), c);
  }
  return pile.done();
}

export function Architecture({ skin }: { skin: CanvasTexture }) {
  const m = useMemo(() => {
    const rubble = masonry();
    rubble.repeat.set((to - from) / 5, 1);
    return { ...stone(), slabs: plazaSlabs(), rubble, mural: mural(), cheeks: cheeks(), low: wall(LOW_WALL_PIECES, 0.15, 0.8, 0.04, new Color("#d2ccbf"), new Color("#a29c91")) };
  }, []);
  const black = <meshStandardMaterial color="#1d1e20" roughness={0.5} metalness={0.3} />;
  return (
    <>
      <mesh geometry={m.stone} castShadow receiveShadow><meshStandardMaterial vertexColors map={m.slabs} roughness={0.93} side={DoubleSide} /></mesh>
      <mesh geometry={m.pipe} castShadow><meshStandardMaterial color="#4d443f" roughness={0.6} /></mesh>
      <mesh geometry={m.cheeks} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <mesh geometry={m.low} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.95} side={DoubleSide} /></mesh>
      <group position={[ARCH.x, 0, ARCH.z]} rotation-y={ARCH.r}>
        <mesh geometry={railing} castShadow>{black}</mesh>
        <mesh geometry={gate} castShadow>{black}</mesh>
        {/* stone below the way, and the painting further along */}
        <mesh position={[(start + to) / 2, TOP - 1.3, EDGE - 0.04]} receiveShadow><planeGeometry args={[to - start, 2.6]} /><meshStandardMaterial map={m.rubble} color="#cfc8bb" roughness={0.95} /></mesh>
        <mesh position={[to - 0.02, TOP - 1.3, deep / 2]} rotation-y={Math.PI / 2}><planeGeometry args={[deep, 2.6]} /><meshStandardMaterial color="#a8a094" roughness={0.95} /></mesh>
        <mesh position={[(start + to) / 2, TOP + 0.02, EDGE - 0.08]} castShadow receiveShadow><boxGeometry args={[to - start, 0.14, 0.34]} /><meshStandardMaterial color="#b8b1a4" roughness={0.95} /></mesh>
        <mesh position={[16.4, TOP - 0.76, EDGE - 0.02]}><planeGeometry args={[8.4, 1.35]} /><meshStandardMaterial map={m.mural} roughness={0.9} /></mesh>
      </group>
      <group position={[ARCH.side.x, 0, ARCH.side.z]} rotation-y={ARCH.side.r}>
        <mesh geometry={iron} castShadow><meshStandardMaterial color="#4a3a33" roughness={0.6} /></mesh>
        <mesh position={[9.6, SIDE + 3.5, 0.06]}><planeGeometry args={[1, 2.1]} /><meshStandardMaterial color="#3b2f29" roughness={0.8} /></mesh>
      </group>
      <group position={[PHARMACY.x, 0, PHARMACY.z]} rotation-y={PHARMACY.r}>
        <mesh geometry={pharmacyEnd} castShadow><meshStandardMaterial color="#4d443f" roughness={0.6} /></mesh>
      </group>
    </>
  );
}
/** A rail at the south end of the way along Pharmacy. */
const pharmacyEnd = join(rail([[PHARMACY.long - 0.3, pharmacy.levels.at(-1)!, 0.2], [PHARMACY.long - 0.3, pharmacy.levels.at(-1)!, PHARMACY.deep]], [0.5, 0.95], 1));
