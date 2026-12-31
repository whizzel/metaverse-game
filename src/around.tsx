import { useMemo } from "react";
import { type CanvasTexture, Color, DoubleSide } from "three";
import { ARROWS, baseOf, BUILDINGS, CHITALE, doorway, GATES, HALL, height, inFrame, land, lane, PG, roofOf, SIOM_SIDE, STEPS } from "../shared/campus.ts";
import { grid } from "./fronts.tsx";
import { join, type Part } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { Box } from "./north.tsx";
import { lion, masonry, plate, shutter } from "./paint.ts";
import { bar, rail, treads } from "./rails.tsx";
import { Pile } from "./campus.tsx";

/** What else is on the walk of 31 December: the multipurpose hall, Post Graduate Studies, the gates and the red board on that road, the side of the Institute of Management, the sweet shop in Dental and the lion at the girls hostel. */

const building = (id: number) => BUILDINGS.find((b) => b.id === id)!;
const [hall, siom, dental] = [HALL.id, 359998114, 360291726].map(building);
const at = (f: { x: number; z: number; r: number }, y: number) => ({ position: [f.x, y, f.z] as [number, number, number], "rotation-y": f.r });
const Sign = ({ map, at, w, h }: { map: CanvasTexture; at: [number, number, number]; w: number; h: number }) => <mesh position={at}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} roughness={0.7} /></mesh>;

/** The hall, y from its floor: glass and white bars between two cream wings, red tiles over the ground floor. */
const front = (() => {
  const [cream, sill, glass, frame, tile, dark]: Part[][] = [[], [], [], [], [], []];
  const { wing, long, out } = HALL;
  const [a, b] = [wing, long - wing];
  const top = roofOf(hall) - baseOf(hall);
  for (const [x0, x1] of [[0, a], [b, long]]) {
    cream.push(box(x0, x1, -3, top + 1.1, 0, out));
    for (let f = 0; f < hall.floors; f++) {
      const y = f * 3.3;
      glass.push(box((x0 + x1) / 2 - 0.75, (x0 + x1) / 2 + 0.75, y + 1.05, y + 2.35, out, out + 0.03));
      sill.push(box((x0 + x1) / 2 - 1.05, (x0 + x1) / 2 + 1.05, y + 2.5, y + 2.62, out, out + 0.6));
      const [g] = [grid(1.5, 1.3, 5, 4)];
      frame.push([g, (x0 + x1) / 2, y + 1.7, out + 0.06]);
    }
  }
  dark.push(box(a, b, 0, 2.9, 0, 0.62));
  glass.push(box(a, b, 3.5, top + 0.2, 0, 0.62));
  cream.push(box(a, b, 3.2, 3.95, 0, 0.8), box(a, b, top, top + 1.1, 0, 0.95), box(a, b, 6.35, 6.85, 0, 0.8));
  const n = 9;
  for (let i = 0; i <= n; i++) frame.push(bar(0.07, top - 3.6, 0.07, a + ((b - a) * i) / n, (top + 3.6) / 2, 0.66));
  for (const y of [4.6, 5.7, 7.5, 8.8]) frame.push(bar(b - a, 0.06, 0.07, (a + b) / 2, y, 0.66));
  // the tiles come down far in front of the ground floor
  tile.push(bar(b - a, 0.08, 2.2, (a + b) / 2, 3, 1.45, 0.42));
  for (let i = 0; i < 34; i++) tile.push(bar(0.07, 0.05, 2.2, a + 0.15 + (i * (b - a - 0.3)) / 33, 3.05, 1.45, 0.42));
  for (let i = 0; i <= 6; i++) frame.push(bar(0.08, 2.9, 0.08, a + ((b - a) * i) / 6, 1.45, 0.66));
  return [cream, sill, glass, frame, tile, dark].map((p) => join(p));
})();

