import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BackSide, Color, ConeGeometry, CylinderGeometry, type DirectionalLight, DoubleSide, ShaderMaterial } from "three";
import { CRICKET, height } from "../../shared/campus/index.ts";
import type { Spot } from "../../shared/plan.ts";
import { Cars } from "../parts/cars.tsx";
import { Bank } from "../parts/fronts.tsx";
import { join, Many, type Part, Pile, world } from "../parts/mesh.tsx";
import { concrete, facade, gravel, grit } from "../parts/paint.ts";
import { Plants } from "../parts/plants.tsx";
import { Architecture } from "../places/architecture.tsx";
import { Avenue } from "../places/avenue.tsx";
import { Hostel } from "../places/boys-hostel.tsx";
import { North } from "../places/dental.tsx";
import { Girls } from "../places/girls-hostels.tsx";
import { Around } from "../places/management-road.tsx";
import { South } from "../places/management.tsx";
import { Parking } from "../places/parking.tsx";
import { Plaza } from "../places/plaza.tsx";
import { Racing } from "../places/racing.tsx";
import { RedSteps } from "../places/red-steps.tsx";
import { Corner, Hall, Lodge, Shops } from "../places/shops.tsx";
import { Bend } from "../places/temple-road.tsx";
import { Tower } from "../places/tower.tsx";
import { blocks, tank, tanks } from "./buildings.tsx";
import { Boards, MainGate } from "./entrances.tsx";
import { D, hills, lawns, stairs, strips, W } from "./ground.tsx";
import { Signs } from "./signs.tsx";

/** The whole campus put together. Each spot has its own file in `places/`. */

export const HAZE = "#cfdfe2";

const sky = new ShaderMaterial({
  side: BackSide,
  depthWrite: false,
  uniforms: { top: { value: new Color("#6fa8cf") }, low: { value: new Color(HAZE) } },
  vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec3 p; uniform vec3 top; uniform vec3 low; void main(){ gl_FragColor = vec4(mix(low, top, smoothstep(0., .55, normalize(p).y)), 1.);\n#include <colorspace_fragment>\n}",
});

export function Campus({ onWalk }: { onWalk: (e: ThreeEvent<MouseEvent>) => void }) {
  const made = useMemo(() => ({ ground: hills(), dust: strips(1.3, 0.03, () => "#b89a72"), tar: world(strips(0, 0.12, (path) => (path ? "#c4a982" : "#8a8681"))), lawn: lawns(), stairs: stairs(), ...blocks() }), []);
  const bay = useMemo(facade, []);
  const speck = useMemo(() => {
    const t = grit();
    t.repeat.set(W / 7, D / 7);
    return t;
  }, []);
  const [skin, stones] = useMemo(() => [concrete(), gravel()], []);
  const dome = useRef<import("three").Mesh>(null);
  useFrame(({ camera }) => { dome.current!.position.copy(camera.position); });
  return (
    <>
      <mesh ref={dome} material={sky} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[700, 32, 16]} /></mesh>
      <group onClick={onWalk}>
        <mesh geometry={made.ground} receiveShadow><meshStandardMaterial vertexColors map={speck} roughness={1} /></mesh>
        <mesh geometry={made.stairs} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
        <mesh geometry={made.walls} castShadow receiveShadow><meshStandardMaterial vertexColors map={bay} roughness={0.85} /></mesh>
      </group>
      <mesh geometry={made.lawn} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-2} /></mesh>
      <mesh geometry={made.dust} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-4} /></mesh>
      <mesh geometry={made.tar} receiveShadow><meshStandardMaterial vertexColors map={stones} roughness={0.95} polygonOffset polygonOffsetUnits={-8} /></mesh>
      <mesh geometry={made.plain} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.9} side={DoubleSide} /></mesh>
      <mesh geometry={made.photo} castShadow receiveShadow><meshStandardMaterial vertexColors map={skin} roughness={0.9} side={DoubleSide} /></mesh>
      <Many geometry={tank} at={tanks}><meshStandardMaterial color="#23262a" roughness={0.5} /></Many>
      <Plants />
      <Avenue stones={stones} skin={skin} />
      <Parking stones={stones} skin={skin} />
      <Bank />
      <Shops />
      <Lodge />
      <Hall />
      <Corner />
      <Plaza />
      <North stones={stones} />
      <Bend stones={stones} />
      <South stones={stones} bay={bay} />
      <Cars />
      <Hostel bay={bay} />
      <Girls stones={stones} />
      <Racing />
      <Architecture skin={skin} />
      <Tower stones={stones} />
      <Around />
      <RedSteps stones={stones} />
      <Wicket />
      <MainGate />
      <Boards stones={stones} skin={skin} />
      <Signs />
    </>
  );
}

const stumps = join([-0.11, 0, 0.11].map((x): Part => [new CylinderGeometry(0.02, 0.02, 0.72, 8), x, 0.36, 0]));
const cone = new ConeGeometry(0.16, 0.4, 14);
function Wicket() {
  const { x, z } = CRICKET.mid;
  const strip = useMemo(() => {
    const pile = new Pile();
    const on = (px: number, pz: number) => [px, height(px, pz) + 0.09, pz];
    for (let i = 0; i < 11; i++) pile.quad(on(x - 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2 + 2), on(x + 1.5, z - 11 + i * 2), on(x - 1.5, z - 11 + i * 2), new Color("#c9b083"));
    return pile.done();
  }, [x, z]);
  const rope = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const [px, pz] = [x + Math.sin((i * Math.PI) / 20) * 64, z + Math.cos((i * Math.PI) / 20) * 64];
    return { x: px, z: pz, y: height(px, pz) + 0.2 };
  }), [x, z]);
  return (
    <>
      <mesh geometry={strip} receiveShadow><meshStandardMaterial vertexColors roughness={1} polygonOffset polygonOffsetUnits={-6} /></mesh>
      <Many geometry={stumps} at={[-10, 10].map((d) => ({ x, z: z + d, y: height(x, z + d) }))}><meshStandardMaterial color="#e9c98d" /></Many>
      <Many geometry={cone} at={rope}><meshStandardMaterial color="#e2562f" /></Many>
    </>
  );
}

/** The sun, with shadows that follow you around. */
export function Daylight({ around }: { around: () => Spot }) {
  const sun = useRef<DirectionalLight>(null);
  useFrame(() => {
    const l = sun.current!;
    const { x, z } = around();
    // whole steps, or the edges of shadows shimmer while you walk
    const [sx, sz] = [Math.round(x / 4) * 4, Math.round(z / 4) * 4];
    const y = height(sx, sz);
    l.target.position.set(sx, y, sz);
    l.position.set(sx - 70, y + 95, sz + 60);
    l.target.updateMatrixWorld();
  });
  return (
    <>
      <hemisphereLight args={["#dcecf5", "#a08a62", 1.7]} />
      <directionalLight ref={sun} intensity={3.4} color="#ffe8c2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.12}>
        <orthographicCamera attach="shadow-camera" args={[-75, 75, 75, -75, 1, 300]} />
      </directionalLight>
    </>
  );
}
