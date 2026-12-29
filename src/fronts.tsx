import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, CylinderGeometry, DoubleSide, TorusGeometry } from "three";
import { BANK, BANK_WALLS, type Block, BUILDINGS, FOOD_ROW, height, land, MART, roofOf } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, type Part } from "./furniture.tsx";
import { plate, stripes } from "./paint.ts";

/** Doors and shop fronts after photos. All of them are drawn around the middle of the door: x to the left, z out of the wall. */

/** An iron gate that folds away sideways: crossed flat bars between posts. */
export const lattice = (wide: number, high: number) => {
  const n = Math.round(wide / 0.17);
  const w = wide / n;
  const rows = Math.round(high / 0.42);
  const lean = Math.atan2(w * 2, high / rows);
  const long = Math.hypot(w * 2, high / rows);
  return join([
    ...Array.from({ length: n + 1 }, (_, i): Part => [new BoxGeometry(0.025, high, 0.03), i * w - wide / 2, high / 2, 0]),
    ...Array.from({ length: rows * Math.floor(n / 2) }, (_, i) => {
      const [x, y] = [((i % Math.floor(n / 2)) + 0.5) * w * 2 - wide / 2, (Math.floor(i / Math.floor(n / 2)) + 0.5) * (high / rows)];
      return [1, -1].map((s): Part => [new BoxGeometry(0.018, long, 0.012), x, y, s * 0.016, 0, 0, s * lean]);
    }).flat(),
  ]);
};
export const folded = lattice(3, 2.55);
const garland = join([
  ...Array.from({ length: 5 }, (_, i): Part => [new TorusGeometry(0.34, 0.06, 6, 12, Math.PI).rotateZ(Math.PI), (i - 2) * 0.62, 2.62, 0.1]),
  ...Array.from({ length: 6 }, (_, i): Part => [new CylinderGeometry(0.07, 0.04, 0.42, 7), (i - 2.5) * 0.62, 2.42, 0.1]),
]);

/** One pane with a grid of bars. */
const grid = (w: number, h: number, nx: number, ny: number) => join([
  ...Array.from({ length: nx + 1 }, (_, i): Part => [new BoxGeometry(0.035, h, 0.04), (i / nx - 0.5) * w, 0, 0]),
  ...Array.from({ length: ny + 1 }, (_, i): Part => [new BoxGeometry(w, 0.035, 0.04), 0, (i / ny - 0.5) * h, 0]),
]);
const pane = grid(2.3, 1.55, 3, 3);
export function Window({ x, y = 1.55, w = 2.3, h = 1.55 }: { x: number; y?: number; w?: number; h?: number }) {
  return (
    <group position={[x, y, 0.05]} scale={[w / 2.3, h / 1.55, 1]}>
      <mesh><planeGeometry args={[2.3, 1.55]} /><meshStandardMaterial color="#262c2d" roughness={0.18} metalness={0.2} /></mesh>
      <mesh geometry={pane} position-z={0.03}><meshStandardMaterial color="#3a3f3f" roughness={0.6} /></mesh>
    </group>
  );
}

