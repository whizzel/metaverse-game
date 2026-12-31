import { useMemo } from "react";
import { BoxGeometry, type CanvasTexture, Color } from "three";
import { alongAvenue, AVENUE, BENCHES, height, PLANTERS, PLAZA, toWall } from "../shared/campus.ts";
import { dice } from "../shared/plan.ts";
import { Pile, world } from "./campus.tsx";
import { join, Many, type Part } from "./furniture.tsx";
import { wall } from "./parking.tsx";

/** The road in front of C1, C2, C3 and Pharmacy: what lies between the tar and the walls, benches and the low walls between the blocks. */

const HALF = AVENUE.w / 2;
const PIECE = 1.5;

/** Red paving and benches in front of C1 and C2, tar up to a narrow footpath in front of C3 and Pharmacy. */
function paving() {
  const pile = new Pile();
  const roll = dice(83);
  const [red, grey, tar, path] = ["#b0614a", "#a59b8d", "#8a8681", "#bdb8ad"].map((c) => new Color(c));
  for (const c of alongAvenue(HALF, PIECE)) {
    const [s, o] = [Math.sin(c.r), Math.cos(c.r)];
    const at = (d: number, out: number, up: number) => {
      const [x, z] = [c.x + s * d + o * out, c.z + o * d - s * out];
      return [x, height(x, z) + up, z];
    };
    const e = PIECE / 2 + 0.12;
    const road = height(c.x, c.z);
    const strip = (from: number, to: number, tint: Color, up = 0.08) => {
      const n = Math.max(1, Math.round((to - from) / 0.9));
      const w = (to - from) / n;
      for (let i = 0; i < n; i++) {
        // it ends where the hill begins
        if (Math.abs(at(0, from + (i + 1) * w, 0)[1] - road) > 0.3) return;
        const [x, , z] = at(0, from + (i + 0.5) * w, 0);
        if (z < -311) return; // the road to the shops
        if (z > -193 && z < -154 && from + i * w > 0.3) return; // the yard at C3 and the garden have their own floor
        if (x > 160.6 && Math.abs(z - PLAZA.z) < 3.4) continue; // the coloured steps start right at the road
        pile.quad(at(-e, from + i * w, up), at(e, from + i * w, up), at(e, from + (i + 1) * w, up), at(-e, from + (i + 1) * w, up), tint.clone().multiplyScalar(0.94 + roll() * 0.12));
      }
    };
    const hit = toWall(c);
    const north = c.z < -186;
    if (north) strip(-0.1, 2.8, red);
    if (!hit || c.z < -290) {
      if (!north) strip(-0.1, 3, path);
      else if (c.z < -290 && c.z > -298) strip(2.8, 5, red);
      continue;
    }
    if (north) strip(2.8, Math.max(3, hit.d + 0.2), grey);
    else {
      const edge = Math.max(0.6, hit.d - 1.4);
      strip(-0.1, edge, tar);
      strip(edge, hit.d + 0.2, path, 0.14);
      pile.quad(at(-e, edge, 0), at(e, edge, 0), at(e, edge, 0.14), at(-e, edge, 0.14), path);
    }
  }
  return world(pile.done());
}

/** Mended places in the tar, and the lids of the drains. */
function patches() {
  const pile = new Pile();
  const roll = dice(47);
  for (const c of alongAvenue(0, 9)) {
    const lid = roll() < 0.2;
    const [long, wide, turn, off] = lid ? [1, 0.8, 0, 1] : [1.2 + roll() * 3.4, 0.7 + roll() * 1.4, (roll() - 0.5) * 0.25, (roll() - 0.5) * 2.2];
    const [s, o] = [Math.sin(c.r + turn), Math.cos(c.r + turn)];
    const tint = lid ? new Color("#b9b4a8") : new Color(roll() < 0.6 ? "#6f6c69" : "#9b968f");
    // corners that are not quite square
    const [a, b, d, e] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
      const [u, v] = [(i * long) / 2 + (lid ? 0 : (roll() - 0.5) * 0.5), off + (j * wide) / 2 + (lid ? 0 : (roll() - 0.5) * 0.3)];
      const [x, z] = [c.x + s * u + o * v, c.z + o * u - s * v];
      return [x, height(x, z) + 0.14, z];
    });
    pile.quad(a, b, d, e, tint);
  }
  return world(pile.done());
}

export const seat = join([
  [new BoxGeometry(1.6, 0.07, 0.44), 0, 0.45, 0.04], [new BoxGeometry(1.6, 0.46, 0.06), 0, 0.76, -0.24, -0.22],
  ...[-0.55, 0.55].flatMap((x): Part[] => [[new BoxGeometry(0.1, 0.45, 0.4), x, 0.21, 0], [new BoxGeometry(0.1, 0.5, 0.09), x, 0.66, -0.26, -0.22]]),
]);
const benches = BENCHES.map((b) => ({ ...b, y: height(b.x, b.z) + 0.05 }));

export function Avenue({ stones, skin }: { stones: CanvasTexture; skin: CanvasTexture }) {
  const made = useMemo(() => ({ paving: paving(), patches: patches(), low: wall(PLANTERS, 0.18, 0.55, 0.05, new Color("#dcd9cc"), new Color("#8f8b84")) }), []);
  return (
    <>
      <mesh geometry={made.paving} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <mesh geometry={made.patches} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-12} /></mesh>
      <mesh geometry={made.low} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.95} side={2} /></mesh>
      <Many geometry={seat} at={benches}><meshStandardMaterial color="#b3ada2" roughness={0.9} /></Many>
    </>
  );
}
