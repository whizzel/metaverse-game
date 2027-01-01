import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { CapsuleGeometry, DoubleSide, type Group, LatheGeometry, MathUtils, SphereGeometry, TorusGeometry, Vector2 } from "three";
import { SHIRTS } from "../../shared/protocol.ts";
import { game, type Guest, plan, stage } from "../game/game.ts";

const SKIN = ["#8d5a3a", "#d9a06f", "#6b4028", "#c68a5c", "#a9714a", "#e6b98f"];
const HAIR = ["#1c1310", "#2a1710", "#120d0c", "#8c8580", "#1a1111", "#5a3018"];
const LEGS = ["#39434f", "#4b3a30", "#5b6148", "#3a332f", "#6b2f35", "#2f3e5c"];

const HIP = 0.78;
const torso = new LatheGeometry([[0, -0.02], [0.13, -0.02], [0.165, 0.04], [0.16, 0.18], [0.185, 0.35], [0.15, 0.44], [0.06, 0.48], [0, 0.48]].map(([x, y]) => new Vector2(x, y)), 28);
const thigh = new CapsuleGeometry(0.08, 0.31, 6, 16).translate(0, -0.18, 0);
const shin = new CapsuleGeometry(0.074, 0.26, 6, 16).translate(0, -0.15, 0);
const shoe = new CapsuleGeometry(0.062, 0.1, 6, 12).rotateX(Math.PI / 2).translate(0, -0.35, 0.05);
const sleeve = new CapsuleGeometry(0.062, 0.12, 6, 12).translate(0, -0.08, 0);
const forearm = new CapsuleGeometry(0.044, 0.24, 6, 12).translate(0, -0.27, 0);
const head = new SphereGeometry(0.172, 28, 22);
const cap = new SphereGeometry(0.186, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
const bob = new SphereGeometry(0.2, 28, 18, Math.PI * 0.98, Math.PI * 1.04, 0, Math.PI * 0.74);
const ball = new SphereGeometry(1, 16, 12);
const smile = new TorusGeometry(0.05, 0.008, 6, 14, 2).rotateZ(Math.PI + 0.57);
const lens = new TorusGeometry(0.038, 0.006, 6, 20);
const CURLS = Array.from({ length: 16 }, (_, i) => {
  const y = 1 - (i / 15) * 1.05;
  const s = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.4) * s * 0.155, y * 0.155 + 0.03, Math.sin(i * 2.4) * s * 0.155 - 0.045] as const;
});

function Hair({ look }: { look: number }) {
  const paint = <meshStandardMaterial color={HAIR[look]} roughness={0.75} side={DoubleSide} />;
  if (look === 5) return CURLS.map((p, i) => <mesh key={i} castShadow geometry={ball} position={p} scale={0.075}>{paint}</mesh>);
  return (
    <>
      <mesh castShadow geometry={cap} rotation={[-0.42, 0, 0]}>{paint}</mesh>
      {look === 1 && <mesh castShadow geometry={ball} position={[0, 0.2, -0.09]} scale={0.082}>{paint}</mesh>}
      {look === 2 && <mesh castShadow geometry={bob} rotation={[-0.1, 0, 0]}>{paint}</mesh>}
      {look === 3 && (
        <>
          <mesh geometry={ball} position={[0, -0.045, 0.163]} scale={[0.062, 0.017, 0.02]}>{paint}</mesh>
          {[-1, 1].map((s) => <mesh key={s} geometry={lens} position={[s * 0.06, 0.018, 0.178]}><meshStandardMaterial color="#1a1412" /></mesh>)}
        </>
      )}
      {look === 4 && [0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} castShadow geometry={ball} position={[0, -0.06 - i * 0.075, -0.18 - Math.sin(i * 0.6) * 0.025]} scale={[0.05 - i * 0.003, 0.05, 0.045]}>{i === 5 ? <meshStandardMaterial color="#e0a526" /> : paint}</mesh>)}
    </>
  );
}

