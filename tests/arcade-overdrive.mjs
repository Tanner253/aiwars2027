import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_INPUTS, createRace, dragControl, gateDuration, gateX, replayRace, stage, stepRace,
} from "../src/components/war/challenge.ts";

// Tick/control pairs from a six-ring run. The third hit is off-center,
// then the pilot holds right to the edge and misses three rings.
const run = Object.freeze([0, 66, 43, 84, 86, 85, 129, 47, 172, 23, 215, 58, 258, 1]);

test("Overdrive doubles the fifth hit, then a miss breaks the streak and costs one shield", () => {
  const race = createRace();
  const points = [];
  let input = 0, control = 0;
  while (race.tick < 387 && !race.done) {
    if (run[input] === race.tick) {
      control = run[input + 1];
      input += 2;
    }
    stepRace(race, control);
    if (race.gateTick !== 0) continue;
    points.push(race.lastPoints);
    if (race.gates === 6) {
      assert.equal(race.boost, 1);
      assert.equal(race.shields, 3);
    }
    if (race.gates === 7) {
      assert.equal(race.damage, 1);
      assert.equal(race.shields, 2);
      assert.equal(race.streak, 0);
      assert.equal(race.longest, 6);
      assert.ok(race.boost < 1);
    }
  }
  assert.deepEqual(points, [150, 150, 100, 150, 300, 300, 0, 0, 0]);
  assert.equal(race.shields, 0);
  assert.equal(race.done, true);
  const finished = { ...race };
  stepRace(race, -1);
  assert.deepEqual(race, finished);
});

test("Overdrive replay preserves held controls, total points, elapsed milliseconds and ring count", () => {
  const expected = { score: 1150, elapsed: 6450, detail: 6 };
  assert.deepEqual(replayRace(run), expected);
  assert.deepEqual(replayRace([...run]), expected);
  assert.deepEqual(replayRace([]), { score: 250, elapsed: 3583, detail: 2 });
});

test("Overdrive opens gently: the first ring is dead ahead and the next two are short moves", () => {
  assert.equal(gateX(0), 0);
  const race = createRace();
  while (race.gateTick !== 0 || race.gates === 0) stepRace(race, 0);
  assert.equal(race.lastPoints, 150);
  assert.equal(race.perfect, true);
  for (let i = 1; i < 3; i++) assert.ok(Math.abs(gateX(i)) < 3, `ring ${i} is a short move`);
  assert.ok(Math.max(...[3, 4, 5, 6, 7, 8].map((i) => Math.abs(gateX(i)))) > 3, "the full pattern follows");
});

test("Overdrive speeds up at each stage boundary and caps at stage nine", () => {
  const starts = [0, 10, 20, 30, 40, 50, 70, 90, 110];
  assert.deepEqual(starts.map(gateDuration), [43, 39, 35, 31, 27, 24, 23, 22, 21]);
  starts.forEach((start, i) => {
    assert.equal(stage(start), i + 1);
    if (start) assert.equal(stage(start - 1), i);
  });
  assert.equal(gateDuration(500), 21);
});

test("Overdrive bounds drag targets and keyboard steering at both track edges", () => {
  assert.deepEqual([-12, 0, 12].map(dragControl), [2, 66, 130]);
  for (const direction of [-1, 1]) {
    const race = createRace();
    for (let i = 0; i < 40; i++) stepRace(race, direction);
    assert.equal(race.x, 8 * direction);
    stepRace(race, -direction);
    stepRace(race, -direction);
    assert.ok(Math.abs(race.x) < 8);
  }
});

test("Overdrive rejects malformed, redundant, oversized and post-finish inputs", () => {
  const invalid = [
    null, "0,1", [0], [-1, 1], [0.5, 1], [0, 1.5], [0, -2], [0, 131],
    [0, 0], [0, 1, 0, -1], [1, 1, 2, 1], [4, -1, 3, 1],
    [...run, 387, 0], [32_400, 1], Array(MAX_INPUTS + 2).fill(0),
  ];
  for (const log of invalid) assert.equal(replayRace(log), null);
});
