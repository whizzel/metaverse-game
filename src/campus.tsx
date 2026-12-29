import { Html } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, BufferGeometry, Color, ConeGeometry, CylinderGeometry, type DirectionalLight, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, PlaneGeometry, ShaderMaterial, ShapeUtils, Vector2 } from "three";
import { BUILDINGS, type Building, CRICKET, edgeNear, FIELDS, FLOOR_H, GROUND, height, inBounds, ROADS, TREES } from "../shared/campus.ts";
import { dice, type Spot } from "../shared/plan.ts";
import { type Guest, game, plan, useGame } from "./game.ts";
import { join, Many, type Part, type Place } from "./furniture.tsx";
import { facade, grit } from "./paint.ts";

export const HAZE = "#cfdfe2";

/** Collects triangles, then hands them over as one mesh. */
class Pile {
  at: number[] = [];
  uv: number[] = [];
  tint: number[] = [];
  /** four corners, counter-clockwise when seen from the front */
  quad(a: number[], b: number[], c: number[], d: number[], tint: Color, uv = [0, 0, 1, 1]) {
    this.at.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [u0, v0, u1, v1] = uv;
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  tri(a: number[], b: number[], c: number[], tint: Color) {
    this.at.push(...a, ...b, ...c);
    this.uv.push(0, 0, 0, 0, 0, 0);
    for (let i = 0; i < 3; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  done() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.at, 3));
    g.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new Float32BufferAttribute(this.tint, 3));
    g.computeVertexNormals();
    return g;
  }
}

/* ---------- ground ---------- */

const W = (GROUND.nx - 1) * GROUND.step;
const D = (GROUND.nz - 1) * GROUND.step;
const wave = (x: number, z: number) => Math.sin(x * 0.031 + Math.sin(z * 0.023) * 2) * 0.5 + Math.sin(z * 0.047 + Math.sin(x * 0.039) * 1.7) * 0.5;

function hills() {
  const g = new PlaneGeometry(W, D, W / 6, D / 6).rotateX(-Math.PI / 2).translate(GROUND.x0 + W / 2, 0, GROUND.z0 + D / 2);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  const [grass, dry, earth, town, c] = ["#7f9a4c", "#b3a764", "#b98d5e", "#b9aa8d", "#fff"].map((v) => new Color(v));
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)];
    p.setY(i, height(x, z));
    const n = wave(x, z);
    c.copy(grass).lerp(dry, Math.max(0, Math.min(1, 0.45 + n * 0.6))).lerp(earth, Math.max(0, wave(z * 1.7, x * 1.3) - 0.35) * 0.9);
    if (!inBounds(x, z)) c.lerp(town, 0.65);
    c.toArray(colors, i * 3);
  }
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Strips laid over the hills, `wider` than the road itself. */
function strips(wider: number, lift: number, color: (path: boolean) => string) {
  const pile = new Pile();
  const on = (x: number, z: number) => [x, height(x, z) + lift, z];
  for (const r of ROADS) {
    const tint = new Color(color(!!r.path));
    const half = r.w / 2 + wider;
    r.p.forEach(([x, z], i) => {
      for (let a = 0; a < 12; a++) {
        const [s, e] = [(a * Math.PI) / 6, ((a + 1) * Math.PI) / 6];
        pile.tri(on(x, z), on(x + Math.sin(s) * half, z + Math.cos(s) * half), on(x + Math.sin(e) * half, z + Math.cos(e) * half), tint);
      }
      if (!i) return;
      const [px, pz] = r.p[i - 1];
      const len = Math.hypot(x - px, z - pz);
      const [ex, ez] = [(x - px) / len, (z - pz) / len];
      const n = Math.ceil(len / 3);
      const p = (d: number, side: number) => on(px + ex * d - ez * side, pz + ez * d + ex * side);
      for (let k = 0; k < n; k++) for (const [from, to] of [[-half, 0], [0, half]]) pile.quad(p((k * len) / n, to), p(((k + 1) * len) / n, to), p(((k + 1) * len) / n, from), p((k * len) / n, from), tint);
    });
  }
  return pile.done();
}

