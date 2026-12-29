import assert from "node:assert/strict";
import { test } from "node:test";
import { BUILDINGS, buildingAt, campus, CURB, ENTRIES, GATE, height, land, PARKING, STEPS, TREES } from "./campus.ts";
import { cafe, clear, DOOR, free, route, SEATS, step } from "./room.ts";

const SPEED = cafe.walk;

test("every chair can be reached from the door, and stood up from", () => {
  for (const [i, s] of SEATS.entries()) {
    assert.ok(free(s.out.x, s.out.z), `no room to stand up from chair ${i}`);
    const way = route(DOOR, s.out);
    assert.deepEqual(way.at(-1), s.out, `no way to chair ${i}`);
    for (let n = 0, at = { x: DOOR.x, z: DOOR.z }; n < way.length; at = way[n++]) assert.ok(clear(at, way[n], 0.24));
  }
});

test("clicking a table or outside the room stops next to it", () => {
  for (const to of [{ x: 1.4, z: -2.8 }, { x: 40, z: 0 }, { x: 9, z: -2 }]) {
    const end = route(DOOR, to).at(-1)!;
    assert.ok(free(end.x, end.z));
  }
});

test("walking blindly never ends up inside anything", () => {
  let at = { x: DOOR.x, z: DOOR.z };
  let a = 0;
  for (let i = 0; i < 40_000; i++) {
    if (i % 25 === 0) a = Math.random() * 7;
    at = step(at, Math.sin(a) * SPEED * 0.03, Math.cos(a) * SPEED * 0.03);
    assert.ok(free(at.x, at.z, 0.24), `stuck in something at ${at.x}, ${at.z}`);
  }
});

test("the campus: trees stand in the open, and running blindly never ends up in a wall", () => {
  assert.ok(TREES.length > 300 && BUILDINGS.length > 400);
  assert.ok(TREES.every((t) => !buildingAt(t.x, t.z)));
  let at = { x: campus.start.x, z: campus.start.z };
  let a = 0;
  for (let i = 0; i < 40_000; i++) {
    if (i % 60 === 0) a = Math.random() * 7;
    at = campus.step(at, Math.sin(a) * 0.13, Math.cos(a) * 0.13);
    assert.ok(campus.free(at.x, at.z, 0.24), `stuck at ${at.x}, ${at.z}`);
  }
});

test("a route is quick to find, also the long way across", () => {
  const [a, b] = [campus.landmarks[4], campus.landmarks[8]];
  const t = performance.now();
  const end = campus.route(a, b).at(-1)!;
  assert.ok(Math.hypot(end.x - b.x, end.z - b.z) < 1);
  assert.ok(performance.now() - t < 1500);
});

test("the main gate lets you through the middle and nowhere else", () => {
  const gate = campus.landmarks.find((l) => l.name === "Main Gate")!;
  const at = (side: number, on: number) => ({ x: GATE.x + Math.cos(GATE.r) * side + Math.sin(GATE.r) * on, z: GATE.z - Math.sin(GATE.r) * side + Math.cos(GATE.r) * on });
  assert.ok(campus.clear(gate, at(0, 12)));
  for (const side of [4.6, -4.6, 7.7, -7]) assert.ok(!campus.free(at(side, 0).x, at(side, 0).z), `solid at ${side}`);
  assert.ok(campus.route(gate, campus.landmarks[0]).length > 3, "a way from the gate to C1");
});

test("you arrive on free ground at every place, with a way to the next one", () => {
  campus.landmarks.forEach((l, i, all) => {
    assert.ok(campus.free(l.x, l.z), l.name);
    const next = all[(i + 1) % all.length];
    const end = campus.route(l, next).at(-1)!;
    assert.ok(Math.hypot(end.x - next.x, end.z - next.z) < 1.5, `${l.name} to ${next.name}`);
  });
});

test("the steps go up one at a time, over the hill, and you can climb them", () => {
  for (const f of STEPS) {
    const at = (i: number) => ({ x: f.x + Math.sin(f.r) * f.tread * i, z: f.z + Math.cos(f.r) * f.tread * i });
    f.levels.forEach((y, i) => {
      if (i) assert.ok(y >= f.levels[i - 1] && y - f.levels[i - 1] < 0.5, `${f.name}, step ${i}: ${y - f.levels[i - 1]}`);
      const { x, z } = at(i + 0.5);
      assert.equal(height(x, z), y);
      assert.ok(y > land(x, z));
    });
    assert.ok(campus.clear(at(-2), at(f.levels.length + 1)), f.name);
  }
});

test("clicking on a building takes you to its wall, without a hitch", () => {
  for (const b of BUILDINGS.filter((b) => b.block)) {
    const from = campus.landmarks.find((l) => l.at === b.mid)!;
    campus.route(from, b.mid); // the first time also checks the squares
    const t = process.cpuUsage(); // not the clock: the computer may be busy with something else
    const end = campus.route(from, b.mid).at(-1)!;
    assert.ok(process.cpuUsage(t).user < 60_000, `${from.name}: ${process.cpuUsage(t).user} µs`);
    assert.ok(campus.free(end.x, end.z) && Math.hypot(end.x - b.mid.x, end.z - b.mid.z) < 45, from.name);
  }
});

test("the parking is flat, and you get in through the gaps in the wall", () => {
  for (const [x, z] of PARKING.slice(2, 5)) assert.ok(Math.abs(height(x - 6, z) - height(x - 14, z)) < 0.05);
  for (const e of ENTRIES) assert.ok(campus.clear({ x: e.x + 4, z: e.z }, { x: e.x - 6, z: e.z }), `${e.z}`);
  for (const c of CURB) assert.ok(!campus.free(c.x, c.z));
  assert.ok(!TREES.some((t) => t.x > 125 && t.x < 140 && t.z > -260 && t.z < -200));
});
