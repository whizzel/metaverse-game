import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, CircleGeometry, Color, CylinderGeometry, DoubleSide, SphereGeometry, TorusGeometry } from "three";
import { along, BANK_WALL, BEND, BIKE_SHEDS, BUS, COMPOUND_GATE, COMPOUND_WALL, DENTAL_PARKING, EDGE_WALL, FIELDS, GANPATI, GARDEN_WALL, height, IRON, ironStep, KERBS, land, LODGE, LOOKOUT_WALL, PALM_WALL, RAILS, SHADE_BENCHES, SNACKS, SUNSET, SUNSET_WALL, TRANSFORMER, TUNNEL } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { seat } from "./avenue.tsx";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { Box, plant, pot } from "./north.tsx";
import { plate } from "./paint.ts";
import { gravel, wall } from "./parking.tsx";
import { Hedge } from "./plants.tsx";

/** From the sunset point past Dental to the two temples and on under the trees, and the wall around SpringDale. After photos. */

const steel = <meshStandardMaterial color="#c9ccce" roughness={0.25} metalness={0.7} />;
const iron = <meshStandardMaterial color="#1f2123" roughness={0.6} />;
const bars = (w: number, h: number) => join([...Array.from({ length: Math.round(w / 0.16) + 1 }, (_, i): Part => [new BoxGeometry(0.03, h, 0.03), i * 0.16 - w / 2, h / 2, 0]), [new BoxGeometry(w, 0.05, 0.05), 0, h - 0.12, 0], [new BoxGeometry(w, 0.05, 0.05), 0, 0.2, 0]]);
const rod = (long: number) => new CylinderGeometry(0.025, 0.025, long, 8);

/** A sheet roof on steel trusses over clear plastic panels, on a wall of white rubble. */
function Snacks() {
  const { x, z, r, w, d } = SNACKS;
  const board = useMemo(() => plate(1024, 300, "#c9809f", "#fff", [["S.T.E. SOCIETY'S", 58, 72], ["SNACKS CENTRE", 118, 190]]), []);
  const truss = useMemo(() => join([
    [new BoxGeometry(w + 0.8, 0.07, 0.07), 0, 0, 0], [new BoxGeometry(w + 0.8, 0.07, 0.07), 0, 0.55, 0],
    ...Array.from({ length: 14 }, (_, i): Part => [new BoxGeometry(0.045, 0.94, 0.045), -w / 2 + ((i + 0.5) * w) / 14, 0.28, 0, 0, 0, (i % 2 ? 1 : -1) * 0.95]),
  ]), [w]);
  return (
    <group position={[x, height(x + 1, z), z]} rotation-y={r}>
      <Box at={[0, 0.3, 0]} size={[w, 1.4, 0.35]} color="#dcd8cd" />
      <Box at={[0, 0.05, -d / 2]} size={[w, 0.2, d]} color="#9c978d" />
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} position-x={-w / 2 + ((i + 0.5) * w) / 6}>
          <mesh position={[0, 1.8, 0.02]}><planeGeometry args={[w / 6 - 0.08, 1.6]} /><meshStandardMaterial color="#cfd2cb" roughness={0.35} transparent opacity={0.82} side={DoubleSide} /></mesh>
          <Box at={[w / 12, 1.8, 0.03]} size={[0.07, 1.7, 0.07]} color="#eceeec" />
        </group>
      ))}
      <Box at={[0, 2.62, 0.03]} size={[w, 0.07, 0.08]} color="#eceeec" />
      {[-1, 1].flatMap((s) => [0, -d + 0.2].map((o) => <Box key={`${s}${o}`} at={[s * (w / 2 - 0.1), 1.8, o]} size={[0.12, 3.6, 0.12]} color="#8b8f90" />))}
      {[0.05, -d / 2, -d + 0.2].map((o) => <mesh key={o} geometry={truss} position={[0, 3.15 + (o < -5 ? 0.3 : o < -1 ? 0.15 : 0), o]} castShadow><meshStandardMaterial color="#b9bdbd" roughness={0.5} metalness={0.4} /></mesh>)}
      <mesh position={[0, 3.95, -d / 2 + 0.3]} rotation-x={0.05} castShadow receiveShadow><boxGeometry args={[w + 1.2, 0.07, d + 1.6]} /><meshStandardMaterial color="#5c5a5a" roughness={0.6} metalness={0.3} /></mesh>
      <mesh position={[-1.8, 3.02, 0.16]} castShadow><boxGeometry args={[3.7, 1.08, 0.06]} /><meshStandardMaterial map={board} roughness={0.6} /></mesh>
      {/* the counter and tables, lit, behind the panels */}
      <Box at={[0, 1.3, -d + 0.15]} size={[w, 2.6, 0.12]} color="#d9c9a4" />
      <Box at={[1.5, 0.65, -d + 1.6]} size={[6, 1.1, 0.7]} color="#8c5a36" />
      {[-3.6, -0.6, 2.4].map((a) => <Box key={a} at={[a, 0.85, -2.4]} size={[1.6, 0.06, 0.8]} color="#e4e0d6" />)}
      <mesh position={[0, 3, -d / 2]}><boxGeometry args={[6, 0.06, 0.12]} /><meshStandardMaterial color="#fff" emissive="#fff3d0" emissiveIntensity={1.4} /></mesh>
    </group>
  );
}