/** The way into a college block. C1 is after a photo, with its garland and side door; the others get the same gate. */
export function Gate({ block }: { block: Block }) {
  const first = block.code === "C-1";
  const roomy = block.code?.[0] !== "D"; // the D blocks have their door in a narrow stairwell
  return (
    <>
      <mesh position={[0, 1.3, 0.03]}><planeGeometry args={[3, 2.6]} /><meshStandardMaterial color="#a89f7f" roughness={0.9} /></mesh>
      <mesh geometry={folded} position={[0, 0, 0.1]} castShadow><meshStandardMaterial color="#2a211d" roughness={0.55} metalness={0.3} /></mesh>
      {first && <mesh geometry={garland} castShadow><meshStandardMaterial color="#c9471f" roughness={1} /></mesh>}
      {roomy && [-2.9, 2.9].map((x) => <Window key={x} x={x} />)}
      {first && (
        <group position={[4.75, 0, 0.04]}>
          <mesh position-y={1.2}><planeGeometry args={[1.1, 2.4]} /><meshStandardMaterial color="#8b9188" roughness={0.7} /></mesh>
          <mesh position={[0.25, 1.25, 0.01]}><planeGeometry args={[0.42, 1.7]} /><meshStandardMaterial color="#3b4a48" roughness={0.2} /></mesh>
        </group>
      )}
      {block.marathi && [0, 1].map((i) => <mesh key={i} position={[0, 0.06 + i * 0.1, 1.5 - i * 0.4]} receiveShadow castShadow><boxGeometry args={[6 - i * 0.6, 0.12, 2 - i * 0.6]} /><meshStandardMaterial color="#9c4534" roughness={0.9} /></mesh>)}
    </>
  );
}
export function Marathi({ text }: { text: string }) {
  const board = useMemo(() => plate(1024, 224, "#23357f", "#f4f2ea", [[text, 104, 118]]), [text]);
  return <mesh position={[-9.5, 3.35, 0.1]}><planeGeometry args={[5, 1.1]} /><meshStandardMaterial map={board} roughness={0.7} /></mesh>;
}

const awning = (w: number) => new BoxGeometry(w, 0.03, 1.25);
/** Central Bank of India: a tiled path between two low walls, a folded gate, bars in front of the windows. */
export function Bank() {
  const [name, hours, cloth] = useMemo(() => [
    plate(1536, 160, "#2b4f96", "#fff", [["CENTRAL BANK OF INDIA", 104, 84]]),
    plate(256, 384, "#2456a6", "#f4f6fa", [["CENTRAL BANK", 34, 50], ["OF INDIA", 34, 90], ["BUSINESS HOURS", 26, 170], ["MONDAY TO", 26, 220], ["SATURDAY", 26, 254], ["SUNDAY CLOSED", 26, 320]]),
    stripes(),
  ], []);
  const y = height(BANK.x, BANK.z);
  const leaf = useMemo(() => lattice(0.55, 2.35), []);
  return (
    <group position={[BANK.x, y, BANK.z]} rotation-y={BANK.r}>
      <mesh position={[0, 1.45, 0.12]} receiveShadow><boxGeometry args={[8.6, 3.1, 0.3]} /><meshStandardMaterial color="#e6e2d8" roughness={0.95} /></mesh>
      {/* the opening */}
      <mesh position={[0, 1.2, 0.28]}><planeGeometry args={[2.1, 2.4]} /><meshStandardMaterial color="#2c2620" roughness={0.9} /></mesh>
      <mesh position={[-0.35, 1.15, 0.3]}><planeGeometry args={[0.7, 2.2]} /><meshStandardMaterial color="#7f8f92" roughness={0.15} metalness={0.2} /></mesh>
      {[-0.8, 0.8].map((x) => <mesh key={x} geometry={leaf} position={[x, 0, 0.34]} castShadow><meshStandardMaterial color="#1e1b1a" roughness={0.5} metalness={0.3} /></mesh>)}
      {[-1.2, 1.2].map((x) => <mesh key={x} position={[x, 1.3, 0.36]} castShadow receiveShadow><boxGeometry args={[0.3, 2.6, 0.3]} /><meshStandardMaterial color="#d8d2c5" roughness={0.9} /></mesh>)}
      <mesh position={[0, 2.62, 0.4]} castShadow><boxGeometry args={[2.7, 0.22, 0.34]} /><meshStandardMaterial color="#6b5a3e" roughness={0.9} /></mesh>
      <mesh position={[0, 3.02, 0.5]} castShadow><boxGeometry args={[5.4, 0.58, 0.12]} /><meshStandardMaterial color="#3f5d86" roughness={0.6} /></mesh>
      <mesh position={[0, 3.02, 0.565]}><planeGeometry args={[5.2, 0.52]} /><meshStandardMaterial map={name} roughness={0.6} /></mesh>
      <mesh geometry={awning(6)} position={[0, 3.62, 0.95]} rotation-x={0.42} castShadow><meshStandardMaterial map={cloth} roughness={0.9} side={DoubleSide} /></mesh>
      {[-2.75, 2.75].map((x) => <Window key={x} x={x} y={1.6} w={1.9} h={1.6} />).map((w, i) => <group key={i} position-z={0.24}>{w}</group>)}
      <mesh position={[-1.75, 2.2, 0.62]} rotation-y={-0.35}><planeGeometry args={[0.5, 0.75]} /><meshStandardMaterial map={hours} roughness={0.6} side={DoubleSide} /></mesh>
      {/* the path, from the red paving to the door */}
      <mesh position={[0, 0.03, 5.2]} receiveShadow><boxGeometry args={[2.5, 0.1, 10]} /><meshStandardMaterial color="#b8764f" roughness={0.75} /></mesh>
      {BANK_WALLS.map(([x, z, w, d], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={0.1} castShadow receiveShadow><boxGeometry args={[w, 0.8, d]} /><meshStandardMaterial color={i < 2 ? "#c98a45" : "#c9c5b9"} roughness={0.9} /></mesh>
          <mesh position-y={0.53} castShadow receiveShadow><boxGeometry args={[w + 0.1, 0.07, d + 0.1]} /><meshStandardMaterial color="#5c5a57" roughness={0.5} /></mesh>
        </group>
      ))}
    </group>
  );
}

