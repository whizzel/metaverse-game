import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useMemo, useRef } from "react";
import { type BufferGeometry, BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, type Group, type InstancedMesh, Matrix4, Object3D, Path, Shape, SphereGeometry, TorusGeometry, Vector2, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { COATS, COUNTER, HALF, PLANTS, RADIO, SEATS, SHELVES, TABLE_R, TABLES } from "../shared/room.ts";
import { clockFace, menu, notice, planks, signboard, softShadow, street } from "./paint.ts";

export type Place = { x: number; y?: number; z: number; r?: number; s?: number | [number, number, number]; color?: string };
const TEAK = "#6a3a22";
const DARK = "#3a1d11";
const BRASS = "#c79a45";
const MARBLE = "#ebe7df";
const WALL = "#a9c4ab";
const H = 3.7;

/** The same thing in many places, drawn in one go. */
export function Many({ geometry, at, children, shadow = true, onClick, onHover }: { geometry: BufferGeometry; at: Place[]; children: ReactNode; shadow?: boolean; onClick?: (i: number, e: ThreeEvent<MouseEvent>) => void; onHover?: (i: number) => void }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new Object3D();
    const m = ref.current!;
    at.forEach((p, i) => {
      o.position.set(p.x, p.y ?? 0, p.z);
      o.rotation.y = p.r ?? 0;
      if (Array.isArray(p.s)) o.scale.set(...p.s);
      else o.scale.setScalar(p.s ?? 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (p.color) m.setColorAt(i, new Color(p.color));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [at]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, at.length]}
      castShadow={shadow}
      receiveShadow={shadow}
      onClick={onClick && ((e) => (e.stopPropagation(), onClick(e.instanceId!, e)))}
      onPointerMove={onHover && ((e) => (e.stopPropagation(), onHover(e.instanceId!)))}
      onPointerOut={onHover && (() => onHover(-1))}
    >
      {children}
    </instancedMesh>
  );
}

export type Part = [BufferGeometry, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
export const join = (parts: Part[]) =>
  mergeGeometries(
    parts.map(([g, x, y, z, rx = 0, ry = 0, rz = 0]) => {
      const o = new Object3D();
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz, "YXZ"); // tilt first, then turn
      o.updateMatrix();
      return g.applyMatrix4(o.matrix);
    }),
  );

/* ---------- chairs and tables ---------- */

const leg = (x: number, z: number): Part => [new CylinderGeometry(0.018, 0.013, 0.46, 8), x, 0.23, z, z * 0.5, 0, -x * 0.5];
const chair = join([
  [new CylinderGeometry(0.205, 0.2, 0.035, 28), 0, 0.46, 0],
  [new TorusGeometry(0.2, 0.017, 8, 32), 0, 0.445, 0, Math.PI / 2],
  [new TorusGeometry(0.155, 0.009, 6, 28), 0, 0.2, 0, Math.PI / 2],
  leg(0.14, 0.14), leg(-0.14, 0.14), leg(0.14, -0.14), leg(-0.14, -0.14),
  // bent wood: a big hoop with a smaller one inside
  [new TorusGeometry(0.185, 0.017, 8, 28, Math.PI), 0, 0.76, -0.215, -0.1],
  [new CylinderGeometry(0.017, 0.017, 0.32, 8), 0.185, 0.61, -0.2, -0.1],
  [new CylinderGeometry(0.017, 0.017, 0.32, 8), -0.185, 0.61, -0.2, -0.1],
  [new TorusGeometry(0.105, 0.011, 8, 24, Math.PI), 0, 0.72, -0.21, -0.1],
  [new CylinderGeometry(0.011, 0.011, 0.26, 8), 0.105, 0.59, -0.2, -0.1],
  [new CylinderGeometry(0.011, 0.011, 0.26, 8), -0.105, 0.59, -0.2, -0.1],
]);
const chairHit = new CylinderGeometry(0.3, 0.3, 1, 10).translate(0, 0.5, 0);
const slab = join([[new CylinderGeometry(TABLE_R, TABLE_R, 0.035, 48), 0, 0.755, 0], [new CylinderGeometry(TABLE_R - 0.02, TABLE_R - 0.04, 0.02, 48), 0, 0.73, 0]]);
const iron = join([
  [new CylinderGeometry(0.035, 0.045, 0.66, 14), 0, 0.4, 0],
  [new SphereGeometry(0.07, 14, 10), 0, 0.3, 0],
  [new CylinderGeometry(0.2, 0.12, 0.05, 20), 0, 0.7, 0],
  ...[0, 1, 2].map((i): Part => [new BoxGeometry(0.05, 0.045, 0.36).translate(0, 0, 0.17), 0, 0.085, 0, 0.2, (i * Math.PI * 2) / 3, 0]),
]);
const tumbler = new CylinderGeometry(0.036, 0.027, 0.095, 16, 1, true).translate(0, 0.0475, 0);
const chai = new CylinderGeometry(0.032, 0.026, 0.068, 16).translate(0, 0.038, 0);
const plate = join([[new CylinderGeometry(0.095, 0.06, 0.014, 24), 0, 0.007, 0]]);
const bun = new SphereGeometry(0.058, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);

const chairs: Place[] = SEATS.map(({ x, z, r }) => ({ x, z, r }));
const served = SEATS.filter((_, i) => i % 5 !== 3);
const onTable = (s: (typeof SEATS)[number], d: number, side: number) => ({ x: s.x + Math.sin(s.r) * d + Math.cos(s.r) * side, z: s.z + Math.cos(s.r) * d - Math.sin(s.r) * side, y: 0.773 });
const glasses = served.map((s) => onTable(s, 0.52, 0.1));
const plates = served.filter((_, i) => i % 2).map((s) => onTable(s, 0.5, -0.09));

export function Tables({ onSeat, onHover }: { onSeat: (i: number, e: ThreeEvent<MouseEvent>) => void; onHover: (i: number) => void }) {
  return (
    <>
      <Many geometry={chair} at={chairs}><meshStandardMaterial color={TEAK} roughness={0.42} /></Many>
      <Many geometry={chairHit} at={chairs} shadow={false} onClick={onSeat} onHover={onHover}><meshBasicMaterial colorWrite={false} depthWrite={false} /></Many>
      <Many geometry={slab} at={TABLES}><meshStandardMaterial color={MARBLE} roughness={0.22} /></Many>
      <Many geometry={iron} at={TABLES}><meshStandardMaterial color="#1f1b1a" roughness={0.5} metalness={0.5} /></Many>
      <Many geometry={chai} at={glasses}><meshStandardMaterial color="#b5672a" roughness={0.3} /></Many>
      <Many geometry={tumbler} at={glasses} shadow={false}><meshStandardMaterial color="#ffffff" transparent opacity={0.28} roughness={0.05} side={2} /></Many>
      <Many geometry={plate} at={plates}><meshStandardMaterial color="#f7f4ec" roughness={0.3} /></Many>
      <Many geometry={bun} at={plates.map((p) => ({ ...p, y: 0.782 }))}><meshStandardMaterial color="#c07a35" roughness={0.6} /></Many>
    </>
  );
}

/* ---------- soft dark patches that sit things on the floor ---------- */

const flat = new BoxGeometry(1, 0.0001, 1);
const patches: Place[] = [
  ...TABLES.map((t) => ({ ...t, y: 0.004, s: [1.5, 1, 1.5] as [number, number, number] })),
  ...SEATS.map(({ x, z }) => ({ x, z, y: 0.005, s: [0.72, 1, 0.72] as [number, number, number] })),
  ...PLANTS.map((p) => ({ ...p, y: 0.004, s: [1.1, 1, 1.1] as [number, number, number] })),
  { ...COATS, y: 0.004, s: [0.8, 1, 0.8] },
  { x: COUNTER.x, z: COUNTER.z, y: 0.004, s: [COUNTER.w + 1, 1, COUNTER.d + 0.9] },
  { x: SHELVES.x, z: SHELVES.z, y: 0.004, s: [SHELVES.w + 1.2, 1, SHELVES.d + 0.9] },
  { x: RADIO.x, z: RADIO.z, y: 0.004, s: [RADIO.w + 0.8, 1, RADIO.d + 0.7] },
];
function Grounding() {
  const map = useMemo(softShadow, []);
  return <Many geometry={flat} at={patches} shadow={false}><meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></Many>;
}

/* ---------- walls: each one is only there when you look at it from inside ---------- */

function Side({ point, inward, children }: { point: [number, number, number]; inward: [number, number, number]; children: ReactNode }) {
  const ref = useRef<Group>(null);
  const [p, n] = useMemo(() => [new Vector3(...point), new Vector3(...inward)], [point, inward]);
  useFrame(({ camera }) => { ref.current!.visible = n.dot(camera.position) - n.dot(p) > -0.05; });
  return <group ref={ref}>{children}</group>;
}

const WINDOWS = [-7.4, -3, 1.4, 5.8];
const WIN = { half: 1.05, sill: 0.98, spring: 2.15 };
function arch<T extends Path>(p: T, x: number, grow = 0) {
  const h = WIN.half + grow;
  p.moveTo(x - h, WIN.sill - grow);
  p.lineTo(x + h, WIN.sill - grow);
  p.lineTo(x + h, WIN.spring);
  p.absarc(x, WIN.spring, h, 0, Math.PI, false);
  p.lineTo(x - h, WIN.sill - grow);
  return p;
}
const backWall = (() => {
  const s = new Shape([[-HALF.x, 0], [HALF.x, 0], [HALF.x, H], [-HALF.x, H]].map(([x, y]) => new Vector2(x, y)));
  s.holes.push(...WINDOWS.map((x) => arch(new Path(), x)));
  return new ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -HALF.z - 0.2);
})();
const casing = (() => {
  const s = arch(new Shape(), 0, 0.1);
  s.holes.push(arch(new Path(), 0));
  return new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false, curveSegments: 24 });
})();
const bars = join([
  [new BoxGeometry(0.05, 2.2, 0.05), 0, 2.08, 0],
  [new BoxGeometry(2.1, 0.06, 0.05), 0, WIN.spring, 0],
  [new BoxGeometry(2.1, 0.035, 0.04), 0, 1.56, 0],
  [new BoxGeometry(0.035, 1.17, 0.04), -0.52, 1.565, 0],
  [new BoxGeometry(0.035, 1.17, 0.04), 0.52, 1.565, 0],
  [new TorusGeometry(0.45, 0.018, 6, 24, Math.PI), 0, WIN.spring, 0],
  [new BoxGeometry(0.035, 0.6, 0.04), 0.52, 2.6, 0, 0, 0, -0.78],
  [new BoxGeometry(0.035, 0.6, 0.04), -0.52, 2.6, 0, 0, 0, 0.78],
]);