const garland = (w: number) => join(Array.from({ length: Math.round(w / 0.13) }, (_, i): Part => [new SphereGeometry(0.085, 6, 5), -w / 2 + i * 0.13, -Math.abs(Math.sin((i * 0.13 * Math.PI) / 0.8)) * 0.16, 0]));
const [swag, drop] = [garland(3.4), garland(2.2).rotateZ(Math.PI / 2)];
/** The idol: sitting, with a round belly, big ears and a trunk that curls to one side. */
const body = join([
  [new SphereGeometry(0.36, 16, 12), 0, 0.42, 0], [new SphereGeometry(0.24, 16, 12), 0, 0.92, 0.04],
  ...[-1, 1].flatMap((s): Part[] => [[new SphereGeometry(0.17, 12, 8).scale(1, 1.2, 0.3), s * 0.31, 0.93, 0], [new SphereGeometry(0.17, 12, 8).scale(1.7, 0.7, 1), s * 0.3, 0.12, 0.14], [new CylinderGeometry(0.06, 0.07, 0.42, 8), s * 0.4, 0.56, 0.12, 0.7, 0, s * 0.5]]),
  [new TorusGeometry(0.15, 0.058, 8, 14, 3.6), 0.05, 0.72, 0.25, 0, 0, 1.7],
]);
function Ganpati() {
  const { x, z, r, w, d, high } = GANPATI;
  const y = height(x + 1.2, z);
  const wood = "#8d5a49";
  return (
    <group position={[x, y, z]} rotation-y={r}>
      <Box at={[0, high / 2 - 0.3, -d / 2]} size={[w, high + 0.6, d]} color="#e6e3da" />
      <group position={[-1.9, high, -2.6]}>
        <Box at={[0, 0.05, 0]} size={[3.9, 0.1, 3.6]} color="#b9b0a4" />
        <Box at={[0, 1.4, -1.55]} size={[3.5, 2.7, 0.2]} color={wood} />
        {[-1.65, 1.65].map((s) => <Box key={s} at={[s, 1.4, 0]} size={[0.42, 2.7, 3.2]} color={wood} />)}
        {[-1.38, 1.38].map((s) => <Box key={s} at={[s, 1.35, 1.55]} size={[0.16, 2.6, 0.16]} color="#f0eee8" />)}
        <Box at={[0, 2.85, 0]} size={[4.1, 0.3, 3.7]} color="#efece4" />
        {/* the white roof: steps that get smaller, a point on top */}
        {[[3.4, 0.32], [2.7, 0.34], [2, 0.36], [1.35, 0.4], [0.75, 0.45]].map(([s, h], i) => <Box key={i} at={[0, 3.15 + i * 0.35, 0]} size={[s, h, s]} color="#f4f2ec" />)}
        <mesh position={[0, 5, 0]} castShadow><coneGeometry args={[0.2, 0.6, 10]} /><meshStandardMaterial color="#d9a531" roughness={0.3} metalness={0.6} /></mesh>
        <mesh position={[0, 1.4, -1.43]}><planeGeometry args={[2.9, 2.6]} /><meshStandardMaterial color="#5b3a30" emissive="#ffcf8a" emissiveIntensity={0.25} /></mesh>
        <Box at={[0, 0.45, -0.85]} size={[1.5, 0.7, 0.8]} color="#e9e3d6" />
        <mesh geometry={body} position={[0, 0.8, -0.8]} castShadow><meshStandardMaterial color="#f1d9b5" roughness={0.5} emissive="#ffcf8a" emissiveIntensity={0.15} /></mesh>
        <mesh position={[0, 2.02, -0.76]} castShadow><coneGeometry args={[0.19, 0.42, 12]} /><meshStandardMaterial color="#d9a531" roughness={0.25} metalness={0.7} /></mesh>
        <mesh position={[0, 1.28, -0.45]} rotation-x={-0.25}><torusGeometry args={[0.28, 0.05, 8, 20]} /><meshStandardMaterial color="#ef8a17" roughness={1} /></mesh>
        <mesh geometry={swag} position={[0, 2.72, 1.9]}><meshStandardMaterial color="#f29a1b" roughness={1} /></mesh>
        <mesh geometry={swag} position={[0, 2.56, 1.88]}><meshStandardMaterial color="#c6281e" roughness={1} /></mesh>
        {[-1.65, 1.65].map((s) => <mesh key={s} geometry={drop} position={[s, 1.6, 1.72]}><meshStandardMaterial color="#ee7d18" roughness={1} /></mesh>)}
      </group>
      {/* steel railing along the platform, steps at the north end */}
      {[0.35, 0.65, 0.95].map((h) => <mesh key={h} position={[-0.9, high + h, -0.12]} rotation-z={Math.PI / 2}><primitive object={rod(w - 1.9)} attach="geometry" />{steel}</mesh>)}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[-w / 2 + 0.06 + i * 1.48, high + 0.48, -0.12]}><primitive object={rod(0.96)} attach="geometry" />{steel}</mesh>)}
      {[0, 1, 2, 3, 4].map((i) => <Box key={i} at={[w / 2 - 0.9, (high * (5 - i)) / 12, 0.15 + i * 0.3]} size={[1.7, (high * (5 - i)) / 6, 0.3]} color="#d3cfc4" />)}
      {[-1.8, 0].map((o) => <mesh key={o} position={[w / 2 + o, 1.25, 0.8]} rotation-x={0.52}><primitive object={rod(1.7).rotateX(Math.PI / 2)} attach="geometry" />{steel}</mesh>)}
      <mesh position={[w / 2 - 0.2, high + 1.2, -0.4]}><cylinderGeometry args={[0.02, 0.02, 2.4, 6]} />{steel}</mesh>
      <mesh position={[w / 2 + 0.05, high + 2.1, -0.4]} rotation-z={-Math.PI / 2} scale={[1, 1, 0.08]}><coneGeometry args={[0.3, 0.55, 3]} /><meshStandardMaterial color="#e8681a" roughness={0.9} side={DoubleSide} /></mesh>
      {[-4.2, -3, -1.5, 0.2, 1.9].map((s, i) => (
        <group key={s} position={[s, 0.02, 0.55]} scale={0.75 + (i % 3) * 0.2}>
          <mesh geometry={pot} castShadow><meshStandardMaterial color="#8c4030" roughness={0.9} /></mesh>
          <mesh geometry={plant} castShadow><meshStandardMaterial color="#4c7a35" roughness={0.9} flatShading /></mesh>
        </group>
      ))}
    </group>
  );
}

