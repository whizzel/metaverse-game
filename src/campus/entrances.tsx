import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, CylinderGeometry, IcosahedronGeometry, PlaneGeometry } from "three";
import { baseOf, BUILDINGS, doorway, GATE, GATE_PARTS, height, porch } from "../../shared/campus/index.ts";
import { Gate, Marathi } from "../parts/fronts.tsx";
import { join, type Part } from "../parts/mesh.tsx";
import { boards, gateBoard, nameBoard } from "../parts/paint.ts";
import { Stage } from "../places/cultural-center.tsx";
import { D2Front } from "../places/racing.tsx";

/** Boards over the doors, the doors of C3, and the main gate. */

/** The name over each door, and for the college blocks the department above it. */
export function Boards({ stones, skin }: { stones: CanvasTexture; skin: CanvasTexture }) {
  const made = useMemo(() => BUILDINGS.filter((b) => b.block).map((b) => {
    const k = b.block!;
    const maroon = k.style === "framed";
    const blue = k.board.startsWith("SMT");
    return { k, y: baseOf(b), r: doorway(b).r, name: k.style === "hall" ? undefined : nameBoard(k.board, maroon ? "#7c1f2c" : blue ? "#27468f" : undefined), side: k.style === "fins" && k.out < 3 ? nameBoard(k.board, undefined, true) : undefined, depts: k.depts ? boards(k.code!, k.depts) : undefined };
  }), []);
  return made.map(({ k, y, r, name, side, depts }) => (
    <group key={k.door.x} position={[k.door.x, y, k.door.z]} rotation-y={r}>
      {/* the maroon one hangs on the wall next to the door */}
      {name && <mesh position={k.style === "framed" ? [8, 3.25, 0.66] : [0, 3.22, k.out + 0.06]}><planeGeometry args={k.style === "ledge" ? [9.6, 0.95] : k.style === "framed" ? [11, 1.2] : k.code === "C-1" ? [10.4, 0.95] : [7.6, 0.95]} /><meshStandardMaterial map={name} roughness={0.7} /></mesh>}
      {side && [-1, 1].map((s) => <mesh key={s} position={[s * (k.code === "C-1" ? 5.46 : 4.06), 3.22, k.out / 2]} rotation-y={(s * Math.PI) / 2}><planeGeometry args={[k.out - 0.1, 0.95]} /><meshStandardMaterial map={side} roughness={0.7} /></mesh>)}
      {depts && <mesh position={[k.aside ?? 0, k.out > 3 ? 4.12 : 4.28, k.out > 3 ? k.out : 0.06]}><planeGeometry args={[1 + 3.6 * k.depts!.length, 0.8]} /><meshStandardMaterial map={depts} roughness={0.7} /></mesh>}
      {k.style === "ledge" && porch(k).map(([x, z, w]) => <mesh key={x} position={[x, 0.4, z]} castShadow receiveShadow><boxGeometry args={[w, 4.8, w]} /><meshStandardMaterial color="#efece4" roughness={0.9} /></mesh>)}
      {k.code === "C-3" && <Doors />}
      {k.photo && k.code !== "C-3" && k.code !== "D-2" && <Gate block={k} />}
      {k.code === "D-2" && <D2Front />}
      {k.marathi && <Marathi text={k.marathi} />}
      {k.style === "hall" && <Stage doorPos={k.door} r={r} base={y} stones={stones} skin={skin} />}
    </group>
  ));
}

