import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, ExtrudeGeometry, Shape, TorusGeometry, Vector2 } from "three";
import { baseOf, BUILDINGS, CORNER, height, land, LEDGE_D, LODGE, roofOf, SHOP_D, SHOPS } from "../shared/campus.ts";
import { seat } from "./avenue.tsx";
import { Pile } from "./campus.tsx";
import { grid } from "./fronts.tsx";
import { join, Many, type Part } from "./furniture.tsx";
import { plate, shutter } from "./paint.ts";
import { gravel, wall } from "./parking.tsx";

/** The road in front of C1 and D1 after street pictures: the shopping complex, the hall with the bank, the corner, and the low building across. */

type Shop = { name?: string; back?: string; ink?: string; kind: "shut" | "glass" | "open"; garland?: boolean };
/** From west to east. Bays whose board nobody can read on the pictures have none. */
const BAYS: Shop[][] = [
  [{ name: "LAUNDRY", back: "#8b2f2f", ink: "#f6efe4", kind: "shut" }, { kind: "shut" }, { kind: "shut" }],
  [{ name: "MEDICAL STORES", back: "#f4f1ea", ink: "#b82424", kind: "glass" }, { kind: "shut" }, { name: "STATIONERY & GENERAL STORES", back: "#a83226", ink: "#fff", kind: "open" }],
  [{ kind: "shut" }, { name: "CAMPUS CLINIC", back: "#2b5fa8", ink: "#fff", kind: "glass" }],
  [{ kind: "open" }, { kind: "shut" }],
  [{ name: "FRUIT CENTER", back: "#efece2", ink: "#9a4a3a", kind: "shut" }, { name: "MILK PARLOUR", back: "#efe3da", ink: "#b0503e", kind: "shut" }],
  [{ name: "GENT'S PARLOUR", back: "#ece2da", ink: "#9d4a40", kind: "glass" }, { name: "PARLOUR", back: "#c2286f", ink: "#fff", kind: "glass", garland: true }],
];