const [BLACK, YELLOW, PLATE, RUST] = ["#1d1e20", "#e0a93a", "#6d7072", "#8a6a3a"].map((c) => new Color(c));
/** The stairs of iron: plates on two beams, posts, and three rails in black and yellow. */
function iron3() {
  const pile = new Pile();
  /** a flat bar between two points */
  const beam = (a: number[], b: number[], half: number, high: number, tint: Color) => {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const [ox, oz] = [((b[2] - a[2]) / len) * half, (-(b[0] - a[0]) / len) * half];
    const at = (p: number[], s: number, up: number) => [p[0] + ox * s, p[1] + up, p[2] + oz * s];
    for (const s of [-1, 1]) pile.quad(at(a, s, 0), at(b, s, 0), at(b, s, high), at(a, s, high), tint);
    for (const up of [0, high]) pile.quad(at(a, 1, up), at(b, 1, up), at(b, -1, up), at(a, -1, up), tint);
  };
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: Color) => {
    const m = (z0 + z1) / 2;
    beam([x0, y0, m], [x1, y0, m], (z1 - z0) / 2, y1 - y0, tint);
    for (const x of [x0, x1]) pile.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], tint);
  };
  const post = (x: number, z: number, y0: number, y1: number, half = 0.05, tint = YELLOW) => box(x - half, x + half, y0, y1, z - half, z + half, tint);
  const one = IRON.steps * IRON.tread;
  const [left, right] = [IRON.x - IRON.w / 2, IRON.x + IRON.w / 2];
  const top = height(SUNSET.x, SUNSET.z - 0.5);
  /** where the slope of the rails changes, and how high the floor is there */
  const bends = [[SUNSET.z, top]];
  for (let f = 0; f < IRON.flights; f++) {
    const from = f * (one + IRON.landing);
    const low = ironStep(from + one - 0.01);
    for (let i = 0; i < IRON.steps; i++) {
      const y = ironStep(from + (i + 0.5) * IRON.tread);
      box(left, right, y - 0.05, y, SUNSET.z + from + i * IRON.tread, SUNSET.z + from + (i + 1) * IRON.tread + 0.03, PLATE);
    }
    bends.push([SUNSET.z + from + one, low]);
    if (f === IRON.flights - 1) break;
    const [z0, z1] = [SUNSET.z + from + one, SUNSET.z + from + one + IRON.landing];
    box(left, right, low - 0.06, low, z0, z1, PLATE);
    for (const z of [z0 + 0.2, z1 - 0.2]) for (const x of [left + 0.1, right - 0.1]) post(x, z, land(x, z) - 0.3, low - 0.05, 0.07, RUST);
    bends.push([z1, low]);
  }
  for (const x of [left, right]) for (let i = 1; i < bends.length; i++) beam([x, bends[i - 1][1] - 0.28, bends[i - 1][0]], [x, bends[i][1] - 0.28, bends[i][0]], 0.04, 0.26, RUST);
  const rails = (line: number[][]) => {
    let n = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const parts = Math.max(1, Math.round(len / 0.6));
      const at = (t: number, up: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
      for (let k = 0; k < parts; k++, n++) for (const up of [0.35, 0.72, 1.08]) beam(at(k / parts, up), at((k + 1) / parts, up), 0.03, 0.1, n % 2 ? BLACK : YELLOW);
      const posts = Math.max(1, Math.round(len / 2));
      for (let k = i > 1 ? 1 : 0; k <= posts; k++) { const p = at(k / posts, 0); post(p[0], p[2], p[1] - 0.2, p[1] + 1.2); }
    }
  };
  for (const l of RAILS) {
    const x = l[3][0];
    rails([...l.slice(0, 2).map(([px, pz]) => [px, top, pz]), ...bends.map(([z, y]) => [x, y, z])]);
  }
  return pile.done();
}

