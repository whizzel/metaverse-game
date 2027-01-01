import { BoxGeometry, CylinderGeometry, SphereGeometry } from "three";
import { join, type Part } from "./mesh.tsx";

/** Small things that stand in several places. */

/** A box with a colour. */
export const Box = ({ at, size, color, rough = 0.9, r = 0 }: { at: [number, number, number]; size: [number, number, number]; color: string; rough?: number; r?: number }) => (
  <mesh position={at} rotation-x={r} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={rough} /></mesh>
);

/** A plant in its pot. */
export const pot = join([[new CylinderGeometry(0.21, 0.14, 0.32, 12), 0, 0.16, 0]]);
export const plant = join(Array.from({ length: 10 }, (_, i): Part => [new SphereGeometry(0.16, 5, 4), Math.sin(i * 2.4) * 0.2, 0.46 + (i % 4) * 0.12, Math.cos(i * 2.4) * 0.2]));

/** A stone bench. */
export const seat = join([
  [new BoxGeometry(1.6, 0.07, 0.44), 0, 0.45, 0.04], [new BoxGeometry(1.6, 0.46, 0.06), 0, 0.76, -0.24, -0.22],
  ...[-0.55, 0.55].flatMap((x): Part[] => [[new BoxGeometry(0.1, 0.45, 0.4), x, 0.21, 0], [new BoxGeometry(0.1, 0.5, 0.09), x, 0.66, -0.26, -0.22]]),
]);
