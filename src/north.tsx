import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, PlaneGeometry, SphereGeometry } from "three";
import { baseOf, BLOCK_H, BUILDINGS, COURTS, CRICKET, doorway, FORECOURT, height, land, POOL, POOL_WALL, RING, roofOf, SHED, SPRINGDALE_WALL, SUNSET, TEMPLE, TEMPLE_PARTS } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { pierced, plate, shutter } from "./paint.ts";
import { gravel, wall } from "./parking.tsx";
import { Hedge } from "./plants.tsx";

/** Everything around Dental: its front, the temple, the sunset point, the grounds, the courts, the pool and the pink building. */

const Box = ({ at, size, color, rough = 0.9, r = 0 }: { at: [number, number, number]; size: [number, number, number]; color: string; rough?: number; r?: number }) => (
  <mesh position={at} rotation-x={r} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={rough} /></mesh>
);

const dental = BUILDINGS.find((b) => b.block?.style === "framed")!;
/** What the front of Dental has besides its windows: walls of pierced blocks, the post office. x is to the left coming out of the door. */
function Front() {
  const [holes, roller, post, slip] = useMemo(() => [pierced(), shutter(), plate(768, 160, "#8c1f1b", "#f7e9c8", [["POST OFFICE", 92, 84]]), plate(512, 160, "#c8301f", "#fff", [["INDIA POST", 84, 84]])], []);
  const screen = useMemo(() => {
    const g = new PlaneGeometry(1, 1);
    return (w: number, h: number) => { const q = g.clone().scale(w, h, 1); const uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * 1.1, uv.getY(i) * h * 1.1); return q; };
  }, []);
  const { door } = dental.block!;
  const top = dental.floors * BLOCK_H;
  const bays = [{ x: 31, w: 6.6 }];
  const { r } = doorway(dental);
  const curb = land(door.x + Math.cos(r) * 20.3 + Math.sin(r) * 1.8, door.z - Math.sin(r) * 20.3 + Math.cos(r) * 1.8) - baseOf(dental); // the ground in front of the post office
  return (
    <group position={[door.x, baseOf(dental), door.z]} rotation-y={doorway(dental).r}>
      {bays.map(({ x, w }) => (
        <group key={x} position-x={x}>
          {Array.from({ length: dental.floors }, (_, f) => (
            <group key={f} position={[0, f * BLOCK_H, 0]}>
              <mesh geometry={screen(w, BLOCK_H - 0.35)} position={[0, BLOCK_H / 2 + 0.1, 0.12]} receiveShadow><meshStandardMaterial map={holes} roughness={0.95} /></mesh>
              <Box at={[0, 0.1, 0.16]} size={[w, 0.3, 0.3]} color="#ecdc9a" />
            </group>
          ))}
          {[-1, 1].map((s) => <Box key={s} at={[(s * (w + 0.4)) / 2, top / 2, 0.15]} size={[0.4, top, 0.5]} color="#ecdc9a" />)}
          <Box at={[-w / 2 + 0.15, top / 2, 0.45]} size={[0.13, top, 0.13]} color="#7b2f2a" rough={0.6} />
        </group>
      ))}
      <group position-x={21.8}>
        <mesh position={[0, 1.4, 0.06]}><planeGeometry args={[5.6, 2.8]} /><meshStandardMaterial color="#4b4a48" roughness={0.6} /></mesh>
        <mesh position={[1.1, 1.2, 0.09]}><planeGeometry args={[1.7, 2.4]} /><meshStandardMaterial color="#1f1b18" roughness={0.9} /></mesh>
        <Box at={[0, 3.05, 0.9]} size={[6.4, 0.16, 1.9]} color="#6b4a33" />
        <mesh position={[-1.45, 1.55, 0.1]}><planeGeometry args={[2.6, 2.5]} /><meshStandardMaterial map={roller} color="#a9acae" roughness={0.5} metalness={0.2} /></mesh>
        <Box at={[0.05, 1.4, 0.2]} size={[0.22, 2.8, 0.3]} color="#ecdc9a" />
        {[0, 1, 2].map((i) => <Box key={i} at={[-1.45, curb - 0.05 + i * 0.07, (1.7 - i * 0.4) / 2]} size={[3.2 - i * 0.14, 0.4 + i * 0.14, 1.7 - i * 0.4]} color="#dcca86" />)}
        <mesh position={[0, 3.62, 0.5]} castShadow><boxGeometry args={[3.4, 0.76, 0.08]} /><meshStandardMaterial attach="material-0" color="#8c1f1b" /><meshStandardMaterial attach="material-1" color="#8c1f1b" /><meshStandardMaterial attach="material-2" color="#8c1f1b" /><meshStandardMaterial attach="material-3" color="#8c1f1b" /><meshStandardMaterial attach="material-4" map={post} roughness={0.6} /><meshStandardMaterial attach="material-5" color="#8c1f1b" /></mesh>
        <mesh position={[-1.4, 2.6, 0.12]}><planeGeometry args={[1.7, 0.5]} /><meshStandardMaterial map={slip} roughness={0.6} /></mesh>
      </group>
    </group>
  );
}