const HIGH = 3.1;
const RISE = 1.5; // how much higher the back of the roof is
const FRONT = LEDGE_D + 0.25; // the roof reaches this far over the path
const DEEP = SHOP_D + FRONT + 0.3;
const LEAN = Math.atan2(RISE, DEEP);
/** The walls with the slanted top, from the side. */
const body = (w: number) =>
  new ExtrudeGeometry(new Shape([[0, 0], [0, HIGH + 0.38], [-SHOP_D, HIGH + 1.45], [-SHOP_D, 0]].map(([z, y]) => new Vector2(z, y))), { depth: w, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
const tiles = (w: number) => {
  const n = Math.round(w / 0.27);
  return join([[new BoxGeometry(w + 0.1, 0.09, DEEP / Math.cos(LEAN)), 0, 0, 0], ...Array.from({ length: n }, (_, i): Part => [new CylinderGeometry(0.075, 0.075, DEEP / Math.cos(LEAN), 6), ((i + 0.5) / n - 0.5) * w, 0.05, 0, Math.PI / 2])]);
};
const garland = (w: number) => join(Array.from({ length: Math.round(w / 0.62) }, (_, i, all = Math.round(w / 0.62)): Part[] => {
  const x = (i - (all - 1) / 2) * 0.62;
  return [[new TorusGeometry(0.27, 0.05, 5, 12, Math.PI).rotateZ(Math.PI), x, 0, 0], [new ConeGeometry(0.09, 0.32, 6).rotateX(Math.PI), x + 0.31, -0.14, 0]];
}).flat());
/** Crescents pressed into the plaster, row over row. */
const scales = (w: number, high: number) => join(Array.from({ length: Math.floor(high / 0.24) }, (_, j) => Array.from({ length: Math.floor(w / 0.32) }, (_, i): Part => [new TorusGeometry(0.11, 0.022, 4, 7, Math.PI), (i + (j % 2) / 2 + 0.25) * 0.32 - w / 2, -0.32 - j * 0.24, 0])).flat());

function Row({ at, bays, roller, board }: { at: (typeof SHOPS)[number]; bays: Shop[]; roller: CanvasTexture; board?: CanvasTexture }) {
  const { x, z, w } = at;
  const floor = land(x + w / 2 - 0.4, z + LEDGE_D + 0.4) + 0.28;
  const drop = floor - land(x - w / 2, z + LEDGE_D + 0.3) + 0.2;
  const bw = w / bays.length;
  const made = useMemo(() => ({
    body: body(w), tiles: tiles(w), scales: scales(w, Math.max(0.5, drop)),
    signs: bays.map((b) => b.name && plate(768, 150, b.back!, b.ink!, [[b.name, b.name.length > 16 ? 46 : 74, 78]])),
    rail: join([
      ...[0.4, 0.62, 0.84].map((y): Part => [new CylinderGeometry(0.022, 0.022, w - 1.2, 6), -0.6, y, 0, 0, 0, Math.PI / 2]),
      ...Array.from({ length: Math.round(w / 1.6) }, (_, i, n = Math.round(w / 1.6)): Part => [new CylinderGeometry(0.028, 0.028, 0.86, 6), -w / 2 + ((w - 1.2) * i) / (n - 1), 0.42, 0]),
    ]),
  }), [w, bays, drop]);
  return (
    <group position={[x, floor, z]}>
      <mesh geometry={made.body} castShadow receiveShadow><meshStandardMaterial color="#efece4" roughness={0.92} /></mesh>
      {/* what it stands on, and the raised path in front */}
      <mesh position={[0, -2, -SHOP_D / 2]} receiveShadow><boxGeometry args={[w, 4, SHOP_D]} /><meshStandardMaterial color="#d9d4c8" roughness={0.95} /></mesh>
      <mesh position={[0, -2, LEDGE_D / 2]} castShadow receiveShadow><boxGeometry args={[w, 3.98, LEDGE_D]} /><meshStandardMaterial color="#e6e2d8" roughness={0.95} /></mesh>
      <mesh position={[0, -0.02, LEDGE_D / 2 + 0.03]} receiveShadow castShadow><boxGeometry args={[w, 0.1, LEDGE_D + 0.1]} /><meshStandardMaterial color="#b5b0a6" roughness={0.95} /></mesh>
      <mesh geometry={made.scales} position-z={LEDGE_D + 0.005}><meshStandardMaterial color="#d2cdc1" roughness={0.95} /></mesh>
      <mesh geometry={made.rail} position={[0, 0.02, LEDGE_D - 0.08]} castShadow><meshStandardMaterial color="#7e8386" roughness={0.5} metalness={0.3} /></mesh>
      {/* white band for the boards, tiles, and their yellow edge */}
      <mesh position={[0, HIGH - 0.1, LEDGE_D]} castShadow receiveShadow><boxGeometry args={[w, 0.78, 0.12]} /><meshStandardMaterial color="#f1efe8" roughness={0.85} /></mesh>
      <mesh position={[0, HIGH + 0.2, LEDGE_D / 2]}><boxGeometry args={[w, 0.06, LEDGE_D]} /><meshStandardMaterial color="#d8d4ca" roughness={0.95} /></mesh>
      <mesh geometry={made.tiles} position={[0, HIGH + 0.42 + RISE / 2, FRONT - DEEP / 2]} rotation-x={LEAN} castShadow receiveShadow><meshStandardMaterial color="#8a5642" roughness={0.9} /></mesh>
      <mesh position={[0, HIGH + 0.36, FRONT + 0.03]} castShadow><boxGeometry args={[w + 0.1, 0.17, 0.07]} /><meshStandardMaterial color="#dc9a3c" roughness={0.75} /></mesh>
      {bays.map((b, i) => {
        const pillar = 0.42;
        const open = bw - pillar * 2;
        return (
          <group key={i} position={[(i + 0.5) * bw - w / 2, 0, 0]}>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * (bw / 2 - pillar / 2), 0, 0.05]}>
                <mesh position-y={1.78} castShadow><boxGeometry args={[pillar, 1.86, 0.16]} /><meshStandardMaterial color="#b8412b" roughness={0.85} /></mesh>
                <mesh position-y={0.43}><boxGeometry args={[pillar, 0.86, 0.17]} /><meshStandardMaterial color="#d8a552" roughness={0.85} /></mesh>
              </group>
            ))}
            {b.kind === "shut" && <mesh position={[0, 1.36, 0.02]}><planeGeometry args={[open, 2.7]} /><meshStandardMaterial map={roller} roughness={0.55} metalness={0.25} /></mesh>}
            {b.kind === "glass" && <Glazed w={open} />}
            {b.kind === "open" && <Counter w={open} i={i} />}
            {made.signs[i] && <mesh position={[0, HIGH - 0.09, LEDGE_D + 0.07]}><planeGeometry args={[Math.min(3, bw - 0.5), 0.56]} /><meshStandardMaterial map={made.signs[i] as CanvasTexture} roughness={0.7} /></mesh>}
            {b.garland && <mesh geometry={garland(bw - 0.4)} position={[0, 2.52, LEDGE_D - 0.02]}><meshStandardMaterial color="#d2541f" roughness={1} /></mesh>}
          </group>
        );
      })}
      {board && (
        <group position={[-0.4, HIGH + 1.35, FRONT - 0.75]}>
          <mesh castShadow><boxGeometry args={[4.2, 1.25, 0.08]} /><meshStandardMaterial color="#5b6d86" roughness={0.6} /></mesh>
          <mesh position-z={0.045}><planeGeometry args={[4.1, 1.15]} /><meshStandardMaterial map={board} roughness={0.6} /></mesh>
          {[-1.6, 1.6].map((px) => <mesh key={px} position={[px, -0.4, -0.45]} rotation-x={0.8}><cylinderGeometry args={[0.025, 0.025, 1.4, 5]} /><meshStandardMaterial color="#55595e" roughness={0.6} /></mesh>)}
        </group>
      )}
    </group>
  );
}

