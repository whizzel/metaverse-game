import { useMemo } from "react";
import { type CanvasTexture, Color, ConeGeometry, DoubleSide } from "three";
import { height, RED, RED_BENCHES, RED_STEPS } from "../shared/campus.ts";
import { seat } from "./avenue.tsx";
import { Pile } from "./campus.tsx";
import { join, Many, type Place } from "./furniture.tsx";
import { box } from "./hostel.tsx";
import { Box } from "./north.tsx";
import { plate } from "./paint.ts";
import { gravel } from "./parking.tsx";
import { Hedge } from "./plants.tsx";
import { treads } from "./rails.tsx";

/** The red steps with four benches between the shops and the bank, after two photos. */

const { x, z, width, tread, up, landing, bins, entry } = RED;
const { levels } = RED_STEPS;
const back = z + width / 2;
const [low, high] = [levels[up], levels.at(-1)!];
const second = x + (up + landing) * tread;
const end = x + levels.length * tread;

const lips = join(levels.flatMap((y, i) => i && y - levels[i - 1] < 0.02 ? [] : [box(x + i * tread - 0.015, x + i * tread + 0.03, y - 0.015, y + 0.022, z - width / 2, back)]));
const planters = join([[x + up * tread, second, low], [second, end, high]].map(([a, b, y]) => box(a, b, y - 2.4, y + 0.22, back, back + 0.75)));
const bushes: Place[] = Array.from({ length: 13 }, (_, i) => {
  const px = x + 1.9 + i;
  return { x: px, z: back + 0.38, y: (px < second ? low : high) + 0.12, r: i * 1.9, s: [1.15, 1.25 + (i % 3) * 0.22, 1] as [number, number, number], color: ["#9fae3c", "#b3bd45", "#7f9a3a"][i % 3] };
});
/** A bin that hangs in a frame under a pointed roof. */
const frame = join([box(-0.25, -0.2, 0, 1.15, -0.2, 0.2), box(0.2, 0.25, 0, 1.15, -0.2, 0.2), [new ConeGeometry(0.44, 0.34, 4, 1).rotateY(Math.PI / 4), 0, 1.32, 0]]);
const tub = join([box(-0.18, 0.18, 0.3, 0.95, -0.17, 0.17)]);

export function RedSteps({ stones }: { stones: CanvasTexture }) {
  const m = useMemo(() => {
    const pile = new Pile();
    treads(pile, RED_STEPS, () => new Color("#b9604c"), new Color("#a34c3c"), 1.6);
    return { tar: gravel([[156, -313.4], [184.2, -314], [184.2, -311.7], [170.2, -311.7], [170.2, -308.4], [167.5, -309], [156, -310.8]], "#8a8681", 0.14, 4), steps: pile.done(), entry: plate(512, 288, "#8c2430", "#fbf4ec", [["ENTRY", 130, 108], ["→", 120, 222]]) };
  }, []);
  const on = height(bins[0], back - 0.4);
  return (
    <>
      <mesh geometry={m.tar} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-9} /></mesh>
      <mesh geometry={m.steps} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.85} side={DoubleSide} /></mesh>
      <mesh geometry={lips} receiveShadow><meshStandardMaterial color="#d9a596" roughness={0.9} /></mesh>
      <mesh geometry={planters} castShadow receiveShadow><meshStandardMaterial color="#b9b1a3" roughness={0.95} /></mesh>
      <Hedge at={bushes} />
      <Many geometry={seat} at={RED_BENCHES.map((b) => ({ ...b, y: height(b.x, b.z) + 0.01 }))}><meshStandardMaterial color="#a9a398" roughness={0.95} /></Many>
      {bins.map((bx, i) => (
        <group key={bx} position={[bx, on, back - 0.4]}>
          <mesh geometry={frame} castShadow><meshStandardMaterial color="#1f9a6b" roughness={0.6} /></mesh>
          <mesh geometry={tub} castShadow><meshStandardMaterial color={i ? "#1f8f62" : "#2f86b8"} roughness={0.5} /></mesh>
        </group>
      ))}
      <group position={[entry.x, levels[0], entry.z]} rotation-y={-Math.PI / 2}>
        <Box at={[0, 0.4, -0.04]} size={[0.06, 3.6, 0.06]} color="#5b5f62" />
        <mesh position={[0, 2, 0]}><planeGeometry args={[0.95, 0.54]} /><meshStandardMaterial map={m.entry} roughness={0.7} side={DoubleSide} /></mesh>
      </group>
    </>
  );
}
