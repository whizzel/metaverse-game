import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, CylinderGeometry, CircleGeometry, ShapeUtils, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { BIKES, CURB, height, land, HUT, LEDGE, PARAPET, PARKING } from "../shared/campus.ts";
import { dice } from "../shared/plan.ts";
import { Pile, world } from "./campus.tsx";
import { join, Many, type Part, type Place } from "./furniture.tsx";

/** The parking across the road from the C blocks: gravel, low walls, a fence, bikes and the small house. */

export function gravel(outline: number[][], color: string, lift: number, fine: number) {
  const pile = new Pile();
  const tint = new Color(color);
  const on = (v: Vector2) => [v.x, land(v.x, v.y) + lift, v.y];
  // cut into small pieces, so it follows the ground
  const cut = (a: Vector2, b: Vector2, c: Vector2, left: number) => {
    if (!left) return pile.tri(on(c), on(b), on(a), tint);
    const [d, e, f] = [[a, b], [b, c], [c, a]].map(([p, q]) => p.clone().add(q).multiplyScalar(0.5));
    for (const t of [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]) cut(t[0], t[1], t[2], left - 1);
  };
  const p = outline.map(([x, z]) => new Vector2(x, z));
  for (const [i, j, k] of ShapeUtils.triangulateShape(p, [])) cut(p[i], p[j], p[k], fine);
  return world(pile.done());
}

/** A wall in pieces that follow the ground, with a cap. */
export function wall(pieces: { x: number; z: number; r: number; long: number }[], half: number, high: number, cap: number, side: Color, top: Color) {
  const pile = new Pile();
  for (const w of pieces) {
    const [s, c] = [Math.sin(w.r), Math.cos(w.r)];
    const at = (a: number, d: number, up: number) => [w.x + s * d + c * a, height(w.x + s * d, w.z + c * d) + up, w.z + c * d - s * a];
    const slab = (h: number, y0: number, y1: number, tint: Color) => {
      const e = w.long / 2 + 0.02;
      pile.quad(at(-h, -e, y1), at(-h, e, y1), at(h, e, y1), at(h, -e, y1), tint);
      pile.quad(at(-h, -e, y0), at(-h, e, y0), at(-h, e, y1), at(-h, -e, y1), tint, [0, 0.63, 0.19, 0.99]);
      pile.quad(at(h, e, y0), at(h, -e, y0), at(h, -e, y1), at(h, e, y1), tint, [0, 0.63, 0.19, 0.99]);
      pile.quad(at(h, -e, y0), at(-h, -e, y0), at(-h, -e, y1), at(h, -e, y1), tint);
      pile.quad(at(-h, e, y0), at(h, e, y0), at(h, e, y1), at(-h, e, y1), tint);
    };
    slab(half, -1.2, high, side);
    slab(half + cap, high, high + 0.09, top);
  }
  return pile.done();
}
/** An iron fence just behind the wall. */
function fence() {
  const pile = new Pile();
  const iron = new Color("#2b2d30");
  for (const w of CURB) {
    const [s, c] = [Math.sin(w.r), Math.cos(w.r)];
    const at = (a: number, d: number, up: number) => {
      const [x, z] = [w.x + s * d - c * (0.55 + a), w.z + c * d + s * (0.55 + a)];
      return [x, height(x, z) + up, z];
    };
    const bar = (d0: number, d1: number, y0: number, y1: number) => {
      pile.quad(at(0, d0, y0), at(0, d1, y0), at(0, d1, y1), at(0, d0, y1), iron);
      pile.quad(at(0.04, d1, y0), at(0.04, d0, y0), at(0.04, d0, y1), at(0.04, d1, y1), iron);
    };
    const n = Math.round(w.long / 0.22);
    for (let i = 0; i < n; i++) bar(-w.long / 2 + i * 0.22, -w.long / 2 + i * 0.22 + (i ? 0.03 : 0.08), -0.2, i ? 1.45 : 1.62);
    for (const y of [0.35, 1.3]) bar(-w.long / 2, w.long / 2, y, y + 0.05);
  }
  return pile.done();
}

/* ---------- things ---------- */

const wheel = (x: number): Part[] => [[new TorusGeometry(0.235, 0.07, 7, 16), x, 0.3, 0], [new CylinderGeometry(0.17, 0.17, 0.05, 12), x, 0.3, 0, Math.PI / 2]];
const black = join([...wheel(-0.62), ...wheel(0.64),
  [new BoxGeometry(0.78, 0.12, 0.27), -0.3, 0.84, 0], [new BoxGeometry(0.46, 0.36, 0.26), 0.02, 0.42, 0], [new BoxGeometry(0.8, 0.1, 0.1), -0.3, 0.34, 0],
  [new CylinderGeometry(0.028, 0.028, 0.85, 6), 0.55, 0.66, 0.09, 0, 0, 0.28], [new CylinderGeometry(0.028, 0.028, 0.85, 6), 0.55, 0.66, -0.09, 0, 0, 0.28],
  [new CylinderGeometry(0.02, 0.02, 0.7, 6), 0.4, 1.06, 0, Math.PI / 2], [new CylinderGeometry(0.045, 0.055, 0.7, 8), -0.42, 0.35, 0.18, 0, 0, 1.45],
  [new SphereGeometry(0.07, 8, 6).scale(0.4, 1, 1.2), 0.36, 1.24, 0.31], [new SphereGeometry(0.07, 8, 6).scale(0.4, 1, 1.2), 0.36, 1.24, -0.31]]);