const posts = join([-3.7, -1.5, 1.5, 3.7].map((x): Part => [new BoxGeometry(0.34, 2.75, 0.3), x, 1.37, 0.17]));
const panes = join([[-2.6, 1.86], [2.6, 1.86], [-0.68, 1.26], [0.68, 1.26]].map(([x, w]): Part => [new BoxGeometry(w, 2.5, 0.06), x, 1.3, 0.09]));
const rims = join([[-2.6, 1.9], [2.6, 1.9], [-0.68, 1.3], [0.68, 1.3]].flatMap(([x, w]): Part[] => [0.06, 2.6].map((y): Part => [new BoxGeometry(w, 0.1, 0.12), x, y, 0.1]).concat([-1, 1].map((s): Part => [new BoxGeometry(0.07, 2.6, 0.12), x + (s * w) / 2, 1.3, 0.1]))));
const papers = join([[-0.42, 0.12, 0.3], [-0.12, 0.08, 0.24], [0.16, 0.14, 0.26], [0.45, 0.02, 0.3], [-0.3, -0.24, 0.26], [0.1, -0.22, 0.3]].map(([x, y, w]): Part => [new PlaneGeometry(w, w * 1.3), x, y, 0]));
const pot = join([[new CylinderGeometry(0.2, 0.14, 0.32, 14), 0, 0.16, 0]]);
const shrub = join(Array.from({ length: 9 }, (_, i): Part => [new IcosahedronGeometry(0.15, 0), Math.sin(i * 2.4) * 0.2, 0.44 + (i % 4) * 0.13, Math.cos(i * 2.4) * 0.2]));
/** Glass doors between wooden posts, a notice board and two plants. */
function Doors() {
  return (
    <>
      <mesh geometry={posts} castShadow receiveShadow><meshStandardMaterial color="#8a5a34" roughness={0.6} /></mesh>
      <mesh geometry={panes}><meshStandardMaterial color="#1c2628" roughness={0.12} metalness={0.3} /></mesh>
      <mesh geometry={rims}><meshStandardMaterial color="#d8d2c2" roughness={0.5} /></mesh>
      <mesh position={[0, 0.03, 1.1]} receiveShadow><boxGeometry args={[8, 0.1, 2.2]} /><meshStandardMaterial color="#8f8c86" roughness={0.9} /></mesh>
      <group position={[3, 1.55, 0.62]} rotation-y={-0.12}>
        <mesh castShadow><boxGeometry args={[1.5, 0.95, 0.06]} /><meshStandardMaterial color="#1d1c1b" roughness={0.8} /></mesh>
        <mesh geometry={papers} position-z={0.036}><meshStandardMaterial color="#e9dfe2" roughness={0.9} /></mesh>
        {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, -0.75, 0]} castShadow><boxGeometry args={[0.05, 1.5, 0.05]} /><meshStandardMaterial color="#1d1c1b" /></mesh>)}
      </group>
      {[-1.5, 1.9].map((x) => (
        <group key={x} position={[x, 0.08, 0.62]}>
          <mesh geometry={pot} castShadow><meshStandardMaterial color="#8f4a30" roughness={0.9} /></mesh>
          <mesh geometry={shrub} castShadow><meshStandardMaterial color="#3f6b35" roughness={0.9} flatShading /></mesh>
        </group>
      ))}
    </>
  );
}

const bars = join(Array.from({ length: 15 }, (_, i): Part => [new CylinderGeometry(0.022, 0.022, 2.1, 6), 0, 1.2, -1.82 + i * 0.26]));
/** ponytail: the place is right, the look is made up. Rebuild it from a photo when there is one. */
export function MainGate() {
  const board = useMemo(gateBoard, []);
  const y = height(GATE.x, GATE.z);
  const { pillars, leaves, walls, cabin: [[cx, cz, cw]] } = GATE_PARTS;
  const paint = <meshStandardMaterial color="#efece4" roughness={0.9} />;
  const stone = <meshStandardMaterial color="#8d3b2a" roughness={0.9} />;
  const iron = <meshStandardMaterial color="#1d1f21" roughness={0.6} />;
  return (
    <group position={[GATE.x, y, GATE.z]} rotation-y={GATE.r}>
      {pillars.map(([x, z, w]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh position-y={2.4} castShadow receiveShadow><boxGeometry args={[w, 6.4, w]} />{paint}</mesh>
          <mesh position-y={0.1} castShadow receiveShadow><boxGeometry args={[w + 0.16, 2.2, w + 0.16]} />{stone}</mesh>
        </group>
      ))}
      <mesh position-y={5.9} castShadow receiveShadow><boxGeometry args={[11.6, 1.5, 0.9]} />{paint}</mesh>
      <mesh position-y={6.72} castShadow><boxGeometry args={[12, 0.16, 1.3]} />{stone}</mesh>
      {[0, Math.PI].map((r) => <mesh key={r} rotation-y={r} position={[0, 5.9, r ? -0.47 : 0.47]}><planeGeometry args={[10.6, 1.25]} /><meshStandardMaterial map={board} roughness={0.7} /></mesh>)}
      {leaves.map(([x, z, , d]) => (
        <group key={x} position={[x, 0, z]}>
          <mesh geometry={bars} castShadow>{iron}</mesh>
          {[0.3, 1.2, 2.2].map((h) => <mesh key={h} position-y={h} castShadow><boxGeometry args={[0.06, 0.07, d]} />{iron}</mesh>)}
        </group>
      ))}
      {walls.map(([x, z, w, d]) => <mesh key={x} position={[x, 0.4, z]} castShadow receiveShadow><boxGeometry args={[w, 3, d]} />{paint}</mesh>)}
      <group position={[cx, 0, cz]}>
        <mesh position-y={1} castShadow receiveShadow><boxGeometry args={[cw, 3.4, cw]} />{paint}</mesh>
        <mesh position-y={2.76} castShadow><boxGeometry args={[cw + 0.8, 0.14, cw + 0.8]} />{stone}</mesh>
        <mesh position-y={1.6}><boxGeometry args={[cw + 0.04, 0.95, cw - 0.7]} /><meshStandardMaterial color="#33454d" roughness={0.25} /></mesh>
        <mesh position-y={1.6}><boxGeometry args={[cw - 0.7, 0.95, cw + 0.04]} /><meshStandardMaterial color="#33454d" roughness={0.25} /></mesh>
      </group>
    </group>
  );
}