function lawns() {
  const pile = new Pile();
  for (const f of FIELDS) {
    const mid = f.p.reduce((s, [x, z]) => ({ x: s.x + x / f.p.length, z: s.z + z / f.p.length }), { x: 0, z: 0 });
    const at = ([x, z]: number[], k: number) => {
      const [px, pz] = [mid.x + (x - mid.x) * k, mid.z + (z - mid.z) * k];
      return [px, height(px, pz) + 0.05, pz];
    };
    const rings = 16;
    for (let i = 0; i < rings; i++) {
      const tint = new Color(f.id !== CRICKET.id ? "#b98f61" : i === rings - 1 ? "#a7b06a" : i % 2 ? "#6f9a45" : "#7ba84d");
      f.p.forEach((q, j) => {
        const next = f.p[(j + 1) % f.p.length];
        pile.quad(at(next, i / rings), at(q, i / rings), at(q, (i + 1) / rings), at(next, (i + 1) / rings), tint);
      });
    }
  }
  return pile.done();
}

/* ---------- buildings ---------- */

const PAINT = ["#ecd9b6", "#e8c9a4", "#dfe0cf", "#f0e3cb", "#d9b79a", "#cfd6cb", "#e6bfae", "#efe6d6", "#c9d4da", "#e9d58f"];
const BAY = 3.4;
const RIM = 0.9; // the low wall around a flat roof

export const roofOf = (b: Building) => Math.min(...b.p.map(([x, z]) => height(x, z))) + 0.4 + b.floors * FLOOR_H;

function blocks() {
  const walls = new Pile();
  const plain = new Pile(); // roofs, ledges, plinths
  for (const b of BUILDINGS) {
    const tint = new Color(b.college ? "#efdcb8" : PAINT[b.id % PAINT.length]);
    const trim = b.college ? new Color("#a4472f") : tint.clone().multiplyScalar(0.72);
    const roof = new Color("#b9ada0");
    const top = roofOf(b);
    const base = top - b.floors * FLOOR_H;
    const rim = top + RIM;
    const n = b.p.length;
    for (let i = 0; i < n; i++) {
      const [ax, az] = b.p[(i + 1) % n]; // the outline runs clockwise from above
      const [bx, bz] = b.p[i];
      const len = Math.hypot(bx - ax, bz - az);
      const [ox, oz] = [(az - bz) / len, (bx - ax) / len]; // out of the wall
      const bays = Math.round(len / BAY);
      const wall = (y0: number, y1: number, pile: Pile, c: Color, uv?: number[]) => pile.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], c, uv);
      if (bays) wall(base, top, walls, tint, [0, 0, bays, b.floors]);
      else wall(base, top, plain, tint);
      wall(base - 14, base, plain, trim); // down into the slope
      wall(top, rim, plain, trim);
      if (b.area < 220 || len < 2) continue;
      // a concrete ledge over every row of windows keeps the rain and sun out
      const out = b.college ? 0.75 : 0.5;
      const [ex, ez] = [ox * out, oz * out];
      for (let f = 0; f < b.floors; f++) {
        const y = base + (f + 0.8) * FLOOR_H;
        const [lo, hi] = [y - 0.06, y + 0.06];
        plain.quad([ax, hi, az], [ax + ex, lo, az + ez], [bx + ex, lo, bz + ez], [bx, hi, bz], b.college ? trim : tint);
        plain.quad([ax + ex, lo - 0.1, az + ez], [bx + ex, lo - 0.1, bz + ez], [bx + ex, lo, bz + ez], [ax + ex, lo, az + ez], trim);
        plain.quad([bx, hi - 0.2, bz], [bx + ex, lo - 0.1, bz + ez], [ax + ex, lo - 0.1, az + ez], [ax, hi - 0.2, az], trim);
      }
    }
    for (const [i, j, k] of ShapeUtils.triangulateShape(b.p.map(([x, z]) => new Vector2(x, z)), [])) {
      const [p, q, r] = [i, j, k].map((v) => [b.p[v][0], top, b.p[v][1]]);
      plain.tri(r, q, p, roof);
    }
  }
  return { walls: walls.done(), plain: plain.done() };
}