/** Two shop windows with white frames and a glass door between them. */
function Glazed({ w }: { w: number }) {
  const side = (w - 1.1) / 2;
  return (
    <>
      <mesh position={[0, 1.36, 0.02]}><planeGeometry args={[w, 2.7]} /><meshStandardMaterial color="#e9e6de" roughness={0.8} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (w / 2 - side / 2), 0, 0.03]}>
          <mesh position-y={1.42}><planeGeometry args={[side - 0.16, 1.7]} /><meshStandardMaterial color="#2b3436" roughness={0.12} metalness={0.3} /></mesh>
          {/* things on show, without any brand */}
          {[0.95, 1.4, 1.85].map((y, k) => <mesh key={y} position={[(k - 1) * side * 0.16, y, 0.01]}><planeGeometry args={[side * 0.36, 0.3]} /><meshStandardMaterial color={["#a9684f", "#c9bda2", "#6f8792"][(k + (s + 1) / 2) % 3]} roughness={0.8} /></mesh>)}
        </group>
      ))}
      <mesh position={[0, 1.14, 0.035]}><planeGeometry args={[0.92, 2.2]} /><meshStandardMaterial color="#20282a" roughness={0.12} metalness={0.3} /></mesh>
      <mesh position={[0.34, 1.1, 0.06]}><boxGeometry args={[0.03, 0.5, 0.03]} /><meshStandardMaterial color="#c6c9c8" roughness={0.3} metalness={0.6} /></mesh>
    </>
  );
}
/** An open shop: dark inside, shelves with goods, a counter. */
function Counter({ w, i }: { w: number; i: number }) {
  return (
    <>
      <mesh position={[0, 1.36, 0.02]}><planeGeometry args={[w, 2.7]} /><meshStandardMaterial color="#2c231c" roughness={0.95} /></mesh>
      {[1.35, 1.78, 2.2].map((y, k) => Array.from({ length: Math.floor(w / 0.3) }, (_, j) => <mesh key={`${k}${j}`} position={[(j + 0.5) * 0.3 - (Math.floor(w / 0.3) * 0.3) / 2, y, 0.05]}><boxGeometry args={[0.2, 0.2 + ((j * 7 + k) % 3) * 0.05, 0.05]} /><meshStandardMaterial color={["#b5562f", "#c9a545", "#4f7d8c", "#d8d1c0", "#7d9a52"][(j * 3 + k * 2 + i) % 5]} roughness={0.8} /></mesh>))}
      <mesh position={[0, 0.5, 0.36]} castShadow receiveShadow><boxGeometry args={[w - 0.5, 1, 0.5]} /><meshStandardMaterial color={i % 2 ? "#a9744a" : "#c3b79e"} roughness={0.75} /></mesh>
      <mesh position={[0, 1.02, 0.36]}><boxGeometry args={[w - 0.4, 0.05, 0.6]} /><meshStandardMaterial color="#d9d5cb" roughness={0.5} /></mesh>
    </>
  );
}