/** The floor of the sunset point, the stairs down to the parking with its two sheds, and the locked yard with the transformer. */
function Lookout() {
  const { yard } = LODGE;
  const m = useMemo(() => ({
    front: gravel([[91, -384.2], [96, -384], [95, -396], [89.5, -409], [84.2, -408], [87.2, -400], [89.6, -391]], "#847e77", 0.08, 4),
    tar: gravel([[104.8, -317.4], [109.6, -313.3], [115.4, -312.4], [118.6, -310.2], [119, -307], [123, -307], [124, -314.5], [121.5, -317], [108, -320]], "#7d7974", 0.1, 4),
    lot: gravel(DENTAL_PARKING, "#86705f", 0.06, 5),
    stairs: iron3(),
    low: wall(LOOKOUT_WALL, 0.14, 0.85, 0.04, new Color("#cfc39a"), new Color("#8d867a")),
    bank: wall(BANK_WALL, 0.2, 1.15, 0.05, new Color("#7d7468"), new Color("#9a9284")),
    edge: wall(EDGE_WALL, 0.14, 0.5, 0.03, new Color("#ddd8cb"), new Color("#c6c0b2")),
    fence: bars(3.7, 1), north: bars(yard.w - 3.4, 1.3), side: bars(yard.d, 1.3).rotateY(Math.PI / 2), leaf: bars(1.6, 2.2),
    no: plate(320, 200, "#a01f3d", "#fff", [["NO", 74, 58], ["PARKING", 64, 140]]),
  }), [yard]);
  const { x, z, w, d, rise } = SUNSET;
  const top = height(x, z - 0.5);
  const [[ax, az], [bx, bz]] = SUNSET_WALL;
  const [wx, wz] = [(ax + bx) / 2, (az + bz) / 2];
  const t = TRANSFORMER;
  const y = height(LODGE.x, LODGE.z);
  return (
    <>
      {[m.tar, m.front].map((g) => <mesh key={g.uuid} geometry={g} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-9} /></mesh>)}
      <mesh geometry={m.lot} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-5} /></mesh>
      <mesh geometry={m.stairs} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.6} metalness={0.15} side={DoubleSide} /></mesh>
      <Box at={[x, top - 2.5, z - d / 2 + 0.2]} size={[w, 4.98, d - 0.4]} color="#a89f8f" />
      <Box at={[x, top - 2.5 - rise, z - d / 2]} size={[w, 4.98, d]} color="#968d7e" />
      {[m.low, m.bank, m.edge].map((g) => <mesh key={g.uuid} geometry={g} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>)}
      <group position={[wx, height(wx, wz) + 0.9, wz]} rotation-y={Math.atan2(az - bz, bx - ax)}>
        <mesh geometry={m.fence} castShadow>{iron}</mesh>
        <mesh position={[0.3, 0.75, -0.09]} rotation-y={Math.PI}><planeGeometry args={[1, 0.6]} /><meshStandardMaterial map={m.no} roughness={0.6} /></mesh>
        <mesh position={[-1.1, 0.6, -0.09]} rotation-y={Math.PI}><planeGeometry args={[1.4, 0.95]} /><meshStandardMaterial color="#cfd8e2" roughness={0.5} /></mesh>
      </group>
      {/* the fence on the wall of the yard, and its gate with a chain */}
      <group position={[yard.x, y, LODGE.z]}>
        <mesh geometry={m.north} position={[1.7, 1.05, -yard.d / 2]} castShadow>{iron}</mesh>
        <mesh geometry={m.side} position={[-yard.w / 2, 1.05, 0]} castShadow>{iron}</mesh>
        {[-1, 1].map((s) => <mesh key={s} geometry={m.leaf} position={[-yard.w / 2 + 1.75 + s * 0.82, 0.12, -yard.d / 2 - 0.2]} castShadow>{iron}</mesh>)}
        <Box at={[-yard.w / 2 + 1.75, 1.2, -yard.d / 2 - 0.25]} size={[0.16, 0.2, 0.08]} color="#b08a3a" />
      </group>
      <group position={[t.x, y, t.z]}>
        <Box at={[0, 0.5, 0]} size={[1.7, 1.1, 1.3]} color="#c9c3b2" />
        <Box at={[0, 1.65, 0]} size={[1.2, 1.2, 0.8]} color="#6f7f78" />
        {[-0.72, 0.72].map((s) => <Box key={s} at={[s, 1.6, 0]} size={[0.2, 1, 0.9]} color="#7d8c85" />)}
        <mesh position={[0, 2.55, 0]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.2, 0.2, 1.3, 14]} /><meshStandardMaterial color="#6f7f78" roughness={0.6} /></mesh>
      </group>
      {/* street lamp with two arms */}
      <group position={[118.9, height(118.9, -310.4), -310.4]} rotation-y={0.2}>
        <mesh position-y={3.6} castShadow><cylinderGeometry args={[0.05, 0.1, 7.2, 8]} /><meshStandardMaterial color="#a9adae" roughness={0.5} metalness={0.4} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.7, 7.4, 0]} rotation-z={s * 0.35}>
            <Box at={[0, 0, 0]} size={[1.5, 0.05, 0.05]} color="#a9adae" />
            <Box at={[s * 0.85, 0, 0]} size={[0.7, 0.1, 0.24]} color="#3a3f45" />
          </group>
        ))}
      </group>
      {/* sheds with a red sheet roof inside a low rim */}
      {BIKE_SHEDS.map((b) => (
        <group key={b.x} position={[b.x, height(b.x, b.z), b.z]}>
          <Box at={[0, 1, 0]} size={[b.w, 3, b.d]} color="#b4aa98" />
          <Box at={[0, 2.54, 0]} size={[b.w - 0.3, 0.1, b.d - 0.3]} color="#7f4634" />
          {Array.from({ length: 9 }, (_, i) => <Box key={i} at={[((i - 4) * (b.w - 0.5)) / 9, 2.6, 0]} size={[0.07, 0.05, b.d - 0.3]} color="#8f5540" />)}
          {[-1, 1].map((s) => <Box key={s} at={[(s * (b.w - 0.15)) / 2, 2.6, 0]} size={[0.18, 0.36, b.d]} color="#6d6a55" />)}
          {[-1, 1].map((s) => <Box key={`z${s}`} at={[0, 2.6, (s * (b.d - 0.15)) / 2]} size={[b.w, 0.36, 0.18]} color="#6d6a55" />)}
          <Box at={[0.4, 1, b.d / 2 + 0.02]} size={[1, 2, 0.05]} color="#4b5257" />
        </group>
      ))}
    </>
  );
}

