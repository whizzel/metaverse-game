import { type FormEvent, useEffect, useRef, useState } from "react";
import { LOOKS, NAME_MAX, SHIRTS, TEXT_MAX } from "../shared/protocol.ts";
import { changed, enter, game, goTo, guests, outfit, room, say, stand, useGame, wave } from "./game.ts";
import { CampusMap } from "./map.tsx";
import { Scene } from "./scene.tsx";

export function App() {
  useGame();
  const [ready, setReady] = useState(false);
  // Signs in the room are painted on canvases, which need the fonts first.
  useEffect(() => {
    Promise.allSettled([document.fonts.load('40px "Rozha One"'), document.fonts.load('600 40px "Hanken Grotesk Variable"')]).then(() => setReady(true));
  }, []);
  const inside = game.status === "inside" || game.status === "lost";
  return (
    <>
      <div className="stage">{ready && <Scene />}</div>
      {inside ? <Inside key={game.place} /> : <Door />}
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
    enter();
  };
  const look = (by: number) => {
    outfit.look = (outfit.look + by + LOOKS) % LOOKS;
    changed();
  };
  return (
    <main className="door">
      <form className="board" onSubmit={go}>
        <h1>Campus Walk</h1>
        <p>Sinhgad College of Engineering, Vadgaon, as a place you can walk around in together. Go up to someone and talk: only people close by can hear you.</p>

        <label htmlFor="name">Your name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} autoComplete="given-name" autoFocus={matchMedia("(pointer: fine)").matches} required />

        <fieldset className="shirts">
          <legend>Shirt</legend>
          {SHIRTS.map((c, i) => (
            <input key={c} type="radio" name="shirt" aria-label={SHIRT_NAMES[i]} checked={outfit.shirt === i} onChange={() => { outfit.shirt = i; changed(); }} style={{ background: c }} />
          ))}
        </fieldset>
        <div className="look">
          <span id="look">Look</span>
          <div role="group" aria-labelledby="look">
            <button type="button" onClick={() => look(-1)} aria-label="Previous look">‹</button>
            <output>{outfit.look + 1} of {LOOKS}</output>
            <button type="button" onClick={() => look(1)} aria-label="Next look">›</button>
          </div>
        </div>

        <button className="go" disabled={game.status === "entering"}>{game.status === "entering" ? "On the way…" : "Walk in"}</button>
        <p className="count" role="status">
          {game.status === "full" ? "It is full right now. Try again in a bit." : count === null ? "\u00a0" : count === 0 ? "Nobody here yet. You are the first." : count === 1 ? "One person is here." : `${count} people are here.`}
        </p>
        {room === "main" && <p className="count"><a href={privateRoom}>Get a private campus</a> just for your friends.</p>}
        <p className="small">Made by a student. Not an official site of the college.</p>
      </form>
    </main>
  );
}

const HELP = {
  campus: ["Walk with WASD or the arrow keys, hold Shift to run, or click where you want to go. Press M for the map. Drag to look around.", "Tap where you want to go. Open the map to jump further. Drag to look around, pinch to zoom."],
  cafe: ["Walk with WASD or the arrow keys, or click where you want to go. Click a chair to sit.", "Tap the floor to walk, tap a chair to sit."],
};

function Inside() {
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const [help, setHelp] = useState(true);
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
    const t = setTimeout(() => setHelp(false), 14_000);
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
        <strong>{outside ? "Campus Walk" : "Canteen"}</strong>
        <span>{guests.size === 1 ? "Just you so far" : `${guests.size} people here`}</span>
        {outside ? <button type="button" onClick={() => setMap(true)}>Map</button> : <button type="button" onClick={() => goTo("campus")}>Go outside</button>}
        <button type="button" onClick={copy}>{copied ? "Copied" : "Invite"}</button>
      </header>
      {game.status === "lost" && <p className="lost" role="alert">Connection lost. Getting you back to your spot…</p>}
      {help && game.status === "inside" && (
        <p className="help">{HELP[game.place][touch ? 1 : 0]}</p>
      )}
      {map && <CampusMap onClose={() => setMap(false)} />}
      {game.here && !help && <p className="here">{game.here.name}</p>}
      <div className="talk">
        {game.here?.door && <button type="button" className="go enter" onClick={() => goTo(game.here!.door!)}>Go into the {game.here.name.toLowerCase()}</button>}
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
            placeholder={game.near === 0 ? "Nobody near enough to hear" : game.near === 1 ? "1 person can hear you" : `${game.near} people can hear you`}
            aria-label="Say something"
            autoComplete="off"
            enterKeyHint="send"
          />
          <button className="go">Say</button>
          <button type="button" onClick={wave}>Wave</button>
          {seated && <button type="button" onClick={stand}>Stand up</button>}
        </form>
      </div>
    </>
  );
}