const tank = join([[new CylinderGeometry(0.75, 0.8, 1.5, 18), 0, 0.95, 0], [new CylinderGeometry(0.3, 0.7, 0.25, 18), 0, 1.82, 0], [new CylinderGeometry(0.9, 0.9, 0.2, 12), 0, 0.1, 0]]);
const tanks: Place[] = BUILDINGS.filter((b) => b.id % 4).map((b) => {
  const [x, z] = b.p[b.id % b.p.length];
  const k = Math.min(0.6, 2.2 / Math.hypot(b.mid.x - x, b.mid.z - z)); // just inside a corner
  return { x: x + (b.mid.x - x) * k, z: z + (b.mid.z - z) * k, y: roofOf(b) };
});

/* ---------- trees ---------- */

const trunk = join([[new CylinderGeometry(0.13, 0.24, 3, 8), 0, 1.4, 0], [new CylinderGeometry(0.06, 0.11, 1.6, 6), 0.35, 3, 0.1, 0, 0, -0.6], [new CylinderGeometry(0.06, 0.1, 1.5, 6), -0.3, 3, -0.1, 0.2, 0, 0.6]]);
function crown(seed: number, puffs: number, wide: number, high: number) {
  const roll = dice(seed);
  return join(
    Array.from({ length: puffs }, (_, i): Part => {
      const g = new IcosahedronGeometry(0.75 + roll() * 0.55, 1);
      const a = i * 2.4;
      const d = i ? wide * (0.5 + roll() * 0.5) : 0;
      return [g.scale(1.25, 0.85, 1.25), Math.sin(a) * d, high + (i ? roll() * 1.3 : 0.9), Math.cos(a) * d];
    }),
  );
}
const CROWNS = [crown(3, 8, 1.7, 3.6), crown(17, 6, 1.1, 4), crown(41, 10, 2.3, 3.5)];
const LEAVES = [["#4f7a35", "#5d8a3c", "#6b9440"], ["#7d9a45", "#6a8d3f", "#8aa24e"], ["#3f6b38", "#4a783d", "#577f3a"]];
const planted = (kind?: number): Place[] => TREES.map((t, i) => ({ t, i })).filter(({ t }) => kind === undefined || t.kind === kind).map(({ t, i }) => ({ x: t.x, z: t.z, y: height(t.x, t.z) - 0.1, r: i, s: t.s * 1.15, color: kind === undefined ? undefined : LEAVES[kind][i % 3] }));

/* ---------- all of it ---------- */

const sky = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: { top: { value: new Color("#6fa8cf") }, low: { value: new Color(HAZE) } },
  vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .55, normalize(p).y)), 1.);\n#include <colorspace_fragment>\n}",
});

export function Campus({ onWalk }: { onWalk: (e: ThreeEvent<MouseEvent>) => void }) {
  const made = useMemo(() => ({ ground: hills(), dust: strips(1.3, 0.05, () => "#b89a72"), tar: strips(0, 0.08, (path) => (path ? "#c4a982" : "#66625f")), lawn: lawns(), ...blocks() }), []);
  const bay = useMemo(facade, []);
  const speck = useMemo(() => {
    const t = grit();
    t.repeat.set(W / 7, D / 7);
    return t;
  }, []);
  const trunks = useMemo(() => planted(), []);
  const crowns = useMemo(() => CROWNS.map((_, k) => planted(k)), []);
  const dome = useRef<import("three").Mesh>(null);
  useFrame(({ camera }) => { dome.current!.position.copy(camera.position); });
  return (
    <>
      <mesh ref={dome} material={sky} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[700, 32, 16]} /></mesh>
      <group onClick={onWalk}>
        <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={speck} roughness={1} /></mesh>
        <mesh geometry={made.walls} castShadow receiveShadow><meshStandardMaterial vertexColors map={bay} roughness={0.85} /></mesh>
      </group>
      <mesh geometry={made.lawn} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-2} /></mesh>
      <mesh geometry={made.dust} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-4} /></mesh>
      <mesh geometry={made.tar} receiveShadow><meshStandardMaterial vertexColors roughness={0.95} polygonOffset polygonOffsetUnits={-8} /></mesh>
      <mesh geometry={made.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <Many geometry={tank} at={tanks}><meshStandardMaterial color="#23262a" roughness={0.5} /></Many>
      <Many geometry={trunk} at={trunks}><meshStandardMaterial color="#6b5140" roughness={1} /></Many>
      {CROWNS.map((g, k) => <Many key={k} geometry={g} at={crowns[k]}><meshStandardMaterial roughness={0.95} flatShading /></Many>)}
      <Wicket />
      <Signs />
    </>
  );
}