/** A white college bus. The nose looks at +z. */
function Bus() {
  const wheel = useMemo(() => join([-2.6, 2.3].flatMap((o) => [-1.02, 1.02].map((s): Part => [new CylinderGeometry(0.48, 0.48, 0.28, 18), s, 0.48, o, 0, 0, Math.PI / 2]))), []);
  return (
    <group position={[BUS.x, height(BUS.x, BUS.z) + 0.1, BUS.z]} rotation-y={BUS.r}>
      <Box at={[0, 1.75, 0]} size={[2.3, 2.3, 8.4]} color="#eceeee" rough={0.35} />
      <Box at={[0, 2.95, 0]} size={[2.1, 0.14, 8]} color="#e2e4e4" rough={0.4} />
      <Box at={[0, 1.12, 0]} size={[2.33, 0.08, 8.42]} color="#d9a520" />
      <Box at={[0, 0.66, 0]} size={[2.2, 0.2, 8.2]} color="#3a3c3e" />
      {[-1, 1].flatMap((s) => Array.from({ length: 6 }, (_, i) => <Box key={`${s}${i}`} at={[s * 1.15, 2.15, -3.1 + i * 1.2]} size={[0.04, 0.75, 1.02]} color="#1f272b" rough={0.15} />))}
      <Box at={[0, 2.1, 4.2]} size={[2, 1, 0.05]} color="#1f272b" rough={0.15} />
      <Box at={[0, 2.2, -4.2]} size={[1, 0.8, 0.05]} color="#1f272b" rough={0.15} />
      {[-0.85, 0.85].map((s) => <Box key={s} at={[s, 0.98, -4.21]} size={[0.4, 0.3, 0.05]} color="#b3261c" />)}
      {[-0.85, 0.85].map((s) => <Box key={s} at={[s, 0.98, 4.21]} size={[0.4, 0.26, 0.05]} color="#f6f4e6" />)}
      <mesh geometry={wheel} castShadow><meshStandardMaterial color="#1b1b1c" roughness={0.8} /></mesh>
    </group>
  );
}

