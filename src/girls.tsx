import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color, CylinderGeometry, DoubleSide, IcosahedronGeometry } from "three";
import { baseOf, type Building, FLOOR_H, G1, G2, GIRLS, land, lane, LANE_PARTS, roundEnd, STEPS, SVCP } from "../shared/campus.ts";
import { Pile } from "./campus.tsx";
import { join, type Part } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { gravel, wall } from "./parking.tsx";
import { plate, plazaSlabs, sheets } from "./paint.ts";
import { Araucaria } from "./plants.tsx";

/** The open amphitheatre, both girls hostels with the one gate between them, and the S.V.C.P. canteen. After two photos and a satellite picture. x across the road to the east, z along it to the south. */

const { x: X, z: Z, r: TURN } = lane(0, 0);
const { x0, x1, porch, gate, door } = GIRLS;
const ground = (x: number, z: number) => { const s = lane(x, z); return land(s.x, s.z); };
const STONE = STEPS[1];
const GATE_Y = ground(gate.x, 70);

/** Long steps of stone slabs, with a pale worn lip. */
function tiers() {
  const [top, edge] = [new Pile(), new Pile()];
  const [slab, lip, side] = ["#dedbd6", "#8b867c", "#a5a096"].map((c) => new Color(c));
  const { levels, tread } = STONE;
  const south = -0.1;
  const north = (up: number) => -13.6 - roundEnd(up);
  levels.forEach((y, i) => {
    const low = i ? levels[i - 1] : ground(4, -8) - 0.6;
    for (let k = 0; k < 4; k++) {
      const [u0, u1] = [i * tread + (k * tread) / 4, i * tread + ((k + 1) * tread) / 4];
      const [n0, n1] = [north(u0), north(u1)];
      const [a, b] = [4 + u0, 4 + u1];
      top.quad([a, y, south], [b, y, south], [b, y, n1], [a, y, n0], slab);
      // one slab of 1.6 metres on every step
      const [u, w] = [(a - 4) / 6.4, (b - 4) / 6.4];
      top.uv.splice(-12, 12, u, 0, w, 0, w, -n1 / 6.4, u, 0, w, -n1 / 6.4, u, -n0 / 6.4);
      edge.quad([b, y - 3, n1], [a, y - 3, n0], [a, y, n0], [b, y, n1], side);
    }
    const [x, n] = [4 + i * tread, north(i * tread + 0.02)];
    edge.quad([x, low - 0.02, n], [x, low - 0.02, south], [x, y - 0.045, south], [x, y - 0.045, n], lip);
    edge.quad([x - 0.05, y - 0.055, n], [x - 0.05, y - 0.055, south], [x - 0.05, y + 0.006, south], [x - 0.05, y + 0.006, n], side);
    edge.quad([x - 0.05, y + 0.006, n], [x - 0.05, y + 0.006, south], [x + 0.16, y + 0.006, south], [x + 0.16, y + 0.006, n], side);
  });
  const [back, y] = [4 + levels.length * tread, levels.at(-1)!];
  edge.quad([back, y - 3, south], [back, y - 3, north(back - 4.02)], [back, y, north(back - 4.02)], [back, y, south], side);
  return { top: top.done(), edge: edge.done() };
}

