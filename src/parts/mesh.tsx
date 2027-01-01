import type { ThreeEvent } from "@react-three/fiber";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, type InstancedMesh, Object3D, ShapeUtils, Vector2 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { height, land } from "../../shared/campus/index.ts";
import { SKIN } from "./paint.ts";

/** What everything is built from: shapes joined into one mesh, and one mesh drawn in many places. */

export type Place = { x: number; y?: number; z: number; r?: number; s?: number | [number, number, number]; color?: string };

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

/** A box between two corners. */
export const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Part => [new BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];

const PLAIN = [0, SKIN.plain[0], 0.3, SKIN.plain[1]];
/** Collects triangles, then hands them over as one mesh. */
export class Pile {
  at: number[] = [];
  uv: number[] = [];
  tint: number[] = [];
  /** four corners, counter-clockwise when seen from the front */
  quad(a: number[], b: number[], c: number[], d: number[], tint: Color, uv = PLAIN) {
    this.at.push(...a, ...b, ...c, ...a, ...c, ...d);
    const [u0, v0, u1, v1] = uv;
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    for (let i = 0; i < 6; i++) this.tint.push(tint.r, tint.g, tint.b);
  }
  tri(a: number[], b: number[], c: number[], tint: Color) {
    this.at.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.uv.push(0.1, PLAIN[1]);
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

/** Lets a picture lie flat on the ground, once every 5 metres. */
export function world(g: BufferGeometry) {
  const [p, uv] = [g.attributes.position, g.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5, p.getZ(i) / 5);
  return g;
}

/** A patch of ground with this outline, cut into small pieces that follow the hills. */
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
