import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_DROPS, MAX_RUN_TICKS, TICK_HZ, drop, height, newGame, replayScale, step,
} from "../src/components/game/stack.ts";

// The same five drop ticks exercise three perfects, a partial overlap and a miss.
const drops = Object.freeze([160, 311, 455, 570, 571]);

test("Scale Up widens and recenters the third perfect block, then trims an overhang", () => {
  const world = newGame();
  const place = tick => {
    step(world, (tick - world.tick) / TICK_HZ);
    return drop(world, true);
  };
  const initialSpeed = world.cur.speed;
  for (const tick of drops.slice(0, 3)) assert.equal(place(tick), "perfect");
  assert.deepEqual(world.stack.map(block => block.w), [56, 56, 56, 60]);
  assert.equal(world.cur.w, 60);
  assert.equal(world.stack.at(-1).x, 20);
  assert.equal(world.score, 6);
  assert.equal(world.combo, 3);
  assert.ok(world.cur.speed > initialSpeed);

  assert.equal(place(570), "cut");
  assert.equal(world.score, 7);
  assert.equal(world.combo, 0);
  assert.equal(world.bestCombo, 3);
  assert.equal(world.cur.w, world.stack.at(-1).w);
  assert.ok(world.cur.w < 60);
  assert.ok(Math.abs(world.cur.w + world.falling[0].w - 60) < 1e-8);
  assert.equal(place(571), "over");
  assert.equal(drop(world, true), null);
  assert.equal(height(world), 4);
  assert.equal(world.score, 7);
});

test("Scale Up replay matches full and reduced effects across fractional and batched frames", () => {
  const expected = { score: 7, elapsed: 4758, detail: 4 };
  for (const [motion, ticksPerFrame] of [[true, 0.5], [false, 2], [true, 5]]) {
    const world = newGame();
    for (const tick of drops) {
      const frames = (tick - world.tick) / ticksPerFrame;
      for (let i = 0; i < Math.floor(frames); i++) step(world, ticksPerFrame / TICK_HZ);
      step(world, (tick - world.tick) / TICK_HZ);
      drop(world, motion);
    }
    assert.equal(world.over, true);
    assert.deepEqual({
      score: world.score, elapsed: Math.round(world.endedAt * 1000), detail: height(world),
    }, expected);
  }
  assert.deepEqual(replayScale(drops), expected);
  assert.deepEqual(replayScale([...drops]), expected);
});

test("Scale Up retains fractional ticks and ignores invalid frame durations", () => {
  const world = newGame();
  step(world, 0.5 / TICK_HZ);
  for (const dt of [0, -1, NaN, Infinity]) step(world, dt);
  assert.equal(world.tick, 0);
  step(world, 0.5 / TICK_HZ);
  assert.equal(world.tick, 1);
});

test("Scale Up requires strictly increasing drop ticks ending in exactly one miss", () => {
  const invalid = [
    null, "160", [], [-1], [0], [1.5], [NaN], [160, 160], [160, 159],
    drops.slice(0, -1), [...drops, 572], [MAX_RUN_TICKS + 1],
    Array.from({ length: MAX_DROPS + 1 }, (_, i) => i + 1),
  ];
  for (const log of invalid) assert.equal(replayScale(log), null);
});
