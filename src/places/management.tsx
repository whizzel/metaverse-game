import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, CylinderGeometry, DoubleSide } from "three";
import { BARRIERS, baseOf, BLOCK_H, type Building, BUILDINGS, CANTEEN, doorway, height, land, roofOf, STAIR, TERRACE_WALL, YARD } from "../../shared/campus/index.ts";
import { blockWall } from "../campus/buildings.tsx";
import { folded } from "../parts/fronts.tsx";
import { gravel, join, Many, type Part, Pile } from "../parts/mesh.tsx";
import { letters, masonry, plate, stripes } from "../parts/paint.ts";
import { Hedge } from "../parts/plants.tsx";

/** Kashibai Navale and the Institute of Management: their roofs, the parking with its hall, the sign on the roof and the canteen. */

const building = (id: number) => BUILDINGS.find((b) => b.id === id)!;
const [skn, siom, hall, long] = [359998115, 359998114, 365522063, 360497336].map(building);
type P = [number, number];

/** A roof that slopes to all four sides. The corners go around, the first two and the last two are the short ends. */
function hip(pile: Pile, [a, b, c, d]: P[], y: number, high: number, tint: Color, inset = 0.35) {
  const mix = (p: P, q: P, t: number): P => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [m, n] = [mix(a, b, 0.5), mix(c, d, 0.5)];
  const at = ([x, z]: P, up: number) => [x, y + up, z];
  const [p, q] = [at(mix(m, n, inset), high), at(mix(n, m, inset), high)];
  const [A, B, C, D] = [a, b, c, d].map((v) => at(v, 0));
  pile.tri(A, p, B, tint);
  pile.tri(C, q, D, tint);
  pile.quad(B, p, q, C, tint.clone().multiplyScalar(0.93));
  pile.quad(D, q, p, A, tint.clone().multiplyScalar(1.05));
}

function made() {
  const [walls, plain, roofs] = [new Pile(), new Pile(), new Pile()];
  // the east half of Kashibai Navale is one floor higher
  const up: Building = { ...skn, floors: skn.floors + 1, p: [[186, 91.05], [219.8, 93.05], [219, 116.8], [186, 115]] };
  up.p.forEach((q, i) => blockWall(up, up.p[(i + 1) % 4], q, walls, plain, skn.floors));
  const top = roofOf(up);
  const roof = up.p.map(([x, z]) => [x, top, z]);
  plain.quad(roof[3], roof[2], roof[1], roof[0], new Color("#b9ada0"));
  const red = new Color("#b5654c");
  hip(roofs, [[150.6, 89.4], [150, 113], [185.8, 115], [186, 91]], roofOf(skn) + 0.5, 3.6, red);
  hip(roofs, [[68.6, 85.4], [67, 110], [100, 112], [101.5, 87.4]], roofOf(siom) + 0.5, 3.6, red);
  hip(roofs, [[162, 4.8], [183.4, 8], [173.6, 65.4], [153, 61.8]], roofOf(hall) + 0.1, 3.4, new Color("#b8402f"), 0.06);
  return { walls: walls.done(), plain: plain.done(), roofs: roofs.done() };
}

const tower = join([
  ...Array.from({ length: 7 }, (_, i): Part => [new CylinderGeometry(0.05, 0.05, 8.4, 5), (i - 3) * 1.9, 4.2, -0.3]),
  ...Array.from({ length: 6 }, (_, i): Part => [new CylinderGeometry(0.035, 0.035, 11.6, 5), 0, 1 + i * 1.4, -0.35, 0, 0, Math.PI / 2]),
  ...Array.from({ length: 6 }, (_, i): Part => [new CylinderGeometry(0.03, 0.03, 8.6, 5), (i - 2.5) * 1.9, 4.2, -1.1, 0.2, 0, (i % 2 ? 1 : -1) * 0.22]),
]);
const barrier = join([
  ...Array.from({ length: 13 }, (_, i): Part => [new CylinderGeometry(0.014, 0.014, 0.85, 5), (i - 6) * 0.165, 0.62, 0]),
  ...[0.2, 1.06].map((y): Part => [new CylinderGeometry(0.025, 0.025, 2.1, 6), 0, y, 0, 0, 0, Math.PI / 2]),
  ...[-1.04, 1.04].flatMap((x): Part[] => [[new CylinderGeometry(0.025, 0.025, 1.08, 6), x, 0.54, 0], [new BoxGeometry(0.05, 0.04, 0.5), x, 0.02, 0]]),
]);