/** Wood panelling with a rail on top, `length` metres of it, looking at +z. */
function Panelling({ length }: { length: number }) {
  const map = useMemo(() => {
    const t = planks();
    t.repeat.set(length / 0.9, 1);
    return t;
  }, [length]);
  return (
    <>
      <mesh position={[0, 0.45, 0.03]} receiveShadow><boxGeometry args={[length, 0.9, 0.06]} /><meshStandardMaterial map={map} roughness={0.5} /></mesh>
      <mesh position={[0, 0.92, 0.045]} receiveShadow><boxGeometry args={[length, 0.05, 0.11]} /><meshStandardMaterial color={TEAK} roughness={0.4} /></mesh>
      <mesh position={[0, 0.07, 0.04]}><boxGeometry args={[length, 0.14, 0.09]} /><meshStandardMaterial color={DARK} roughness={0.5} /></mesh>
      <mesh position={[0, H - 0.06, 0.05]}><boxGeometry args={[length, 0.12, 0.12]} /><meshStandardMaterial color="#f0e9d8" roughness={0.8} /></mesh>
    </>
  );
}

function Framed({ w, h, map, ...at }: { w: number; h: number; map: ReturnType<typeof notice>; position: [number, number, number] }) {
  return (
    <group {...at}>
      <mesh><boxGeometry args={[w + 0.1, h + 0.1, 0.05]} /><meshStandardMaterial color={DARK} roughness={0.4} /></mesh>
      <mesh position-z={0.027}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} roughness={0.55} /></mesh>
    </group>
  );
}