const SHOPS: [name: string, back: string, ink: string][] = [["SNACKS CENTRE", "#8f2a22", "#f3ead6"], ["SINHGAD SHOPPING COMPLEX", "#2b5fa8", "#fff"], ["GENERAL STORES", "#9a3b2a", "#fff"], ["XEROX & STATIONERY", "#28603f", "#fff"]];
/** The low shops across the road from C1. The first three names are on the photo, the last one is made up. */
export function Mart() {
  const signs = useMemo(() => SHOPS.map(([name, back, ink]): CanvasTexture => plate(768, 128, back, ink, [[name, name.length > 18 ? 50 : 72, 68]])), []);
  const { x, z, w, d, h } = MART;
  const y = height(x + w / 2 + 1, z);
  // the east side looks at C1, the north side at the road
  const faces = [{ at: [w / 2, 0], r: Math.PI / 2, long: d }, { at: [0, -d / 2], r: Math.PI, long: w }];
  return (
    <group position={[x, y, z]}>
      <mesh position-y={h / 2 - 1.5} castShadow receiveShadow><boxGeometry args={[w - 1.6, h + 3, d - 1.6]} /><meshStandardMaterial color="#d9d3c4" roughness={0.95} /></mesh>
      <mesh position-y={-1.42} receiveShadow><boxGeometry args={[w, 3, d]} /><meshStandardMaterial color="#8f8a82" roughness={0.95} /></mesh>
      <mesh position-y={h} castShadow receiveShadow><boxGeometry args={[w + 1.4, 0.22, d + 1.4]} /><meshStandardMaterial color="#8b8379" roughness={0.95} /></mesh>
      <mesh position-y={h + 0.35} castShadow><boxGeometry args={[w - 1, 0.5, d - 1]} /><meshStandardMaterial color="#6d5a4d" roughness={0.95} /></mesh>
      {faces.map((f, k) => {
        const n = Math.round(f.long / 4.2);
        return (
          <group key={k} position={[f.at[0], 0, f.at[1]]} rotation-y={f.r}>
            {Array.from({ length: n }, (_, i) => {
              const px = ((i + 0.5) / n - 0.5) * (f.long - 1.6);
              const shut = (i + k) % 4 === 3;
              return (
                <group key={i} position={[px, 0, -0.78]}>
                  <mesh position={[0, 1.3, 0]}><planeGeometry args={[3, 2.4]} /><meshStandardMaterial color={shut ? "#7d8a92" : "#2a211b"} roughness={shut ? 0.5 : 0.95} /></mesh>
                  {!shut && <mesh position={[0, 0.5, 0.14]} castShadow><boxGeometry args={[2.6, 0.95, 0.4]} /><meshStandardMaterial color={["#a9744a", "#c7bda6", "#8a9a7a"][(i + k) % 3]} roughness={0.7} /></mesh>}
                  {!shut && [1.4, 1.85, 2.2].map((q) => <mesh key={q} position={[0, q, 0.02]}><planeGeometry args={[2.7, 0.24]} /><meshStandardMaterial color={["#b5562f", "#c9a545", "#4f7d8c"][Math.round(q * 7 + i) % 3]} roughness={0.8} /></mesh>)}
                  <mesh position={[0, 2.92, 0.12]}><planeGeometry args={[3.2, 0.53]} /><meshStandardMaterial map={signs[(i + k) % 4]} roughness={0.7} /></mesh>
                  <mesh position={[1.75, h / 2, 0.55]} castShadow><boxGeometry args={[0.2, h, 0.2]} /><meshStandardMaterial color="#e2dccd" roughness={0.9} /></mesh>
                </group>
              );
            })}
          </group>
        );
      })}
    </group>
  );
}

