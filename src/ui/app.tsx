import { type FormEvent, useEffect, useRef, useState } from "react";
import { LOOKS, NAME_MAX, SHIRTS, TEXT_MAX } from "../../shared/protocol.ts";
import { changed, enter, game, goTo, guests, leave, outfit, room, say, stage, stand, useGame, wave } from "../game/game.ts";
import { Scene } from "../scene/scene.tsx";
import { CampusMap } from "./map.tsx";

// You said who you are last time, so a reload walks straight back in.
if (outfit.name) enter();

export function App() {
  useGame();
  const [ready, setReady] = useState(false);
  // Signs in the room are painted on canvases, which need the fonts first.
  useEffect(() => {
    Promise.allSettled([document.fonts.load('40px "Rozha One"'), document.fonts.load('600 40px "Hanken Grotesk Variable"')]).then(() => setReady(true));
  }, []);
  return (
    <>
      <div className="stage" ref={stage}>{ready && <Scene />}</div>
      {game.status === "outside" || game.status === "full" ? <Door /> : game.status === "entering" ? <p className="note" role="status">On the way…</p> : <Inside key={game.place} />}
    </>
  );
}

const SHIRT_NAMES = ["Red", "Mustard", "Green", "Blue", "Purple", "Ivory", "Pink", "Black"];

const privateRoom = `?room=${crypto.getRandomValues(new Uint32Array(2)).join("-")}`;

function Door() {
  const [name, setName] = useState(outfit.name);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    fetch(`/count?room=${encodeURIComponent(room)}`).then((r) => r.json()).then((d) => setCount(d.inside)).catch(() => {});
  }, []);
  const go = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    outfit.name = name.trim();
    game.help = true;
    enter();
  };
  const look = (by: number) => {
    outfit.look = (outfit.look + by + LOOKS) % LOOKS;
    changed();
  };
  return (
    <main className="door">
      <form className="pass" onSubmit={go}>
        <header>
          <h1>Campus Walk</h1>
          <span>Visitor pass</span>
        </header>
        <div className="row">
          <label htmlFor="name">Name</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="given-name" autoFocus={matchMedia("(pointer: fine)").matches} required />
        </div>
        <div className="row">
          <span id="shirt">Shirt</span>
          <div className="shirts" role="radiogroup" aria-labelledby="shirt">
            {SHIRTS.map((c, i) => (
              <input key={c} type="radio" name="shirt" aria-label={SHIRT_NAMES[i]} checked={outfit.shirt === i} onChange={() => { outfit.shirt = i; changed(); }} style={{ background: c }} />
            ))}
          </div>
        </div>
        <div className="row">
          <span id="look">Look</span>
          <div className="look" role="group" aria-labelledby="look">
            <button type="button" onClick={() => look(-1)} aria-label="Previous look">‹</button>
            <output>{outfit.look + 1} of {LOOKS}</output>
            <button type="button" onClick={() => look(1)} aria-label="Next look">›</button>
          </div>
        </div>
        <button className="go">Walk in</button>
        <p role="status">
          {game.status === "full" ? "It is full right now. Try again in a bit." : count === null ? "\u00a0" : count === 0 ? "Nobody here yet. You are the first." : count === 1 ? "One person is here." : `${count} people are here.`}
          {room === "main" && <> <a href={privateRoom}>Private campus</a></>}
        </p>
        <small>Sinhgad College of Engineering, Vadgaon. Made by a student, not an official site.</small>
      </form>
    </main>
  );
}

const HELP = {
  campus: ["WASD to walk, Shift to run, or click a spot. Drag to look. M for the map.", "Tap to walk, drag to look, pinch to zoom."],
  cafe: ["WASD to walk, or click a spot. Click a chair to sit.", "Tap to walk, tap a chair to sit."],
};

function Inside() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [help, setHelp] = useState(game.help);
  const [map, setMap] = useState(false);
  const outside = game.place === "campus";
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLOListElement>(null);
  const lines = game.lines;
  const touch = matchMedia("(pointer: coarse)").matches;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement) && document.activeElement !== input.current) {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.code === "KeyM" && !(e.target instanceof HTMLInputElement) && outside) setMap((m) => !m);
    };
    game.help = false;
    const t = setTimeout(() => setHelp(false), 10_000);
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); clearTimeout(t); };
  }, [outside]);
  useEffect(() => { log.current?.scrollTo({ top: 1e6 }); }, [lines]);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim()) say(text);
    else input.current?.blur();
    setText("");
  };
  const type = (on: boolean) => { game.typing = on; changed(); };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link", location.href); // no clipboard on plain http
    }
  };
  const seated = (game.me?.seat ?? -1) >= 0;
  return (
    <>
      <header className="top">
        <strong>{game.here?.name ?? (outside ? "Campus Walk" : "Foodcourt")}</strong>
        <span title="People here" aria-label={`${guests.size} here`}>{guests.size}</span>
        {outside ? <button type="button" onClick={() => setMap(true)}>Map</button> : <button type="button" onClick={() => goTo("campus")}>Go outside</button>}
        <button type="button" onClick={copy}>{copied ? "Copied" : "Invite"}</button>
        <button type="button" className="me" onClick={leave} aria-label="Change your name and look" title="Change your name and look"><i style={{ background: SHIRTS[outfit.shirt] }} />{outfit.name}</button>
      </header>
      {game.status === "lost" ? <p className="note" role="alert">Connection lost. Getting you back…</p> : help && <p className="note">{HELP[game.place][touch ? 1 : 0]}</p>}
      {map && <CampusMap onClose={() => setMap(false)} />}
      <div className="talk">
        {game.here?.door && <button type="button" className="go enter" onClick={() => goTo(game.here!.door!)}>Go into {game.here.name}</button>}
        <ol className="log" ref={log} aria-live="polite" tabIndex={lines.length > 3 ? 0 : -1} aria-label="What you heard">
          {lines.map((l) => <li key={l.n}><i style={{ background: SHIRTS[l.shirt] }} /><b>{l.mine ? "You" : l.name}</b> {l.text}</li>)}
        </ol>
        <form onSubmit={send}>
          <input
            ref={input}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => type(true)}
            onBlur={() => type(false)}
            onKeyDown={(e) => e.key === "Escape" && e.currentTarget.blur()}
            maxLength={TEXT_MAX}
            placeholder={game.near === 0 ? "Nobody in earshot" : `${game.near} can hear you`}
            aria-label="Say something"
            autoComplete="off"
            enterKeyHint="send"
          />
          {text.trim() && <button className="go">Say</button>}
          <button type="button" onClick={wave}>Wave</button>
          {seated && <button type="button" onClick={stand}>Stand</button>}
        </form>
      </div>
    </>
  );
}
