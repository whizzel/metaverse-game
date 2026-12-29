export const SHIRTS = ["#c8452f", "#e0a526", "#3f7d5c", "#2f6f9f", "#7a4b8c", "#e8e2d2", "#d9778a", "#2b2d33"];
export const LOOKS = 6;
export const NAME_MAX = 18;
export const TEXT_MAX = 140;

export type Person = { id: string; name: string; shirt: number; look: number; x: number; z: number; r: number; /** -1 when standing */ seat: number };

export type FromClient =
  | { t: "join"; name: string; shirt: number; look: number; key?: string; /** landmark to start at */ spot?: number }
  | { t: "move"; x: number; z: number; r: number }
  | { t: "sit"; seat: number }
  | { t: "stand" }
  | { t: "say"; text: string }
  | { t: "wave" }
  /** jump to a landmark on the map */
  | { t: "go"; spot: number }
  | { t: "ping" };

export type FromServer =
  | { t: "welcome"; you: Person; key: string; people: Person[] }
  | { t: "full" }
  | { t: "joined"; person: Person }
  | { t: "left"; id: string }
  | { t: "moved"; list: [id: string, x: number, z: number, r: number][] }
  | { t: "sat"; id: string; seat: number }
  | { t: "stood"; id: string; x: number; z: number }
  | { t: "said"; id: string; text: string; /** how many others heard it */ heard: number }
  | { t: "waved"; id: string }
  | { t: "went"; id: string; x: number; z: number; r: number }
  | { t: "snap"; x: number; z: number }
  | { t: "pong" };

const tidy = (v: unknown, max: number) => (typeof v === "string" ? [...v.replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim()].slice(0, max).join("") : "");
const below = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;

/** Checks a message from a browser. Anything odd comes back as null. */
export function read(raw: string): FromClient | null {
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!m || typeof m !== "object") return null;
  switch (m.t) {
    case "join": {
      const name = tidy(m.name, NAME_MAX);
      if (!name || !below(m.shirt, SHIRTS.length) || !below(m.look, LOOKS)) return null;
      return { t: "join", name, shirt: m.shirt, look: m.look, key: typeof m.key === "string" ? m.key : undefined, spot: below(m.spot, 100) ? m.spot : undefined };
    }
    case "move":
      return [m.x, m.z, m.r].every(Number.isFinite) ? { t: "move", x: m.x as number, z: m.z as number, r: m.r as number } : null;
    case "sit":
      return below(m.seat, 1000) ? { t: "sit", seat: m.seat } : null;
    case "go":
      return below(m.spot, 100) ? { t: "go", spot: m.spot } : null;
    case "say": {
      const text = tidy(m.text, TEXT_MAX);
      return text ? { t: "say", text } : null;
    }
    case "stand":
    case "wave":
    case "ping":
      return { t: m.t };
    default:
      return null;
  }
}