const block = new BoxGeometry(0.3, 0.62, 1);
const leaf = new BoxGeometry(0.11, 0.008, 0.07);
/** Kerbs in black and yellow, benches and fallen leaves under the trees; then the garden of Sada Sundaram and a row of palms. */
function Shade() {
  const m = useMemo(() => {
    const strip = [along(TUNNEL, 1, -3.6), along(TUNNEL, 45.5, -3.6), along(TUNNEL, 45.5, 3.6), along(TUNNEL, 1, 3.6)].map(({ x, z }) => [x, z]);
    return {
      tar: gravel(strip, "#7f7b76", 0.11, 5),
      kerbs: KERBS.map((k, i): Place => ({ ...k, y: height(k.x, k.z) + 0.08, s: [1, 1, k.long], color: i % 2 ? "#dba62c" : "#2b2c2e" })),
      leaves: Array.from({ length: 420 }, (_, i): Place => {
        const p = along(TUNNEL, 3 + ((i * 7.31) % 42), (((i * 0.618) % 1) ** 0.55 * 3.5) * (i % 2 ? 1 : -1));
        return { ...p, y: height(p.x, p.z) + 0.13, r: i * 1.9, color: ["#c9a23a", "#b98a2e", "#d8bd55", "#8f7a35"][i % 4] };
      }),
      benches: SHADE_BENCHES.map((b) => ({ ...b, y: height(b.x, b.z) + 0.05 })),
      garden: wall(GARDEN_WALL, 0.2, 0.75, 0.05, new Color("#8a8279"), new Color("#c3c2ba")),
      palms: wall(PALM_WALL, 0.14, 0.55, 0.03, new Color("#e4e1d8"), new Color("#cfcbc0")),
      hedge: Array.from({ length: 22 }, (_, i): Place => { const p = along(BEND, 3 + i * 1.05, -5.4 - (i % 2) * 0.7); return { ...p, y: height(p.x, p.z) - 0.05, r: i * 1.7, s: [1.1, 0.95 + (i % 3) * 0.3, 1.1], color: ["#4d7236", "#5c803f", "#456831"][i % 3] }; }),
      flowers: Array.from({ length: 150 }, (_, i): Place => { const p = along(BEND, 2.6 + ((i * 0.618) % 1) * 22, -4.7 - ((i * 0.377) % 1) * 1.6); return { ...p, y: height(p.x, p.z) + 0.75 + ((i * 0.733) % 1) * 0.55, s: 0.7 + (i % 3) * 0.25, color: i % 4 ? "#c2305c" : "#d9527c" }; }),
      board: plate(640, 300, "#f0eee8", "#7b2430", [["SADA", 92, 90], ["SUNDARAM", 92, 205]]),
    };
  }, []);
  const b = along(BEND, 4, -7);
  return (
    <>
      <mesh geometry={m.tar} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-10} /></mesh>
      <Many geometry={block} at={m.kerbs}><meshStandardMaterial roughness={0.85} /></Many>
      <Many geometry={leaf} at={m.leaves} shadow={false}><meshStandardMaterial roughness={1} /></Many>
      <Many geometry={seat} at={m.benches}><meshStandardMaterial color="#9a5a44" roughness={0.9} /></Many>
      <mesh geometry={m.garden} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <mesh geometry={m.palms} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <Hedge at={m.hedge} />
      <Many geometry={petal} at={m.flowers} shadow={false}><meshStandardMaterial roughness={0.9} /></Many>
      {/* you read it when you come from the temples */}
      <group position={[b.x, height(b.x, b.z), b.z]} rotation-y={b.r + Math.PI}>
        <mesh position={[0, 2.1, 0.04]}><planeGeometry args={[2.5, 1.17]} /><meshStandardMaterial map={m.board} roughness={0.6} /></mesh>
        <Box at={[0, 2.1, 0]} size={[2.6, 1.26, 0.05]} color="#d4d1c8" />
        {[-1.1, 1.1].map((s) => <Box key={s} at={[s, 1.2, -0.04]} size={[0.07, 2.6, 0.07]} color="#d4d1c8" />)}
      </group>
    </>
  );
}
const petal = new SphereGeometry(0.07, 5, 4);