const pot = join([[new CylinderGeometry(0.21, 0.14, 0.32, 12), 0, 0.16, 0]]);
const plant = join(Array.from({ length: 10 }, (_, i): Part => [new SphereGeometry(0.16, 5, 4), Math.sin(i * 2.4) * 0.2, 0.46 + (i % 4) * 0.12, Math.cos(i * 2.4) * 0.2]));
const bars = (w: number, h: number) => join([...Array.from({ length: Math.round(w / 0.16) + 1 }, (_, i): Part => [new BoxGeometry(0.03, h, 0.03), i * 0.16 - w / 2, h / 2, 0]), [new BoxGeometry(w, 0.05, 0.05), 0, h - 0.15, 0], [new BoxGeometry(w, 0.05, 0.05), 0, 0.2, 0]]);
const gate = bars(4.6, 2.2);
const mesh = join(Array.from({ length: 63 }, (_, i): Part[] => [1, -1].map((s): Part => [new BoxGeometry(0.02, 1.8, 0.02), (i / 62 - 0.5) * 12, 1.9, 0, 0, 0, s * 0.7])).flat());
/** Hanuman temple: a maroon room on a plinth, lit inside, with a white stepped roof and a flag. */
function Temple() {
  const { x, z, r } = TEMPLE;
  const steel = <meshStandardMaterial color="#c9ccce" roughness={0.25} metalness={0.7} />;
  const [, , pw] = TEMPLE_PARTS.pillar;
  return (
    <group position={[x, height(x + Math.sin(r) * 1.5, z + Math.cos(r) * 1.5), z]} rotation-y={r}>
      <Box at={[0, -0.1, -1.9]} size={[5, 2.7, 5.4]} color="#d5d0c4" />
      {/* the room, open in front */}
      <Box at={[0, 2.7, -4.05]} size={[4.4, 2.9, 0.3]} color="#7b3430" />
      {[-1.95, 1.95].map((s) => <Box key={s} at={[s, 2.7, -2.4]} size={[0.5, 2.9, 3.4]} color="#7b3430" />)}
      <Box at={[0, 4.05, -2.4]} size={[4.4, 0.35, 3.5]} color="#7b3430" />
      <mesh position={[0, 2.6, -3.88]}><planeGeometry args={[3.4, 2.6]} /><meshStandardMaterial color="#f3e2bd" emissive="#ffdf9e" emissiveIntensity={0.55} roughness={0.8} /></mesh>
      {[-1.68, 1.68].map((s) => <mesh key={s} position={[s, 2.6, -2.4]} rotation-y={s > 0 ? -Math.PI / 2 : Math.PI / 2}><planeGeometry args={[3, 2.6]} /><meshStandardMaterial color="#f0e6d0" emissive="#ffdf9e" emissiveIntensity={0.3} /></mesh>)}
      <Box at={[0, 1.55, -3.4]} size={[1.7, 0.6, 0.8]} color="#e9e3d6" />
      <mesh position={[0, 2.45, -3.45]} scale={[1, 1.35, 0.6]} castShadow><sphereGeometry args={[0.45, 18, 14]} /><meshStandardMaterial color="#e2691c" roughness={0.6} /></mesh>
      <mesh position={[0, 3.12, -3.45]} castShadow><sphereGeometry args={[0.24, 16, 12]} /><meshStandardMaterial color="#e2691c" roughness={0.6} /></mesh>
      <mesh position={[0, 3.36, -3.45]}><coneGeometry args={[0.18, 0.3, 14]} /><meshStandardMaterial color="#d9a531" roughness={0.3} metalness={0.6} /></mesh>
      <mesh position={[0, 2.6, -3.2]} rotation-x={-0.2}><torusGeometry args={[0.36, 0.06, 8, 22]} /><meshStandardMaterial color="#f0a51e" roughness={1} /></mesh>
      {/* the white roof */}
      {[[3.4, 0.4], [2.7, 0.45], [2, 0.45], [1.3, 0.5]].map(([w, h], i) => <Box key={i} at={[0, 4.42 + i * 0.44, -2.4]} size={[w, h, w * 0.85]} color="#f1efe9" />)}
      <mesh position={[0, 6.15, -2.4]} castShadow><sphereGeometry args={[0.22, 14, 10]} /><meshStandardMaterial color="#d9a531" roughness={0.25} metalness={0.7} /></mesh>
      <mesh position={[0, 6.5, -2.4]}><coneGeometry args={[0.11, 0.6, 12]} /><meshStandardMaterial color="#d9a531" roughness={0.25} metalness={0.7} /></mesh>
      <mesh position={[0, 7.4, -2.4]}><cylinderGeometry args={[0.02, 0.02, 1.9, 6]} />{steel}</mesh>
      <mesh position={[0.32, 7.95, -2.4]} rotation-z={-Math.PI / 2} scale={[1, 1, 0.08]} castShadow><coneGeometry args={[0.36, 0.66, 3]} /><meshStandardMaterial color="#e8551a" roughness={0.9} side={DoubleSide} /></mesh>
      {/* steps up from the side, with rails */}
      {Array.from({ length: 5 }, (_, i) => <Box key={i} at={[-4.2 + i * 0.36, 0.12 + i * 0.125, -0.6]} size={[0.38, 0.25 + i * 0.25, 2]} color="#c9c4b8" />)}
      {[0.55, 0.95].map((h) => (
        <group key={h}>
          <mesh position={[-3.3, 0.72 + h, 0.5]} rotation-z={Math.PI / 2 - 0.62} castShadow><cylinderGeometry args={[0.025, 0.025, 2.3, 8]} />{steel}</mesh>
          <mesh position={[0, 1.25 + h, 0.72]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.025, 0.025, 4.8, 8]} />{steel}</mesh>
        </group>
      ))}
      {[-2.4, 0, 2.4].map((s) => <mesh key={s} position={[s, 1.72, 0.72]}><cylinderGeometry args={[0.025, 0.025, 1, 8]} />{steel}</mesh>)}
      {[-2, -0.7, 0.4, 1.3, 2.1].map((s, i) => (
        <group key={s} position={[s, 0, 1.25]} scale={0.8 + (i % 3) * 0.2}>
          <mesh geometry={pot} castShadow><meshStandardMaterial color="#a9512f" roughness={0.9} /></mesh>
          <mesh geometry={plant} castShadow><meshStandardMaterial color="#4c7a35" roughness={0.9} flatShading /></mesh>
        </group>
      ))}
      {/* the notice pillar, the gate of the ground, the wall with a fence */}
      <Box at={[-5.9, 0.9, 0.2]} size={[pw, 3, 0.6]} color="#e8e4da" />
      <Box at={[-5.9, 1.1, 0.51]} size={[1.1, 1.7, 0.04]} color="#22262a" rough={0.5} />
      <mesh geometry={gate} position={[-9.4, 0, 0.2]} castShadow><meshStandardMaterial color="#1c1d1f" roughness={0.6} /></mesh>
      <Box at={[8.7, 0.1, -0.1]} size={[12.4, 1.9, 0.3]} color="#a59d8f" />
      <mesh geometry={mesh} position={[8.7, 0, -0.1]}><meshStandardMaterial color="#55585a" roughness={0.6} /></mesh>
      {[-6, -2, 2, 6].map((s) => <Box key={s} at={[8.7 + s, 1.9, -0.1]} size={[0.07, 2, 0.07]} color="#3a3c3e" />)}
    </group>
  );
}