/** One guest. Position and pose are read from the game every frame, without going through React. */
export function PersonBody({ g, tag = true }: { g: Guest; tag?: boolean }) {
  const root = useRef<Group>(null);
  const hips = useRef<Group>(null);
  const chest = useRef<Group>(null);
  const limbs = useRef<Record<string, Group | null>>({});
  const s = useRef({ stride: 0, pace: 0, sit: g.seat >= 0 ? 1 : 0, fresh: true, run: 0 }).current;
  const limb = (n: string) => (el: Group | null) => { limbs.current[n] = el; };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.1);
    const p = root.current!.position;
    const follow = s.fresh || Math.hypot(g.at.x - p.x, g.at.z - p.z) > 4 ? 1 : 1 - Math.exp(-22 * dt);
    s.fresh = false;
    const [ox, oz] = [p.x, p.z];
    p.x += (g.at.x - p.x) * follow;
    p.z += (g.at.z - p.z) * follow;
    const y = plan().height(p.x, p.z) + (game.place === "campus" ? 0.08 : 0); // roads lie a little above the ground
    p.y += (y - p.y) * (follow === 1 ? 1 : 1 - Math.exp(-16 * dt)); // soft, or stairs shake you
    root.current!.rotation.y = g.at.r;

    const gone = Math.hypot(p.x - ox, p.z - oz);
    s.sit = MathUtils.damp(s.sit, g.seat >= 0 ? 1 : 0, 9, dt);
    s.pace = MathUtils.damp(s.pace, g.seat >= 0 ? 0 : Math.min(1, gone / dt / 2.4), 12, dt);
    s.run = MathUtils.damp(s.run, gone / dt > 4.6 ? 1 : 0, 6, dt);
    s.stride += gone * (4.4 - s.run * 2);

    const l = limbs.current;
    const up = 1 - s.sit;
    const swing = Math.sin(s.stride) * (0.62 + s.run * 0.35) * s.pace * up;
    const breath = Math.sin(clock.elapsedTime * 1.7 + g.look) * 0.5 + 0.5;
    hips.current!.position.y = HIP - s.sit * 0.24 + Math.abs(Math.cos(s.stride)) * (0.035 + s.run * 0.05) * s.pace;
    chest.current!.rotation.x = (0.07 + s.run * 0.16) * s.pace;
    chest.current!.rotation.y = -swing * 0.16;
    chest.current!.scale.y = 1 + breath * 0.012;
    l.legL!.rotation.x = -s.sit * 1.52 - swing;
    l.legR!.rotation.x = -s.sit * 1.52 + swing;
    l.kneeL!.rotation.x = s.sit * 1.52 + Math.max(0, -Math.cos(s.stride)) * 0.85 * s.pace * up;
    l.kneeR!.rotation.x = s.sit * 1.52 + Math.max(0, Math.cos(s.stride)) * 0.85 * s.pace * up;
    l.armL!.rotation.set(swing * 0.9 - s.sit * 0.75, 0, 0.1 + breath * 0.02);

    const hello = (performance.now() - g.waved) / 1700;
    const lift = hello < 1 ? Math.sin(Math.min(1, hello * 5, (1 - hello) * 5) * (Math.PI / 2)) : 0;
    l.armR!.rotation.set((-swing * 0.9 - s.sit * 0.75) * (1 - lift), 0, -0.1 - breath * 0.02 - lift * (2.55 + Math.sin(hello * 24) * 0.28));
  });

  const shirt = <meshStandardMaterial color={SHIRTS[g.shirt]} roughness={0.82} />;
  const skin = <meshStandardMaterial color={SKIN[g.look]} roughness={0.62} />;
  const cloth = <meshStandardMaterial color={LEGS[g.look]} roughness={0.9} />;
  return (
    <group ref={root}>
      <group ref={hips} position-y={HIP}>
        {(["L", "R"] as const).map((side) => (
          <group key={side} ref={limb(`leg${side}`)} position-x={side === "L" ? 0.082 : -0.082}>
            <mesh castShadow geometry={thigh}>{cloth}</mesh>
            <group ref={limb(`knee${side}`)} position-y={-0.37}>
              <mesh castShadow geometry={shin}>{cloth}</mesh>
              <mesh castShadow geometry={shoe}><meshStandardMaterial color="#20140f" roughness={0.45} /></mesh>
            </group>
          </group>
        ))}
        <group ref={chest}>
          <mesh castShadow geometry={torso} scale={[1, 1, 0.78]}>{shirt}</mesh>
          {(["L", "R"] as const).map((side) => (
            <group key={side} ref={limb(`arm${side}`)} position={[side === "L" ? 0.205 : -0.205, 0.38, 0]}>
              <mesh castShadow geometry={sleeve}>{shirt}</mesh>
              <mesh castShadow geometry={forearm}>{skin}</mesh>
              <mesh castShadow geometry={ball} position-y={-0.44} scale={0.056}>{skin}</mesh>
            </group>
          ))}
          <mesh position-y={0.5}><cylinderGeometry args={[0.055, 0.06, 0.1, 14]} />{skin}</mesh>
          <group position-y={0.68}>
            <mesh castShadow geometry={head} scale={[0.96, 1.06, 0.98]}>{skin}</mesh>
            <mesh geometry={ball} position={[0, -0.012, 0.172]} scale={[0.02, 0.024, 0.022]}>{skin}</mesh>
            {[-1, 1].map((e) => (
              <group key={e}>
                <mesh geometry={ball} position={[e * 0.06, 0.022, 0.158]} scale={[0.016, 0.021, 0.012]}><meshStandardMaterial color="#150e0c" roughness={0.25} /></mesh>
                <mesh geometry={ball} position={[e * 0.166, 0, 0]} scale={[0.022, 0.038, 0.028]}>{skin}</mesh>
              </group>
            ))}
            <mesh geometry={smile} position={[0, -0.05, 0.148]}><meshStandardMaterial color="#5a2219" /></mesh>
            <Hair look={g.look} />
          </group>
        </group>
        {tag && (
          <Html portal={stage} center position={[0, 1.08, 0]} zIndexRange={[20, 0]} className="tag" pointerEvents="none">
            {g.bubble && <p className="bubble">{g.bubble.text}</p>}
            <span className={g === game.me ? "name me" : "name"}>{g.name}</span>
          </Html>
        )}
      </group>
    </group>
  );
}