/** The canteen: a stone wall along the road with a hedge on it, above that a light room with an orange edge to its roof. */
function Canteen() {
  const stone = useMemo(() => { const t = masonry(); t.repeat.set(1.3, 1.2); return t; }, []);
  const boards = useMemo(() => ["CANTEEN", "SNACKS", "TEA & COFFEE"].map((s) => plate(640, 160, "#b3201f", "#fff", [[s, 92, 84]])), []);
  const awning = useMemo(() => { const t = stripes("#6f9fb5"); t.repeat.set(8, 1); return t; }, []);
  const { x, z, w, d } = CANTEEN;
  const y = land(x, z);
  const wall = TERRACE_WALL;
  const pieces = Array.from({ length: 14 }, (_, i) => wall.x - wall.w / 2 + (i + 0.5) * (wall.w / 14));
  const hedge = useMemo(() => Array.from({ length: 74 }, (_, i) => ({ x: wall.x - wall.w / 2 + 0.6 + i * 0.94, z: wall.z - 0.75, r: i * 1.7, s: [1.05, 1.5 + (i % 3) * 0.2, 1] as [number, number, number], color: ["#5f7d3a", "#6d8a42", "#557236"][i % 3] })).map((h) => ({ ...h, y: land(h.x, h.z - 0.6) - 0.1 })), [wall]);
  return (
    <>
      {pieces.map((px) => (
        <mesh key={px} position={[px, land(px, wall.z - 1.2) - 1.55, wall.z]} castShadow receiveShadow><boxGeometry args={[wall.w / 14 + 0.02, 4, wall.d]} /><meshStandardMaterial map={stone} roughness={0.95} /></mesh>
      ))}
      <Hedge at={hedge} />
      {/* the round stairwell with its bands of glass, and the striped awning west of it */}
      <group position={[STAIR.x, baseOf(skn), STAIR.z]}>
        <mesh position-y={8.4} castShadow receiveShadow><cylinderGeometry args={[2.2, 2.2, 17.4, 28]} /><meshStandardMaterial color="#efe9da" roughness={0.9} /></mesh>
        {[1, 2, 3, 4].map((f) => <mesh key={f} position-y={f * BLOCK_H - 0.3}><cylinderGeometry args={[2.24, 2.24, 1.7, 28]} /><meshStandardMaterial color="#39423f" roughness={0.35} /></mesh>)}
        {[1, 2, 3, 4].flatMap((f) => [-0.85, -0.28, 0.28, 0.85].map((h) => <mesh key={`${f}${h}`} position-y={f * BLOCK_H - 0.3 + h}><cylinderGeometry args={[2.28, 2.28, 0.07, 28]} /><meshStandardMaterial color="#e8e4d8" roughness={0.7} /></mesh>))}
        <mesh position={[-9.6, 3, 1.1]} rotation-x={0.3} castShadow><boxGeometry args={[14.4, 0.05, 3]} /><meshStandardMaterial map={awning} roughness={0.8} /></mesh>
      </group>
      <group position={[x, y, z]}>
        <mesh position-y={1.6} castShadow receiveShadow><boxGeometry args={[w, 3.4, d]} /><meshStandardMaterial color="#e4ddcc" roughness={0.95} /></mesh>
        {Array.from({ length: 7 }, (_, i) => (i - 3) * 3.05).map((px) => (
          <group key={px} position={[px, 2.1, d / 2 + 0.03]}>
            <mesh><planeGeometry args={[2.6, 1.5]} /><meshStandardMaterial color="#39423f" roughness={0.4} /></mesh>
            {[-0.9, -0.3, 0.3, 0.9].map((q) => <mesh key={q} position={[q, 0, 0.02]}><boxGeometry args={[0.05, 1.5, 0.03]} /><meshStandardMaterial color="#d8d3c4" roughness={0.7} /></mesh>)}
          </group>
        ))}
        {boards.map((b, i) => <mesh key={i} position={[8.6 - i * 3.5, 2.45, d / 2 + 0.09]}><planeGeometry args={[3.3, 0.82]} /><meshStandardMaterial map={b} roughness={0.6} /></mesh>)}
        <mesh position={[0, 3.75, 0.35]} rotation-x={0.14} castShadow receiveShadow><boxGeometry args={[w + 1.2, 0.12, d + 1.6]} /><meshStandardMaterial color="#9a8f86" roughness={0.8} /></mesh>
        <mesh position={[0, 3.36, d / 2 + 1.13]} castShadow><boxGeometry args={[w + 1.2, 0.26, 0.06]} /><meshStandardMaterial color="#d9682b" roughness={0.7} /></mesh>
      </group>
    </>
  );
}