/** A white hostel, y from its lowest floor. Every window has a slab of concrete over it, and here and there a shutter stands open. */
function hostel(b: Building, [z0, z1]: number[], first: boolean) {
  const [white, slab, glass, frame, pipe, roof]: Part[][] = [[], [], [], [], [], []];
  const top = b.floors * FLOOR_H;
  white.push(box(x0, x1, -7, top, z0, z1));
  white.push(box(x0, x0 + 0.2, top, top + 0.8, z0, z1), box(x1 - 0.2, x1, top, top + 0.8, z0, z1), box(x0, x1, top, top + 0.8, z0, z0 + 0.2), box(x0, x1, top, top + 0.8, z1 - 0.2, z1));
  roof.push(box(x0 + 0.2, x1 - 0.2, top - 0.05, top + 0.03, z0 + 0.2, z1 - 0.2));
  for (const side of [0, 1, 2, 3]) {
    // u along the wall, v out of it
    const put = (to: Part[], u0: number, u1: number, y0: number, y1: number, v0: number, v1: number) => to.push(
      side === 0 ? box(x0 - v1, x0 - v0, y0, y1, u0, u1) : side === 1 ? box(x1 + v0, x1 + v1, y0, y1, u0, u1) : side === 2 ? box(u0, u1, y0, y1, z0 - v1, z0 - v0) : box(u0, u1, y0, y1, z1 + v0, z1 + v1));
    const window = (u: number, y: number, v: number, i: number) => {
      put(glass, u - 0.62, u + 0.62, y + 1, y + 2.35, v, v + 0.02);
      for (const d of [-0.62, 0, 0.62]) put(frame, u + d - 0.025, u + d + 0.025, y + 1, y + 2.35, v, v + 0.05);
      for (const d of [1, 2.35]) put(frame, u - 0.64, u + 0.64, y + d - 0.025, y + d + 0.025, v, v + 0.05);
      if (i % 5 === 1) put(frame, u - 0.66, u - 0.63, y + 1, y + 2.35, v, v + 0.55);
      if (i % 7 === 3) put(frame, u + 0.63, u + 0.66, y + 1, y + 2.35, v, v + 0.5);
    };
    if (side < 2) {
      // long walls: parts of four windows that stand out, and narrow ones between them with the pipes
      const n = Math.round((z1 - z0) / 13);
      const w = (z1 - z0) / n;
      for (let k = 0; k < n; k++) {
        const u = z0 + k * w;
        put(white, u + 0.2, u + w - 4.2, -7, top + 0.8, -0.1, 0.55);
        for (let f = 0; f < b.floors; f++) {
          const y = f * FLOOR_H;
          for (let i = 0; i < 4; i++) window(u + 1.3 + i * ((w - 6.6) / 3), y, 0.55, k * 5 + f * 3 + i * 2 + side);
          put(slab, u + 0.2, u + w - 4.2, y + 2.5, y + 2.62, 0.5, 1.2);
          window(u + w - 2, y, 0, k + f * 4);
          put(slab, u + w - 2.9, u + w - 1.1, y + 2.5, y + 2.62, 0, 0.65);
        }
        for (const d of [3.7, 3.3]) put(pipe, u + w - d - 0.05, u + w - d + 0.05, -7, top, 0, 0.12);
      }
      continue;
    }
    // the short walls. The one at the open steps is blank next to the road, like on the photo
    const at = side === 2 && first ? [19.2, 23] : side === 2 ? [9, 12.4, 15.8, 23.6, 26] : first ? [9, 12.4, 15.8, 23.6, 26] : [9, 12.4, 15.8, 19.2, 22.6, 26];
    for (let f = 0; f < b.floors; f++) at.forEach((u, i) => {
      const y = f * FLOOR_H;
      if (side === 2 && first && !f && u === 23) return;
      window(u, y, 0, f * 2 + i * 3);
      put(slab, u - 1.05, u + 1.05, y + 2.5, y + 2.62, 0, 0.7);
    });
    if (side === 2 && first) {
      // the stairwell over the door
      white.push(box(20.9, 27.4, top, top + 3.4, z0, z0 + 6));
      put(slab, 20.4, 27.8, top + 3.4, top + 3.55, -6.2, 0.9);
      window(23, top + 0.3, 0, 0);
      put(glass, 22, 24, 0, 2.25, 0, 0.03);
      put(slab, 21.7, 24.3, 2.3, 2.42, 0, 0.8);
      put(frame, 21.92, 22, 0, 2.3, 0, 0.08);
      put(frame, 24, 24.08, 0, 2.3, 0, 0.08);
      for (const u of [22.5, 23, 23.5]) put(frame, u - 0.02, u + 0.02, 0, 2.25, 0, 0.06);
      put(pipe, 20.95, 21.05, 0, top, 0, 0.1);
    }
  }
  return [white, slab, glass, frame, pipe, roof].map((p) => join(p));
}