/** Post Graduate Studies: white railings, y from its floor. */
const stairs = STEPS.at(-1)!;
const landing = PG.stairs - PG.tread * PG.count; // the stairs end here, walking to the left
const end = landing - PG.tread * 4;
const railings = (() => {
  const foot = stairs.levels[0] - PG.y;
  const line = (z: number) => [[PG.stairs, foot, z], [landing, 0, z], [end, 0, z]];
  const upright: Part[] = [];
  for (let i = 0; i < 28; i++) {
    const x = PG.stairs - ((PG.stairs - end) * (i + 0.5)) / 28;
    const y = x < landing ? 0 : (foot * (x - landing)) / (PG.stairs - landing);
    upright.push(bar(0.02, 0.85, 0.02, x, y + 0.48, PG.width + 0.1));
  }
  return join([...rail(line(PG.width + 0.1), [0.1, 0.95], 1.4), ...upright, ...rail([[end, 0, PG.width + 0.1], [end, 0, 0.05]], [0.1, 0.5, 0.95], 0.3)]);
})();

const gates = join([-1, 1].flatMap((s) => [box(s * 3.3 - 0.13, s * 3.3 + 0.13, -0.5, 2.3, -0.13, 0.13), ...Array.from({ length: 10 }, (_, i) => box(s * 3.3 - 0.03, s * 3.3 + 0.03, 0.2 + i * 0.2, 0.27 + i * 0.2, 0.1, 2.9)), ...[0.15, 1.5, 2.85].map((z) => box(s * 3.3 - 0.05, s * 3.3 + 0.05, 0.1, 2.15, z - 0.04, z + 0.04))]));

