import { useEffect, useRef } from "react";
import { BORDER, BUILDINGS, CREDIT, FIELDS, PARKING, ROADS } from "../../shared/campus/index.ts";
import { SHIRTS } from "../../shared/protocol.ts";
import { game, guests, jump, plan } from "../game/game.ts";

const VIEW = { x: -290, z: -610, w: 680, h: 1100 };
const line = (p: number[][]) => p.map((q) => q.join()).join(" ");
const land = (
  <>
    <polygon points={line(BORDER)} fill="#c9d2a0" />
    {FIELDS.map((f) => <polygon key={f.id} points={line(f.p)} fill="#93b56b" />)}
    <polygon points={line(PARKING)} fill="#a9a6a0" />
    {ROADS.map((r, i) => <polyline key={i} points={line(r.p)} fill="none" stroke="#fffaf0" strokeWidth={r.w + 2} strokeLinejoin="round" strokeLinecap="round" />)}
    {BUILDINGS.map((b) => <polygon key={b.id} points={line(b.p)} fill={b.college ? "#a4472f" : "#c3a98b"} />)}
  </>
);

/** The campus from above. Pick a place to go there. */
export function CampusMap({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dots = useRef<SVGGElement>(null);
  const seated = (game.me?.seat ?? -1) >= 0;
  useEffect(() => {
    dialog.current!.showModal();
    // People move without React, so their dots do too.
    const draw = () => {
      dots.current!.replaceChildren(
        ...[...guests.values()].sort((a) => (a === game.me ? 1 : -1)).map((g) => {
          const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
          const me = g === game.me;
          for (const [k, v] of Object.entries({ cx: g.at.x, cy: g.at.z, r: me ? 13 : 9, fill: SHIRTS[g.shirt], stroke: me ? "#2a1a14" : "#fff", "stroke-width": me ? 5 : 3 })) c.setAttribute(k, String(v));
          return c;
        }),
      );
    };
    draw();
    const t = setInterval(draw, 500);
    return () => clearInterval(t);
  }, []);
  return (
    <dialog ref={dialog} className="map" onClose={onClose} onClick={(e) => e.target === e.currentTarget && dialog.current!.close()} aria-labelledby="map-title">
      <div className="sheet">
        <svg viewBox={`${VIEW.x} ${VIEW.z} ${VIEW.w} ${VIEW.h}`} role="img" aria-label="Map of the campus with everyone on it">
          {land}
          <g ref={dots} />
          {plan().landmarks.map((l, i) => (
            <g key={l.name}>
              <circle cx={l.at.x} cy={l.at.z} r="17" fill="#e0a526" stroke="#2a1a14" strokeWidth="3" />
              <text x={l.at.x} y={l.at.z + 8} textAnchor="middle" fontSize="23" fontWeight="750" fill="#2a1a14">{i + 1}</text>
            </g>
          ))}
        </svg>
        <div className="places">
          <h2 id="map-title">Where to?</h2>
          <ol>
            {plan().landmarks.map((l, i) => (
              <li key={l.name}><button type="button" disabled={seated} onClick={() => { jump(i); dialog.current!.close(); }}><b>{i + 1}</b>{l.name}</button></li>
            ))}
          </ol>
          <p>You are the dot with the dark ring.</p>
          <button type="button" className="go" onClick={() => dialog.current!.close()}>Close map</button>
          <small>{CREDIT}</small>
        </div>
      </div>
    </dialog>
  );
}