/** Three rails in black and yellow. */
function Railing() {
  const { x, z, r } = SUNSET;
  const rail = useMemo(() => {
    const pile = new Pile();
    const [c, s] = [Math.cos(r), Math.sin(r)];
    const at = (a: number, up: number, o: number) => { const [px, pz] = [x + c * a + s * o, z - s * a + c * o]; return [px, height(x + c * a, z - s * a) + up, pz]; };
    const bar = (a0: number, a1: number, y0: number, y1: number, half: number, t: Color) => {
      for (const o of [-half, half]) pile.quad(at(a0, y0, o), at(a1, y0, o), at(a1, y1, o), at(a0, y1, o), t);
      pile.quad(at(a0, y1, half), at(a1, y1, half), at(a1, y1, -half), at(a0, y1, -half), t);
    };
    const [black, yellow] = [new Color("#1d1e20"), new Color("#e0a93a")];
    for (let i = 0; i < 20; i++) for (const y of [0.35, 0.72, 1.1]) bar(-5.5 + i * 0.55, -4.95 + i * 0.55, y, y + 0.09, 0.045, i % 2 ? black : yellow);
    for (let i = 0; i <= 5; i++) bar(-5.5 + i * 2.18, -5.4 + i * 2.18, -0.6, 1.25, 0.05, yellow);
    return pile.done();
  }, [x, z, r]);
  return <mesh geometry={rail} castShadow><meshStandardMaterial vertexColors roughness={0.55} side={DoubleSide} /></mesh>;
}