function Clock() {
  const map = useMemo(clockFace, []);
  const hands = useRef<(Group | null)[]>([]);
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds();
    const m = d.getMinutes() + s / 60;
    [((d.getHours() % 12) + m / 60) / 12, m / 60, s / 60].forEach((t, i) => { hands.current[i]!.rotation.z = -t * Math.PI * 2; });
  });
  return (
    <group position={[-0.8, 3.02, -HALF.z + 0.05]}>
      <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.36, 0.38, 0.09, 40]} /><meshStandardMaterial color={DARK} roughness={0.35} /></mesh>
      <mesh position-z={0.05}><circleGeometry args={[0.31, 40]} /><meshStandardMaterial map={map} /></mesh>
      {[[0.16, 0.026, DARK], [0.25, 0.018, DARK], [0.26, 0.007, "#b3271e"]].map(([l, w, c], i) => (
        <group key={i} position-z={0.058 + i * 0.004} ref={(el) => { hands.current[i] = el; }}>
          <mesh position-y={(l as number) / 2 - 0.03}><planeGeometry args={[w as number, l as number]} /><meshBasicMaterial color={c as string} /></mesh>
        </group>
      ))}
    </group>
  );
}

const BACK = { point: [0, 0, -HALF.z], inward: [0, 0, 1] } as { point: [number, number, number]; inward: [number, number, number] };
const FRONT = { point: [0, 0, HALF.z], inward: [0, 0, -1] } as typeof BACK;
const LEFT = { point: [-HALF.x, 0, 0], inward: [1, 0, 0] } as typeof BACK;
const RIGHT = { point: [HALF.x, 0, 0], inward: [-1, 0, 0] } as typeof BACK;
const CEILING = { point: [0, H, 0], inward: [0, -1, 0] } as typeof BACK;

