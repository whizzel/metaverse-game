import { useMemo } from "react";
import { BackSide, BoxGeometry, type CanvasTexture, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry } from "three";
import { land, OPEN_STAGE } from "../shared/campus.ts";
import type { Spot } from "../shared/plan.ts";
import { Pile } from "./campus.tsx";
import { join, type Part, type Place } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { masonry, SKIN, stageFascia, stageSign } from "./paint.ts";
import { Araucaria, Hedge } from "./plants.tsx";

/** The Cultural Center: an open stage with a red curtain under a wide round roof, after a photo. Measured from the middle of its front wall. */

const { half, deep, front, stairs, rise, tread } = OPEN_STAGE;
const FLOOR = rise * 5;
const TOP = 5.5; // of the opening
const SIDE = 10.2;
const under = (x: number) => 5.5 + 3.1 * (1 - (x / SIDE) ** 2);
const over = (x: number) => 6.3 + 3.5 * (1 - (x / SIDE) ** 2);
const across = (w: number) => Array.from({ length: 33 }, (_, i) => -w + (w * i) / 16);

/** The round roof, far out over the front. */
const roof = (() => {
  const s = new Shape();
  across(SIDE).forEach((x, i) => (i ? s.lineTo(x, under(x)) : s.moveTo(x, under(x))));
  across(SIDE).reverse().forEach((x) => s.lineTo(x, over(x)));
  const g = new ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + SIDE) / (SIDE * 2), (p.getY(i) - 5.5) / 4.3);
  return g;
})();
/** The band with the name, cut round along the roof. */
const band = (() => {
  const s = new Shape();
  s.moveTo(-9.2, TOP);
  s.lineTo(9.2, TOP);
  across(9.2).reverse().forEach((x) => s.lineTo(x, under(x) + 0.05));
  const g = new ShapeGeometry(s);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 9.2) / 18.4, (p.getY(i) - TOP) / 3);
  return g;
})();
/** Cloth in folds, hanging from y = 0. */
function cloth(w: number, h: number, folds: number, deepness = 0.07) {
  const g = new PlaneGeometry(w, h, folds * 6, 1).translate(0, -h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / w) * folds * Math.PI * 2) * deepness * (p.getY(i) < -h / 2 ? 1.3 : 1));
  g.computeVertexNormals();
  return g;
}
const pelmet = cloth(half * 2, 1.05, 38);
const fringe = cloth(half * 2, 0.1, 38, 0.06);
const curtain = cloth(0.75, TOP - FLOOR, 5);

const white = join([
  box(-9.2, 9.2, -1.8, FLOOR - 0.02, 0, front),
  // the wide walls on both sides of the opening
  ...[-1, 1].map((s) => box(...(s < 0 ? [-9.2, -half] : [half, 9.2]) as [number, number], FLOOR, TOP + 0.1, -1.6, 0.72)),
  box(-9.2, 9.2, TOP + 0.05, 6, -1, 0.7),
  ...stairs.flatMap((x) => [0, 1, 2, 3, 4].map((i) => box(x - 0.9, x + 0.9, rise * i - (i ? 0.03 : 0.6), rise * (i + 1), front, front + tread * (5 - i)))),
]);
const joints = join([
  ...[-1, 1].flatMap((s) => [FLOOR, 2.27, 3.35, 4.42, TOP].map((y) => box(s < 0 ? -9.2 : half, s < 0 ? -half : 9.2, y - 0.03, y + 0.03, 0.7, 0.735))),
  ...[-9.18, -half - 0.05, half + 0.05, 9.18].map((x) => box(x - 0.04, x + 0.04, FLOOR, TOP, 0.7, 0.74)),
  ...[-6.9, -3, 3, 6.9].map((x) => box(x - 0.012, x + 0.012, -1, FLOOR - 0.04, front, front + 0.006)),
  box(-half, half, TOP - 0.12, TOP + 0.06, 0.45, 0.74),
  // the open frames beside the stairs
  ...stairs.flatMap((x) => [-0.91, 0.91].flatMap((s) => [0, 1, 2, 3].map((i) => box(x + s - 0.012, x + s + 0.012, 0.05, rise * (i + 1) - 0.06, front + tread * (4 - i) - 0.26, front + tread * (4 - i) - 0.02)))),
]);
const wings = [-1.3, -2.5, -3.7, -4.9];
const cut = (a: number, b: number, y1: number, z: number, thick = 0.06) => [-1, 1].map((s) => box(Math.min(a * s, b * s), Math.max(a * s, b * s), FLOOR, y1, z - thick, z));
const blue = join([...wings.flatMap((z) => cut(4.35, half, 4.8, z)), box(1.1, 3.9, FLOOR, 3.1, -deep + 0.2, -deep + 0.26)]);
const brown = join([...wings.flatMap((z) => cut(3.95, 4.35, 4.95, z - 0.1)), box(-3.9, 0.5, FLOOR, 4.7, -deep + 0.1, -deep + 0.14)]);
const dark = join([box(0.95, 1.1, FLOOR, 3.8, -deep + 0.2, -deep + 0.34), box(3.9, 4.05, FLOOR, 3.8, -deep + 0.2, -deep + 0.34), box(0.95, 4.05, 3.1, 3.8, -deep + 0.2, -deep + 0.32), ...[-1, -2.8, -4.6].map((z) => box(-half, half, 4.98, 5.04, z - 0.03, z + 0.03))]);
const lamps = [-3.6, -1.9, 0, 1.9, 3.6].flatMap((x, i) => [{ x, z: -1 - (i % 2) * 1.8 }]);
const can = join(lamps.map(({ x, z }): Part => [new CylinderGeometry(0.12, 0.09, 0.3, 12), x, 4.84, z, 0.5]));
const glow = join(lamps.map(({ x, z }): Part => [new CylinderGeometry(0.1, 0.1, 0.02, 12), x, 4.7, z - 0.075, 0.5]));
const camera = join([[new BoxGeometry(0.16, 0.16, 0.3), -9, 6.05, 1.1]]);

