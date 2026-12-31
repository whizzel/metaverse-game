import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, CylinderGeometry, DoubleSide } from "three";
import { BLOCK_H, BUILDINGS, HOSTEL, height } from "../shared/campus.ts";
import { blockWall, Pile } from "./campus.tsx";
import { join, type Part } from "./furniture.tsx";
import { flagstones, plate } from "./paint.ts";

/** A block of the boys hostel: its front with the stair tower, and the courtyard with open corridors on every floor. */

const { w, d, wing, way, floors } = HOSTEL;
const TOP = floors * BLOCK_H;
const DEEP = 1.7; // of a corridor
/** A box between two corners. */
export const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Part => [new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
const FLOORS = Array.from({ length: floors }, (_, f) => f);
const [in0, in1] = [way.x - way.w / 2, way.x + way.w / 2];

/** The front. x is to the right for someone who looks at it. The stair tower stands over the way in. */
function front() {
  const [white, slab, dark]: Part[][] = [[], [], []];
  // glass with a light frame and bars
  const window = (x: number, half: number, y0: number, y1: number, z: number) => {
    dark.push(box(x - half, x + half, y0, y1, z, z + 0.03));
    for (const u of half > 0.4 ? [-half, 0, half] : [-half, half]) white.push(box(x + u - 0.03, x + u + 0.03, y0, y1, z, z + 0.07));
    for (const v of [y0, y0 + (y1 - y0) * 0.68, y1]) white.push(box(x - half, x + half, v - 0.03, v + 0.03, z, z + 0.07));
  };
  white.push(box(-w / 2, in0, -1, TOP + 0.9, -0.3, 0), box(in1, w / 2, -1, TOP + 0.9, -0.3, 0), box(in0, in1, 2.9, TOP + 4, -2.6, 0.12));
  // blind walls stand a little forward at both ends
  white.push(box(-w / 2, -5.6, -1, TOP + 0.9, 0, 0.35), box(6.4, w / 2, -1, TOP + 0.9, 0, 0.35));
  slab.push(box(in0 - 1.5, in0, TOP + 1, TOP + 1.2, -2.2, 0.1), box(in1, in1 + 1.3, TOP + 0.9, TOP + 1.1, -1.6, 0.1), box(in0 - 0.06, in1 + 0.06, 2.75, 2.95, -0.2, 0.5));
  for (const f of FLOORS) {
    const y = f * BLOCK_H;
    for (const [x, wide] of [[-4.7, 0.7], [-2.5, 1.2], [-0.9, 1.1], [5, 1.1]]) if (!(f === 0 && x === -0.9)) window(x, wide / 2, y + (wide < 1 ? 1.9 : 1.2), y + 2.7, 0);
    if (f) for (const x of [way.x - 0.8, way.x + 0.8]) window(x, 0.45, y + 1.2, y + 2.6, 0.12);
    slab.push(box(-5.6, in0, y + 2.95, y + 3.1, 0, 0.75), box(in1, 6.4, y + 2.85, y + 3, 0, 0.7));
    if (f) slab.push(box(in0, in1, y + 2.8, y + 2.92, 0.1, 0.7));
  }
  for (const x of [way.x - 0.8, way.x + 0.8]) window(x, 0.4, TOP + 1.3, TOP + 2.8, 0.12);
  // the walls and the ceiling of the way in
  white.push(box(in0 - 0.2, in0, 0, 2.9, -wing, 0), box(in1, in1 + 0.2, 0, 2.9, -wing, 0), box(in0, in1, 2.8, 2.95, -wing, -0.2));
  // the pillar at the gate, and the wall next to it
  white.push(box(4.75, 6.05, -0.5, 2.5, 2.5, 3.3), box(6.05, 12.2, -0.5, 0.85, 2.7, 3.1));
  dark.push(box(5.1, 5.7, 1, 2.1, 3.3, 3.33));
  return { white: join(white), slab: join(slab), dark: join(dark) };
}

/** What you see from the courtyard: on every side parapets, posts, and a brown wall with doors behind them. */
function court() {
  const [white, brown, dark, wood, stone]: Part[][] = [[], [], [], [], []];
  const [a, b] = [w / 2 - wing, d / 2 - wing]; // half the courtyard
  const mid = -d / 2;
  for (const [turn, half, off] of [[0, a, b], [Math.PI, a, b], [Math.PI / 2, b, a], [-Math.PI / 2, b, a]]) {
    const [s, c] = [Math.sin(turn), Math.cos(turn)];
    // along the side, up, and out of the courtyard
    const put = (to: Part[], u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) => {
      const [u, v] = [(u0 + u1) / 2, off + (v0 + v1) / 2];
      to.push([new BoxGeometry(u1 - u0, y1 - y0, v1 - v0), u * c + v * s, (y0 + y1) / 2, mid - u * s + v * c, 0, turn]);
    };
    const gate = turn === 0; // the side with the way in
    const spans = gate ? [[-half, in0], [in1, half]] : [[-half, half]];
    for (const f of FLOORS) {
      const y = f * BLOCK_H;
      for (const [u0, u1] of f ? [[-half, half]] : spans) {
        put(white, u0, u1, y - (f ? 0.35 : 0.5), y + 1.05, 0, 0.16);
        put(brown, u0 + (u0 === -half ? -DEEP : 0.22), u1 + (u1 === half ? DEEP : -0.22), y, y + BLOCK_H - 0.2, DEEP, DEEP + 0.1);
      }
      put(white, -half - DEEP, half + DEEP, y + BLOCK_H - 0.3, y + BLOCK_H - 0.12, 0, DEEP + 0.1);
      const n = Math.round((half * 2) / 3.3);
      for (let i = 0; i <= n; i++) for (const pair of i % 2 ? [-0.55, 0.55] : [0]) {
        const u = -half + 0.12 + (i * (half * 2 - 0.24)) / n + pair;
        if (Math.abs(u) <= half && !(gate && !f && u > in0 && u < in1)) put(white, u - 0.12, u + 0.12, y + 1, y + BLOCK_H - 0.3, 0, 0.2);
      }
      for (let i = 0; i < n; i++) {
        const u = -half + ((i + 0.5) * half * 2) / n;
        if (gate && !f && u > in0 - 0.8 && u < in1 + 0.8) continue;
        put(wood, u - 0.95, u - 0.1, y, y + 2.1, DEEP - 0.04, DEEP);
        put(dark, u + 0.2, u + 1.2, y + 2.2, y + 2.6, DEEP - 0.03, DEEP);
      }
    }
    put(stone, -half - DEEP, half + DEEP, -0.2, 0.08, 0, DEEP);
    put(white, -half, half, TOP - 0.35, TOP + 0.9, 0, 0.16);
  }
  return { white: join(white), brown: join(brown), dark: join(dark), wood: join(wood), stone: join(stone) };
}

const bars = join([
  ...Array.from({ length: 13 }, (_, i): Part => [new BoxGeometry(0.035, 2, 0.035), (i - 6) * 0.15, 1.05, 0]),
  ...[0.15, 1.1, 2].map((y): Part => [new BoxGeometry(1.86, 0.05, 0.05), 0, y, 0]),
]);
const pipes = join([-5.1, -4.1].map((x): Part => [new CylinderGeometry(0.07, 0.07, TOP + 3, 8), x, TOP / 2 + 1, 0.85]));
const rails = join([[in0 - 1.5, 0.1], [in0 - 1.5, -2.2]].flatMap(([x, z]): Part[] => [0.45, 0.9].map((y): Part => [new BoxGeometry(1.5, 0.04, 0.04), x + 0.75, TOP + 1.2 + y, z])).concat([0, 0.5, 1, 1.5].map((x): Part => [new BoxGeometry(0.04, 0.95, 0.04), in0 - x, TOP + 1.65, 0.1])));

export function Hostel({ bay }: { bay: CanvasTexture }) {
  const m = useMemo(() => {
    const b = BUILDINGS.find((v) => v.id === HOSTEL.id)!;
    const [walls, plain] = [new Pile(), new Pile()];
    // the three plain sides look like the other blocks
    const block = { ...b, block: { style: "ledge" as const, board: "", door: { x: HOSTEL.x, z: HOSTEL.z }, out: 0 } };
    b.p.forEach((q, i) => {
      const next = b.p[(i + 1) % b.p.length];
      if (Math.hypot((q[0] + next[0]) / 2 - HOSTEL.x, (q[1] + next[1]) / 2 - HOSTEL.z) > 3) blockWall(block, next, q, walls, plain);
    });
    return { front: front(), court: court(), walls: walls.done(), plain: plain.done(), stone: flagstones(w - wing * 2, d - wing * 2), board: plate(640, 384, "#7c1f2c", "#fff", [["SINHGAD BOYS HOSTEL", 52, 120], ["'A' BLOCK", 120, 250]]) };
  }, []);
  const roofs = useMemo(() => join([
    box(-w / 2, w / 2, TOP - 0.1, TOP, -wing, -0.2), box(-w / 2, w / 2, TOP - 0.1, TOP, -d + 0.2, wing - d),
    box(-w / 2 + 0.2, wing - w / 2, TOP - 0.1, TOP, wing - d, -wing), box(w / 2 - wing, w / 2 - 0.2, TOP - 0.1, TOP, wing - d, -wing),
  ]), []);
  const y = height(-66.2, 148.2); // the ground is flat under all of it
  const look = (color: string, roughness = 0.92) => <meshStandardMaterial color={color} roughness={roughness} />;
  return (
    <>
      <mesh geometry={m.walls} castShadow receiveShadow><meshStandardMaterial vertexColors map={bay} roughness={0.85} /></mesh>
      <mesh geometry={m.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <group position={[HOSTEL.x, y, HOSTEL.z]} rotation-y={HOSTEL.r}>
        <mesh geometry={m.front.white} castShadow receiveShadow>{look("#e6ddcd")}</mesh>
        <mesh geometry={m.front.slab} castShadow receiveShadow>{look("#9b958b")}</mesh>
        <mesh geometry={m.front.dark}>{look("#20262a", 0.35)}</mesh>
        <mesh geometry={m.court.white} castShadow receiveShadow>{look("#efece4")}</mesh>
        <mesh geometry={m.court.brown} receiveShadow>{look("#a87a5b")}</mesh>
        <mesh geometry={m.court.stone} receiveShadow>{look("#a39d92")}</mesh>
        <mesh geometry={m.court.wood}>{look("#8b6248", 0.8)}</mesh>
        <mesh geometry={m.court.dark}>{look("#262422", 0.6)}</mesh>
        <mesh geometry={roofs} castShadow receiveShadow>{look("#b0a698")}</mesh>
        <mesh geometry={pipes} castShadow>{look("#8a3f2c", 0.7)}</mesh>
        <mesh geometry={rails} castShadow>{look("#6b5a50", 0.6)}</mesh>
        <mesh position={[0, 0.04, -d / 2]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[w - wing * 2, d - wing * 2]} /><meshStandardMaterial map={m.stone} roughness={0.95} /></mesh>
        <mesh position={[way.x, 0.05, -wing / 2 + 1.5]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[way.w, wing + 3]} />{look("#77716a")}</mesh>
        <mesh position={[way.x, 3.75, 0.2]}><planeGeometry args={[2.1, 1.25]} /><meshStandardMaterial map={m.board} roughness={0.6} /></mesh>
        {/* one half of the gate stands open */}
        <mesh geometry={bars} position={[-0.9, 0, 2.2]} rotation-y={-1.2} castShadow>{look("#1c1d1f", 0.6)}</mesh>
        <mesh geometry={bars} position={[-2.1, 0, 3]} castShadow>{look("#1c1d1f", 0.6)}</mesh>
      </group>
    </>
  );
}
