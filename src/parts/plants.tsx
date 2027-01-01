import { useMemo } from "react";
import { BufferGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Float32BufferAttribute, type Material, Vector3 } from "three";
import { CRICKET, HEDGES, height, TREES } from "../../shared/campus/index.ts";
import { dice } from "../../shared/plan.ts";
import { join, Many, type Part, type Place } from "./mesh.tsx";
import { bark, frond, leafage } from "./paint.ts";

/** Trees and palms, as tall as the buildings next to them. Leaves are small pictures on many flat cards. */

const UP = new Vector3(0, 1, 0);

/** Flat cards with their own light direction, so a crown is lit like one round thing. */
class Cards {
  at: number[] = [];
  uv: number[] = [];
  normal: number[] = [];
  shade: number[] = [];
  card(corners: Vector3[], uv: number[], out: Vector3, shade: number) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.at.push(...corners[i].toArray());
      this.uv.push(uv[i * 2], uv[i * 2 + 1]);
      this.normal.push(...out.toArray());
      this.shade.push(shade, shade, shade);
    }
  }
  done() {
    const g = new BufferGeometry();
    for (const [name, list, n] of [["position", this.at, 3], ["uv", this.uv, 2], ["normal", this.normal, 3], ["color", this.shade, 3]] as const) g.setAttribute(name, new Float32BufferAttribute(list, n));
    return g;
  }
}

type Limb = [from: number[], to: number[], thick: number];
/** Leaves around the ends of the branches. */
function crown(seed: number, clumps: [x: number, y: number, z: number, r: number][], cards: number, size: number) {
  const roll = dice(seed);
  const made = new Cards();
  const mid = clumps.reduce((v, [x, y, z]) => v.add(new Vector3(x, y, z)), new Vector3()).divideScalar(clumps.length);
  for (const [x, y, z, r] of clumps)
    for (let i = 0; i < cards; i++) {
      const dir = new Vector3(roll() * 2 - 1, roll() * 1.7 - 0.7, roll() * 2 - 1).normalize();
      const at = new Vector3(x, y, z).addScaledVector(new Vector3(dir.x, dir.y * 0.62, dir.z), r * (0.55 + roll() * 0.45));
      const across = new Vector3(roll() - 0.5, roll() * 0.5 - 0.25, roll() - 0.5).normalize();
      const down = new Vector3().crossVectors(across, dir.clone().lerp(new Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5), 0.6)).normalize();
      const s = (size * (0.75 + roll() * 0.5)) / 2;
      const [a, b] = [across.multiplyScalar(s), down.multiplyScalar(s)];
      const out = at.clone().sub(mid).normalize().lerp(dir, 0.45).addScaledVector(UP, 0.35).normalize();
      // darker inside and underneath
      const shade = 0.5 + 0.5 * Math.max(0, Math.min(1, 0.5 + dir.y * 0.55 + (at.y - mid.y) * 0.09));
      made.card([at.clone().sub(a).sub(b), at.clone().add(a).sub(b), at.clone().add(a).add(b), at.clone().sub(a).add(b)], [0, 0, 1, 0, 1, 1, 0, 1], out, shade);
    }
  return made.done();
}
/** Trunks and branches between points. */
const wood = (limbs: Limb[]) =>
  join(limbs.map(([from, to, thick]): Part => {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const d = b.clone().sub(a);
    const g = new CylinderGeometry(thick * 0.74, thick, d.length() * 1.04, 9, 1, true);
    return [g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.acos(d.y / d.length()), Math.atan2(d.x, d.z)];
  }));

/** A stem that leans a little, then branches up to every clump of leaves. */
function tree(seed: number, fork: number, thick: number, clumps: [number, number, number, number][], cards: number, size: number) {
  const roll = dice(seed);
  const bend = [(roll() - 0.5) * 0.5, fork * 0.55, (roll() - 0.5) * 0.5];
  const top = [(roll() - 0.5) * 0.7, fork, (roll() - 0.5) * 0.7];
  return {
    wood: wood([[[0, -0.6, 0], bend, thick], [bend, top, thick * 0.75], ...clumps.map(([x, y, z]): Limb => [top, [x, y - 0.3, z], thick * 0.3])]),
    leaves: crown(seed, clumps, cards, size),
  };
}
const ring = (n: number, wide: number, y: number, r: number, turn = 0): [number, number, number, number][] => Array.from({ length: n }, (_, i) => [Math.sin(turn + (i * 2 * Math.PI) / n) * wide, y + (i % 2) * 0.9, Math.cos(turn + (i * 2 * Math.PI) / n) * wide, r]);
const KINDS = [
  tree(3, 5.6, 0.36, [...ring(5, 3.5, 8.6, 2.3), [0, 10.6, 0, 2.6]], 17, 2.5),
  tree(17, 6.2, 0.27, [...ring(3, 1.5, 7.8, 1.6), ...ring(3, 1.3, 10.4, 1.6, 1), [0, 12.9, 0, 1.5]], 14, 2),
  tree(41, 4, 0.42, [...ring(4, 2.5, 6.2, 2.1), ...ring(4, 2.1, 8.8, 2, 0.8), [0, 10.8, 0, 2]], 15, 2.2),
];
const LEAVES = [["#6d9440", "#7ba048", "#5f8a3a"], ["#86a24c", "#74984a", "#93a955"], ["#467238", "#52803e", "#3d6833"]];