const stumps = join([-0.11, 0, 0.11].map((x): Part => [new CylinderGeometry(0.02, 0.02, 0.72, 8), x, 0.36, 0]));
const cone = new ConeGeometry(0.16, 0.4, 14);
function Wicket() {
  const { x, z } = CRICKET.mid;
  const strip = useMemo(() => {
    const pile = new Pile();
    const on = (px: number, pz: number) => [px, height(px, pz) + 0.09, pz];
    for (let i = 0; i < 11; i++) pile.quad(on(x - 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2), on(x - 1.5, z - 11 + i * 2), new Color("#c9b083"));
    return pile.done();
  }, [x, z]);
  const rope = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const [px, pz] = [x + Math.sin((i * Math.PI) / 20) * 64, z + Math.cos((i * Math.PI) / 20) * 64];
    return { x: px, z: pz, y: height(px, pz) + 0.2 };
  }), [x, z]);
  return (
    <>
      <mesh geometry={strip} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <Many geometry={stumps} at={[-10, 10].map((d) => ({ x, z: z + d, y: height(x, z + d) }))}><meshStandardMaterial color="#e9c98d" /></Many>
      <Many geometry={cone} at={rope}><meshStandardMaterial color="#e2562f" /></Many>
    </>
  );
}

/** Names over the places people know, when you are near enough to care. */
function Signs() {
  useGame();
  const me = game.me;
  if (!me) return null;
  return plan().landmarks.map((l) => {
    const b = BUILDINGS.find((x) => x.mid === l.at);
    // on the wall that faces the road, about where a real board would hang
    const at = b ? edgeNear(b, l) : l.at;
    return <Sign key={l.name} name={l.name} at={at} y={height(at.x, at.z) + 5.6} me={me} />;
  });
}
function Sign({ name, at, y, me }: { name: string; at: Spot; y: number; me: Guest }) {
  const el = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    const d = Math.hypot(at.x - me.at.x, at.z - me.at.z);
    if (el.current) el.current.style.opacity = String(Math.max(0, Math.min(1, (190 - d) / 40)));
  });
  return <Html center position={[at.x, y, at.z]} zIndexRange={[10, 0]} pointerEvents="none"><span ref={el} className="sign">{name}</span></Html>;
}

/** The sun, with shadows that follow you around. */
export function Daylight({ around }: { around: () => Spot }) {
  const sun = useRef<DirectionalLight>(null);
  useFrame(() => {
    const l = sun.current!;
    const { x, z } = around();
    // whole steps, or the edges of shadows shimmer while you walk
    const [sx, sz] = [Math.round(x / 4) * 4, Math.round(z / 4) * 4];
    const y = height(sx, sz);
    l.target.position.set(sx, y, sz);
    l.position.set(sx - 70, y + 95, sz + 60);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={["#dcecf5", "#a08a62", 1.7]} />
      <directionalLight ref={sun} intensity={3.4} color="#ffe8c2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.12}>
        <orthographicCamera attach="shadow-camera" args={[-75, 75, 75, -75, 1, 300]} />
      </directionalLight>
    </>
  );
}
