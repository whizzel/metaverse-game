import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Shape, Vector2 } from "three";
import { CARS, height } from "../../shared/campus/index.ts";
import { join, Many, type Part } from "./mesh.tsx";

/** Small hatchbacks, like most cars on the campus. The nose looks at +z. */
const side = (points: number[][], wide: number) =>
  new ExtrudeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), { depth: wide - 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0, -(wide - 0.12) / 2).rotateY(-Math.PI / 2);
const paint = join([
  [side([[-1.85, 0.32], [1.8, 0.32], [1.88, 0.62], [1.7, 0.82], [0.95, 0.95], [-1.72, 0.98], [-1.9, 0.7]], 1.62), 0, 0, 0],
  [side([[-1.28, 1.36], [0.24, 1.36], [0.1, 1.46], [-1.1, 1.48]], 1.42), 0, 0, 0],
  ...[-0.7, 0.7].map((x): Part => [new BoxGeometry(0.06, 0.5, 0.12).toNonIndexed(), x, 1.15, -0.42]),
]);
const glass = side([[-1.66, 0.96], [0.92, 0.94], [0.26, 1.36], [-1.26, 1.36]], 1.38);
const wheels = join([-1.18, 1.18].flatMap((z) => [-0.74, 0.74].map((x): Part => [new CylinderGeometry(0.3, 0.3, 0.2, 14), x, 0.3, z, 0, 0, Math.PI / 2])));
const lights = join([-0.58, 0.58].flatMap((x): Part[] => [[new BoxGeometry(0.34, 0.15, 0.06), x, 0.7, 1.86]]));
const tail = join([-0.66, 0.66].map((x): Part => [new BoxGeometry(0.2, 0.22, 0.06), x, 0.78, -1.9]));

export const at = CARS.map((c) => ({ x: c.x, z: c.z, r: c.r, y: height(c.x, c.z) + 0.06 }));
const painted = at.map((c, i) => ({ ...c, color: ["#e8e9e8", "#dfe1e2", "#aeb3b8", "#eceae4", "#7c1c22", "#3a4048", "#26405e"][CARS[i].look] }));
export function Cars() {
  return (
    <>
      <Many geometry={paint} at={painted}><meshStandardMaterial roughness={0.28} metalness={0.25} /></Many>
      <Many geometry={glass} at={at}><meshStandardMaterial color="#1a2124" roughness={0.1} metalness={0.4} /></Many>
      <Many geometry={wheels} at={at}><meshStandardMaterial color="#1b1b1c" roughness={0.8} /></Many>
      <Many geometry={lights} at={at} shadow={false}><meshStandardMaterial color="#f2f4f0" roughness={0.2} /></Many>
      <Many geometry={tail} at={at} shadow={false}><meshStandardMaterial color="#a3231c" roughness={0.3} /></Many>
    </>
  );
}