/** One long bent leaf after another, around the top of a stem. */
function fronds(seed: number, n: number, long: number, wide: number, y: number, lift: number, drop: number, made = new Cards(), from = [0, 0]) {
  const roll = dice(seed);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + roll() * 0.3;
    const rise = lift * (0.45 + roll() * 0.75);
    const out = new Vector3(Math.sin(a), 0, Math.cos(a));
    const side = new Vector3(Math.cos(a), 0, -Math.sin(a));
    const on = (t: number, s: number) => new Vector3(from[0], y, from[1]).addScaledVector(out, long * t * (1 - 0.12 * t)).addScaledVector(side, (s * wide) / 2).addScaledVector(UP, rise * t * 2 - drop * t * t - Math.abs(s) * wide * 0.16);
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 0]) {
        const [t0, t1] = [k / 5, (k + 1) / 5];
        made.card([on(t0, s), on(t0, s + 1), on(t1, s + 1), on(t1, s)], [(s + 1) / 2, t0, (s + 2) / 2, t0, (s + 2) / 2, t1, (s + 1) / 2, t1], new Vector3().copy(UP).addScaledVector(out, 0.5 * t0).addScaledVector(side, s ? 0.4 : -0.4).normalize(), 0.72 + 0.28 * t1);
      }
  }
  return made;
}
const royal = {
  trunk: join([[new CylinderGeometry(0.21, 0.3, 5, 10, 1, true), 0, 2, 0], [new CylinderGeometry(0.17, 0.21, 4.4, 10, 1, true), 0, 6.7, 0]]),
  shaft: new CylinderGeometry(0.1, 0.18, 1.5, 10).translate(0, 9.6, 0),
  leaves: fronds(5, 15, 3.7, 1.5, 10.2, 1.5, 3.6).done(),
};
const stems = [[0, 0, 2.1], [0.45, 0.2, 1.5], [-0.4, 0.35, 1.7], [0.1, -0.5, 1.2], [-0.35, -0.4, 0.8]];
const areca = {
  trunk: join(stems.map(([x, z, h]): Part => [new CylinderGeometry(0.05, 0.065, h + 0.4, 6, 1, true), x, h / 2 - 0.2, z])),
  leaves: stems.reduce((made, [x, z, h], i) => fronds(20 + i, 7, 2.1, 0.95, h, 1.35, 1.9, made, [x, z]), new Cards()).done(),
};

/** A clipped ball on a thin stem, and one piece of a clipped hedge. */
const ball = { trunk: new CylinderGeometry(0.06, 0.09, 2.6, 7).translate(0, 1.2, 0), leaves: crown(61, [[0, 2.7, 0, 1.25]], 90, 0.95) };
const clipped = crown(67, [[-0.3, 0.45, 0, 0.5], [0.3, 0.45, 0, 0.5], [0, 0.62, 0, 0.42]], 16, 0.6);
const hedge: Place[] = HEDGES.flatMap(([x, z, w, d]) => {
  const [n, m] = [Math.ceil((w * 2) / 0.8), Math.ceil((d * 2) / 0.8)];
  return Array.from({ length: n * m }, (_, i): Place => {
    const [px, pz] = [x - w + ((i % n) + 0.5) * ((w * 2) / n), z - d + (Math.floor(i / n) + 0.5) * ((d * 2) / m)];
    return { x: px, z: pz, y: height(px, pz) - 0.05, r: i * 1.9, color: ["#9fae3c", "#b3bd45", "#8b9f38"][i % 3] };
  });
});

/** Creepers and bushes on the rock above the cricket ground: only where it is steep. */
const creepers: Place[] = (() => {
  const roll = dice(113);
  const out: Place[] = [];
  for (let i = 0; i < 2600 && out.length < 420; i++) {
    const [a, d] = [roll() * 6.283, 71 + roll() * 26];
    const [x, z] = [CRICKET.mid.x + Math.sin(a) * d, CRICKET.mid.z + Math.cos(a) * d];
    const y = height(x, z);
    if (Math.hypot(height(x + 0.8, z) - y, height(x, z + 0.8) - y) < 0.5 || y < 34) continue;
    out.push({ x, z, y: y - 0.35, r: i, s: [1.3 + roll() * 1.9, 1.6 + roll() * 1.6, 1.3 + roll() * 1.9], color: ["#5f7d36", "#6f8a3e", "#4e6d31", "#8c8a45"][i % 4] });
  }
  return out;
})();

