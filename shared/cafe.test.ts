import { test } from "node:test";
import assert from "node:assert/strict";
import { cafe, clear, DOOR, free, route, SEATS, step } from "./cafe.ts";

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
