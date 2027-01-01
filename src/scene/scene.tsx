import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { type DirectionalLight, type Group, MathUtils, type Mesh, type MeshBasicMaterial, type PerspectiveCamera, Vector3 } from "three";
import { HALF, SEATS } from "../../shared/cafe.ts";
import { height, roofOf, wallNear } from "../../shared/campus/index.ts";
import { HEAR } from "../../shared/plan.ts";
import { Campus, Daylight, HAZE } from "../campus/campus.tsx";
import { frame, game, type Guest, keys, outfit, plan, takenBy, useGame, walkTo } from "../game/game.ts";
import { floor, softShadow } from "../parts/paint.ts";
import { Cafe, Tables } from "./cafe.tsx";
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
      if (before) view.zoom = MathUtils.clamp((view.zoom * before) / spread(), 0.45, game.place === "cafe" ? 1.7 : 4);
      else {
        game.yaw -= dx * 0.006;
        view.pitch = MathUtils.clamp(view.pitch + dy * 0.004, 0.16, 1.25);
      }
    }, on);
    for (const e of ["pointerup", "pointercancel"] as const) addEventListener(e, (ev) => down.delete(ev.pointerId), on);
    el.addEventListener("wheel", (e) => {
      e.preventDefault();
      view.zoom = MathUtils.clamp(view.zoom * Math.exp(e.deltaY * 0.0012), 0.45, game.place === "cafe" ? 1.7 : 4);
    }, { ...on, passive: false });

    const typing = (e: KeyboardEvent) => e.target instanceof HTMLInputElement;
    addEventListener("keydown", (e) => { if (!typing(e) && !e.metaKey && !e.ctrlKey && isInside()) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); } }, on);
    addEventListener("keyup", (e) => keys.delete(e.code), on);
    addEventListener("blur", () => keys.clear(), on);
    return () => stop.abort();
  }, [el]);
}

/** Where you try on clothes: on the road in front of the college, or at the café door. */
const fitting = () => {
  if (game.place === "cafe") return { you: { x: -8.2, z: 0.2, r: -Math.PI / 2 }, eye: new Vector3(-11.6, 1.5, 0.2), to: new Vector3(-6, 1.02, 0.2) };
  const { x, z, r } = plan().start;
  const [dx, dz, y] = [Math.sin(r), Math.cos(r), height(x, z)];
  return { you: { x, z, r: r + Math.PI }, eye: new Vector3(x + dx * -3.6, y + 1.35, z + dz * -3.6), to: new Vector3(x + dx * 4, y + 1.6, z + dz * 4) };
};

/** On the campus, comes closer when a building or a hill is in between. */
function unblock(on: Vector3, eye: Vector3) {
  const gap = wallNear(on.x, on.z, 1.4) ? 0.1 : 1.4; // window boxes stick out this far
  for (let i = 1; i <= 24; i++) {
    const t = i / 24;
    const [x, y, z] = [on.x + (eye.x - on.x) * t, on.y + (eye.y - on.y) * t, on.z + (eye.z - on.z) * t];
    const b = wallNear(x, z, gap);
    if ((b && y < roofOf(b) + 1.4) || y < height(x, z) + 0.3) return Math.max(0.12, (i - 1.5) / 24);
  }
  return 1;
}