/** Bars and sheets of the gate, y from the yard. */
const posts = join([66.1, gate.z0, gate.z1, 74.4].map((z) => box(gate.x - 0.09, gate.x + 0.09, -0.4, 2.9, z - 0.09, z + 0.09)).concat([box(gate.x - 0.04, gate.x + 0.04, 2.76, 2.86, 66, 74.5)]));
const leaves = join([[66.2, gate.z0], [gate.z1, 74.4]].map(([a, b]) => box(gate.x - 0.02, gate.x + 0.02, 0.12, 2.75, a, b)));
// the leaf that opens stands against the canteen
const leaf = join([box(gate.x + 0.1, gate.x + 3, 0.12, 2.75, gate.z1 + 0.02, gate.z1 + 0.06)]);
const UP = porch.rise * porch.up;
const steel = (() => {
  const parts: Part[] = [];
  const rod = (x: number, y: number, z: number, long: number, tilt = 0) => parts.push([new CylinderGeometry(0.03, 0.03, long, 7), x, y, z, 0, 0, Math.PI / 2 + tilt]);
  const run = porch.up * porch.tread;
  for (const z of [66.4, 73.6]) {
    for (const h of [0.5, 0.95]) {
      rod(porch.x + run / 2, UP / 2 + h, z, Math.hypot(run, UP), Math.atan2(UP, run));
    }
    for (const x of [porch.x + 0.05, porch.x + run]) parts.push([new CylinderGeometry(0.03, 0.03, 1, 7), x, (x > porch.x + 1 ? UP : 0) + 0.5, z]);
  }
  return join(parts);
})();
const shelter = join([box(17, 22.8, UP + 2.75, UP + 2.83, 66.1, 73.9), ...[17.2, 22.6].flatMap((x) => [66.6, 73.4].map((z) => box(x - 0.05, x + 0.05, UP, UP + 2.75, z - 0.05, z + 0.05)))]);
const doors = join([box(door - 0.8, door + 0.8, UP, UP + 2.2, 66, 66.04), box(door - 0.8, door + 0.8, UP, UP + 2.2, 73.96, 74)]);
const [[px, pz, pw, pd]] = LANE_PARTS.planter;
const planter = join([box(px - pw / 2, px + pw / 2, -0.2, 0.6, pz - pd / 2, pz + pd / 2)]);
const shrubs = join(Array.from({ length: 14 }, (_, i): Part => [new IcosahedronGeometry(0.2 + (i % 3) * 0.05, 1), px - 1.4 + i * 0.215, 0.78 + (i % 4) * 0.07, pz + ((i % 3) - 1) * 0.35, i, i * 2]));

/** The canteen, y from the road in the middle of it. Its left end is at the gate. */
const { x0: C0, x1: C1, z0: K0, z1: K1 } = SVCP;
const LONG = K1 - K0;
const WAY = [K1 - 3.4, K1 - 2.2]; // the dark door near the right end
const TALL = 2.95;
const plinth = join([box(C0 - 0.06, C1, -1.6, 0.42, K0, WAY[0]), box(C0 - 0.06, C1, -1.6, 0.42, WAY[1], K1), box(C0 - 0.5, C0 + 1, -1.6, 0.2, WAY[0], WAY[1])]);
const tin = (() => {
  const g = new BoxGeometry(C1 - C0 + 0.9, 0.05, LONG + 0.5);
  const [run, up] = [C1 - C0, 0.75];
  return join([[g, (C0 + C1) / 2 - 0.2, TALL + 0.42, (K0 + K1) / 2, 0, 0, Math.atan2(up, run)], ...Array.from({ length: 9 }, (_, i): Part => [new BoxGeometry(C1 - C0 + 0.8, 0.09, 0.07), (C0 + C1) / 2 - 0.2, TALL + 0.34, K0 + 0.2 + (i * (LONG - 0.4)) / 8, 0, 0, Math.atan2(up, run)])]);
})();
const hole = join([box(C0 + 0.05, C1 - 0.1, 0.2, TALL + 0.15, WAY[0], WAY[1]), box(C0 + 0.12, C1 - 0.1, TALL - 0.1, TALL + 0.6, K0 + 0.1, K1 - 0.1)]);
const speaker = join([box(C0 - 0.6, C0 + 0.1, 4.52, 4.56, K0 + 9, K0 + 9.04), box(C0 - 0.85, C0 - 0.5, 4.3, 4.62, K0 + 8.85, K0 + 9.2)]);

