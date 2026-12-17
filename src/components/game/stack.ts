// Scale Up: simulation in world units. Our own game and art.
//
// A compute block slides back and forth over the stack. Drop it: whatever hangs over the edge is
// sliced off and falls, and the next block is only as wide as what landed. Land one dead on for a
// perfect (+2 and no slice); three perfects in a row and the block grows back a little ("scaling
// law"). Miss the stack completely and the run is over. It speeds up as the stack grows.
//
// World units: the play field is FIELD wide; y counts up from the floor in block heights.

export const FIELD = 100;
export const TICK_HZ = 120;
export const MAX_RUN_TICKS = 15 * 60 * TICK_HZ;
export const MAX_DROPS = 2_000;
const DT = 1 / TICK_HZ;
const START_W = 56;
const MAX_W = 72;
const PERFECT = 1.6;
const GROW = 4;
const BASE_SPEED = 42;
const SPEED_STEP = 2.1;
const MAX_SPEED = 120;
const GRAVITY = 70;

export type Block = { x: number; w: number; y: number; perfect: boolean };
type Falling = { x: number; w: number; y: number; vy: number; vx: number; rot: number; vr: number; life: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number };

export type World = {
  stack: Block[];
  cur: { x: number; w: number; dir: 1 | -1; speed: number };
  falling: Falling[];
  sparks: Spark[];
  score: number;
  perfects: number;
  combo: number;
  bestCombo: number;
  over: boolean;
  overReason: string;
  endedAt: number;
  landedAt: number;
  tick: number;
  remainder: number;
  // Camera height (in blocks) and a short flash after a perfect.
  cam: number;
  flash: number;
  // Text that pops over the stack ("PERFECT", "SCALING LAW").
  pop: { text: string; t: number } | null;
  award: { text: string; at: number } | null;
  t: number;
};

export function newGame(): World {
  return {
    stack: [{ x: (FIELD - START_W) / 2, w: START_W, y: 0, perfect: false }],
    cur: { x: -START_W, w: START_W, dir: 1, speed: BASE_SPEED },
    falling: [],
    sparks: [],
    score: 0,
    perfects: 0,
    combo: 0,
    bestCombo: 0,
    over: false,
    overReason: "",
    endedAt: 0,
    landedAt: -1,
    tick: 0,
    remainder: 0,
    cam: 0,
    flash: 0,
    pop: null,
    award: null,
    t: 0,
  };
}

export const height = (w: World) => w.stack.length - 1;

// A drop belongs to the last displayed simulation tick. This same motion
// function runs in the browser and during verification, regardless of frame rate.
function moveOneTick(w: World) {
  w.tick++;
  w.t = w.tick / TICK_HZ;
  if (!w.over) {
    const c = w.cur;
    c.x += c.dir * c.speed * DT;
    const lo = -c.w * 0.6;
    const hi = FIELD - c.w * 0.4;
    if (c.x > hi) {
      c.x = hi;
      c.dir = -1;
    } else if (c.x < lo) {
      c.x = lo;
      c.dir = 1;
    }
  }
}

export function step(w: World, seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  // Keep any fraction across animation frames and pauses.
  const ticks = w.remainder + seconds * TICK_HZ;
  const count = Math.floor(ticks + 1e-9);
  w.remainder = ticks - count;
  for (let i = 0; i < count; i++) {
    moveOneTick(w);
    stepEffects(w, DT);
  }
}

function stepEffects(w: World, dt: number) {
  for (const f of w.falling) {
    f.vy -= GRAVITY * dt;
    f.y += f.vy * dt * 0.12;
    f.x += f.vx * dt;
    f.rot += f.vr * dt;
    f.life -= dt;
  }
  if (w.falling.length) w.falling = w.falling.filter((f) => f.life > 0);
  for (const s of w.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy -= 14 * dt;
    s.life -= dt;
  }
  if (w.sparks.length) w.sparks = w.sparks.filter((s) => s.life > 0);
  const target = Math.max(0, height(w) - 6);
  w.cam += (target - w.cam) * Math.min(1, dt * 5);
  w.flash = Math.max(0, w.flash - dt * 2.5);
  if (w.pop) {
    w.pop.t += dt;
    if (w.pop.t > 0.9) w.pop = null;
  }
  if (w.award && w.t - w.award.at > 1.1) w.award = null;
}