/** Before you enter, the camera looks at you. After that it follows. */
function Camera() {
  useLook();
  const c = useRef({ on: new Vector3(), blend: 0, eye: new Vector3(), to: new Vector3(), reach: 1, up: 0, place: game.place, fit: fitting() }).current;
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.1);
    frame(dt);
    const inside = isInside();
    const tall = size.width < size.height;
    const cafe = game.place === "cafe";
    if (c.place !== game.place) {
      Object.assign(c, { place: game.place, fit: fitting(), blend: 0 });
      game.yaw = cafe ? -0.35 : plan().start.r + Math.PI;
      view.zoom = 1;
    }
    const at = game.me?.at;
    const fresh = c.blend === 0;
    // a short way it glides, back to a far spot it jumps
    const jump = calm.matches || (fresh && !!at && Math.hypot(at.x - c.fit.you.x, at.z - c.fit.you.z) > 12);
    c.blend = inside ? (jump ? 1 : Math.min(1, c.blend + dt / 1.5)) : 0;
    const k = MathUtils.smootherstep(c.blend, 0, 1);
    if (inside && at) {
      // In the café it stops short of the walls, so you see the room and not the dark behind it.
      const x = cafe ? MathUtils.clamp(at.x, -8.6, 8.6) : at.x;
      const z = cafe ? MathUtils.clamp(at.z, -2.6, 2.6) : at.z;
      const y = plan().height(at.x, at.z) + (cafe ? 0.95 : 1.25);
      if (fresh && !cafe) game.yaw = at.r + Math.PI;
      const f = fresh || Math.hypot(x - c.on.x, z - c.on.z) > 25 ? 1 : 1 - Math.exp(-(cafe ? 7 : 11) * dt);
      c.on.x += (x - c.on.x) * f;
      c.on.y += (y - c.on.y) * f;
      c.on.z += (z - c.on.z) * f;
    }
    const far = (tall ? 11.5 : 8.6) * view.zoom;
    const orbit = (pitch: number) => {
      const flat = Math.cos(pitch) * far;
      return c.eye.set(c.on.x + Math.sin(game.yaw) * flat, c.on.y + Math.sin(pitch) * far, c.on.z + Math.cos(game.yaw) * flat);
    };
    const pitch = cafe ? view.pitch : view.pitch - 0.27;
    if (cafe || !inside) orbit(pitch);
    else {
      // With a wall right behind you the camera goes up first, and only then closer.
      let up = 0;
      while (pitch + up < 1.25 && unblock(c.on, orbit(pitch + up)) < 0.6) up += 0.12;
      c.up = MathUtils.damp(c.up, up, 4, dt);
      const free = unblock(c.on, orbit(Math.min(1.3, pitch + c.up)));
      c.reach = free < c.reach ? free : MathUtils.damp(c.reach, free, 3, dt);
      c.eye.lerpVectors(c.on, c.eye, c.reach);
    }
    camera.position.copy(c.fit.eye).lerp(c.eye, k);
    c.to.copy(c.fit.to);
    if (tall) c.to.y -= cafe ? 0.7 : 1.9; // on a phone the sign covers the lower half
    if (!cafe) c.on.y += far * 0.12; // a little sky
    camera.lookAt(c.to.lerp(c.on, k));
    if (!cafe) c.on.y -= far * 0.12;
    // The sign covers the left of a wide screen before you enter, so you stand to the right of it.
    const cam = camera as PerspectiveCamera;
    if (!tall && k < 1) cam.setViewOffset(size.width, size.height, -size.width * 0.17 * (1 - k), 0, size.width, size.height);
    else if (cam.view?.enabled) cam.clearViewOffset();
  }, -1); // before everything that looks at the camera. Above 0 would switch off drawing.
  return null;
}

function People() {
  useGame();
  if (isInside()) return game.close.map((g) => <PersonBody key={g.id} g={g} />);
  return <You key={game.place} />;
}

/** You, trying on clothes by the door. */
function You() {
  const g = useMemo<Guest>(() => ({ id: "you", name: "", shirt: 0, look: 0, seat: -1, at: fitting().you, trail: [], waved: performance.now() + 500, bubble: null }), []);
  const { shirt, look } = outfit;
  const dressed = useMemo(() => ({ ...g, shirt, look }), [g, shirt, look]);
  return <PersonBody key={look} g={dressed} tag={false} />;
}