export function Shops() {
  const [roller, board] = useMemo(() => [shutter(), plate(1024, 288, "#8ea6c8", "#f4f6fa", [["SINHGAD SHOPPING COMPLEX", 74, 150]])], []);
  const tar = useMemo(() => gravel([[133, -318.6], [160, -319], [164, -319.6], [182, -320.6], [200, -321], [200, -316], [152, -314.5], [133, -315]], "#77736f", 0.07, 4), []);
  return (
    <>
      <mesh geometry={tar} receiveShadow><meshStandardMaterial vertexColors roughness={0.96} polygonOffset polygonOffsetUnits={-5} /></mesh>
      {SHOPS.map((s, i) => <Row key={s.x} at={s} bays={BAYS[i]} roller={roller} board={i === 4 ? board : undefined} />)}
    </>
  );
}

const roofed = (lo: number[][], y: number, up: number, inset: number, tint: string) => {
  // corners in the order they have on the map: north-west, north-east, south-east, south-west
  const pile = new Pile();
  const mix = (p: number[], q: number[], t: number) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const [a, b, c, d] = lo;
  const [m, n] = [mix(a, d, 0.5), mix(b, c, 0.5)];
  const at = (p: number[], h = 0) => [p[0], y + h, p[1]];
  const [p, q] = [at(mix(m, n, inset), up), at(mix(n, m, inset), up)];
  const color = new Color(tint);
  pile.tri(at(d), p, at(a), color);
  pile.tri(at(b), q, at(c), color);
  pile.quad(at(a), p, q, at(b), color.clone().multiplyScalar(0.92));
  pile.quad(at(c), q, p, at(d), color.clone().multiplyScalar(1.06));
  return pile.done();
};