const LINE = "#e9ece9";
function Court({ x, z, w, d, k }: { x: number; z: number; w: number; d: number; k: number }) {
  const y = height(x, z);
  const line = (px: number, pz: number, lw: number, ld: number) => <mesh key={`${px}${pz}${lw}`} position={[px, 0.075, pz]} rotation-x={-Math.PI / 2}><planeGeometry args={[lw, ld]} /><meshStandardMaterial color={LINE} roughness={0.9} /></mesh>;
  return (
    <group position={[x, y, z]}>
      <mesh position-y={0.03} receiveShadow><boxGeometry args={[w, 0.06, d]} /><meshStandardMaterial color="#5d7a58" roughness={0.95} /></mesh>
      <mesh position-y={0.066} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[w - 4, d - 5]} /><meshStandardMaterial color={k ? "#75567e" : "#a05a68"} roughness={0.95} /></mesh>
      {[-1, 1].flatMap((s) => [line(s * (w / 2 - 2), 0, 0.09, d - 5), line(0, s * (d / 2 - 2.5), w - 4, 0.09), line(0, s * 5.6, w - 4, 0.07)])}
      {line(0, 0, 0.07, 11.2)}
      <Box at={[0, 0.55, 0]} size={[w - 2.6, 0.9, 0.03]} color="#3b4144" />
      {[-1, 1].map((s) => <Box key={s} at={[s * (w / 2 - 1.3), 0.6, 0]} size={[0.08, 1.2, 0.08]} color="#2b2d2f" />)}
      {[-1, 1].flatMap((a) => [-1, 0, 1].map((b) => <Box key={`${a}${b}`} at={[(a * w) / 2, 1.9, (b * d) / 2]} size={[0.08, 3.8, 0.08]} color="#4b5254" />))}
      {[-1, 1].map((s) => <mesh key={s} position={[0, 1.9, (s * d) / 2]}><planeGeometry args={[w, 3.6]} /><meshStandardMaterial color="#44614a" transparent opacity={0.28} side={DoubleSide} depthWrite={false} /></mesh>)}
    </group>
  );
}

