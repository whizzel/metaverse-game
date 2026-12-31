import { randomUUID } from "node:crypto";
import type { FromClient, FromServer, Person } from "../shared/protocol.ts";
import { BODY, HEAR, type Plan, type Pose } from "../shared/plan.ts";

type Send = (m: FromServer) => void;
type Guest = { me: Person; key: string; send: Send; /** metres they may still walk right now */ stride: number; at: number; /** recent things they said or waved */ noise: number[]; moved: boolean; /** moved, but only those in sight know */ far: boolean };

const KEEP_MS = 60_000; // a dropped guest gets the same place back for this long
const SLACK = 1.15; // clocks and networks are never exact

/** One place with people in it, such as the campus or the café. It knows nothing about sockets: messages come in, `send` goes out. */
export class Place {
  guests = new Map<string, Guest>();
  private kept = new Map<string, Pose & { until: number }>();
  private plan: Plan;
  private now: () => number;
  private ticks = 0;

  constructor(plan: Plan, now: () => number = Date.now) {
    this.plan = plan;
    this.now = now;
  }

  join(m: Extract<FromClient, { t: "join" }>, send: Send): string | null {
    if (this.guests.size >= this.plan.room) {
      send({ t: "full" });
      return null;
    }
    const now = this.now();
    for (const [k, v] of this.kept) if (v.until < now) this.kept.delete(k);
    // you can be back before the old connection is gone
    const back = m.key ? this.kept.get(m.key) ?? [...this.guests.values()].find((g) => g.key === m.key && g.me.seat < 0)?.me : undefined;
    if (m.key) this.kept.delete(m.key);
    const { x, z, r } = back ?? this.near(this.plan.landmarks[m.spot ?? -1] ?? this.plan.start);
    const me: Person = { id: randomUUID().slice(0, 8), name: m.name, shirt: m.shirt, look: m.look, x, z, r, seat: -1 };
    const key = randomUUID();
    send({ t: "welcome", you: me, key, people: [...this.guests.values()].map((g) => g.me) });
    this.tell({ t: "joined", person: me });
    this.guests.set(me.id, { me, key, send, stride: this.plan.run, at: now, noise: [], moved: false, far: false });
    return me.id;
  }

  leave(id: string) {
    const g = this.guests.get(id);
    if (!g) return;
    this.guests.delete(id);
    const at = g.me.seat < 0 ? g.me : { ...this.plan.seats[g.me.seat].out, r: g.me.r };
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
        g.stride = Math.min(this.plan.run, g.stride + ((now - g.at) / 1000) * this.plan.run * SLACK);
        g.at = now;
        const far = Math.hypot(m.x - me.x, m.z - me.z);
        // Too fast, or through something. The body is a little thinner here, as updates cut corners between them.
        if (far > g.stride || !this.plan.clear(me, m, BODY - 0.1)) return g.send({ t: "snap", x: me.x, z: me.z });
        g.stride -= far;
        g.moved = true;
        Object.assign(me, { x: m.x, z: m.z, r: m.r });
        return;
      }

      case "sit": {
        const seat = this.plan.seats[m.seat];
        const taken = [...this.guests.values()].some((o) => o.me.seat === m.seat);
        if (!seat || me.seat >= 0 || taken || Math.hypot(seat.x - me.x, seat.z - me.z) > 1.3) return g.send({ t: "snap", x: me.x, z: me.z });
        Object.assign(me, { x: seat.x, z: seat.z, r: seat.r, seat: m.seat });
        g.moved = false;
        return this.tell({ t: "sat", id, seat: m.seat });
      }

      case "stand": {
        if (me.seat < 0) return;
        const { out } = this.plan.seats[me.seat];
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
        return;

      case "go": {
        const to = this.plan.landmarks[m.spot];
        if (!to || me.seat >= 0 || !this.mayMakeNoise(g)) return;
        const { x, z, r } = this.near(to);
        Object.assign(me, { x, z, r });
        g.moved = false;
        return this.tell({ t: "went", id, x, z, r });
      }
    }
  }

  /** Tells everyone who walked, 15 times a second for people in sight. For the rest once a second is enough for a dot on the map. */
  tick() {
    const everyone = ++this.ticks % 15 === 0;
    const cm = (n: number) => Math.round(n * 100) / 100;
    const all = [...this.guests.values()];
    const walkers = all.filter((g) => g.moved || (everyone && g.far)).map((g) => ({ g, line: [g.me.id, cm(g.me.x), cm(g.me.z), cm(g.me.r)] as [string, number, number, number] }));
    if (!walkers.length) return;
    for (const to of all) {
      const list = walkers.filter(({ g }) => everyone || Math.hypot(g.me.x - to.me.x, g.me.z - to.me.z) <= this.plan.sight).map((w) => w.line);
      if (list.length) to.send({ t: "moved", list });
    }
    for (const { g } of walkers) {
      g.far = !everyone; // people out of sight still have to hear about this one
      g.moved = false;
    }
  }

  /** Five a few seconds is a conversation. More is spam. */
  private mayMakeNoise(g: Guest) {
    const now = this.now();
    g.noise = g.noise.filter((t) => now - t < 4000);
    return g.noise.length < 5 && g.noise.push(now) > 0;
  }

  /** A free spot close to `to`, not on top of someone. Fills up in rings. */
  private near(to: Pose): Pose {
    for (let i = 0; i < 400; i++) {
      const d = 0.62 * Math.sqrt(i);
      const s = { x: to.x + Math.sin(i * 2.4) * d, z: to.z + Math.cos(i * 2.4) * d };
      if (this.plan.free(s.x, s.z) && this.plan.clear(to, s) && [...this.guests.values()].every(({ me }) => Math.hypot(me.x - s.x, me.z - s.z) > 0.55)) return { ...s, r: to.r };
    }
    return { x: to.x, z: to.z, r: to.r };
  }

  private tell(m: FromServer) {
    for (const g of this.guests.values()) g.send(m);
  }
}