/** White lines painted across the road in front of the canteen, in three curves. */
function zebra() {
  const pile = new Pile();
  const paint = new Color("#dcdcd6");
  const on = (x: number, z: number) => [x, ground(x, z) + 0.15, z];
  for (let i = 0; i < 26; i++) for (let k = 0; k < 10; k++) {
    if ((i * 7 + k * 3) % 11 === 0) continue; // worn off
    const [a, b] = [-2.2 + k * 0.44, -2.2 + (k + 0.86) * 0.44];
    const z = (x: number) => K0 + 7 + i * 0.44 + Math.sin(x * 1.1 + 0.6) * 0.75;
    pile.quad(on(a, z(a) + 0.17), on(b, z(b) + 0.17), on(b, z(b)), on(a, z(a)), paint);
  }
  return pile.done();
}

export function Girls({ stones }: { stones: CanvasTexture }) {
  const m = useMemo(() => {
    const sheet = sheets();
    const face = (long: number) => { const t = sheet.clone(); t.repeat.set(long / 3.6, 1); return t; };
    const spots = (list: number[][]) => list.map(([x, z]) => { const s = lane(x, z); return [s.x, s.z]; });
    return {
      tiers: tiers(), slabs: plazaSlabs(), zebra: zebra(),
      hostels: [hostel(G1, GIRLS.g1, true), hostel(G2, GIRLS.g2, false)],
      front: face(WAY[0] - K0), end: face(WAY[1] - K1), side: face(C1 - C0),
      tar: gravel(spots([[-3, 0], [-3, -20], [-1, -27], [6, -31], [27, -32], [30, -20], [30, 0]]), "#8a8681", 0.09, 4),
      yard: gravel(spots([[2.4, 66], [23.2, 66], [23.2, 74], [2.4, 74]]), "#b7aea0", 0.07, 4),
      back: wall([{ ...lane(23.2, 70), long: 8 }], 0.15, 2.2, 0.05, new Color("#d8d2c4"), new Color("#b9b1a1")),
      board: plate(1024, 256, "#e9eef4", "#28509a", [["GIRLS HOSTEL", 150, 134]]),
      g1: plate(256, 160, "#e9eef4", "#28509a", [["G1", 120, 86]]), g2: plate(256, 160, "#e9eef4", "#28509a", [["G2", 120, 86]]),
      english: plate(1400, 128, "#1f5c9c", "#eef2f5", [["S. V. C. P.  CANTEEN", 104, 68]]),
      marathi: plate(900, 128, "#2a72b4", "#eef2f5", [["एस. व्ही. सी. पी. कॅन्टीन", 84, 68]]),
    };
  }, []);
  const look = (color: string, roughness = 0.9) => <meshStandardMaterial color={color} roughness={roughness} />;
  const road = Math.max(...[K0, (K0 + K1) / 2, K1].map((z) => ground(C0 - 0.4, z)));
  const west = -Math.PI / 2;
  const panel = (map: CanvasTexture, z0: number, z1: number) => <mesh position={[C0, (0.42 + TALL) / 2, (z0 + z1) / 2]} rotation-y={west} receiveShadow><planeGeometry args={[z1 - z0, TALL - 0.42]} /><meshStandardMaterial map={map} roughness={0.7} /></mesh>;
  return (
    <>
      <mesh geometry={m.tar} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-5} /></mesh>
      <mesh geometry={m.yard} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <mesh geometry={m.back} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
      <group position={[X, 0, Z]} rotation-y={TURN}>
        <mesh geometry={m.tiers.top} castShadow receiveShadow><meshStandardMaterial vertexColors map={m.slabs} roughness={0.95} side={DoubleSide} /></mesh>
        <mesh geometry={m.tiers.edge} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.95} side={DoubleSide} /></mesh>
        <mesh geometry={m.zebra} receiveShadow><meshStandardMaterial vertexColors roughness={0.9} polygonOffset polygonOffsetUnits={-10} /></mesh>
        <Araucaria at={[4.6, ground(4.6, 1), 1]} />
        {[G1, G2].map((b, i) => (
          <group key={b.id} position-y={baseOf(b)}>
            {["#efeeea", "#b9b5ab", "#23292d", "#3b4044", "#d6d3ca", "#b1a796"].map((c, k) => <mesh key={c} geometry={m.hostels[i][k]} castShadow={k < 2} receiveShadow><meshStandardMaterial color={c} emissive={k ? "#000" : "#33332f"} roughness={k === 2 ? 0.25 : 0.92} /></mesh>)}
          </group>
        ))}
        <mesh position={[23, baseOf(G1) + 2.95, -0.09]} rotation-y={Math.PI}><planeGeometry args={[3.2, 0.8]} /><meshStandardMaterial map={m.board} roughness={0.6} /></mesh>
        <group position-y={GATE_Y}>
          <mesh geometry={posts} castShadow>{look("#8d8b86", 0.6)}</mesh>
          <mesh geometry={leaves} castShadow receiveShadow>{look("#9b9587", 0.7)}</mesh>
          <mesh geometry={leaf} castShadow receiveShadow>{look("#9b9587", 0.7)}</mesh>
          <mesh geometry={steel} castShadow>{look("#7fa0bd", 0.5)}</mesh>
          <mesh geometry={shelter} castShadow receiveShadow>{look("#6d3a34", 0.7)}</mesh>
          <mesh geometry={doors}>{look("#2b2725", 0.5)}</mesh>
          <mesh geometry={planter} castShadow receiveShadow>{look("#aaa294")}</mesh>
          <mesh geometry={shrubs} castShadow><meshStandardMaterial color="#5f8a3c" roughness={0.9} flatShading /></mesh>
          <mesh position={[door + 1.4, UP + 1.7, 66.05]}><planeGeometry args={[0.8, 0.5]} /><meshStandardMaterial map={m.g1} /></mesh>
          <mesh position={[door + 1.4, UP + 1.7, 73.95]} rotation-y={Math.PI}><planeGeometry args={[0.8, 0.5]} /><meshStandardMaterial map={m.g2} /></mesh>
        </group>
        <group position-y={road}>
          <mesh geometry={plinth} castShadow receiveShadow>{look("#8b8375")}</mesh>
          <mesh geometry={hole}>{look("#171614")}</mesh>
          {panel(m.front, K0, WAY[0])}
          {panel(m.end, WAY[1], K1)}
          {[0, 1].map((s) => <mesh key={s} position={[(C0 + C1) / 2, (0.42 + TALL) / 2, s ? K1 : K0]} rotation-y={s ? 0 : Math.PI} receiveShadow><planeGeometry args={[C1 - C0, TALL - 0.42]} /><meshStandardMaterial map={m.side} roughness={0.7} /></mesh>)}
          <mesh geometry={tin} castShadow receiveShadow>{look("#38342f", 0.8)}</mesh>
          <mesh geometry={speaker} castShadow>{look("#1f2022", 0.6)}</mesh>
          <mesh position={[C0 - 0.5, TALL + 0.52, K0 + LONG / 2]} castShadow><boxGeometry args={[0.1, 1.02, LONG + 0.4]} />{look("#1b3f69", 0.6)}</mesh>
          <mesh position={[C0 - 0.56, TALL + 0.52, K0 + 5.9]} rotation-y={west}><planeGeometry args={[12, 0.98]} /><meshStandardMaterial map={m.english} roughness={0.5} /></mesh>
          <mesh position={[C0 - 0.56, TALL + 0.52, K0 + 16]} rotation-y={west}><planeGeometry args={[8.2, 0.98]} /><meshStandardMaterial map={m.marathi} roughness={0.5} /></mesh>
        </group>
      </group>
    </>
  );
}