/** Nobody has told us what this low building is, so it has no name. */
export function Lodge() {
  const { x, z, w, d, strip, yard, annex } = LODGE;
  const y = height(x, z);
  const roof = useMemo(() => roofed([[x - w / 2 - 0.5, z - d / 2 - 0.5], [x + w / 2 + 0.5, z - d / 2 - 0.5], [x + w / 2 + 0.5, z + d / 2 + 0.5], [x - w / 2 - 0.5, z + d / 2 + 0.5]], y + 3.2, 1.9, 0.36, "#7b5a50"), [x, z, w, d, y]);
  const bars = useMemo(() => grid(1.5, 1.2, 4, 2), []);
  const white = <meshStandardMaterial color="#e9e4d8" roughness={0.93} />;
  const window = (key: string, at: [number, number, number], r: number) => (
    <group key={key} position={at} rotation-y={r}>
      <mesh><planeGeometry args={[1.5, 1.2]} /><meshStandardMaterial color="#2a3132" roughness={0.2} metalness={0.2} /></mesh>
      <mesh geometry={bars} position-z={0.03}><meshStandardMaterial color="#5a4a3e" roughness={0.7} /></mesh>
      <mesh position={[0, -0.68, 0.08]} castShadow><boxGeometry args={[1.8, 0.09, 0.22]} /><meshStandardMaterial color="#cfc9bb" roughness={0.9} /></mesh>
    </group>
  );
  return (
    <>
      <mesh geometry={roof} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} flatShading side={DoubleSide} /></mesh>
      <group position={[x, y, z]}>
        <mesh position-y={1.4} castShadow receiveShadow><boxGeometry args={[w, 3.6, d]} />{white}</mesh>
        <mesh position={[-(w + strip) / 2, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[strip, 3.3, d]} />{white}</mesh>
        <mesh position={[-(w + strip) / 2, 2.96, 0]} castShadow><boxGeometry args={[strip + 0.3, 0.16, d + 0.5]} /><meshStandardMaterial color="#c2b8a3" roughness={0.95} /></mesh>
        <mesh position-y={0.25}><boxGeometry args={[w + 0.06, 0.7, d + 0.06]} /><meshStandardMaterial color="#8d7a68" roughness={0.95} /></mesh>
        {[-3.2, 0, 3.2].map((k) => window(`e${k}`, [w / 2 + 0.03, 1.8, k], Math.PI / 2))}
        {[-2.2, 2.2].flatMap((k) => [window(`s${k}`, [k, 1.8, d / 2 + 0.03], 0), window(`n${k}`, [k, 1.8, -d / 2 - 0.03], Math.PI)])}
        <mesh position={[-w / 2 - strip - 0.02, 1.15, 1]} rotation-y={-Math.PI / 2}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial color="#5b3a28" roughness={0.8} /></mesh>
      </group>
      <group position={[annex.x, y, annex.z]}>
        <mesh position-y={1.1} castShadow receiveShadow><boxGeometry args={[annex.w, 3.4, annex.d]} />{white}</mesh>
        <mesh position-y={2.86} castShadow><boxGeometry args={[annex.w + 0.4, 0.16, annex.d + 0.4]} /><meshStandardMaterial color="#c2b8a3" roughness={0.95} /></mesh>
        {[-3.6, 0, 3.6].map((k) => window(`a${k}`, [k, 1.6, annex.d / 2 + 0.03], 0))}
      </group>
      <group position={[yard.x, y, z]}>
        <mesh position-y={0.06} receiveShadow><boxGeometry args={[yard.w, 0.08, yard.d]} /><meshStandardMaterial color="#a08f7e" roughness={0.95} /></mesh>
        {([[0, -yard.d / 2, yard.w, 0.25], [-yard.w / 2, 0, 0.25, yard.d], [0, yard.d / 2, yard.w, 0.25]] as const).map(([px, pz, a, b], i) => (
          <group key={i} position={[px, 0, pz]}>
            <mesh position-y={0.4} castShadow receiveShadow><boxGeometry args={[a, 1.2, b]} />{white}</mesh>
            <mesh position-y={1.03}><boxGeometry args={[a + 0.1, 0.08, b + 0.1]} /><meshStandardMaterial color="#a59a89" roughness={0.95} /></mesh>
          </group>
        ))}
      </group>
    </>
  );
}