/** Soft patches under feet, and how far your voice carries while you type. */
function Underfoot() {
  const map = useMemo(softShadow, []);
  const group = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  useFrame((_, dt) => {
    group.current!.children.forEach((m, i) => {
      const g = game.close[i];
      m.visible = !!g && isInside();
      if (g) m.position.set(g.at.x, plan().height(g.at.x, g.at.z) + (game.place === "campus" ? 0.1 : 0.01), g.at.z);
    });
    const me = game.me;
    const mat = ring.current!.material as MeshBasicMaterial;
    mat.opacity = MathUtils.damp(mat.opacity, me && game.typing && isInside() ? 0.55 : 0, 10, dt);
    ring.current!.visible = mat.opacity > 0.01;
    if (!me) return;
    ring.current!.position.set(me.at.x, plan().height(me.at.x, me.at.z) + 0.1, me.at.z);
  });
  return (
    <>
      <group ref={group}>
        {Array.from({ length: 30 }, (_, i) => <mesh key={i} rotation-x={-Math.PI / 2} visible={false}><planeGeometry args={[0.95, 0.95]} /><meshBasicMaterial map={map} transparent depthWrite={false} polygonOffset polygonOffsetUnits={-10} /></mesh>)}
      </group>
      <mesh ref={ring} rotation-x={-Math.PI / 2}><ringGeometry args={[HEAR - 0.05, HEAR, 96]} /><meshBasicMaterial color="#e0a526" transparent opacity={0} depthWrite={false} depthTest={false} /></mesh>
    </>
  );
}

const tapped = { at: -1e9, x: 0, y: 0, z: 0 };
function walkHere(e: ThreeEvent<MouseEvent>) {
  if (e.delta > 8 || !isInside()) return;
  e.stopPropagation();
  walkTo({ x: e.point.x, z: e.point.z });
  const end = game.path.at(-1);
  if (end) Object.assign(tapped, { at: performance.now(), x: end.x, y: plan().height(end.x, end.z) + (game.place === "campus" ? 0.12 : 0.02), z: end.z });
}

/** A ring where you clicked. */
function Tapped() {
  const mark = useRef<Mesh>(null);
  useFrame(() => {
    const t = (performance.now() - tapped.at) / 550;
    const m = mark.current!;
    m.visible = t < 1;
    m.position.set(tapped.x, tapped.y, tapped.z);
    m.scale.setScalar(0.5 + 0.5 * (1 - (1 - t) ** 3));
    (m.material as MeshBasicMaterial).opacity = 0.8 * (1 - t);
  });
  return <mesh ref={mark} rotation-x={-Math.PI / 2} visible={false}><ringGeometry args={[0.2, 0.245, 40]} /><meshBasicMaterial color="#e0a526" transparent depthWrite={false} polygonOffset polygonOffsetUnits={-12} /></mesh>;
}

function Floor() {
  const map = useMemo(floor, []);
  const [over, setOver] = useState(-1);
  const el = useThree((s) => s.gl.domElement);
  const canSit = over >= 0 && isInside() && !takenBy(over);
  useEffect(() => {
    el.style.cursor = canSit ? "pointer" : "";
    return () => { el.style.cursor = ""; };
  }, [el, canSit]);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow onClick={walkHere}>
        <planeGeometry args={[HALF.x * 2, HALF.z * 2]} />
        <meshStandardMaterial map={map} roughness={0.38} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} visible={canSit} position={canSit ? [SEATS[over].x, 0.5, SEATS[over].z] : undefined}><ringGeometry args={[0.15, 0.2, 40]} /><meshBasicMaterial color="#e0a526" /></mesh>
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

function Indoors() {
  return (
    <>
      <color attach="background" args={["#2a1210"]} />
      <hemisphereLight args={["#fff6e6", "#c4a08a", 1.75]} />
      <Sun />
      <Environment resolution={128} frames={1} environmentIntensity={0.45}>
        <color attach="background" args={["#7a6a5a"]} />
        {[-7.4, -3, 1.4, 5.8].map((x) => <Lightformer key={x} position={[x, 2, -5]} scale={[2, 2.6, 1]} intensity={7} color="#ffeccb" />)}
        <Lightformer position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[20, 8, 1]} intensity={0.9} color="#fff4e0" />
      </Environment>
      <Floor />
      <Cafe />
    </>
  );
}

function Outdoors() {
  return (
    <>
      <fog attach="fog" args={[HAZE, 90, 620]} />
      <Daylight around={() => game.me?.at ?? plan().start} />
      <Campus onWalk={walkHere} />
    </>
  );
}

export function Scene() {
  useGame();
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} camera={{ fov: 38, near: 0.25, far: 900 }}>
      {game.place === "cafe" ? <Indoors /> : <Outdoors />}
      <People />
      <Underfoot />
      <Tapped />
      <Camera />
    </Canvas>
  );
}
