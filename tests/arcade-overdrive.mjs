import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_INPUTS, createRace, dragControl, gateDuration, replayRace, stage, stepRace,
} from "../src/components/war/challenge.ts";

// Tick/control pairs from a six-ring run. The third hit is off-center,
// then the pilot moves to the right edge and misses three rings.
const run = Object.freeze([0, 93, 43, 112, 86, 90, 129, 47, 172, 23, 215, 58, 258, 130]);

test("Overdrive doubles the fifth hit, then a miss breaks the streak and costs one shield", () => {
  const race = createRace();
  const points = [];
  let input = 0, control = 0;
  while (race.tick < 375 && !race.done) {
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
  const expected = { score: 1150, elapsed: 6250, detail: 6 };
  assert.deepEqual(replayRace(run), expected);
  assert.deepEqual(replayRace([...run]), expected);
  assert.deepEqual(replayRace([]), { score: 0, elapsed: 2150, detail: 0 });
});

test("Overdrive speeds up at each stage boundary and caps at stage nine", () => {
  const starts = [0, 6, 12, 18, 24, 30, 40, 50, 60];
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
    [...run, 375, 0], [32_400, 1], Array(MAX_INPUTS + 2).fill(0),
  ];
  for (const log of invalid) assert.equal(replayRace(log), null);
});
