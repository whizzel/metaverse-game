import { test } from "node:test";
import assert from "node:assert/strict";
import { cafe as room, DOOR, SEATS } from "../shared/cafe.ts";
import { campus } from "../shared/campus/index.ts";
import type { Plan, Spot } from "../shared/plan.ts";
import { type FromServer, read } from "../shared/protocol.ts";
import { Place } from "./place.ts";

const SPEED = room.run;

function open(plan: Plan = room) {
  let clock = 0;
  const cafe = new Place(plan, () => clock);
  const enter = (name: string, key?: string) => {
    const got: FromServer[] = [];
    const id = cafe.join({ t: "join", name, shirt: 0, look: 0, key }, (m) => got.push(m))!;
    return { id, got, me: () => cafe.guests.get(id)!.me, of: (t: FromServer["t"]) => got.filter((m) => m.t === t) };
  };
  const wait = (ms: number) => (clock += ms);
  /** Walks like a browser does: 60 frames a second, 15 updates a second. */
  const walk = (id: string, to: Spot) => {
    let at: Spot = { ...cafe.guests.get(id)!.me };
    let frame = 0;
    for (const p of plan.route(at, to)) {
      for (let left = Infinity; left > 0.01; ) {
        const [dx, dz] = [p.x - at.x, p.z - at.z];
        left = Math.hypot(dx, dz);
        const s = Math.min(1, plan.run / 60 / (left || 1));
        at = plan.step(at, dx * s, dz * s);
        wait(1000 / 60);
        if (++frame % 4 === 0) cafe.hear(id, { t: "move", ...at, r: 0 });
        if (frame > 20_000) assert.fail("never got there");
      }
    }
    wait(70);
    cafe.hear(id, { t: "move", ...at, r: 0 });
  };
  return { cafe, enter, wait, walk };
}

test("an honest walk to every chair is never refused", () => {
  const { enter, walk, cafe } = open();
  const a = enter("A");
  for (const [i, s] of SEATS.entries()) {
    walk(a.id, s.out);
    cafe.hear(a.id, { t: "sit", seat: i });
    assert.equal(a.me().seat, i);
    cafe.hear(a.id, { t: "stand" });
  }
  assert.equal(a.of("snap").length, 0);
});

test("teleporting, speeding and walking through the counter are refused", () => {
  const { enter, wait, cafe, walk } = open();
  const a = enter("A");
  const from = { ...a.me() };
  wait(60_000);
  cafe.hear(a.id, { t: "move", x: 7, z: 0, r: 0 });
  assert.deepEqual([a.me().x, a.me().z], [from.x, from.z]);
  assert.equal(a.of("snap").length, 1);

  for (let i = 0; i < 30; i++) {
    wait(66);
    cafe.hear(a.id, { t: "move", x: a.me().x + 0.5, z: a.me().z, r: 0 }); // more than twice the speed
  }
  assert.ok(a.me().x - from.x < SPEED * 2 * 1.2 + SPEED);
  assert.ok(a.of("snap").length > 5);

  walk(a.id, { x: 8.3, z: 0 });
  wait(1000);
  cafe.hear(a.id, { t: "move", x: 9.7, z: 0, r: 0 });
  assert.ok(a.me().x < 8.4);
});

test("only people nearby hear you", () => {
  const { enter, walk, cafe } = open();
  const [a, b, c] = [enter("A"), enter("B"), enter("C")];
  walk(c.id, { x: 7.6, z: 0 });
  cafe.hear(a.id, { t: "say", text: "hello" });
  assert.deepEqual(b.of("said"), [{ t: "said", id: a.id, text: "hello", heard: 1 }]);
  assert.equal(a.of("said").length, 1);
  assert.equal(c.of("said").length, 0);
  for (let i = 0; i < 20; i++) cafe.hear(a.id, { t: "say", text: "spam" });
  assert.equal(b.of("said").length, 5);
});

