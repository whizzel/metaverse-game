import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { type DirectionalLight, type Group, MathUtils, type Mesh, type MeshBasicMaterial, Vector3 } from "three";
import { HALF, HEAR, SEATS } from "../shared/room.ts";
import { Counter, Extras, Grounding, Tables, Walls } from "./furniture.tsx";
import { changed, frame, game, type Guest, guests, keys, outfit, takenBy, useGame, walkTo } from "./game.ts";
import { floor, softShadow } from "./paint.ts";
import { PersonBody } from "./person.tsx";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const view = { pitch: 0.45, zoom: 1 };
const isInside = () => game.status === "inside" || game.status === "lost";

/** Drag to look around, wheel or pinch to come closer. */
function useLook() {
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const stop = new AbortController();
    const on = { signal: stop.signal };
    const down = new Map<number, { x: number; y: number }>();
    const spread = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    game.yaw = -0.35;
    el.addEventListener("pointerdown", (e) => { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); }, on);
    el.addEventListener("pointermove", (e) => {
      const p = down.get(e.pointerId);
      if (!p || !isInside()) return;
      const before = down.size === 2 ? spread() : 0;
      const [dx, dy] = [e.clientX - p.x, e.clientY - p.y];
      p.x = e.clientX;
      p.y = e.clientY;
      if (before) view.zoom = MathUtils.clamp((view.zoom * before) / spread(), 0.45, 1.7);
      else {
        game.yaw -= dx * 0.006;
        view.pitch = MathUtils.clamp(view.pitch + dy * 0.004, 0.16, 1.25);
      }
    }, on);
    for (const e of ["pointerup", "pointercancel"] as const) addEventListener(e, (ev) => down.delete(ev.pointerId), on);
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      view.zoom = MathUtils.clamp(view.zoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.7);
    }, { ...on, passive: false });

    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement;
    addEventListener("keydown", (e) => { if (!typing(e) && !e.metaKey && !e.ctrlKey && isInside()) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); } }, on);
    addEventListener("keyup", (e) => keys.delete(e.code), on);
    addEventListener("blur", () => keys.clear(), on);
    return () => stop.abort();
  }, [el]);
}

/** Before you enter, the camera stands at the door and looks down the room at you. After that it follows. */
function Camera() {
  useLook();
  const c = useRef({ on: new Vector3(-10, 1, 0.6), blend: 0, eye: new Vector3(), to: new Vector3() }).current;
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.1);
    frame(dt);
    const inside = isInside();
    const tall = size.width < size.height;
    c.blend = inside ? (calm.matches ? 1 : Math.min(1, c.blend + dt / 1.5)) : 0;
    const k = MathUtils.smootherstep(c.blend, 0, 1);
    const at = game.me?.at;
    if (inside && at) {
      const f = c.blend < 0.05 ? 1 : 1 - Math.exp(-7 * dt);
      // Near the ends it stops short of the wall, so you see the room and not the dark behind it.
      c.on.x += (MathUtils.clamp(at.x, -8.6, 8.6) - c.on.x) * f;
      c.on.z += (MathUtils.clamp(at.z, -2.6, 2.6) - c.on.z) * f;
      c.on.y = 0.95;
    }
    const far = (tall ? 11.5 : 8.6) * view.zoom;
    const flat = Math.cos(view.pitch) * far;
    c.eye.set(c.on.x + Math.sin(game.yaw) * flat, c.on.y + Math.sin(view.pitch) * far, c.on.z + Math.cos(game.yaw) * flat);
    // at the door
    camera.position.set(-11.6, 1.5, 0.2).lerp(c.eye, k);
    c.to.set(-6, tall ? 0.32 : 1.02, 0.2).lerp(c.on, k);
    camera.lookAt(c.to);
  }, -1); // before everything that looks at the camera. Above 0 would switch off drawing.
  return null;
}

function People() {
  useGame();
  if (isInside()) return [...guests.values()].map((g) => <PersonBody key={g.id} g={g} />);
  return <You />;
}

/** You, trying on clothes by the door. */
function You() {
  const tall = useThree((s) => s.size.width < s.size.height);
  const g = useMemo<Guest>(() => ({ id: "you", name: "", shirt: 0, look: 0, seat: -1, at: { x: -8.2, z: 0.2, r: -Math.PI / 2 }, trail: [], waved: performance.now() + 500, bubble: null }), []);
  const { shirt, look } = outfit;
  const dressed = useMemo(() => Object.assign(g, { shirt, look }), [g, shirt, look]);
  dressed.at.z = tall ? 0.2 : 0.95;
  dressed.at.r = -Math.PI / 2 - (tall ? 0 : 0.2);
  return <PersonBody key={look} g={dressed} tag={false} />;
}

