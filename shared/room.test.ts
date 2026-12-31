import assert from "node:assert/strict";
import { test } from "node:test";
import { along, ARCH, ARROWS, AVENUE, BANK, buildingAt, BUILDINGS, campus, CLIMB, COLOURED, CRICKET, CURB, ENTRIES, GARDEN, GATE, GATES, height, HOSTEL, inBounds, inFrame, land, lane, PARKING, PATHWAY, PG, PHARMACY, PLAZA, RACING, RED, RED_BENCHES, RED_STEPS, ROADS, roofOf, SHOPS, STEPS, TOWER, TREES } from "./campus.ts";
import { sees } from "../src/sight.ts";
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
    assert.ok(campus.clear(at(-2), at(f.levels.length + ((f.walls || f.width < 5) && !f.own ? 1 : -2))), f.name);
  }
});

test("Dental stands by a road that is almost level", () => {
  const ys = [-396, -380, -360, -340, -327].map((z) => land(103, z));
  assert.ok(Math.max(...ys) - Math.min(...ys) < 3, ys.map((y) => y.toFixed(1)).join(" "));
});

test("the gate next to Manju is the only way into SpringDale", () => {
  // walk everywhere you can from the football ground, a metre at a time
  const reach = (shut: boolean) => {
    const seen = new Set(["150,-366"]);
    const todo = [[150, -366]];
    for (let q = todo.pop(); q; q = todo.pop()) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [q[0] + dx, q[1] + dz];
      const k = `${x},${z}`;
      if (seen.has(k) || x < 60 || x > 262 || z < -450 || z > -300 || (shut && z === -323 && x > 198 && x < 207) || !campus.clear({ x: q[0], z: q[1] }, { x, z })) continue;
      seen.add(k);
      todo.push([x, z]);
    }
    return seen;
  };
  const [open, shut] = [reach(false), reach(true)];
  for (const out of ["98,-395", "150,-315", "202,-317", "150,-450"]) assert.ok(!shut.has(out), `a hole in the wall, to ${out}`);
  assert.ok(open.has("202,-317") && shut.has("217,-352") && shut.has("202,-392"), "the gate, the pool and the school");
});

test("the iron stairs go down to the parking, and a road from there up to the college", () => {
  let y = height(113.7, -311);
  for (let z = -311; z < -289; z += 0.1) { const n = height(113.7, z); assert.ok(n <= y + 0.01 && y - n < 0.3, `a jump at ${z}: ${y} ${n}`); y = n; }
  assert.ok(height(113.7, -311) - y > 3.5);
  for (const x of [112.6, 113.7, 114.8]) for (let z = -313; z < -293; z += 0.25) assert.ok(land(x, z) < height(x, z) - 0.03, `grass on the stairs at ${x}, ${z}`);
  for (const [a, b] of [[{ x: 113, z: -315 }, { x: 108, z: -289 }], [{ x: 108, z: -289 }, { x: 125, z: -235 }]]) assert.ok(campus.route(a, b).length, "a way");
  for (const [x, z] of [[126, -301], [121, -304], [119, -297]]) assert.ok(!campus.clear({ x: 121, z: -312 }, { x, z }), "the yard is locked");
});

test("you can go up on the open stage, and both girls hostels have one gate", () => {
  const cc = BUILDINGS.find((b) => b.id === 360291921)!;
  const { x, z } = cc.block!.door;
  const stage = { x: x - 2, z: z - 0.5 };
  assert.ok(campus.free(stage.x, stage.z) && height(stage.x, stage.z) > land(x, z) + 1, "the floor of the stage");
  const end = campus.route({ x: 209, z: -160 }, stage).at(-1)!;
  assert.ok(Math.hypot(end.x - stage.x, end.z - stage.z) < 0.1, "a way up");
  // the gate stands open, the sheets next to it and the back of the yard do not
  const [road, yard] = [lane(0, 69.8), lane(9, 69.8)];
  assert.ok(campus.clear(road, yard), "in through the gate");
  for (const d of [67.2, 73]) assert.ok(!campus.clear(lane(0, d), lane(5, d)), `the sheets at ${d}`);
  assert.ok(!campus.clear(yard, lane(31, 69.8)), "no way out at the back");
});

test("the coloured steps go from the road to the flat stone court between C1 and C2", () => {
  const f = STEPS[0];
  const road = height(f.x - 0.1, f.z);
  assert.ok(f.levels[0] - road > 0.1 && f.levels[0] - road < 0.3, `the first step stands on the road: ${road} ${f.levels[0]}`);
  assert.ok(Math.abs(f.levels.at(-1)! - PLAZA.y) < 1e-9, `the last one is as high as the court: ${f.levels.at(-1)}`);
  assert.deepEqual([172, 181, 190].map((x) => Math.round((height(x, PLAZA.z) - PLAZA.y) / PLAZA.rise)), [0, 1, 2]);
  for (let x = PLAZA.x0 + 0.1; x < PLAZA.x1; x += 0.5) for (let z = PLAZA.z0 + 0.8; z < PLAZA.z1 - 0.8; z += 0.5) assert.ok(land(x, z) < height(x, z), `grass on the court at ${x}, ${z}`);
  assert.ok(campus.clear({ x: f.x - 2, z: f.z }, { x: 201, z: f.z }), "straight on to the road at D1");
});