// Drop the moving block. Returns "over" when it misses the stack.
export function drop(w: World, motion: boolean): "over" | "perfect" | "cut" | null {
  if (w.over) return null;
  const top = w.stack[w.stack.length - 1];
  const c = w.cur;
  const y = top.y + 1;
  const left = Math.max(c.x, top.x);
  const right = Math.min(c.x + c.w, top.x + top.w);
  const overlap = right - left;

  if (overlap <= 0) {
    if (motion) w.falling.push({ x: c.x, w: c.w, y, vy: 0, vx: c.dir * 8, rot: 0, vr: c.dir * 1.6, life: 2.4 });
    w.over = true;
    w.endedAt = w.t;
    w.overReason = "Missed the stack";
    return "over";
  }

  let block: Block;
  let ev: "perfect" | "cut";
  if (Math.abs(c.x - top.x) <= PERFECT && Math.abs(c.w - top.w) < 0.01) {
    w.combo += 1;
    w.perfects += 1;
    w.bestCombo = Math.max(w.bestCombo, w.combo);
    const grow = w.combo >= 3 && top.w < MAX_W;
    const nw = grow ? Math.min(MAX_W, top.w + GROW) : top.w;
    block = { x: Math.max(0, Math.min(FIELD - nw, top.x - (nw - top.w) / 2)), w: nw, y, perfect: true };
    w.score += 2;
    w.flash = 1;
    w.pop = { text: grow ? `Stack up ×${w.combo}` : w.combo > 1 ? `Perfect ×${w.combo}` : "Perfect", t: 0 };
    if (motion)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        w.sparks.push({ x: block.x + block.w / 2, y: y + 0.5, vx: Math.cos(a) * 26, vy: Math.sin(a) * 2.2 + 1.5, life: 0.6 });
      }
    ev = "perfect";
  } else {
    w.combo = 0;
    w.pop = null;
    block = { x: left, w: overlap, y, perfect: false };
    const cutX = c.x < top.x ? c.x : right;
    const cutW = c.w - overlap;
    if (motion && cutW > 0.05) w.falling.push({ x: cutX, w: cutW, y, vy: 0, vx: (c.x < top.x ? -1 : 1) * 10, rot: 0, vr: (c.x < top.x ? -1 : 1) * 2, life: 2 });
    w.score += 1;
    ev = "cut";
  }
  w.landedAt = w.t;
  if (motion) {
    for (const side of [-1, 1]) {
      const count = block.perfect ? 13 : 6;
      for (let i = 1; i <= count; i++) {
        const speed = (i % 3 + 1) * 7;
        w.sparks.push({
          x: block.x + (side > 0 ? block.w : 0),
          y: block.y,
          vx: side * (speed + i),
          vy: 2.5 + Math.sin(i * 5) * 2.8,
          life: .2 + i * .023,
        });
      }
    }
  }
  w.stack.push(block);
  const dir: 1 | -1 = w.stack.length % 2 ? 1 : -1;
  w.cur = {
    w: block.w,
    dir,
    x: dir > 0 ? -block.w * 0.6 : FIELD - block.w * 0.4,
    speed: Math.min(MAX_SPEED, BASE_SPEED + SPEED_STEP * height(w)),
  };
  return ev;
}

// An accepted recording ends with exactly one miss. Never trust the client's
// score, elapsed time, or layer count. Rendering and particle updates are skipped.
export function replayScale(inputs: number[]): { score: number; elapsed: number; detail: number } | null {
  if (!Array.isArray(inputs) || !inputs.length || inputs.length > MAX_DROPS) return null;
  let prev = 0;
  for (const tick of inputs) {
    if (!Number.isSafeInteger(tick) || tick <= prev || tick > MAX_RUN_TICKS) return null;
    prev = tick;
  }
  const w = newGame();
  for (let i = 0; i < inputs.length; i++) {
    while (w.tick < inputs[i]) moveOneTick(w);
    if (drop(w, false) === "over") {
      if (i !== inputs.length - 1) return null;
      return { score: w.score, elapsed: Math.round(1000 * w.tick / TICK_HZ), detail: height(w) };
    }
  }
  return null;
}