const paint = join([[new SphereGeometry(0.24, 12, 8).scale(1.35, 0.8, 0.8), 0.17, 0.84, 0], [new BoxGeometry(0.62, 0.24, 0.24), -0.42, 0.68, 0, 0, 0, -0.16], [new BoxGeometry(0.34, 0.26, 0.3), 0.22, 0.6, 0, 0, 0, 0.3],
  [new SphereGeometry(0.14, 10, 8).scale(0.95, 1.15, 1.1), 0.52, 0.94, 0], [new TorusGeometry(0.32, 0.055, 4, 8, 1.7).scale(1, 1, 1.4), 0.64, 0.3, 0, 0, 0, 0.7], [new BoxGeometry(0.3, 0.05, 0.16), -0.8, 0.66, 0, 0, 0, -0.5]]);
const bikes: Place[] = BIKES.map((b) => ({ x: b.x, z: b.z, r: b.r - Math.PI / 2, y: height(b.x, b.z) + 0.05, color: ["#22252b", "#a51f26", "#2b2f36", "#274a86", "#1d1f22", "#b9bcc0", "#7b1d22", "#2d2f33", "#d8d8d4", "#33507a", "#3a3d42"][b.look] }));

const lamp = join([[new CylinderGeometry(0.05, 0.085, 7.4, 8), 0, 3.6, 0], [new CylinderGeometry(0.035, 0.035, 1.5, 6), 0.68, 7.35, 0, 0, 0, -1.35]]);
const bulb = new BoxGeometry(0.62, 0.1, 0.24).translate(1.6, 7.5, 0);
const lamps: Place[] = CURB.filter((_, i) => i % 9 === 4).map((c) => ({ x: c.x - Math.cos(c.r) * 0.95, z: c.z + Math.sin(c.r) * 0.95, r: c.r, y: height(c.x - Math.cos(c.r), c.z + Math.sin(c.r)) }));

/** Dry leaves that nobody has swept up yet: most along the wall, some on the parking. */
const litter: Place[] = (() => {
  const roll = dice(71);
  const hue = () => ["#b98f3c", "#a5762f", "#c9a650", "#8a6a3a", "#d8d2c4"][Math.floor(roll() * 4.15)];
  const lie = (x: number, z: number, up: number): Place => ({ x, z, y: height(x, z) + up, r: roll() * 6.3, s: 0.7 + roll() * 0.9, color: hue() });
  const out = CURB.flatMap((c) => Array.from({ length: 22 }, () => {
    const [a, d] = [0.35 + roll() ** 2 * 5.5, (roll() - 0.5) * c.long];
    return lie(c.x + Math.cos(c.r) * a + Math.sin(c.r) * d, c.z - Math.sin(c.r) * a + Math.cos(c.r) * d, 0.12);
  }));
  for (let i = 0; i < 420; i++) out.push(lie(112 + roll() * 34, -272 + roll() * 184, 0.09));
  return out;
})();
const flake = new CircleGeometry(0.05, 6).scale(1.3, 0.6, 1).rotateX(-Math.PI / 2);

const [CREAM, STONE, GRANITE, PALE] = ["#dfe0b4", "#a9a49a", "#c4c1ba", "#d7d8bd"].map((c) => new Color(c));

export function Parking({ stones, skin }: { stones: CanvasTexture; skin: CanvasTexture }) {
  const made = useMemo(() => ({ floor: gravel(PARKING, "#6d6a67", 0.05, 4), curb: wall(CURB, 0.2, 0.5, 0.05, STONE, GRANITE), parapet: wall(PARAPET, 0.14, 0.62, 0.02, CREAM, PALE), fence: fence(), ledge: wall(LEDGE, 0.16, 0.5, 0.05, CREAM, GRANITE) }), []);
  const y = height(HUT.x, HUT.z);
  return (
    <>
      <mesh geometry={made.floor} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={1} polygonOffset polygonOffsetUnits={-3} /></mesh>
      {[made.curb, made.parapet, made.ledge].map((g) => <mesh key={g.uuid} geometry={g} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.95} side={2} /></mesh>)}
      <mesh geometry={made.fence} castShadow><meshStandardMaterial vertexColors roughness={0.6} side={2} /></mesh>
      <Many geometry={black} at={bikes.map((b) => ({ ...b, color: undefined }))}><meshStandardMaterial color="#17181a" roughness={0.55} /></Many>
      <Many geometry={paint} at={bikes}><meshStandardMaterial roughness={0.3} metalness={0.15} /></Many>
      <Many geometry={lamp} at={lamps}><meshStandardMaterial color="#9aa0a3" roughness={0.5} metalness={0.4} /></Many>
      <Many geometry={bulb} at={lamps}><meshStandardMaterial color="#e8ecec" roughness={0.4} /></Many>
      <Many geometry={flake} at={litter} shadow={false}><meshStandardMaterial roughness={1} side={2} /></Many>
      <group position={[HUT.x, y, HUT.z]} rotation-y={HUT.r}>
        <mesh position-y={0.8} castShadow receiveShadow><boxGeometry args={[HUT.w, 4.2, HUT.d]} /><meshStandardMaterial color="#ebe8e1" roughness={0.95} /></mesh>
        <mesh position-y={3.5} rotation-y={Math.PI / 4} scale={[1.18, 1, 0.98]} castShadow><coneGeometry args={[4.6, 1.5, 4]} /><meshStandardMaterial color="#a5593c" roughness={0.9} flatShading /></mesh>
        <mesh position={[0.4, 1.05, HUT.d / 2 + 0.02]}><boxGeometry args={[0.95, 2.1, 0.05]} /><meshStandardMaterial color="#2a2623" roughness={0.8} /></mesh>
        <mesh position={[2, 1.6, HUT.d / 2 + 0.02]}><boxGeometry args={[0.6, 0.9, 0.05]} /><meshStandardMaterial color="#39424a" roughness={0.4} /></mesh>
      </group>
    </>
  );
}