function Walls() {
  const [outside, sign, rules, today] = useMemo(() => [street(), signboard(), notice(), menu()], []);
  const paint = <meshStandardMaterial color={WALL} roughness={0.92} />;
  return (
    <>
      {/* The wall and roof that shape the sunlight stay, even while you look through them. */}
      <mesh geometry={backWall} castShadow><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
      <mesh position={[0, H + 0.1, 0]} castShadow><boxGeometry args={[HALF.x * 2 + 2, 0.1, HALF.z * 2 + 0.4]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>

      <mesh position={[-HALF.x - 0.1, H / 2, 0]} castShadow><boxGeometry args={[0.1, H + 0.2, HALF.z * 2 + 0.4]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>

      <Side {...BACK}>
        <mesh position={[0, H / 2, -HALF.z - 0.24]}><planeGeometry args={[HALF.x * 2, H]} /><meshBasicMaterial map={outside} toneMapped={false} /></mesh>
        <mesh geometry={backWall} receiveShadow>{paint}</mesh>
        <group position-z={-HALF.z}><Panelling length={HALF.x * 2} /></group>
        {WINDOWS.map((x) => (
          <group key={x} position={[x, 0, -HALF.z]}>
            <mesh geometry={casing}><meshStandardMaterial color={TEAK} roughness={0.42} /></mesh>
            <mesh geometry={bars} position-z={-0.08} castShadow><meshStandardMaterial color={TEAK} roughness={0.42} /></mesh>
          </group>
        ))}
        <Clock />
        <Framed w={0.84} h={1.12} map={rules} position={[-0.8, 1.78, -HALF.z + 0.03]} />
        <Framed w={0.84} h={1.12} map={today} position={[3.6, 1.95, -HALF.z + 0.03]} />
        <group position={[-5.2, 1.95, -HALF.z + 0.03]}>
          <mesh><boxGeometry args={[0.95, 1.6, 0.05]} /><meshStandardMaterial color={DARK} roughness={0.35} /></mesh>
          <mesh position-z={0.027}><planeGeometry args={[0.82, 1.47]} /><meshStandardMaterial color="#dfe9ea" roughness={0.06} metalness={0.95} /></mesh>
        </group>
      </Side>

      <Side {...FRONT}>
        <group position-z={HALF.z} rotation-y={Math.PI}>
          <mesh position-y={H / 2} receiveShadow><planeGeometry args={[HALF.x * 2, H]} />{paint}</mesh>
          <Panelling length={HALF.x * 2} />
          <Framed w={0.84} h={1.12} map={today} position={[7.4, 1.85, 0.03]} />
          <Framed w={0.84} h={1.12} map={rules} position={[-3, 1.85, 0.03]} />
        </group>
      </Side>

      <Side {...LEFT}>
        <group position-x={-HALF.x} rotation-y={Math.PI / 2}>
          <mesh position-y={H / 2} receiveShadow><planeGeometry args={[HALF.z * 2, H]} />{paint}</mesh>
          <Panelling length={HALF.z * 2} />
          <group position={[-0.6, 0, 0.06]}>
            <mesh position-y={1.28}><boxGeometry args={[1.9, 2.56, 0.1]} /><meshStandardMaterial color={DARK} roughness={0.4} /></mesh>
            {[-0.43, 0.43].map((x) => (
              <group key={x} position={[x, 0, 0.06]}>
                <mesh position-y={1.2}><boxGeometry args={[0.82, 2.36, 0.05]} /><meshStandardMaterial color={TEAK} roughness={0.4} /></mesh>
                <mesh position={[0, 1.6, 0.027]}><planeGeometry args={[0.58, 1.2]} /><meshBasicMaterial color="#f6e9c6" toneMapped={false} /></mesh>
                <mesh position={[x > 0 ? -0.33 : 0.33, 1.1, 0.05]}><cylinderGeometry args={[0.014, 0.014, 0.34, 10]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>
              </group>
            ))}
          </group>
        </group>
      </Side>

      <Side {...RIGHT}>
        <group position-x={HALF.x} rotation-y={-Math.PI / 2}>
          <mesh position-y={H / 2} receiveShadow><planeGeometry args={[HALF.z * 2, H]} />{paint}</mesh>
          <Panelling length={HALF.z * 2} />
          <mesh position={[SHELVES.z, 3, 0.1]}><boxGeometry args={[5.7, 1.1, 0.08]} /><meshStandardMaterial color={DARK} roughness={0.4} /></mesh>
          <mesh position={[SHELVES.z, 3, 0.145]}><planeGeometry args={[5.55, 1.04]} /><meshStandardMaterial map={sign} roughness={0.5} /></mesh>
        </group>
        <Shelves />
      </Side>

      <Side {...CEILING}>
        <mesh position-y={H} rotation-x={Math.PI / 2}><planeGeometry args={[HALF.x * 2, HALF.z * 2]} /><meshStandardMaterial color="#efe8d8" roughness={0.95} /></mesh>
        {[-6, 0, 6].map((x) => <Fan key={x} x={x} />)}
      </Side>
    </>
  );
}

function Fan({ x }: { x: number }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => { ref.current!.rotation.y += Math.min(dt, 0.1) * 2.6; });
  return (
    <group position={[x, H - 0.55, 0]}>
      <mesh position-y={0.28}><cylinderGeometry args={[0.018, 0.018, 0.55, 8]} /><meshStandardMaterial color={DARK} /></mesh>
      <mesh><cylinderGeometry args={[0.13, 0.1, 0.14, 20]} /><meshStandardMaterial color={BRASS} metalness={0.7} roughness={0.35} /></mesh>
      <group ref={ref}>
        {[0, 1, 2].map((i) => <mesh key={i} rotation={[0.12, (i * Math.PI * 2) / 3, 0, "YXZ"]}><boxGeometry args={[0.17, 0.012, 1.7]} /><meshStandardMaterial color={TEAK} /></mesh>)}
      </group>
    </group>
  );
}

/* ---------- the counter end ---------- */

const glass = new CylinderGeometry(0.115, 0.115, 0.27, 20).translate(0, 0.135, 0);
const filling = new CylinderGeometry(0.1, 0.1, 0.19, 18).translate(0, 0.1, 0);
const lid = new CylinderGeometry(0.105, 0.12, 0.05, 20).translate(0, 0.295, 0);
const BISCUITS = ["#c98f4b", "#8b5a33", "#e2c07f", "#b3493a", "#d8a55a", "#6f4427"];
const pack = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const PACKS = ["#a8362c", "#d9a441", "#2f5e4e", "#e9dfc8", "#35597a", "#b86b3a", "#7c8f5a"];

function Jars({ at }: { at: Place[] }) {
  const full = useMemo(() => at.map((p, i) => ({ ...p, color: BISCUITS[i % 6] })), [at]);
  return (
    <>
      <Many geometry={filling} at={full}><meshStandardMaterial roughness={0.8} /></Many>
      <Many geometry={glass} at={at} shadow={false}><meshStandardMaterial color="#eaf6f4" transparent opacity={0.25} roughness={0.05} /></Many>
      <Many geometry={lid} at={at}><meshStandardMaterial color="#a8362c" roughness={0.35} /></Many>
    </>
  );
}

const counterJars: Place[] = Array.from({ length: 9 }, (_, i) => ({ x: COUNTER.x - 0.14, y: 1.1, z: -4.6 + i * 0.36 }));
const BOARDS = [0.55, 1.05, 1.55, 2.05];
const shelfJars: Place[] = [2, 1].flatMap((b) => Array.from({ length: 11 }, (_, i) => ({ x: SHELVES.x, y: BOARDS[b] + 0.02, z: SHELVES.z - 3.2 + i * 0.64 })));
const shelfPacks: Place[] = [0, 3].flatMap((b, row) =>
  Array.from({ length: 22 }, (_, i) => ({
    x: SHELVES.x + 0.02,
    y: BOARDS[b] + 0.02,
    z: SHELVES.z - 3.25 + i * 0.31,
    s: [0.26, 0.2 + ((i * 7 + row * 3) % 5) * 0.035, 0.2 + ((i * 5) % 3) * 0.03] as [number, number, number],
    color: PACKS[(i * 3 + row) % 7],
  })),
);

function Shelves() {
  return (
    <group>
      <mesh position={[SHELVES.x + 0.22, 1.2, SHELVES.z]}><boxGeometry args={[0.04, 2.4, SHELVES.d]} /><meshStandardMaterial color={DARK} roughness={0.5} /></mesh>
      {[...BOARDS, 0.08, 2.4].map((y) => <mesh key={y} position={[SHELVES.x, y, SHELVES.z]} castShadow receiveShadow><boxGeometry args={[SHELVES.w, 0.04, SHELVES.d]} /><meshStandardMaterial color={TEAK} roughness={0.45} /></mesh>)}
      {[-0.5, -0.166, 0.166, 0.5].map((f) => <mesh key={f} position={[SHELVES.x, 1.2, SHELVES.z + f * (SHELVES.d - 0.05)]}><boxGeometry args={[SHELVES.w, 2.4, 0.05]} /><meshStandardMaterial color={TEAK} roughness={0.45} /></mesh>)}
      <Jars at={shelfJars} />
      <Many geometry={pack} at={shelfPacks}><meshStandardMaterial roughness={0.7} /></Many>
    </group>
  );
}

function Counter() {
  const map = useMemo(() => {
    const t = planks();
    t.repeat.set(8, 1);
    return t;
  }, []);
  const { x, z, w, d } = COUNTER;
  const brass = <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.28} />;
  return (
    <group>
      <mesh position={[x, 0.52, z]} castShadow receiveShadow><boxGeometry args={[w - 0.08, 1.04, d - 0.08]} /><meshStandardMaterial map={map} roughness={0.45} /></mesh>
      <mesh position={[x, 1.07, z]} castShadow receiveShadow><boxGeometry args={[w + 0.06, 0.06, d + 0.06]} /><meshStandardMaterial color={MARBLE} roughness={0.2} /></mesh>
      <mesh position={[x - w / 2 - 0.08, 0.22, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.022, 0.022, d - 0.3, 12]} />{brass}</mesh>
      <Jars at={counterJars} />
      {/* tea urn */}
      <group position={[x + 0.05, 1.1, -0.5]}>
        <mesh position-y={0.3} castShadow><cylinderGeometry args={[0.2, 0.2, 0.48, 28]} />{brass}</mesh>
        <mesh position-y={0.6} castShadow><coneGeometry args={[0.2, 0.14, 28]} />{brass}</mesh>
        <mesh position-y={0.7}><sphereGeometry args={[0.035, 12, 10]} /><meshStandardMaterial color={DARK} /></mesh>
        <mesh position={[-0.24, 0.14, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.018, 0.018, 0.1, 10]} />{brass}</mesh>
        <mesh position-y={0.03}><cylinderGeometry args={[0.23, 0.25, 0.06, 28]} /><meshStandardMaterial color={DARK} /></mesh>
      </group>
      {/* the till */}
      <group position={[x + 0.05, 1.1, 1.3]} rotation-y={Math.PI / 2}>
        <mesh position-y={0.1} castShadow><boxGeometry args={[0.52, 0.2, 0.44]} /><meshStandardMaterial color={DARK} roughness={0.35} /></mesh>
        <mesh position={[0, 0.29, -0.02]} rotation-x={-0.35} castShadow><boxGeometry args={[0.46, 0.24, 0.26]} /><meshStandardMaterial color="#7f2a24" roughness={0.35} /></mesh>
        <mesh position={[0, 0.48, -0.09]} castShadow><boxGeometry args={[0.42, 0.16, 0.12]} />{brass}</mesh>
      </group>
    </group>
  );
}

/* ---------- odds and ends ---------- */

const leaf = (() => {
  const g = new SphereGeometry(1, 10, 8);
  g.applyMatrix4(new Matrix4().makeScale(0.095, 0.36, 0.014)).translate(0, 0.34, 0);
  return g;
})();
const leaves = join(Array.from({ length: 17 }, (_, i): Part => [leaf.clone(), 0, 0.4 + (i % 4) * 0.07, 0, 0.15 + (i % 5) * 0.24, i * 2.4, 0]));

function Extras() {
  return (
    <group>
      <Many geometry={leaves} at={PLANTS.map((p, i) => ({ ...p, r: i }))}><meshStandardMaterial color="#3f6b41" roughness={0.6} /></Many>
      {PLANTS.map((p, i) => <mesh key={i} position={[p.x, 0.22, p.z]} castShadow><cylinderGeometry args={[0.25, 0.18, 0.44, 24]} /><meshStandardMaterial color="#c9a24b" metalness={0.75} roughness={0.35} /></mesh>)}

      <group position={[COATS.x, 0, COATS.z]}>
        <mesh position-y={0.95} castShadow><cylinderGeometry args={[0.024, 0.032, 1.9, 12]} /><meshStandardMaterial color={TEAK} roughness={0.4} /></mesh>
        <mesh position-y={0.03}><cylinderGeometry args={[0.2, 0.24, 0.06, 24]} /><meshStandardMaterial color={TEAK} /></mesh>
        {[0, 1, 2, 3].map((i) => <mesh key={i} position={[Math.sin(i * 1.57) * 0.1, 1.78, Math.cos(i * 1.57) * 0.1]} rotation={[Math.cos(i * 1.57) * 0.9, 0, -Math.sin(i * 1.57) * 0.9]}><cylinderGeometry args={[0.012, 0.016, 0.24, 8]} /><meshStandardMaterial color={TEAK} /></mesh>)}
        {/* an umbrella someone forgot */}
        <mesh position={[0.15, 1.36, 0]} rotation-x={Math.PI} castShadow><coneGeometry args={[0.05, 0.72, 12]} /><meshStandardMaterial color="#2b2d33" roughness={0.8} /></mesh>
      </group>

      <group position={[RADIO.x, 0, RADIO.z]} rotation-y={Math.PI / 2}>
        <mesh position-y={0.4} castShadow receiveShadow><boxGeometry args={[1.25, 0.8, 0.52]} /><meshStandardMaterial color={TEAK} roughness={0.4} /></mesh>
        {[-0.31, 0.31].map((x) => <mesh key={x} position={[x, 0.4, 0.265]}><boxGeometry args={[0.56, 0.62, 0.02]} /><meshStandardMaterial color={DARK} roughness={0.4} /></mesh>)}
        <group position={[-0.1, 0.8, 0]}>
          <mesh position-y={0.2} castShadow><boxGeometry args={[0.7, 0.4, 0.28]} /><meshStandardMaterial color="#8a4a26" roughness={0.3} /></mesh>
          <mesh position={[-0.12, 0.22, 0.142]}><planeGeometry args={[0.36, 0.28]} /><meshStandardMaterial color="#d8c190" roughness={0.95} /></mesh>
          <mesh position={[0.21, 0.27, 0.142]}><planeGeometry args={[0.2, 0.1]} /><meshBasicMaterial color="#ffdf94" /></mesh>
          {[0.16, 0.26].map((x) => <mesh key={x} position={[x, 0.11, 0.15]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 0.03, 16]} /><meshStandardMaterial color="#efe3c8" /></mesh>)}
        </group>
      </group>
    </group>
  );
}

export function Cafe() {
  return (
    <>
      <Grounding />
      <Walls />
      <Counter />
      <Extras />
    </>
  );
}