/** Soft patches under feet, and how far your voice carries while you type. */
function Underfoot() {
  const map = useMemo(softShadow, []);
  const group = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  useFrame((_, dt) => {
    const list = [...guests.values()];
    group.current!.children.forEach((m, i) => {
      const g = list[i];
      m.visible = !!g && isInside();
      if (g) m.position.set(g.at.x, 0.008, g.at.z);
    });
    const me = game.me;
    const mat = ring.current!.material as MeshBasicMaterial;
    mat.opacity = MathUtils.damp(mat.opacity, me && game.typing && isInside() ? 0.55 : 0, 10, dt);
    ring.current!.visible = mat.opacity > 0.01;
    if (!me) return;
    ring.current!.position.set(me.at.x, 0.02, me.at.z);
    const near = list.filter((g) => g !== me && Math.hypot(g.at.x - me.at.x, g.at.z - me.at.z) <= HEAR).length;
    if (near !== game.near) {
      game.near = near;
      changed();
    }
  });
  return (
    <>
      <group ref={group}>
        {Array.from({ length: 24 }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} visible={false}><planeGeometry args={[0.95, 0.95]} /><meshBasicMaterial map={map} transparent depthWrite={false} /></mesh>)}
      </group>
      <mesh ref={ring} rotation-x={-Math.PI / 2}><ringGeometry args={[HEAR - 0.05, HEAR, 96]} /><meshBasicMaterial color="#e0a526" transparent opacity={0} depthWrite={false} /></mesh>
    </>
  );
}

function Floor() {
  const map = useMemo(floor, []);
  const mark = useRef<Mesh>(null);
  const seat = useRef<Mesh>(null);
  const tapped = useRef(-1e9);
  const [over, setOver] = useState(-1);
  const el = useThree((s) => s.gl.domElement);
  const canSit = over >= 0 && isInside() && !takenBy(over);
  useEffect(() => { el.style.cursor = canSit ? "pointer" : ""; }, [el, canSit]);
  useFrame(() => {
    const t = (performance.now() - tapped.current) / 550;
    const m = mark.current!;
    m.visible = t < 1;
    m.scale.setScalar(0.5 + 0.5 * (1 - (1 - t) ** 3));
    (m.material as MeshBasicMaterial).opacity = 0.8 * (1 - t);
  });
  return (
    <>
      <mesh
        rotation-x={-Math.PI / 2}
        receiveShadow
        onClick={(e) => {
          if (e.delta > 8 || !isInside()) return;
          walkTo({ x: e.point.x, z: e.point.z });
          mark.current!.position.set(e.point.x, 0.02, e.point.z);
          tapped.current = performance.now();
        }}
      >
        <planeGeometry args={[HALF.x * 2, HALF.z * 2]} />
        <meshStandardMaterial map={map} roughness={0.38} />
      </mesh>
      <mesh ref={mark} rotation-x={-Math.PI / 2} visible={false}><ringGeometry args={[0.2, 0.245, 40]} /><meshBasicMaterial color="#e0a526" transparent depthWrite={false} /></mesh>
      <mesh ref={seat} rotation-x={-Math.PI / 2} visible={canSit} position={canSit ? [SEATS[over].x, 0.5, SEATS[over].z] : undefined}><ringGeometry args={[0.15, 0.2, 40]} /><meshBasicMaterial color="#e0a526" /></mesh>
      <Tables onHover={setOver} onSeat={(i, e) => { if (e.delta <= 8 && isInside() && !takenBy(i)) walkTo(SEATS[i].out, i); }} />
    </>
  );
}

/** Morning sun through the tall windows. */
function Sun() {
  const ref = useRef<DirectionalLight>(null);
  return (
    <directionalLight ref={ref} position={[-7, 11.5, -17]} intensity={11} color="#ffd79a" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03} shadow-radius={2}>
      <orthographicCamera attach="shadow-camera" args={[-15, 15, 9, -9, 1, 40]} />
    </directionalLight>
  );
}

export function Scene() {
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 36, near: 0.1, far: 80, position: [-11.6, 1.5, 0.2] }}>
      <color attach="background" args={["#2a1210"]} />
      <hemisphereLight args={["#fff6e6", "#c4a08a", 1.75]} />
      <Sun />
      <Environment resolution={128} frames={1} environmentIntensity={0.45}>
        <color attach="background" args={["#7a6a5a"]} />
        {[-7.4, -3, 1.4, 5.8].map((x) => <Lightformer key={x} position={[x, 2, -5]} scale={[2, 2.6, 1]} intensity={7} color="#ffeccb" />)}
        <Lightformer position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[20, 8, 1]} intensity={0.9} color="#fff4e0" />
      </Environment>
      <Floor />
      <Grounding />
      <Walls />
      <Counter />
      <Extras />
      <People />
      <Underfoot />
      <Camera />
    </Canvas>
  );
}