export function Around() {
  const m = useMemo(() => {
    const stone = masonry();
    stone.repeat.set(PG.long / 3.4, 0.9);
    const steps = new Pile();
    treads(steps, stairs, () => new Color("#a98a78"), new Color("#8b7f72"));
    return {
      stone, steps: steps.done(), lion: lion(), shutter: shutter(),
      studies: plate(1536, 256, "#1d4a86", "#eef2f5", [["SINHGAD COLLEGE OF ARCHITECTURE", 82, 78], ["DEPARTMENT OF POST GRADUATE STUDIES", 78, 184]]),
      march: plate(640, 160, "#1d4a86", "#eef2f5", [["DEPT. OF M.ARCH.", 74, 84]]),
      siom: plate(1024, 224, "#34408f", "#f1f2f7", [["SINHGAD INSTITUTE OF MANAGEMENT", 58, 116]]),
      sweets: plate(1024, 256, "#3a2429", "#f3ece2", [["चितळे बंधू", 116, 84], ["मिठाईवाले", 84, 192]]),
      arrows: plate(1024, 560, "#8c2420", "#fbf1e4", [["↑  SOU. VENUTAI CHAVAN POLYTECHNIC", 48, 84], ["↑  SINHGAD INSTITUTE OF MANAGEMENT", 48, 210], ["←  SMT. KASHIBAI NAVALE COLLEGE OF ENGINEERING", 40, 340], ["SINHGAD TECHNICAL EDUCATION SOCIETY OFFICE  →", 40, 470]]),
    };
  }, []);
  const paint = (color: string, roughness = 0.9) => <meshStandardMaterial color={color} roughness={roughness} />;
  const shop = { ...dental.block!.door, r: doorway(dental).r };
  const curb = (() => { const s = inFrame(shop, CHITALE.x, 2); return land(s.x, s.z) - baseOf(dental); })();
  const side = (() => { const s = inFrame(SIOM_SIDE, SIOM_SIDE.at, 3); return land(s.x, s.z); })();
  // the painting is just above the steps
  const wall = lane(11.6, -0.06);
  const low = height(lane(15.4, -0.8).x, lane(15.4, -0.8).z);
  return (
    <>
      <group {...at(HALL, baseOf(hall))}>
        {["#e6decb", "#cbc4b4", "#3b474d", "#e9e7e0", "#a9503b", "#4b5256"].map((c, i) => <mesh key={c} geometry={front[i]} castShadow={i !== 2} receiveShadow>{paint(c, i === 2 ? 0.15 : 0.9)}</mesh>)}
      </group>
      <group {...at(PG, PG.y)}>
        <mesh position={[PG.long / 2, -1.25, 0.05]} receiveShadow><planeGeometry args={[PG.long, 2.5]} /><meshStandardMaterial map={m.stone} color="#c9c0b2" roughness={0.95} /></mesh>
        <Box at={[PG.long / 2, -0.02, 0.1]} size={[PG.long, 0.12, 0.24]} color="#d9d2c0" />
        <mesh geometry={railings} castShadow>{paint("#eceae3", 0.5)}</mesh>
        <Box at={[landing - 0.4, 1.5, 0.02]} size={[3.4, 2.9, 0.06]} color="#e6dcc3" />
        <mesh position={[landing - 0.6, 1.12, 0.06]}><planeGeometry args={[1.1, 2.2]} />{paint("#b59f77")}</mesh>
        <Sign map={m.studies} at={[landing - 0.4, 2.62, 0.62]} w={4.8} h={0.8} />
        <Sign map={m.march} at={[landing + 4.4, 2.5, 0.62]} w={2} h={0.5} />
      </group>
      <mesh geometry={m.steps} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      {GATES.map((g) => <mesh key={g.x} geometry={gates} position={[g.x, height(g.x, g.z), g.z]} rotation-y={g.r} castShadow>{paint("#4a3029", 0.6)}</mesh>)}
      <group {...at(ARROWS, land(ARROWS.x, ARROWS.z))}>
        <Box at={[0, 1.75, 0]} size={[2.5, 1.4, 0.08]} color="#6e1c19" />
        {[-1.05, 1.05].map((x) => <Box key={x} at={[x, 0.9, -0.05]} size={[0.08, 2.6, 0.08]} color="#3a3a3a" />)}
        <Sign map={m.arrows} at={[0, 1.75, 0.05]} w={2.42} h={1.32} />
      </group>
      {/* the stair tower on the side of the Institute of Management, with a small roof over the door */}
      <group {...at(SIOM_SIDE, side)}>
        <group position-x={SIOM_SIDE.at}>
          <Box at={[0, (roofOf(siom) - side) / 2, 0.9]} size={[3, roofOf(siom) - side + 3, 1.8]} color="#e4e5e6" />
          <mesh position={[0, 1.1, 1.82]}><planeGeometry args={[1.3, 2.2]} />{paint("#2a2826")}</mesh>
          <Box at={[0, 2.5, 2.4]} size={[2.6, 0.08, 1.3]} color="#4c5157" />
          <Sign map={m.siom} at={[0, 3.25, 1.83]} w={2.9} h={0.66} />
        </group>
      </group>
      {/* the sweet shop: a dark sign over two rolling shutters */}
      <group position={[shop.x, baseOf(dental), shop.z]} rotation-y={shop.r}>
        <group position-x={CHITALE.x}>
          <Box at={[0, 1.4, 0.55]} size={[CHITALE.w, 3.2, 1.1]} color="#4b4543" />
          {[-1.55, 1.55].map((x) => <mesh key={x} position={[x, curb + 1.3, 1.13]}><planeGeometry args={[2.8, 2.6]} /><meshStandardMaterial map={m.shutter} roughness={0.5} metalness={0.2} /></mesh>)}
          <Box at={[0, 3.35, 0.75]} size={[CHITALE.w + 0.2, 1.3, 1.4]} color="#3a2429" />
          <Sign map={m.sweets} at={[0, 3.35, 1.47]} w={4.8} h={1.2} />
          <Box at={[1.55, curb, 1.45]} size={[2.6, 0.3, 0.6]} color="#c9bfa6" />
        </group>
      </group>
      <group position={[wall.x, low + 2.05, wall.z]} rotation-y={wall.r + Math.PI}><Sign map={m.lion} at={[0, 0, 0]} w={6.4} h={3.2} /></group>
    </>
  );
}
