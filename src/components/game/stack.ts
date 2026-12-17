// Scale Up: the game logic and canvas renderer. Our own game and art.
//
// A compute block slides back and forth over the stack. Drop it: whatever hangs over the edge is
// sliced off and falls, and the next block is only as wide as what landed. Land one dead on for a
// perfect (+2 and no slice); three perfects in a row and the block grows back a little ("scaling
// law"). Miss the stack completely and the run is over. It speeds up as the stack grows.
//
// World units: the play field is FIELD wide; y counts up from the floor in block heights.

export const FIELD = 100;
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
  // Camera height (in blocks) and a short flash after a perfect.
  cam: number;
  flash: number;
  // Text that pops over the stack ("PERFECT", "SCALING LAW").
  pop: { text: string; t: number } | null;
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
    cam: 0,
    flash: 0,
    pop: null,
    t: 0,
  };
}

export const height = (w: World) => w.stack.length - 1;

// Advance the world by dt seconds.
export function step(w: World, dt: number) {
  w.t += dt;
  if (!w.over) {
    const c = w.cur;
    c.x += c.dir * c.speed * dt;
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
  for (const f of w.falling) {
    f.vy -= GRAVITY * dt;
    f.y += f.vy * dt * 0.12;
    f.x += f.vx * dt;
    f.rot += f.vr * dt;
    f.life -= dt;
  }
  w.falling = w.falling.filter((f) => f.life > 0);
  for (const s of w.sparks) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy -= 14 * dt;
    s.life -= dt;
  }
  w.sparks = w.sparks.filter((s) => s.life > 0);
  const target = Math.max(0, height(w) - 6);
  w.cam += (target - w.cam) * Math.min(1, dt * 5);
  w.flash = Math.max(0, w.flash - dt * 2.5);
  if (w.pop) {
    w.pop.t += dt;
    if (w.pop.t > 0.9) w.pop = null;
  }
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
    w.falling.push({ x: c.x, w: c.w, y, vy: 0, vx: c.dir * 8, rot: 0, vr: c.dir * 1.6, life: 2.4 });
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
    w.pop = { text: grow ? "Scaling law" : w.combo > 1 ? `Perfect ×${w.combo}` : "Perfect", t: 0 };
    if (motion)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        w.sparks.push({ x: block.x + block.w / 2, y: y + 0.5, vx: Math.cos(a) * 26, vy: Math.sin(a) * 2.2 + 1.5, life: 0.6 });
      }
    ev = "perfect";
  } else {
    w.combo = 0;
    block = { x: left, w: overlap, y, perfect: false };
    const cutX = c.x < top.x ? c.x : right;
    const cutW = c.w - overlap;
    if (cutW > 0.05) w.falling.push({ x: cutX, w: cutW, y, vy: 0, vx: (c.x < top.x ? -1 : 1) * 10, rot: 0, vr: (c.x < top.x ? -1 : 1) * 2, life: 2 });
    w.score += 1;
    ev = "cut";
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

export type Kit = { color: string; stripe: string; on: string; abbr: string };

// The tallest visible stack always leaves room for the score above and controls below.
export function createRenderer() {
  let W = 0;
  let H = 0;
  let dpr = 1;
  return {
    resize(w: number, h: number, d: number) {
      W = w;
      H = h;
      dpr = d;
    },
    frame(ctx: CanvasRenderingContext2D, w: World, kit: Kit, font: string, motion: boolean) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const unit = W / (FIELD + 16);
      const ox = unit * 8;
      const floor = H - (H < 500 ? 38 : 50);
      const bh = Math.min(36, floor / 13);
      const sy = (y: number) => floor - (1 + y - w.cam) * bh;
      const flash = motion ? w.flash : 0;

      // Warm overhead lights, camera-tracked grid and track markings.
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#222125");
      bg.addColorStop(0.35, "#111215");
      bg.addColorStop(1, "#0d0e11");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W / 2, 0, 1, W / 2, 0, Math.max(H * .4, W * .5));
      glow.addColorStop(0, "rgba(255,96,28," + (0.18 + flash * .16) + ")");
      glow.addColorStop(1, "rgba(255,96,28,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = "#ffffff0a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = (W / 2) % 32; x < W; x += 32) {
        ctx.moveTo(x + .5, 0);
        ctx.lineTo(x + .5, H);
      }
      for (let y = sy(0) % 32; y < H; y += 32) {
        ctx.moveTo(0, y + .5);
        ctx.lineTo(W, y + .5);
      }
      ctx.stroke();
      ctx.fillStyle = "#ffffff45";
      for (let i = Math.floor(w.cam); i < w.cam + 10; i++) {
        const length = i % 3 ? 6 : 13;
        ctx.fillRect(0, sy(i), length, 1);
        ctx.fillRect(W - length, sy(i), length, 1);
      }
      const base = sy(0) + bh;
      if (base < H) {
        ctx.fillStyle = "#191a1f";
        ctx.fillRect(0, base, W, H - base);
        ctx.fillStyle = "#ff601c";
        ctx.fillRect(0, base, W, 2);
      }

      // Each layer is a server rack with a lit rail, cooling vents and status lights.
      function rack(x: number, y: number, width: number, active: boolean, label = "", perfect = false) {
        if (y > H || y < -bh) return;
        const h = bh - 2;
        ctx.save();
        ctx.translate(x, y);
        const face = ctx.createLinearGradient(0, 0, 0, h);
        if (active) {
          face.addColorStop(0, "#ff935a");
          face.addColorStop(.5, "#ff6825");
          face.addColorStop(1, "#df4300");
        } else {
          face.addColorStop(0, "#40444e");
          face.addColorStop(.5, "#282a30");
          face.addColorStop(1, "#1e2025");
        }
        ctx.fillStyle = face;
        ctx.fillRect(0, 0, width, h);
        ctx.fillStyle = active ? "#ffcc97" : perfect ? "#ffe09a" : kit.color;
        ctx.fillRect(0, 0, width, Math.min(3, h / 5));
        const light = active ? "#20120c" : perfect ? "#ffe09a" : "#f5f7ff";
        if (width > 28 && h >= 10) {
          ctx.fillStyle = light;
          for (let i = 0; i < 3; i++) ctx.fillRect(7 + i * 5, h / 2, 3, 3);
        }
        if (label && width > 82 && h >= 14) {
          ctx.fillStyle = light;
          ctx.font = "bold " + Math.min(12, h * .6) + "px monospace";
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(label, width - 10, h / 2 + 2);
        }
        if (h > 12) {
          ctx.fillStyle = active ? "#95330f" : "#131519";
          for (let i = 31; i < width - (label && width > 82 ? 50 : 9); i += 5) {
            ctx.fillRect(i, h * .3, 2, h * .47);
          }
        }
        ctx.restore();
      }

      for (const b of w.stack) {
        rack(ox + b.x * unit, sy(b.y), b.w * unit, false, b.y ? "L" + b.y : kit.abbr, b.perfect);
      }
      if (motion) for (const f of w.falling) {
        const width = f.w * unit;
        ctx.save();
        ctx.translate(ox + f.x * unit + width / 2, sy(f.y) + bh / 2);
        ctx.rotate(f.rot * .4);
        ctx.globalAlpha = Math.min(1, f.life);
        rack(-width / 2, -bh / 2, width, true);
        ctx.restore();
      }
      if (!w.over) {
        const top = w.stack[w.stack.length - 1];
        const y = sy(top.y + 1);
        const x = ox + top.x * unit;
        const width = top.w * unit;
        ctx.fillStyle = "#ff601c18";
        ctx.fillRect(x, y, width, bh);
        ctx.strokeStyle = "#ff905e94";
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        for (const edge of [x, x + width]) {
          ctx.moveTo(edge, y - bh * .8);
          ctx.lineTo(edge, y + bh);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        rack(ox + w.cur.x * unit, y, w.cur.w * unit, true, kit.abbr);
      }

      for (const s of w.sparks) {
        ctx.globalAlpha = Math.max(0, s.life / .6);
        ctx.fillStyle = "#ffae63";
        ctx.fillRect(ox + s.x * unit - 2, sy(s.y) - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      const scoreSize = Math.round(Math.min(74, W / 5, H * .14));
      const center = W / 2;
      const topMargin = Math.min(26, H * .04);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = "#fff";
      ctx.save();
      ctx.translate(center, topMargin);
      ctx.transform(1, 0, -.14, 1, scoreSize * .07, 0);
      ctx.font = scoreSize + "px " + font;
      ctx.fillText(String(w.score), 0, 0);
      ctx.restore();
      ctx.fillStyle = "#d4d4d8";
      ctx.font = "bold 12px monospace";
      ctx.fillText(height(w) + (height(w) === 1 ? " LAYER" : " LAYERS"), center, topMargin + scoreSize + 5);
      if (w.pop) {
        ctx.globalAlpha = motion ? Math.max(0, Math.min(1, (.9 - w.pop.t) * 3)) : 1;
        ctx.fillStyle = "#ff935a";
        const popSize = Math.min(28, W / 13, bh * .86);
        ctx.font = popSize + "px " + font;
        const rise = motion ? w.pop.t * 18 : 0;
        const popY = Math.max(topMargin + scoreSize + 24, sy(height(w) + 3.3) - rise);
        ctx.fillText(w.pop.text.toUpperCase(), center, popY);
        ctx.globalAlpha = 1;
      }
    },
  };
}
