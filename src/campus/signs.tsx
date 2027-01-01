import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { BUILDINGS, edgeNear, GATE, height, roofOf } from "../../shared/campus/index.ts";
import { game, plan, stage } from "../game/game.ts";
import { type Place as Named, sees } from "../game/sight.ts";

/** Names over the places people know, but only while you can really see the place. */
export function Signs() {
  const named = useMemo(() => plan().landmarks.map((l): Named & { name: string } => {
    const b = BUILDINGS.find((x) => x.mid === l.at);
    // on the wall that faces the road, about where a real board would hang
    const at = b ? edgeNear(b, l) : l.at;
    return { name: l.name, b, x: at.x, z: at.z, y: b?.block ? roofOf(b) + 1.6 : height(at.x, at.z) + (l.at === GATE ? 7.6 : 5.6) };
  }), []);
  return named.map((p, i) => <Sign key={p.name} place={p} turn={i} />);
}
const NEAR = 110;
function Sign({ place, turn }: { place: Named & { name: string }; turn: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const frames = useRef(turn);
  useFrame(({ camera }) => {
    if (frames.current++ % 16 || !el.current) return; // a few times a second is enough, and never all signs at once
    const me = game.me;
    const on = !!me && Math.hypot(place.x - me.at.x, place.z - me.at.z) < NEAR && sees(camera.position, place);
    el.current.style.opacity = on ? "1" : "0";
  });
  return <Html portal={stage} center position={[place.x, place.y, place.z]} zIndexRange={[10, 0]} pointerEvents="none"><span ref={el} className="sign" style={{ opacity: 0 }}>{place.name}</span></Html>;
}