test("one chair, one person", () => {
  const { enter, walk, cafe } = open();
  const [a, b] = [enter("A"), enter("B")];
  cafe.hear(a.id, { t: "sit", seat: 0 });
  assert.equal(a.me().seat, -1, "too far away");
  for (const p of [a, b]) {
    walk(p.id, SEATS[0].out);
    cafe.hear(p.id, { t: "sit", seat: 0 });
  }
  assert.equal(a.me().seat, 0);
  assert.equal(b.me().seat, -1);
});

test("a dropped guest comes back to the same place, but only with their own key and in time", () => {
  const { enter, walk, cafe, wait } = open();
  const a = enter("A");
  walk(a.id, { x: 0, z: 0 });
  const { key } = a.got[0] as Extract<FromServer, { t: "welcome" }>;
  cafe.leave(a.id);
  assert.ok(enter("X", "guess").me().x < DOOR.x + 3);
  const again = enter("A", key);
  assert.ok(Math.abs(again.me().x) < 0.1);
  const second = (again.got[0] as Extract<FromServer, { t: "welcome" }>).key;
  assert.ok(Math.abs(enter("A", second).me().x) < 0.1, "also before the old connection is gone");
  cafe.leave(again.id);
  wait(61_000);
  assert.ok(enter("A", second).me().x < DOOR.x + 3);
});

test("the café fills up, and nobody starts on top of someone", () => {
  const { enter, cafe } = open();
  const all = Array.from({ length: 24 }, (_, i) => enter(`P${i}`).me());
  const spots = new Set(all.map((p) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`));
  assert.equal(spots.size, 24);
  const got: FromServer[] = [];
  assert.equal(cafe.join({ t: "join", name: "late", shirt: 0, look: 0 }, (m) => got.push(m)), null);
  assert.deepEqual(got, [{ t: "full" }]);
});

test("nonsense from a browser is dropped", () => {
  for (const bad of ["", "null", "7", "{", '{"t":"move","x":1}', '{"t":"move","x":null,"z":1,"r":1}', '{"t":"go","spot":"0"}', '{"t":"sit","seat":-1}', '{"t":"say","text":"  "}', '{"t":"join","name":"","shirt":0,"look":0}', '{"t":"join","name":"a","shirt":1.5,"look":0}', '{"t":"nope"}'])
    assert.equal(read(bad), null, bad);
  assert.deepEqual(read(JSON.stringify({ t: "say", text: " a\n\u202eb " + "x".repeat(500) })), { t: "say", text: "a b " + "x".repeat(136) });
});

test("running across the campus to every landmark is never refused", () => {
  const { enter, walk, cafe: place } = open(campus);
  const a = enter("A");
  for (const l of campus.landmarks) {
    walk(a.id, l);
    assert.ok(Math.hypot(a.me().x - l.x, a.me().z - l.z) < 0.5, `never reached ${l.name}`);
  }
  assert.equal(a.of("snap").length, 0);
  const b = campus.landmarks[0].at;
  place.hear(a.id, { t: "go", spot: 0 });
  place.hear(a.id, { t: "move", ...b, r: 0 });
  assert.equal(a.of("snap").length, 1, "walked into a building");
});

test("you see people nearby move 15 times a second, and far ones once", () => {
  const { enter, cafe: place, wait } = open(campus);
  const [a, near, far] = [enter("A"), enter("B"), enter("C")];
  place.hear(far.id, { t: "go", spot: 8 });
  const { x, z } = a.me();
  for (let i = 0; i < 30; i++) {
    wait(66);
    place.hear(a.id, { t: "move", x: x + (i % 2) * 0.1, z, r: 0 });
    place.tick();
  }
  assert.equal(near.of("moved").length, 30);
  assert.equal(far.of("moved").length, 2);
});

test("someone who stops walking out of sight is not forgotten", () => {
  const { enter, cafe: place, wait } = open(campus);
  const [a, far] = [enter("A"), enter("C")];
  place.hear(far.id, { t: "go", spot: 8 });
  wait(1000);
  place.hear(a.id, { t: "move", x: a.me().x + 0.3, z: a.me().z, r: 0 });
  for (let i = 0; i < 15; i++) place.tick();
  assert.equal(far.of("moved").length, 1);
});