const hall = BUILDINGS.find((b) => b.id === 365522069)!;
/** The south side of the hall at the pool: buttresses, tall barred windows over small ones, a rough foot, and the bank in its corner. */
export function Hall() {
  const [nw, ne, se, sw] = hall.p;
  const [base, top] = [baseOf(hall), roofOf(hall)];
  const long = Math.hypot(se[0] - sw[0], se[1] - sw[1]);
  const r = Math.atan2(sw[1] - se[1], se[0] - sw[0]);
  const made = useMemo(() => {
    const n = 7;
    const w = (long - 6.4) / n;
    const mid = (i: number) => 6.4 + (i + 0.5) * w;
    return {
      n, mid,
      roof: roofed([nw, ne, se, sw], top + 0.1, 2.7, 0.22, "#8f553c"),
      ribs: join(Array.from({ length: n + 1 }, (_, i): Part => [new BoxGeometry(0.32, top - base + 2, 0.34), 6.4 + i * w, (top - base) / 2 - 1, 0.12])),
      tall: grid(1.9, 1.9, 4, 4), low: grid(1.7, 0.8, 4, 1),
      bank: plate(1024, 210, "#dd9a3a", "#fff8ec", [["BANK OF BARODA", 104, 108]]),
      mess: plate(384, 160, "#5a2c22", "#f0e4d2", [["EXECUTIVE", 58, 52], ["MESS", 58, 112]]),
      scales: scales(long - 6.6, 1.2),
    };
  }, [nw, ne, se, sw, top, base, long]);
  const glass = <meshStandardMaterial color="#2a3234" roughness={0.18} metalness={0.25} />;
  const iron = <meshStandardMaterial color="#33383a" roughness={0.6} />;
  return (
    <>
      <mesh geometry={made.roof} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} flatShading side={DoubleSide} /></mesh>
      {/* x along the wall from its west corner, z towards the road */}
      <group position={[sw[0], base, sw[1]]} rotation-y={r}>
        <mesh position={[long / 2, (top - base) / 2 - 1.5, 0]} receiveShadow castShadow><boxGeometry args={[long, top - base + 3, 0.16]} /><meshStandardMaterial color="#ebe7dc" roughness={0.93} /></mesh>
        <mesh geometry={made.ribs} castShadow receiveShadow><meshStandardMaterial color="#e4dfd2" roughness={0.93} /></mesh>
        <mesh geometry={made.scales} position={[6.5 + (long - 6.6) / 2, 1, 0.1]}><meshStandardMaterial color="#cbc6b9" roughness={0.95} /></mesh>
        {Array.from({ length: made.n }, (_, i) => (
          <group key={i} position={[made.mid(i), 0, 0.1]}>
            <mesh position-y={top - base - 1.75}><planeGeometry args={[1.9, 1.9]} />{glass}</mesh>
            <mesh geometry={made.tall} position={[0, top - base - 1.75, 0.03]}>{iron}</mesh>
            {i !== 2 && <><mesh position-y={1.75}><planeGeometry args={[1.7, 0.8]} />{glass}</mesh><mesh geometry={made.low} position={[0, 1.75, 0.03]}>{iron}</mesh></>}
          </group>
        ))}
        {/* the small door with its canopy */}
        <group position={[made.mid(2), 0, 0.12]}>
          <mesh position-y={1.35}><planeGeometry args={[1.15, 2.2]} /><meshStandardMaterial color="#9aa09b" roughness={0.4} /></mesh>
          <mesh position={[0, 1.55, 0.01]}><planeGeometry args={[0.9, 1.5]} />{glass}</mesh>
          <mesh position={[0, 2.68, 0.02]}><planeGeometry args={[1.2, 0.5]} /><meshStandardMaterial map={made.mess} roughness={0.7} /></mesh>
          <mesh position={[0, 3.05, 0.55]} rotation-x={0.18} castShadow><boxGeometry args={[2.6, 0.08, 1.2]} /><meshStandardMaterial color="#75685a" roughness={0.9} /></mesh>
        </group>
        {/* the bank */}
        <group position={[3.2, 0.4, 0.5]}>
          <mesh position-y={1.6} castShadow receiveShadow><boxGeometry args={[6, 4.6, 0.3]} /><meshStandardMaterial color="#efece4" roughness={0.9} /></mesh>
          <mesh position={[0, 3.35, 0.35]} rotation-x={0.06} castShadow><boxGeometry args={[5.4, 1.12, 0.3]} /><meshStandardMaterial color="#8c4a2a" roughness={0.7} /></mesh>
          <mesh position={[0, 3.35, 0.51]} rotation-x={0.06}><planeGeometry args={[5.2, 1]} /><meshStandardMaterial map={made.bank} roughness={0.55} /></mesh>
          <mesh position={[1.1, 1.35, 0.16]}><planeGeometry args={[1.2, 2.3]} /><meshStandardMaterial color="#1f2324" roughness={0.3} /></mesh>
          <mesh position={[-1.2, 1.35, 0.16]}><planeGeometry args={[1.9, 2.1]} /><meshStandardMaterial color="#3b4043" roughness={0.5} metalness={0.2} /></mesh>
          {[0, 1, 2].map((i) => <mesh key={i} position={[1.1, 0.12 - i * 0.18, 0.3 + i * 0.26]} castShadow receiveShadow><boxGeometry args={[1.7, 0.22, 0.32]} /><meshStandardMaterial color="#4b4d50" roughness={0.8} /></mesh>)}
        </group>
      </group>
    </>
  );
}