export const at = (kinds: number[], tint?: (kind: number, i: number) => string): Place[] =>
  TREES.map((t, i) => ({ t, i })).filter(({ t }) => kinds.includes(t.kind)).map(({ t, i }) => ({ x: t.x, z: t.z, y: height(t.x, t.z) - 0.08, r: i * 1.7, s: t.s, color: tint?.(t.kind, i) }));

/** Leaves are lit from outside on both faces, and get out of the way when the camera is in the middle of them. */
const leafy = (m: Material | null) => {
  if (!m) return;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize(vNormal);")
      .replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\nif (length(vViewPosition) < 1.2 + 2.6 * fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453)) discard;");
  };
};

export function Plants() {
  const [leaf, blade, skin] = useMemo(() => [leafage(), frond(), bark()], []);
  const made = useMemo(() => ({
    broad: KINDS.map((_, k) => ({ trunks: at([k]), leaves: at([k], (kind, i) => LEAVES[kind][i % 3]) })),
    royals: at([3]), arecas: at([4]),
    royalLeaves: at([3], (_, i) => ["#6f9448", "#7d9d4e"][i % 2]), arecaLeaves: at([4], (_, i) => ["#5f9440", "#73a244", "#87a84a"][i % 3]),
    balls: at([5]), ballLeaves: at([5], () => "#5d7f3a"),
  }), []);
  const green = (map: typeof leaf) => <meshStandardMaterial ref={leafy} map={map.color} alphaMap={map.shape} alphaTest={0.42} vertexColors side={DoubleSide} roughness={0.75} />;
  return (
    <>
      {KINDS.map((k, i) => (
        <group key={i}>
          <Many geometry={k.wood} at={made.broad[i].trunks}><meshStandardMaterial ref={leafy} map={skin} color={["#a08a72", "#b9a78c", "#8b7a68"][i]} roughness={1} /></Many>
          <Many geometry={k.leaves} at={made.broad[i].leaves}>{green(leaf)}</Many>
        </group>
      ))}
      <Many geometry={royal.trunk} at={made.royals}><meshStandardMaterial ref={leafy} map={skin} color="#d6cbb8" roughness={1} /></Many>
      <Many geometry={royal.shaft} at={made.royals}><meshStandardMaterial color={new Color("#7f9a55")} roughness={0.6} /></Many>
      <Many geometry={royal.leaves} at={made.royalLeaves}>{green(blade)}</Many>
      <Many geometry={ball.trunk} at={made.balls}><meshStandardMaterial color="#6f5f4c" roughness={1} /></Many>
      <Many geometry={ball.leaves} at={made.ballLeaves}>{green(leaf)}</Many>
      <Many geometry={clipped} at={creepers}>{green(leaf)}</Many>
      <Many geometry={clipped} at={hedge}>{green(leaf)}</Many>
      <Many geometry={areca.trunk} at={made.arecas}><meshStandardMaterial color="#8d9a55" roughness={0.8} /></Many>
      <Many geometry={areca.leaves} at={made.arecaLeaves}>{green(blade)}</Many>
    </>
  );
}

/** A row of clipped hedge anywhere. */
export function Hedge({ at: rows }: { at: Place[] }) {
  const leaf = useMemo(leafage, []);
  return <Many geometry={clipped} at={rows}><meshStandardMaterial ref={leafy} map={leaf.color} alphaMap={leaf.shape} alphaTest={0.42} vertexColors side={DoubleSide} roughness={0.75} /></Many>;
}

/** A tall araucaria, the tree that looks like a Christmas tree: rings of long branches that rise a little at the tips. */
const araucaria = join(Array.from({ length: 17 }, (_, i) => i).flatMap((i) => {
  const long = 2.7 * (1 - i / 18.5) + 0.25;
  return Array.from({ length: 7 }, (_, k): Part[] => {
    const a = (k * Math.PI * 2) / 7 + i * 0.7;
    const at = (d: number, up: number): [number, number, number] => [Math.sin(a) * d, 2.6 + i * 0.84 + up, Math.cos(a) * d];
    return [[new ConeGeometry(0.2, long, 5), ...at(long / 2, 0), Math.PI / 2 - 0.06, a], [new ConeGeometry(0.34, long * 0.62, 5).scale(1, 1, 0.4), ...at(long * 0.66, 0.05), Math.PI / 2 - 0.22, a]];
  }).flat();
}));
const mast = new CylinderGeometry(0.05, 0.26, 17.4, 9).translate(0, 8.1, 0);
export function Araucaria({ at }: { at: [number, number, number] }) {
  return (
    <group position={at}>
      <mesh geometry={mast} castShadow><meshStandardMaterial color="#5d5044" roughness={0.95} /></mesh>
      <mesh geometry={araucaria} castShadow receiveShadow><meshStandardMaterial color="#35542f" roughness={0.95} flatShading /></mesh>
    </group>
  );
}