export function South({ stones, bay }: { stones: CanvasTexture; bay: CanvasTexture }) {
  const m = useMemo(() => ({ ...made(), yard: gravel(YARD, "#7b7773", 0.09, 5) }), []);
  const [sign, blue, maroon] = useMemo(() => [letters(), plate(768, 160, "#27468f", "#fff", [["श्रीमती काशीबाई नवले कॉलेज ऑफ इंजिनिअरिंग", 62, 84]]), plate(768, 160, "#7c2430", "#fff", [["DEPARTMENT OF MANAGEMENT STUDIES", 44, 84]])], []);
  const { door, out } = skn.block!;
  return (
    <>
      <mesh geometry={m.yard} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <mesh geometry={m.walls} castShadow receiveShadow><meshStandardMaterial vertexColors map={bay} roughness={0.85} /></mesh>
      <mesh geometry={m.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <mesh geometry={m.roofs} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.85} side={DoubleSide} flatShading /></mesh>
      {/* the porch of Kashibai Navale: folding gates, and the boards above it */}
      <group position={[door.x, baseOf(skn), door.z]} rotation-y={doorway(skn).r}>
        <mesh position={[0, 1.35, 0.04]}><planeGeometry args={[7.4, 2.7]} /><meshStandardMaterial color="#3a332c" roughness={0.95} /></mesh>
        {[-1.6, 1.6].map((x) => <mesh key={x} geometry={folded} position={[x, 0, 0.12]} castShadow><meshStandardMaterial color="#1f1b19" roughness={0.5} metalness={0.3} /></mesh>)}
        <mesh position={[0, BLOCK_H + 0.75, 0.05]}><planeGeometry args={[8.4, 1.9]} /><meshStandardMaterial color="#3b372f" roughness={0.95} /></mesh>
        <mesh position={[2.3, BLOCK_H * 2 + 0.1, 0.62]}><planeGeometry args={[4, 0.83]} /><meshStandardMaterial map={blue} roughness={0.6} /></mesh>
        <mesh position={[-2.3, BLOCK_H * 2 + 0.1, 0.62]}><planeGeometry args={[4, 0.83]} /><meshStandardMaterial map={maroon} roughness={0.6} /></mesh>
        {/* a ramp next to the steps */}
        <mesh position={[-6.9, -0.42, out / 2 + 0.9]} rotation-x={0.2} castShadow receiveShadow><boxGeometry args={[1.9, 0.14, 4.8]} /><meshStandardMaterial color="#aaa59b" roughness={0.95} /></mesh>
        {[-5.95, -7.85].map((x) => [0.45, 0.85].map((h) => <mesh key={`${x}${h}`} position={[x, h - 0.4, out / 2 + 0.9]} rotation-x={Math.PI / 2 + 0.2} castShadow><cylinderGeometry args={[0.025, 0.025, 4.8, 6]} /><meshStandardMaterial color="#c6c9ca" roughness={0.3} metalness={0.6} /></mesh>))}
      </group>
      {/* the letters stand on the end of the long block and look at the parking */}
      <group position={[203.5, roofOf(long) + 0.9, -13]} rotation-y={0.12}>
        <mesh geometry={tower} castShadow><meshStandardMaterial color="#6d6f70" roughness={0.6} metalness={0.3} /></mesh>
        <mesh position={[0, 5.2, 0]}><planeGeometry args={[11.4, 7.1]} /><meshStandardMaterial map={sign} alphaTest={0.5} side={DoubleSide} roughness={0.6} /></mesh>
      </group>
      <Many geometry={barrier} at={BARRIERS.map((b) => ({ ...b, y: height(b.x, b.z) + 0.08 }))}><meshStandardMaterial color="#d7dadb" roughness={0.4} metalness={0.4} /></Many>
      <Canteen />
    </>
  );
}