const line = ([[ax, az], [bx, bz]]: number[][], piece = 1.6) => {
  const long = Math.hypot(bx - ax, bz - az);
  const n = Math.round(long / piece);
  return Array.from({ length: n }, (_, i) => ({ x: ax + ((bx - ax) * (i + 0.5)) / n, z: az + ((bz - az) * (i + 0.5)) / n, r: Math.atan2(bx - ax, bz - az), long: long / n }));
};
const leaf = join([
  [new BoxGeometry(0.07, 1.25, 1.7), 0, 0.85, 0.95], ...[0.32, 0.5].map((y): Part => [new BoxGeometry(0.09, 0.05, 1.7), 0, y, 0.95]),
  [new BoxGeometry(0.24, 1.75, 0.24), 0, 0.85, 0],
]);
const d1 = BUILDINGS.find((b) => b.block?.code === "D-1")!;
export function Corner() {
  const made = useMemo(() => {
    // the kerb bends around the corner of C1
    const kerb = [[166.5, -311.4], [190.5, -312.6], [194.6, -311.6], [196.6, -309], [197, -303.4]];
    return {
      red: gravel([...kerb, [193.4, -303.4], [193, -308.2], [166.5, -307.6]], "#a8705c", 0.13, 4),
      kerb: wall(kerb.slice(1).flatMap((q, i) => line([kerb[i], q])), 0.13, 0.17, 0.02, new Color("#8d8a83"), new Color("#a5a199")),
      low: wall(line(CORNER.wall), 0.17, 0.62, 0.05, new Color("#eceae3"), new Color("#9c988f")),
      code: plate(256, 160, "#23418f", "#fff", [["D-1", 96, 84]]),
      ways: plate(768, 640, "#8d2638", "#fff", [["PROD. DEPT.   \u2192", 62, 90], ["COLLEGE OF ENGINEERING   \u2192", 54, 245], ["G I & G II   \u2192", 62, 400], ["BLOCK TYPE I, II   \u2192", 62, 555]]),
    };
  }, []);
  const { board } = CORNER;
  const [cx, cz] = d1.p[0];
  return (
    <>
      <mesh geometry={made.red} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-7} /></mesh>
      <mesh geometry={made.kerb} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <mesh geometry={made.low} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <Many geometry={seat} at={CORNER.benches.map((b) => ({ ...b, y: height(b.x, b.z) + 0.12 }))}><meshStandardMaterial color="#8f8a80" roughness={0.95} /></Many>
      <Many geometry={leaf} at={CORNER.posts.map((p) => ({ ...p, y: height(p.x, p.z) }))}><meshStandardMaterial color="#dcd9d2" roughness={0.8} /></Many>
      <mesh position={[cx + 1.2, baseOf(d1) + 3.1, cz - 0.16]} rotation-y={Math.PI}><planeGeometry args={[1.1, 0.7]} /><meshStandardMaterial map={made.code} roughness={0.6} /></mesh>
      <group position={[board.x, height(board.x, board.z), board.z]} rotation-y={board.r}>
        {[-0.8, 0.8].map((x) => <mesh key={x} position={[x, 1.2, -0.05]} castShadow><cylinderGeometry args={[0.04, 0.04, 2.6, 6]} /><meshStandardMaterial color="#a9a49a" roughness={0.6} /></mesh>)}
        <mesh position-y={1.95} castShadow><boxGeometry args={[2, 1.66, 0.06]} /><meshStandardMaterial color="#7a2030" roughness={0.7} /></mesh>
        <mesh position={[0, 1.95, 0.035]}><planeGeometry args={[1.94, 1.6]} /><meshStandardMaterial map={made.ways} roughness={0.7} /></mesh>
      </group>
    </>
  );
}