/** Conforms a local rectangle over the terrain around the Cultural Center. */
function localGround(doorPos: Spot, r: number, base: number, x0: number, x1: number, z0: number, z1: number, lift: number, step = 1.2, tint = "#fff", uvScale = 5) {
  const pile = new Pile();
  const c = new Color(tint);
  const [sn, cs] = [Math.sin(r), Math.cos(r)];
  const pt = (lx: number, lz: number) => {
    const [wx, wz] = [doorPos.x + lx * cs + lz * sn, doorPos.z - lx * sn + lz * cs];
    return [lx, land(wx, wz) - base + lift, lz];
  };
  const [nx, nz] = [Math.max(1, Math.round((x1 - x0) / step)), Math.max(1, Math.round((z1 - z0) / step))];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b, d, e] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx, z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    pile.quad(pt(a, e), pt(b, e), pt(b, d), pt(a, d), c, [a / uvScale, d / uvScale, b / uvScale, e / uvScale]);
  }
  return pile.done();
}
export function Stage({ doorPos, r, base, stones, skin }: { doorPos: Spot; r: number; base: number; stones: CanvasTexture; skin: CanvasTexture }) {
  const [sn, cs] = [Math.sin(r), Math.cos(r)];
  const relY = (lx: number, lz: number) => land(doorPos.x + lx * cs + lz * sn, doorPos.z - lx * sn + lz * cs) - base;
  const m = useMemo(() => {
    const stone = masonry();
    stone.repeat.set(3.4, 0.8);
    const upper = new Pile();
    const [w, d, y0, y1] = [13.2, 9.2, 7.45, 11.6];
    const [cx, cz] = [1, -7.5];
    const [x0, x1, z0, z1] = [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2];
    const white = new Color("#e7e5de");
    const face = (a: number[], b: number[], cc: number[], dd: number[], uv: number[]) => upper.quad(a, b, cc, dd, white, uv);
    // lower weathered wall + stained parapet band
    face([x0, y0, z1], [x1, y0, z1], [x1, y1 - 0.85, z1], [x0, y1 - 0.85, z1], [0, SKIN.wall[0], 1.6, SKIN.wall[1]]);
    face([x0, y1 - 0.85, z1], [x1, y1 - 0.85, z1], [x1, y1, z1], [x0, y1, z1], [0, SKIN.edge[0], 1.6, SKIN.edge[1]]);
    face([x1, y0, z1], [x1, y0, z0], [x1, y1 - 0.85, z0], [x1, y1 - 0.85, z1], [0, SKIN.wall[0], 1.1, SKIN.wall[1]]);
    face([x1, y1 - 0.85, z1], [x1, y1 - 0.85, z0], [x1, y1, z0], [x1, y1, z1], [0, SKIN.edge[0], 1.1, SKIN.edge[1]]);
    face([x0, y0, z0], [x0, y0, z1], [x0, y1 - 0.85, z1], [x0, y1 - 0.85, z0], [0, SKIN.wall[0], 1.1, SKIN.wall[1]]);
    face([x0, y1 - 0.85, z0], [x0, y1 - 0.85, z1], [x0, y1, z1], [x0, y1, z0], [0, SKIN.edge[0], 1.1, SKIN.edge[1]]);
    face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, SKIN.wall[0], 1.6, SKIN.wall[1]]);
    face([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, SKIN.plain[0], 1, SKIN.plain[1]]);
    // right-side upper cantilever overhang seen behind the fascia
    const [ox0, ox1, oy0, oy1] = [x1 - 0.1, x1 + 1.1, y0 + 2.1, y1 - 0.05];
    face([ox0, oy0, z1], [ox1, oy0, z1], [ox1, oy1, z1], [ox0, oy1, z1], [0, SKIN.edge[0], 0.3, SKIN.edge[1]]);
    face([ox1, oy0, z1], [ox1, oy0, z0 + 1.2], [ox1, oy1, z0 + 1.2], [ox1, oy1, z1], [0, SKIN.edge[0], 1, SKIN.edge[1]]);
    face([ox0, oy1, z1], [ox1, oy1, z1], [ox1, oy1, z0 + 1.2], [ox0, oy1, z0 + 1.2], [0, SKIN.plain[0], 0.5, SKIN.plain[1]]);
    face([ox1, oy0, z1], [ox0, oy0, z1], [ox0, oy0, z0 + 1.2], [ox1, oy0, z0 + 1.2], [0, SKIN.plain[0], 0.5, SKIN.plain[1]]);
    const bh: Place[] = Array.from({ length: 7 }, (_, i) => {
      const lx = 11.4 + i * 1;
      return { x: lx, z: -0.65, y: relY(lx, -0.65) + 0.65, r: i * 2.1, s: [1.35, 1.7 + (i % 2) * 0.35, 1.25] as [number, number, number], color: ["#4a7335", "#5a823f", "#3f652e"][i % 3] };
    });
    return { sign: stageSign(), fascia: stageFascia(), stone, upper: upper.done(), hedge: bh, apron: localGround(doorPos, r, base, -10.5, 11.2, 0.5, 11, 0.07, 1.5, "#74716d", 5) };
  }, [doorPos, r, base]);
  const paint = (color: string, roughness = 0.8) => <meshStandardMaterial color={color} roughness={roughness} />;
  const velvet = <meshStandardMaterial color="#b5141f" emissive="#4a0408" roughness={0.75} side={DoubleSide} />;
  return (
    <>
      <mesh geometry={white} castShadow receiveShadow><meshStandardMaterial color="#eceeef" emissive="#4a4c4e" roughness={0.6} /></mesh>
      <mesh geometry={joints}>{paint("#30343a")}</mesh>
      <mesh geometry={band} position-z={0.78}><meshStandardMaterial map={m.sign} emissive="#5a5a5a" emissiveMap={m.sign} roughness={0.6} /></mesh>
      <mesh geometry={roof} position-z={-3} castShadow receiveShadow><meshStandardMaterial map={m.fascia} emissive="#3c3c3c" emissiveMap={m.fascia} roughness={0.5} /></mesh>
      {/* the stage itself: a dark room with a red floor */}
      <mesh position={[0, (TOP + FLOOR) / 2, (0.7 - deep) / 2]} receiveShadow><boxGeometry args={[half * 2, TOP - FLOOR, deep + 0.7]} /><meshStandardMaterial color="#2b2024" roughness={0.95} side={BackSide} /></mesh>
      <mesh position={[0, FLOOR + 0.012, (front - deep) / 2]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[half * 2, front + deep]} />{paint("#a83a35", 0.95)}</mesh>
      <mesh geometry={blue}><meshStandardMaterial color="#2d3f9e" emissive="#101c5c" roughness={0.9} /></mesh>
      <mesh geometry={brown}><meshStandardMaterial color="#6b4238" emissive="#2a1512" roughness={0.9} /></mesh>
      <mesh geometry={dark}>{paint("#16161a")}</mesh>
      <mesh geometry={can}>{paint("#1d1d20", 0.4)}</mesh>
      <mesh geometry={glow}><meshBasicMaterial color="#ffe9bd" /></mesh>
      <mesh geometry={pelmet} position={[0, TOP - 0.1, 0.52]} castShadow>{velvet}</mesh>
      <mesh geometry={fringe} position={[0, TOP - 1.14, 0.53]}><meshStandardMaterial color="#e0a92c" roughness={0.6} side={DoubleSide} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} geometry={curtain} position={[s * (half - 0.36), TOP - 0.05, 0.3]}>{velvet}</mesh>)}
      <mesh geometry={camera} castShadow>{paint("#e9e9e6", 0.5)}</mesh>
      {/* Taller weathered concrete upper story behind the fascia */}
      <mesh geometry={m.upper} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.92} side={DoubleSide} /></mesh>
      {[-3.9, -0.9, 2.1, 5.1].map((x) => (
        <group key={x} position={[x, 9.95, -2.86]}>
          <mesh><planeGeometry args={[1.15, 0.9]} /><meshStandardMaterial color="#2c3135" roughness={0.4} /></mesh>
          <mesh position-z={0.02}><boxGeometry args={[0.06, 0.92, 0.03]} /><meshStandardMaterial color="#ecebe5" roughness={0.6} /></mesh>
          <mesh position-z={0.02}><boxGeometry args={[1.16, 0.06, 0.03]} /><meshStandardMaterial color="#ecebe5" roughness={0.6} /></mesh>
        </group>
      ))}
      {/* Rooftop lightning arrester mast on the right upper corner */}
      <group position={[6.3, 11.6, -4.3]}>
        <mesh position-y={1.55} castShadow><cylinderGeometry args={[0.035, 0.055, 3.1, 6]} /><meshStandardMaterial color="#55595e" roughness={0.45} metalness={0.5} /></mesh>
        <mesh position-y={3.15}><sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#3c4044" roughness={0.35} metalness={0.6} /></mesh>
        {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.sin(a) * 0.25, 0.55, Math.cos(a) * 0.25]} rotation={[Math.cos(a) * 0.36, 0, -Math.sin(a) * 0.36]}><cylinderGeometry args={[0.02, 0.02, 1.25, 5]} /><meshStandardMaterial color="#55595e" roughness={0.5} /></mesh>)}
      </group>
      {/* White foundation plaque monument next to the front-right corner */}
      <group position={[10.2, relY(10.2, 0.55), 0.55]}>
        <mesh position-y={0.95} castShadow receiveShadow><boxGeometry args={[1.45, 2.2, 0.48]} /><meshStandardMaterial color="#e6e4de" roughness={0.9} /></mesh>
        <mesh position={[0, 1.15, 0.25]}><planeGeometry args={[0.88, 1.05]} /><meshStandardMaterial color="#2a2a2d" roughness={0.35} /></mesh>
      </group>
      {/* Rubble-stone retaining wall continuing right past the plaque monument */}
      <group position={[14.2, relY(14.2, 0.3), 0.3]}>
        <mesh position-y={0.45} castShadow receiveShadow><boxGeometry args={[6.4, 1.35, 0.45]} /><meshStandardMaterial map={m.stone} roughness={0.95} /></mesh>
        <mesh position-y={1.18} castShadow receiveShadow><boxGeometry args={[6.48, 0.12, 0.56]} /><meshStandardMaterial color="#cfcbc2" roughness={0.9} /></mesh>
      </group>
      <Hedge at={m.hedge} />
      <Araucaria at={[-11.6, relY(-11.6, -4), -4]} />
      {/* Tar in front of the stage, up to the lowest stone step */}
      <mesh geometry={m.apron} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.96} polygonOffset polygonOffsetUnits={-6} /></mesh>
      {/* Black-and-yellow striped speed bump crossing the curving road NE of the plaza */}
      <group position={[12.8, relY(12.8, 9.5) + 0.14, 9.5]} rotation-y={-0.73}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} position={[0, 0, (i - 4.5) * 0.48]} receiveShadow>
            <boxGeometry args={[0.58, 0.08, 0.46]} />
            <meshStandardMaterial color={i % 2 ? "#d5b23c" : "#2b2c2e"} roughness={0.8} />
          </mesh>
        ))}
      </group>
    </>
  );
}