const patch = new CircleGeometry(1, 9).rotateX(-Math.PI / 2);
/** The wall around SpringDale, its one gate, and the red earth of the ground. */
function SpringDale({ stones }: { stones: CanvasTexture }) {
  const m = useMemo(() => {
    const { p } = FIELDS.find((f) => f.id === 1160822415)!;
    const [cx, cz] = [151, -389];
    const grow = (k: number) => p.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
    return {
      wall: wall(COMPOUND_WALL, 0.13, 2.05, 0.04, new Color("#ddd5c3"), new Color("#a79f90")),
      sand: gravel(grow(1.1).map(([x, z]) => [Math.max(x, 112.5), z]), "#b39a76", 0.05, 4),
      earth: gravel(p, "#8f6c52", 0.08, 5),
      // thin grass in patches, most of it away from the goals
      grass: Array.from({ length: 900 }, (_, i): Place => {
        const [a, d] = [i * 2.39996, Math.sqrt((i + 0.5) / 900) * (0.86 + Math.sin(i * 1.7) * 0.08)];
        const [px, pz] = [cx + Math.sin(a) * 33 * d, cz + Math.cos(a) * 39 * d];
        const bare = Math.min(Math.hypot(px - 150, pz + 353), Math.hypot(px - 150, pz + 424)) < 11 || Math.sin(px * 0.21) + Math.cos(pz * 0.17 + px * 0.06) > 0.75;
        return { x: px, z: pz, y: height(px, pz) + 0.1 + (i % 7) * 0.002, r: i, s: bare ? 0.001 : 1.1 + (i % 5) * 0.28, color: ["#7c7a48", "#87804e", "#717345", "#8a7a50"][i % 4] };
      }),
      leaf: bars(2.4, 2.2),
    };
  }, []);
  const { x, z, w } = COMPOUND_GATE;
  const y = height(x, z);
  return (
    <>
      <mesh geometry={m.wall} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <mesh geometry={m.sand} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={1} polygonOffset polygonOffsetUnits={-4} /></mesh>
      <mesh geometry={m.earth} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={1} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <Many geometry={patch} at={m.grass} shadow={false}><meshStandardMaterial map={stones} roughness={1} transparent opacity={0.55} depthWrite={false} /></Many>
      <group position={[x, y, z]}>
        {[-1, 1].map((s) => (
          <group key={s} position-x={(s * w) / 2}>
            <Box at={[0, 1.2, 0]} size={[0.5, 2.9, 0.5]} color="#ddd5c3" />
            <Box at={[0, 2.7, 0]} size={[0.62, 0.12, 0.62]} color="#a79f90" />
            <mesh geometry={m.leaf} position={[-s * 0.3, 0.05, -1.3]} rotation-y={Math.PI / 2} castShadow>{iron}</mesh>
          </group>
        ))}
      </group>
    </>
  );
}

export const Bend = ({ stones }: { stones: CanvasTexture }) => <><Snacks /><Ganpati /><Lookout /><Bus /><Shade /><SpringDale stones={stones} /></>;