function Pool() {
  const y = height(POOL.x, POOL.z);
  const water = (c: string) => <meshStandardMaterial color={c} roughness={0.06} metalness={0.1} />;
  const { round } = POOL;
  const hedge = useMemo(() => [
    ...Array.from({ length: 11 }, (_, i) => ({ x: 204.7, z: -348 + i * 1.15 })),
    ...Array.from({ length: 10 }, (_, i) => ({ x: 204.7, z: -366.5 + i * 1.15 })),
  ].map((p, i): Place => ({ ...p, y: height(p.x, p.z) - 0.05, r: i * 1.7, s: [0.85, 1.35 + (i % 2) * 0.25, 0.95], color: ["#4d7236", "#5c803f", "#456831"][i % 3] })), []);
  const parking = useMemo(() => gravel([[232.5, -358], [241.5, -358], [241.5, -335], [232.5, -335]], "#7a7671", 0.06, 2), []);
  return (
    <>
      <mesh geometry={parking} receiveShadow><meshStandardMaterial vertexColors roughness={0.96} polygonOffset polygonOffsetUnits={-5} /></mesh>
      <group position={[POOL.x, y, POOL.z]}>
        <Box at={[0, 0.06, 0]} size={[POOL.w + 5, 0.16, POOL.d + 3]} color="#cfc3ad" />
        <Box at={[0, 0.12, 0]} size={[POOL.w + 0.8, 0.2, POOL.d + 0.8]} color="#e9e6dd" />
        <mesh position-y={0.23} rotation-x={-Math.PI / 2}><planeGeometry args={[POOL.w, POOL.d]} />{water("#2e8f7e")}</mesh>
        {[-3, -1, 1, 3].map((x) => <mesh key={x} position={[x, 0.235, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.18, POOL.d - 3]} /><meshStandardMaterial color="#1f5f5c" roughness={0.2} /></mesh>)}
        {[-3, -1, 1, 3].map((x) => <Box key={x} at={[x, 0.45, POOL.d / 2 + 0.1]} size={[0.6, 0.45, 0.5]} color="#dfe3e2" />)}
      </group>
      <group position={[round.x, height(round.x, round.z), round.z]}>
        <mesh position-y={0.1} receiveShadow castShadow><cylinderGeometry args={[round.r + 0.5, round.r + 0.5, 0.24, 40]} /><meshStandardMaterial color="#e9e6dd" roughness={0.8} /></mesh>
        <mesh position-y={0.23} rotation-x={-Math.PI / 2}><circleGeometry args={[round.r, 40]} />{water("#4d9d8d")}</mesh>
      </group>
      {/* courtyard walls separating the pool from the road and school */}
      {POOL_WALL.map(([x, z, w, d], i) => (
        <group key={i} position={[x, height(x, z), z]}>
          <Box at={[0, 0.55, 0]} size={[w, 2.2, d]} color="#dfd9cd" />
          <Box at={[0, 1.7, 0]} size={[w + 0.1, 0.1, d + 0.1]} color="#8e8a82" />
        </group>
      ))}
      <Hedge at={hedge} />
    </>
  );
}