const ROW_SHOPS: [name: string, back: string, ink: string][] = [
  ["LAUNDRY", "#8b2f2f", "#f6efe4"],
  ["MEDICAL STORES", "#f4f1ea", "#b82424"],
  ["SINHGAD FRUIT CENTER", "#2c6b3b", "#fff"],
  ["STATIONERY & GENERAL", "#a83226", "#fff"],
  ["AMUL", "#2457a0", "#fff"],
  ["MANJU", "#1f4278", "#fff"],
];
const tileBlock = BUILDINGS.find((b) => b.id === 365522069)!;
/** Stepped tiled-roof shop strip along the road north of Central Bank, plus the tiled hip roof of the building beside the pool. */
export function FoodRow() {
  const { signs, clinic, roof } = useMemo(() => {
    const pile = new Pile();
    const [a, b, c, d] = tileBlock.p;
    const mix = (p: number[], q: number[], t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const [m, n] = [mix(a, d, 0.5), mix(b, c, 0.5)];
    const y = roofOf(tileBlock) + 0.1;
    const at = (p: number[], up = 0) => [p[0], y + up, p[1]];
    const [p, q] = [at(mix(m, n, 0.22), 2.7), at(mix(n, m, 0.22), 2.7)];
    const [A, B, C, D] = [a, b, c, d].map((v) => at(v, 0));
    const tint = new Color("#8f553c");
    pile.tri(D, p, A, tint);
    pile.tri(B, q, C, tint);
    pile.quad(A, p, q, B, tint.clone().multiplyScalar(0.92));
    pile.quad(C, q, p, D, tint.clone().multiplyScalar(1.06));
    return {
      signs: ROW_SHOPS.map(([name, back, ink]): CanvasTexture => plate(768, 144, back, ink, [[name, name.length > 16 ? 50 : 72, 76]])),
      clinic: plate(512, 160, "#2b5fa8", "#fff", [["CAMPUS CLINIC", 54, 84]]),
      roof: pile.done(),
    };
  }, []);
  const { x, z, w, d, r } = FOOD_ROW;
  const n = ROW_SHOPS.length;
  const bw = w / n;
  const [sn, cs] = [Math.sin(r), Math.cos(r)];
  return (
    <>
      <mesh geometry={roof} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} flatShading side={DoubleSide} /></mesh>
      <group position={[x, 0, z]} rotation-y={r}>
        {ROW_SHOPS.map(([, ,], i) => {
          const lx = -w / 2 + (i + 0.5) * bw;
          const wx = x + lx * cs;
          const wz = z - lx * sn;
          const by = land(wx, wz + d / 2 + 0.5);
          const shut = i === 0;
          return (
            <group key={i} position={[lx, by, 0]}>
              {/* foundation plinth + stepped white shop wall */}
              <mesh position={[0, -0.7, -0.15]} castShadow receiveShadow><boxGeometry args={[bw + 0.04, 3.2, d - 0.6]} /><meshStandardMaterial color="#d2cec4" roughness={0.95} /></mesh>
              <mesh position={[0, 2.05, -0.35]} castShadow receiveShadow><boxGeometry args={[bw + 0.04, 3.1, d - 1.0]} /><meshStandardMaterial color="#ebe8e1" roughness={0.92} /></mesh>
              {/* raised concrete verandah deck + front plinth */}
              <mesh position={[0, 0.3, d / 2 - 0.4]} castShadow receiveShadow><boxGeometry args={[bw + 0.04, 1.3, 1.35]} /><meshStandardMaterial color="#c4bfb4" roughness={0.95} /></mesh>
              {/* dark recessed shop opening + optional counter/shutter */}
              <mesh position={[0, 1.9, d / 2 - 0.82]}><planeGeometry args={[bw - 1.2, 2.25]} /><meshStandardMaterial color={shut ? "#5d6870" : "#221f1c"} roughness={shut ? 0.55 : 0.95} /></mesh>
              {!shut && <mesh position={[0, 1.35, d / 2 - 0.7]} castShadow><boxGeometry args={[bw - 1.6, 0.85, 0.36]} /><meshStandardMaterial color={["#8a5f3f", "#b9b2a1", "#6b7d6c"][i % 3]} roughness={0.8} /></mesh>}
              {/* square white concrete pillars */}
              <mesh position={[-bw / 2 + 0.14, 2.15, d / 2 + 0.14]} castShadow receiveShadow><boxGeometry args={[0.28, 2.8, 0.28]} /><meshStandardMaterial color="#ebe8e1" roughness={0.9} /></mesh>
              {i === n - 1 && <mesh position={[bw / 2 - 0.14, 2.15, d / 2 + 0.14]} castShadow receiveShadow><boxGeometry args={[0.28, 2.8, 0.28]} /><meshStandardMaterial color="#ebe8e1" roughness={0.9} /></mesh>}
              {/* iron railing along front of verandah (skip gap at bay 2 for steps) */}
              {i !== 2 && (
                <group position={[0, 0.95, d / 2 + 0.22]}>
                  {[0.38, 0.8].map((ry) => <mesh key={ry} position-y={ry} castShadow><boxGeometry args={[bw - 0.3, 0.045, 0.045]} /><meshStandardMaterial color="#272a2e" roughness={0.6} /></mesh>)}
                  {[-1.8, -0.6, 0.6, 1.8].map((px) => <mesh key={px} position={[px, 0.42, 0]}><boxGeometry args={[0.04, 0.84, 0.04]} /><meshStandardMaterial color="#272a2e" roughness={0.6} /></mesh>)}
                </group>
              )}
              {i === 2 && [0, 1, 2].map((s) => <mesh key={s} position={[0, 0.18 + s * 0.24, d / 2 + 0.88 - s * 0.32]} receiveShadow castShadow><boxGeometry args={[1.8, 0.28, 0.36]} /><meshStandardMaterial color="#b2ada2" roughness={0.95} /></mesh>)}
              {/* signboard under the tiled eaves */}
              <mesh position={[0, 3.12, d / 2 + 0.3]}><planeGeometry args={[bw - 0.75, 0.62]} /><meshStandardMaterial map={signs[i]} roughness={0.7} /></mesh>
              {/* overhanging terracotta tiled roof pitched down toward the road */}
              <mesh position={[0, 3.88, 0.2]} rotation-x={0.22} castShadow receiveShadow><boxGeometry args={[bw + 0.18, 0.16, d + 1.35]} /><meshStandardMaterial color="#a95b3e" roughness={0.92} /></mesh>
              <mesh position={[0, 3.45, d / 2 + 0.78]}><boxGeometry args={[bw + 0.18, 0.16, 0.08]} /><meshStandardMaterial color="#e0dbd0" roughness={0.85} /></mesh>
              {/* red side awning on the first bay (Laundry) and overhead blue clinic board on bay 2 */}
              {i === 0 && <mesh position={[-bw / 2 - 0.7, 2.55, d / 2 - 0.25]} rotation-x={0.22} castShadow><boxGeometry args={[1.4, 0.08, 2.1]} /><meshStandardMaterial color="#9e2f2a" roughness={0.8} /></mesh>}
              {i === 1 && <mesh position={[0.4, 4.12, d / 2 + 0.55]}><planeGeometry args={[2.7, 0.72]} /><meshStandardMaterial map={clinic} roughness={0.65} /></mesh>}
            </group>
          );
        })}
      </group>
    </>
  );
}
