import { randomUUID } from "node:crypto";
import type { FromClient, FromServer, Person } from "../shared/protocol.ts";
import { BODY, clear, DOOR, free, HEAR, SEATS, SEATS_MAX, SPEED, type Pose } from "../shared/room.ts";

type Send = (m: FromServer) => void;
type Guest = { me: Person; key: string; send: Send; /** metres they may still walk right now */ stride: number; at: number; /** recent things they said or waved */ noise: number[]; moved: boolean };

const KEEP_MS = 60_000; // a dropped guest gets the same place back for this long
const SLACK = 1.15; // clocks and networks are never exact

/** One room full of people. It knows nothing about sockets: messages come in, `send` goes out. */
export class Cafe {
  guests = new Map<string, Guest>();
  private kept = new Map<string, Pose & { until: number }>();
  private now: () => number;

  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  join(m: Extract<FromClient, { t: "join" }>, send: Send): string | null {
    if (this.guests.size >= SEATS_MAX) {
      send({ t: "full" });
      return null;
    }
    const now = this.now();
    for (const [k, v] of this.kept) if (v.until < now) this.kept.delete(k);
    const back = m.key ? this.kept.get(m.key) : undefined;
    if (m.key) this.kept.delete(m.key);
    const { x, z, r } = back ?? this.doorway();
    const me: Person = { id: randomUUID().slice(0, 8), name: m.name, shirt: m.shirt, look: m.look, x, z, r, seat: -1 };
    const key = randomUUID();
    send({ t: "welcome", you: me, key, people: [...this.guests.values()].map((g) => g.me) });
    this.tell({ t: "joined", person: me });
    this.guests.set(me.id, { me, key, send, stride: SPEED, at: now, noise: [], moved: false });
    return me.id;
  }

  leave(id: string) {
    const g = this.guests.get(id);
    if (!g) return;
    this.guests.delete(id);
    const at = g.me.seat < 0 ? g.me : { ...SEATS[g.me.seat].out, r: g.me.r };
    this.kept.set(g.key, { x: at.x, z: at.z, r: at.r, until: this.now() + KEEP_MS });
    this.tell({ t: "left", id });
  }

  hear(id: string, m: FromClient) {
    const g = this.guests.get(id);
    if (!g) return;
    const { me } = g;
    switch (m.t) {
      case "ping":
        return g.send({ t: "pong" });

      case "move": {
        if (me.seat >= 0) return;
        const now = this.now();
        g.stride = Math.min(SPEED, g.stride + ((now - g.at) / 1000) * SPEED * SLACK);
        g.at = now;
        const far = Math.hypot(m.x - me.x, m.z - me.z);
        // Too fast, or through something. The body is a little thinner here, as updates cut corners between them.
        if (far > g.stride || !clear(me, m, BODY - 0.1)) return g.send({ t: "snap", x: me.x, z: me.z });
        g.stride -= far;
        g.moved = true;
        Object.assign(me, { x: m.x, z: m.z, r: m.r });
        return;
      }

      case "sit": {
        const seat = SEATS[m.seat];
        const taken = [...this.guests.values()].some((o) => o.me.seat === m.seat);
        if (me.seat >= 0 || taken || Math.hypot(seat.x - me.x, seat.z - me.z) > 1.3) return g.send({ t: "snap", x: me.x, z: me.z });
        Object.assign(me, { x: seat.x, z: seat.z, r: seat.r, seat: m.seat });
        g.moved = false;
        return this.tell({ t: "sat", id, seat: m.seat });
      }

      case "stand": {
        if (me.seat < 0) return;
        const { out } = SEATS[me.seat];
        Object.assign(me, { ...out, seat: -1 });
        return this.tell({ t: "stood", id, ...out });
      }

      case "say": {
        if (!this.mayMakeNoise(g)) return;
        const near = [...this.guests.values()].filter((o) => o !== g && Math.hypot(o.me.x - me.x, o.me.z - me.z) <= HEAR);
        for (const o of [g, ...near]) o.send({ t: "said", id, text: m.text, heard: near.length });
        return;
      }

      case "wave":
        if (this.mayMakeNoise(g)) this.tell({ t: "waved", id });
    }
  }

  /** Sends out everyone who walked since the last tick, in one message. */
  tick() {
    const walkers = [...this.guests.values()].filter((g) => g.moved);
    if (!walkers.length) return;
    const cm = (n: number) => Math.round(n * 100) / 100;
    this.tell({ t: "moved", list: walkers.map(({ me }) => [me.id, cm(me.x), cm(me.z), cm(me.r)]) });
    for (const g of walkers) g.moved = false;
  }

  /** Five a few seconds is a conversation. More is spam. */
  private mayMakeNoise(g: Guest) {
    const now = this.now();
    g.noise = g.noise.filter((t) => now - t < 4000);
    return g.noise.length < 5 && g.noise.push(now) > 0;
  }

  /** A free spot by the door, not on top of someone. */
  private doorway(): Pose {
    for (let i = 0; i < 40; i++) {
      const s = { x: DOOR.x + Math.floor(i / 5) * 0.6 * (i % 2 ? 1 : 0.5), z: DOOR.z + ((i % 5) - 2) * 0.7 };
      if (free(s.x, s.z) && [...this.guests.values()].every(({ me }) => Math.hypot(me.x - s.x, me.z - s.z) > 0.55)) return { ...s, r: DOOR.r };
    }
    return DOOR;
  }

  private tell(m: FromServer) {
    for (const g of this.guests.values()) g.send(m);
  }
}