const goal = join([
  [-3.6, 1.2, 0], [3.6, 1.2, 0],
].map(([x, y, z]): Part => [new CylinderGeometry(0.06, 0.06, 2.4, 8), x, y, z]).concat([
  [new CylinderGeometry(0.06, 0.06, 7.3, 8), 0, 2.4, 0, 0, 0, Math.PI / 2],
]));
/** SpringDale football ground goals + east planter kerb, Manju corner sign, School rooftop core & board, North Block ridge & solar panels. */
function NorthCluster() {
  const { schoolBoard, manjuBoard, yard } = useMemo(() => ({
    schoolBoard: plate(1280, 192, "#20427c", "#fff", [["SINHGAD SPRING DALE PUBLIC SCHOOL", 62, 100]]),
    manjuBoard: plate(512, 160, "#1f4278", "#fff", [["MANJU", 92, 84]]),
    yard: gravel([[257, -379], [287, -379], [287, -350], [257, -350]], "#6f8847", 0.06, 2),
  }), []);
  const school = BUILDINGS.find((b) => b.id === 360291913)!;
  const north = BUILDINGS.find((b) => b.id === 360291879)!;
  const manju = BUILDINGS.find((b) => b.id === 365522069)!;
  const gardenHedge = useMemo(() => Array.from({ length: 14 }, (_, i): Place => {
    const x = 197.6;
    const z = -414 + i * 3.2;
    return { x: x - 1.3, z, y: height(x - 1.3, z) - 0.05, r: i * 1.3, s: [1.0, 0.75 + (i % 3) * 0.2, 1.0], color: ["#6f8a42", "#889e46", "#5f7a38"][i % 3] };
  }), []);
  return (
    <>
      {/* two football goalposts on SpringDale football ground */}
      <Many geometry={goal} at={[-424, -353].map((z) => ({ x: 150, z, y: height(150, z) }))}><meshStandardMaterial color="#f1efe9" roughness={0.4} /></Many>
      {/* east-side kerb/planter strip between the football ground and the pool road */}
      {SPRINGDALE_WALL.map(([x, z, w, d], i) => (
        <group key={i} position={[x, height(x, z), z]}>
          <Box at={[0, 0.1, 0]} size={[w, 1.3, d]} color="#a9a49b" />
        </group>
      ))}
      <Hedge at={gardenHedge} />
      {/* Manju corner sign on 365522069 */}
      <group position={[208.0, baseOf(manju), -320.1]}>
        <mesh position={[-0.75, 2.35, -2.2]} rotation-y={-Math.PI / 2}><planeGeometry args={[3.4, 0.9]} /><meshStandardMaterial map={manjuBoard} roughness={0.65} /></mesh>
      </group>
      {/* Sinhgad Spring Dale Public School board + rooftop stair core */}
      <group position={[school.mid.x, roofOf(school), school.mid.z]} rotation-y={0.07}>
        <Box at={[0.5, 1.3, -4]} size={[7.4, 2.6, 5.2]} color="#cbc5b8" />
        <Box at={[0.5, 2.7, -4]} size={[7.8, 0.22, 5.6]} color="#8f897e" />
      </group>
      <mesh position={[211.3, baseOf(school) + 7.2, -395]} rotation-y={-Math.PI / 2 + 0.07}><planeGeometry args={[12.5, 1.85]} /><meshStandardMaterial map={schoolBoard} roughness={0.65} /></mesh>
      {/* Inner lawn courtyard between the school wings and North Block */}
      <mesh geometry={yard} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-5} /></mesh>
      {/* Sinhgad College North Block central roof spine & solar panel arrays */}
      <group position={[north.mid.x, roofOf(north), north.mid.z]} rotation-y={-0.318}>
        <Box at={[0, 1.15, 0]} size={[4.6, 2.3, 56]} color="#aba499" />
        <mesh position={[-1.4, 2.65, 0]} rotation-z={0.35} castShadow><boxGeometry args={[3.2, 0.14, 56]} /><meshStandardMaterial color="#75706a" roughness={0.8} /></mesh>
        <mesh position={[1.4, 2.65, 0]} rotation-z={-0.35} castShadow><boxGeometry args={[3.2, 0.14, 56]} /><meshStandardMaterial color="#75706a" roughness={0.8} /></mesh>
        {Array.from({ length: 10 }, (_, i) => -22 + i * 4.8).map((z) => (
          <mesh key={z} position={[-6.8, 0.55, z]} rotation-x={0.25} castShadow>
            <boxGeometry args={[4.4, 0.08, 2.6]} />
            <meshStandardMaterial color="#253650" roughness={0.22} metalness={0.55} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Masts and tanks on the pink building, and the long shed next to it. */
function Pink() {
  const b = BUILDINGS.find((v) => v.id === 360497263)!;
  const top = roofOf(b);
  const masts = useMemo(() => join(Array.from({ length: 9 }, (_, i): Part[] => {
    const [px, pz] = [Math.sin(i * 2.4) * (0.6 + (i % 3) * 0.7), Math.cos(i * 2.4) * (0.6 + (i % 3) * 0.7)];
    const h = 4 + (i % 4) * 1.1;
    return [[new CylinderGeometry(0.05, 0.07, h, 6), px, h / 2, pz], [new BoxGeometry(0.28, 1.7, 0.14), px + 0.16, h - 0.7, pz], [new BoxGeometry(0.14, 1.4, 0.26), px - 0.16, h - 0.9, pz]];
  }).flat()), []);
  const y = height(SHED.x, SHED.z);
  return (
    <>
      <group position={[b.mid.x, top, b.mid.z]}>
        <Box at={[0, 2.2, 0]} size={[6.4, 4.6, 5.4]} color="#d8957f" />
        <Box at={[0, 4.6, 0]} size={[7, 0.2, 6]} color="#b97863" />
        <Box at={[-5.5, 1.5, 2.6]} size={[3.6, 3, 3.6]} color="#dfa18e" />
        <mesh geometry={masts} position-y={4.7} castShadow><meshStandardMaterial color="#d6d8d8" roughness={0.6} /></mesh>
      </group>
      <group position={[SHED.x, y, SHED.z]} rotation-y={SHED.r}>
        <Box at={[0, 0.4, 0]} size={[SHED.w - 1, 5.4, SHED.d - 1]} color="#b5aea0" />
        {[-1, 1].map((s) => <mesh key={s} position={[0, 3.75, (s * SHED.d) / 4]} rotation-x={s * 0.24} castShadow receiveShadow><boxGeometry args={[SHED.w, 0.08, SHED.d / 2 + 0.4]} /><meshStandardMaterial color="#6f7480" roughness={0.5} metalness={0.3} /></mesh>)}
      </group>
    </>
  );
}

const pole = join([[new CylinderGeometry(0.07, 0.12, 11, 8), 0, 5.3, 0], [new BoxGeometry(1.5, 0.12, 0.12), 0, 10.6, 0], ...[-0.55, 0, 0.55].map((x): Part => [new BoxGeometry(0.4, 0.34, 0.16), x, 10.9, 0.08, 0.35])]);
const flag = join([[new ConeGeometry(0.02, 1.2, 5), 0, 0.6, 0], [new BoxGeometry(0.02, 0.34, 0.5), 0, 1, 0.25]]);
const poles: Place[] = [0.5, 1.5, 2.6, 3.7, 4.8, 5.8].map((a) => {
  const c = RING.reduce((m, n) => (Math.cos(Math.atan2(n.x - CRICKET.mid.x, n.z - CRICKET.mid.z) - a) > Math.cos(Math.atan2(m.x - CRICKET.mid.x, m.z - CRICKET.mid.z) - a) ? n : m));
  const [x, z] = [c.x + (c.x - CRICKET.mid.x) * 0.02, c.z + (c.z - CRICKET.mid.z) * 0.02];
  return { x, z, y: height(x, z), r: a + Math.PI };
});
const flags: Place[] = Array.from({ length: 8 }, (_, i) => ({ x: CRICKET.mid.x + Math.sin(i * 0.785) * 60, z: CRICKET.mid.z + Math.cos(i * 0.785) * 60, r: i })).map((f) => ({ ...f, y: height(f.x, f.z) }));

export function North({ stones }: { stones: CanvasTexture }) {
  const tar = useMemo(() => gravel(FORECOURT, "#85817c", 0.09, 5), []);
  const ring = useMemo(() => wall(RING, 0.14, 1.15, 0.03, new Color("#b3aa99"), new Color("#8d867a")), []);
  return (
    <>
      <Front />
      <mesh geometry={tar} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <Temple />
      <Railing />
      {COURTS.map((c, k) => <Court key={c.x} {...c} k={k} />)}
      <Pool />
      <NorthCluster />
      <Pink />
      <mesh geometry={ring} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <Many geometry={pole} at={poles}><meshStandardMaterial color="#a9adae" roughness={0.5} metalness={0.4} /></Many>
      <Many geometry={flag} at={flags}><meshStandardMaterial color="#d8321f" roughness={0.9} /></Many>
    </>
  );
}
