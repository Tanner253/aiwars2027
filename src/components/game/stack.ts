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
    cam: 0,
    flash: 0,
    pop: null,
    t: 0,
  };
}

export const height = (w: World) => w.stack.length - 1;

// Advance the world by dt seconds. Returns "over" on the frame the run ends.
export function step(w: World, dt: number): "over" | null {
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
  return null;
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

// Draws a frame. Screen y = floor at the bottom, the camera following the top of the stack.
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
    frame(ctx: CanvasRenderingContext2D, w: World, kit: Kit, font: string, motion: boolean, dim = false) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const unit = W / (FIELD + 16);
      const bh = Math.max(14, Math.min(30, H / 15));
      const ox = unit * 8;
      const floor = H - bh * 2.2;
      const sy = (y: number) => floor - (y - w.cam) * bh;

      // Background: night, a violet glow, a grid that scrolls with the camera.
      ctx.fillStyle = "#07060b";
      ctx.fillRect(0, 0, W, H);
      const g = ctx.createRadialGradient(W / 2, H * 0.15, 10, W / 2, H * 0.15, H * 0.9);
      g.addColorStop(0, `rgba(109,53,255,${0.28 + w.flash * 0.25})`);
      g.addColorStop(1, "rgba(109,53,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(255,255,255,0.05)";
      ctx.lineWidth = 1;
      const step = 32;
      const off = ((w.cam * bh) % step + step) % step;
      ctx.beginPath();
      for (let x = (W / 2) % step; x < W; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, H);
      }
      for (let y = off; y < H; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(W, y + 0.5);
      }
      ctx.stroke();

      // The floor: a server-room plinth.
      const fy = sy(0) + bh;
      if (fy < H) {
        ctx.fillStyle = "#13101c";
        ctx.fillRect(0, fy, W, H - fy);
        ctx.fillStyle = "#35e8d5";
        ctx.fillRect(0, fy, W, 2);
      }

      const drawBlock = (x: number, y: number, bw: number, alpha = 1, perfect = false, label = "") => {
        const px = ox + x * unit;
        const py = sy(y);
        const pw = bw * unit;
        if (py > H + bh || py < -bh) return;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = kit.color;
        ctx.fillRect(px, py, pw, bh - 2);
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(px, py + (bh - 2) * 0.62, pw, (bh - 2) * 0.38);
        ctx.fillStyle = kit.stripe;
        ctx.fillRect(px, py, Math.min(pw, 4), bh - 2);
        // Status lights.
        if (pw > 34) {
          ctx.fillStyle = perfect ? "#35e8d5" : kit.on;
          for (let i = 0; i < 3; i++) ctx.fillRect(px + 9 + i * 7, py + (bh - 2) / 2 - 2, 4, 4);
        }
        if (label && pw > 70) {
          ctx.fillStyle = kit.on;
          ctx.globalAlpha = alpha * 0.75;
          ctx.font = `700 ${Math.round(bh * 0.5)}px ${font}`;
          ctx.textAlign = "right";
          ctx.textBaseline = "middle";
          ctx.fillText(label, px + pw - 8, py + (bh - 2) / 2 + 1);
        }
        ctx.globalAlpha = 1;
      };

      for (const b of w.stack) drawBlock(b.x, b.y, b.w, 1, b.perfect, b.y ? `L${b.y}` : kit.abbr);

      for (const f of w.falling) {
        const px = ox + f.x * unit;
        const py = sy(f.y);
        ctx.save();
        ctx.translate(px + (f.w * unit) / 2, py + bh / 2);
        ctx.rotate(f.rot * 0.2);
        ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
        ctx.fillStyle = kit.color;
        ctx.fillRect((-f.w * unit) / 2, -bh / 2, f.w * unit, bh - 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }

      if (!w.over && !dim) {
        const top = w.stack[w.stack.length - 1];
        // A guide showing where the top block's edges are.
        ctx.strokeStyle = "rgba(53,232,213,0.35)";
        ctx.setLineDash([4, 5]);
        ctx.beginPath();
        ctx.moveTo(ox + top.x * unit + 0.5, sy(top.y + 1));
        ctx.lineTo(ox + top.x * unit + 0.5, sy(top.y + 1) - bh * 1.6);
        ctx.moveTo(ox + (top.x + top.w) * unit - 0.5, sy(top.y + 1));
        ctx.lineTo(ox + (top.x + top.w) * unit - 0.5, sy(top.y + 1) - bh * 1.6);
        ctx.stroke();
        ctx.setLineDash([]);
        drawBlock(w.cur.x, top.y + 1, w.cur.w, 1);
      }

      for (const s of w.sparks) {
        ctx.globalAlpha = Math.max(0, s.life / 0.6);
        ctx.fillStyle = "#35e8d5";
        ctx.fillRect(ox + s.x * unit - 2, sy(s.y) - 2, 4, 4);
      }
      ctx.globalAlpha = 1;

      // HUD: the height, and the pop text.
      if (!dim) {
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillStyle = "#f2f0fa";
        ctx.font = `700 ${Math.round(Math.min(64, W / 6.5))}px ${font}`;
        ctx.fillText(String(w.score), W / 2, 18);
        ctx.font = `700 12px ${font}`;
        ctx.fillStyle = "rgba(242,240,250,0.55)";
        ctx.fillText(`${height(w)} LAYERS`, W / 2, 18 + Math.min(64, W / 6.5) + 4);
        if (w.pop) {
          const a = motion ? Math.min(1, (0.9 - w.pop.t) * 3) : 1;
          const rise = motion ? w.pop.t * 30 : 0;
          ctx.globalAlpha = Math.max(0, a);
          ctx.fillStyle = "#35e8d5";
          ctx.font = `700 ${Math.round(Math.min(30, W / 13))}px ${font}`;
          ctx.fillText(w.pop.text.toUpperCase(), W / 2, sy(height(w) + 3) - rise);
          ctx.globalAlpha = 1;
        }
      }
      if (dim) {
        ctx.fillStyle = "rgba(7,6,11,0.35)";
        ctx.fillRect(0, 0, W, H);
      }
    },
  };
}