test("from the coloured steps you can go straight up to STES Racing, with a landing between D1 and D2", () => {
  const at = (d: number, off = 0) => along(RACING.line, d, off);
  assert.ok(campus.route({ x: STEPS[0].x - 2, z: STEPS[0].z }, at(49)).length, "a way up");
  assert.ok(campus.clear(at(-1), at(49)), "nothing on the steps");
  const mid = RACING.foot + RACING.landing / 2;
  for (const s of [-1, 1]) {
    assert.ok(campus.clear(at(mid), at(mid, s * 3.4)), "to the doors on both sides");
    assert.ok(!campus.clear(at(12), at(12, s * 3)), "a wall beside the steps");
    assert.equal(height(at(mid, s * 3.4).x, at(mid, s * 3.4).z), height(at(mid).x, at(mid).z));
  }
});

test("the shops are north of the road, next to it and not on it", () => {
  for (const s of SHOPS) {
    assert.ok(!campus.free(s.x, s.z - 2));
    assert.ok(campus.free(s.x, s.z + 2.4), `room to walk in front of ${s.x}`);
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

test("roads are level from side to side, and a door is as high as the road in front of it", () => {
  const tilts = ROADS.filter((r) => !r.path).flatMap(({ p, w }) => p.slice(1).flatMap(([x, z], i) => {
    const [a, b] = p[i];
    const len = Math.hypot(x - a, z - b);
    if (len < 3 || !inBounds(a, b) || !inBounds(x, z)) return [];
    const [mx, mz, ox, oz] = [(a + x) / 2, (b + z) / 2, (((z - b) / len) * w) / 2, (((x - a) / len) * w) / 2];
    return [Math.abs(land(mx + ox, mz - oz) - land(mx - ox, mz + oz))];
  })).sort((a, b) => a - b);
  assert.ok(tilts.length > 200 && tilts[Math.floor(tilts.length * 0.95)] < 0.2, `${tilts[Math.floor(tilts.length * 0.95)]}`);
  for (const b of BUILDINGS.filter((b) => b.block?.code?.[0] === "C")) {
    const { door } = b.block!;
    const road = AVENUE.p.slice(1).flatMap(([x, z], i) => [0, 0.25, 0.5, 0.75].map((t) => ({ x: AVENUE.p[i][0] * (1 - t) + x * t, z: AVENUE.p[i][1] * (1 - t) + z * t }))).sort((m, n) => Math.hypot(m.x - door.x, m.z - door.z) - Math.hypot(n.x - door.x, n.z - door.z))[0];
    assert.ok(Math.abs(land(door.x, door.z) - land(road.x, road.z)) < 0.4, b.block!.code);
  }
});

test("a name shows when you see the place, not through a building", () => {
  const block = (code: string) => BUILDINGS.find((b) => b.block?.code === code)!;
  const eye = { ...block("C-3").block!.from!, y: 0 };
  eye.y = height(eye.x, eye.z) + 2.5;
  const name = (b: (typeof BUILDINGS)[number]) => ({ ...b.block!.door, y: roofOf(b) + 1.6, b });
  assert.ok(sees(eye, name(block("C-3"))), "C3 from the road in front of it");
  assert.ok(!sees(eye, name(block("D-2"))), "D2 is behind C2 and up the hill");
});

test("three steps lead from the parking to C3, and a path to the bank", () => {
  assert.ok(campus.clear({ x: 132, z: -152 }, { x: 144.5, z: -152 }));
  const up = STEPS.find((f) => !f.name)!;
  assert.equal(new Set(up.levels.map((y) => y.toFixed(3))).size, 3);
  assert.ok(campus.clear({ x: 158, z: BANK.z }, { x: BANK.x - 1.2, z: BANK.z }));
});

test("the cricket ground is flat, with the rock of Dental above it", () => {
  const { x, z } = CRICKET.mid;
  for (let a = 0; a < 6; a++) assert.ok(Math.abs(height(x + Math.sin(a) * 55, z + Math.cos(a) * 55) - height(x, z)) < 0.05, `${a}`);
  assert.ok(height(66, -350) - height(x, z) > 6);
});

test("the parking of Kashibai Navale is flat, and five steps lead up to its porch", () => {
  for (const [x, z] of [[187, 40], [195, 5], [210, 60], [200, 74]]) assert.ok(Math.abs(land(x, z) - land(196, 40)) < 0.3, `${x}, ${z}`);
  const { door, raise } = BUILDINGS.find((b) => b.id === 359998115)!.block!;
  assert.ok(Math.abs(height(door.x, door.z - 2) - land(door.x, door.z - 6) - raise!) < 0.4);
  assert.ok(campus.clear({ x: 196, z: 70 }, { x: door.x, z: door.z - 2 }));
});

test("you can walk into the courtyard of the hostel, but not through its walls", () => {
  const { x, z, r, way, d } = HOSTEL;
  const at = (a: number, out: number) => ({ x: x + Math.cos(r) * a + Math.sin(r) * out, z: z - Math.sin(r) * a + Math.cos(r) * out });
  assert.ok(campus.clear(at(way.x, 4), at(way.x, -d / 2)));
  assert.ok(!campus.clear(at(-5, 4), at(-5, -d / 2)));
  assert.ok(!campus.clear(at(0, -d / 2), at(0, -d - 3)));
});

test("the coloured steps begin with a flat way of tiles, then six steps, a landing and ten more", () => {
  const { walk, first, rest, second } = COLOURED;
  const y = STEPS[0].levels;
  assert.equal(new Set(y.slice(0, walk)).size, 1);
  assert.equal(new Set(y.slice(walk - 1, walk + first).map((v) => v.toFixed(3))).size, first + 1);
  assert.equal(new Set(y.slice(walk + first - 1, walk + first + rest).map((v) => v.toFixed(3))).size, 1);
  assert.equal(new Set(y.slice(walk + first + rest - 1).map((v) => v.toFixed(3))).size, second + 1);
  assert.equal(height(along(RACING.line, 1, 0).x, along(RACING.line, 1, 0).z), height(along(RACING.line, 4, 0).x, along(RACING.line, 4, 0).z), "and the way to STES Racing is flat first");
});

test("the ways next to Architecture, Pharmacy and C3 can be walked from the road to the top", () => {
  const walk = (points: { x: number; z: number }[], name: string) => points.slice(1).forEach((p, i) => assert.ok(campus.clear(points[i], p), `${name}, part ${i}`));
  const door = BUILDINGS.find((b) => b.id === 360291920)!.block!.door;
  walk([inFrame(ARCH, -2, 1.4), inFrame(ARCH, 13, 1.4)], "the raised way of Architecture");
  assert.ok(Math.abs(height(inFrame(ARCH, 13, 1.4).x, inFrame(ARCH, 13, 1.4).z) - land(door.x, door.z) - ARCH.up) < 0.4, "as high as its door");
  assert.ok(!campus.clear(inFrame(ARCH, 13, 1.4), inFrame(ARCH, 13, 5)), "the railing");
  walk(PATHWAY.map(([x, z]) => ({ x, z })), "the curved path");
  walk([inFrame(PHARMACY, 2, 1), inFrame(PHARMACY, 20, 1)], "the way along Pharmacy");
  const up = (d: number) => ({ x: CLIMB.x + Math.sin(CLIMB.r) * d, z: CLIMB.z + Math.cos(CLIMB.r) * d });
  walk([up(-1.5), up(CLIMB.count * CLIMB.tread + 1)], "the stairs next to C3");
});

test("from the tower you get to the road above, not over its railing, and the garden is open to the road", () => {
  assert.ok(campus.clear(TOWER, { x: 176, z: -156.8 }), "off the tower");
  assert.ok(!campus.clear(TOWER, { x: TOWER.x, z: TOWER.z - 5 }), "over the railing");
  assert.ok(campus.route({ x: 160, z: -192 }, { x: 168, z: -189 }).length && height(168, -189) - GARDEN.y < 0.2);
  assert.ok(campus.clear(inFrame(PG, PG.stairs + 1.4, 0.6), inFrame(PG, PG.stairs - 3.6, 0.6)), "up to Post Graduate Studies");
  for (const g of GATES) assert.ok(campus.clear(inFrame(g, 0, -4), inFrame(g, 0, 4)), "the gates stand open");
  assert.ok(!campus.free(ARROWS.x, ARROWS.z));
});

test("the red steps between the shops and the bank have two landings with two benches each, and lead on to the road", () => {
  const levels = [...new Set(RED_BENCHES.map((b) => height(b.x, b.z).toFixed(3)))];
  assert.equal(levels.length, 2);
  assert.equal(new Set(RED_STEPS.levels.map((y) => y.toFixed(3))).size, 8);
  assert.ok(campus.clear({ x: RED.x - 1.5, z: RED.z - 0.8 }, { x: 186, z: RED.z - 0.8 }));
  assert.ok(RED_STEPS.levels.at(-1)! - height(185, RED.z) < 0.35, "no drop at the upper end");
  for (const b of RED_BENCHES) assert.ok(!campus.free(b.x, b.z));
});
