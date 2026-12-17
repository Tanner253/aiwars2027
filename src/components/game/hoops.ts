import { TEAMS, type Team } from "@/config/candidates";

// Buzzer Beater: the rules, the physics and the drawing. A side view of one basket. Sixty seconds
// on the clock; every shot comes from a new spot. 2 or 3 points by distance, +1 for a swish, double
// points from the third make in a row, and double again for a shot that drops after the buzzer.
// World units are metres, y up, the floor at y = 0.

export const GAME_SECONDS = 60;
const G = 9.8;
const WORLD_W = 10.4;
// The camera shows x from VIEW_X0 to the far wall.
const VIEW_X0 = 0.7;
const BALL_R = 0.12;
const RIM_Y = 3.05;
const BOARD_X = 9.35;
const BOARD_BOTTOM = 2.95;
const BOARD_TOP = 4.0;
const RIM_BACK = BOARD_X - 0.15;
const RIM_FRONT = RIM_BACK - 0.46;
const RIM_CX = (RIM_BACK + RIM_FRONT) / 2;
const RIM_PT = 0.022;
const RELEASE_Y = 2.15;
const THREE = 5;
const MIN_X = 1;
const MAX_X = 7.4;
const SPEED_MIN = 4;
const SPEED_MAX = 12.5;
export const ANGLE_MIN = 0.2;
export const ANGLE_MAX = 1.45;

export type Kit = { color: string; stripe: string; on: string; abbr: string };
export const kitFor = (t: Team): Kit => ({ color: t.color, stripe: t.stripe, on: t.on, abbr: t.abbr });

export type Aim = { angle: number; power: number };
type Pop = { text: string; x: number; y: number; t: number; color: string; big: boolean };
type Spark = { x: number; y: number; vx: number; vy: number; t: number; color: string };

export type World = {
  t: number;
  clock: number;
  score: number;
  makes: number;
  shots: number;
  streak: number;
  bestStreak: number;
  spotX: number;
  value: 2 | 3;
  ball: { x: number; y: number; vx: number; vy: number; rot: number; spin: number };
  phase: "aim" | "flight";
  shotT: number;
  touched: boolean;
  made: boolean;
  bounces: number;
  resolveAt: number | null;
  atBuzzer: boolean;
  buzzerAt: number | null;
  buzzerBeater: boolean;
  justMade: boolean;
  net: { sway: number; vel: number; pop: number };
  glow: number;
  pops: Pop[];
  sparks: Spark[];
  over: boolean;
  overReason: string;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const speedFor = (power: number) => SPEED_MIN + (SPEED_MAX - SPEED_MIN) * clamp(power, 0, 1);

function placeSpot(w: World, x?: number) {
  w.spotX = x ?? MIN_X + Math.random() * (MAX_X - MIN_X);
  w.value = RIM_CX - w.spotX >= THREE ? 3 : 2;
  w.ball = { x: w.spotX, y: RELEASE_Y, vx: 0, vy: 0, rot: 0, spin: 0 };
  w.phase = "aim";
  w.shotT = 0;
  w.touched = false;
  w.made = false;
  w.bounces = 0;
  w.resolveAt = null;
}

export function newGame(): World {
  const w = {
    t: 0,
    clock: GAME_SECONDS,
    score: 0,
    makes: 0,
    shots: 0,
    streak: 0,
    bestStreak: 0,
    atBuzzer: false,
    buzzerAt: null,
    buzzerBeater: false,
    justMade: false,
    net: { sway: 0, vel: 0, pop: 0 },
    glow: 0,
    pops: [],
    sparks: [],
    over: false,
    overReason: "",
  } as unknown as World;
  placeSpot(w, 5.2);
  return w;
}

export function shoot(w: World, aim: Aim) {
  if (w.over || w.phase !== "aim") return false;
  const v = speedFor(aim.power);
  const a = clamp(aim.angle, ANGLE_MIN, ANGLE_MAX);
  w.ball.vx = Math.cos(a) * v;
  w.ball.vy = Math.sin(a) * v;
  w.ball.spin = -v * 1.4;
  w.phase = "flight";
  w.shots++;
  return true;
}

// The first part of a shot's path, for the aiming dots. Only the start, so it still takes touch.
export function previewPath(w: World, aim: Aim, secs = 0.42, n = 11) {
  const v = speedFor(aim.power);
  const a = clamp(aim.angle, ANGLE_MIN, ANGLE_MAX);
  const pts: { x: number; y: number }[] = [];
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * secs;
    pts.push({ x: w.ball.x + Math.cos(a) * v * t, y: w.ball.y + Math.sin(a) * v * t - 0.5 * G * t * t });
  }
  return pts;
}

function pop(w: World, text: string, x: number, y: number, color: string, big = false) {
  w.pops.push({ text, x, y, t: 0, color, big });
}

function collide(w: World, px: number, py: number, pr: number, rest: number) {
  const b = w.ball;
  const dx = b.x - px;
  const dy = b.y - py;
  const d = Math.hypot(dx, dy);
  const min = BALL_R + pr;
  if (d >= min || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  b.x = px + nx * min;
  b.y = py + ny * min;
  const vn = b.vx * nx + b.vy * ny;
  if (vn >= 0) return;
  b.vx -= (1 + rest) * vn * nx;
  b.vy -= (1 + rest) * vn * ny;
  b.vx *= 0.97;
  b.vy *= 0.97;
  b.spin *= 0.6;
  w.touched = true;
  if (py === RIM_Y) w.net.vel += vn * 0.6;
}

function scoreMake(w: World, fx: boolean) {
  w.made = true;
  w.justMade = true;
  w.resolveAt = w.shotT + 0.9;
  let pts: number = w.value;
  const swish = !w.touched;
  if (swish) pts += 1;
  const fire = w.streak >= 2;
  if (fire) pts *= 2;
  if (w.atBuzzer) {
    pts *= 2;
    w.buzzerBeater = true;
  }
  w.score += pts;
  w.makes++;
  w.streak++;
  w.bestStreak = Math.max(w.bestStreak, w.streak);
  w.net.pop = 1;
  w.net.vel += w.ball.vx * 0.8;
  w.glow = 1;
  pop(w, `+${pts}`, RIM_CX - 0.4, RIM_Y + 0.7, "#ffa62b", true);
  const label = w.atBuzzer ? "Buzzer beater ×2" : fire ? "On fire ×2" : swish ? "Swish +1" : w.value === 3 ? "From downtown" : "";
  if (label) pop(w, label, RIM_CX - 0.4, RIM_Y + 1.25, w.atBuzzer ? "#ff4d5a" : fire ? "#ffd36b" : "#f6f3ec");
  if (fx)
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI;
      const s = 1.5 + Math.random() * 3.5;
      w.sparks.push({ x: RIM_CX, y: RIM_Y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, color: ["#ffa62b", "#f6f3ec", "#ffd36b"][i % 3] });
    }
}

function physics(w: World, h: number, fx: boolean) {
  const b = w.ball;
  const prevY = b.y;
  b.vy -= G * h;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.rot += b.spin * h;
  collide(w, RIM_FRONT, RIM_Y, RIM_PT, 0.5);
  collide(w, RIM_BACK, RIM_Y, RIM_PT, 0.5);
  collide(w, BOARD_X, clamp(b.y, BOARD_BOTTOM, BOARD_TOP), 0.02, 0.6);
  if (b.y < BALL_R) {
    b.y = BALL_R;
    if (b.vy < 0) {
      if (b.vy < -1) w.bounces++;
      b.vy = -b.vy * 0.62;
      b.vx *= 0.8;
      b.spin = -b.vx / BALL_R / 2;
    }
  }
  if (!w.made && w.resolveAt === null && prevY >= RIM_Y && b.y < RIM_Y && b.vy < 0 && b.x > RIM_FRONT + RIM_PT && b.x < RIM_BACK - RIM_PT) scoreMake(w, fx);
}

function end(w: World, reason: string) {
  w.over = true;
  w.overReason = reason;
}

export type GameEvent = "make" | "miss" | "over" | null;

export function step(w: World, dt: number, fx: boolean): GameEvent {
  w.t += dt;
  for (const p of w.pops) p.t += dt;
  w.pops = w.pops.filter((p) => p.t < 1.4);
  for (const s of w.sparks) {
    s.t += dt;
    s.vy -= G * 0.5 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
  }
  w.sparks = w.sparks.filter((s) => s.t < 1);
  const n = w.net;
  n.vel += (-n.sway * 120 - n.vel * 8) * dt;
  n.sway += n.vel * dt;
  n.pop = Math.max(0, n.pop - dt * 2.2);
  w.glow = Math.max(0, w.glow - dt * 1.1);
  if (w.over) {
    if (w.phase === "flight") for (let i = 0, k = Math.ceil(dt * 240); i < k; i++) physics(w, dt / k, false);
    return null;
  }

  if (w.clock > 0) {
    w.clock = Math.max(0, w.clock - dt);
    if (w.clock === 0) {
      w.buzzerAt = w.t;
      if (w.phase === "aim") {
        end(w, "Final buzzer");
        return "over";
      }
      w.atBuzzer = true;
    }
  }
  if (w.phase === "aim") return null;

  for (let i = 0, k = Math.ceil(dt * 240); i < k; i++) physics(w, dt / k, fx);
  w.shotT += dt;
  let ev: GameEvent = null;
  if (w.justMade) {
    w.justMade = false;
    ev = "make";
  }
  const b = w.ball;
  if (!w.made && w.resolveAt === null && (b.x < -0.6 || b.x > WORLD_W + 0.6 || w.bounces >= 2 || w.shotT > 3.4)) {
    w.resolveAt = w.shotT + 0.2;
    w.streak = 0;
    pop(w, w.touched ? "No good" : "Airball", clamp(b.x, 1, 8.4), 1.2, "#9aa3b8");
    ev = "miss";
  }
  if (w.resolveAt !== null && w.shotT >= w.resolveAt) {
    if (w.atBuzzer) {
      end(w, w.buzzerBeater ? "Buzzer beater!" : "Final buzzer");
      return "over";
    }
    placeSpot(w);
  }
  return ev;
}

// ---- Drawing

type View = { s: number; ox: number; floorY: number };

export function createRenderer() {
  let W = 0;
  let H = 0;
  let DPR = 1;
  let bg: HTMLCanvasElement | null = null;
  let bgKey = "";
  let view: View = { s: 1, ox: 0, floorY: 0 };
  const X = (x: number) => view.ox + x * view.s;
  const Y = (y: number) => view.floorY - y * view.s;

  function paintBackground(g: CanvasRenderingContext2D, kit: Kit, font: string) {
    const { s, floorY } = view;
    const sky = g.createLinearGradient(0, 0, 0, floorY);
    sky.addColorStop(0, "#05080f");
    sky.addColorStop(1, "#141e34");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // The crowd in the stands behind the basket.
    const standTop = Math.max(84, floorY - 5.4 * s);

    // The upper deck above the lower bowl, and the rafters with a pennant for every coin team.
    const deckTop = 128;
    let deckSeed = 9;
    const rnd = () => (deckSeed = (deckSeed * 16807) % 2147483647) / 2147483647;
    if (standTop - deckTop > 40) {
      g.fillStyle = "#0b1222";
      g.fillRect(0, deckTop, W, standTop - deckTop);
      for (let i = 0; i < Math.round(W * 1.1); i++) {
        g.fillStyle = `rgba(${200 + rnd() * 55},${195 + rnd() * 45},${185 + rnd() * 50},${0.04 + rnd() * 0.1})`;
        g.fillRect(rnd() * W, deckTop + 6 + rnd() * (standTop - deckTop - 12), 1.4, 1.4);
      }
      g.fillStyle = "#16203a";
      g.fillRect(0, standTop - 8, W, 8);
      g.fillStyle = "rgba(255,166,43,0.55)";
      g.fillRect(0, standTop - 8, W, 1.5);
    }
    const trussY = 84;
    g.strokeStyle = "#2a3350";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, trussY);
    g.lineTo(W, trussY);
    g.moveTo(0, trussY + 7);
    g.lineTo(W, trussY + 7);
    for (let x = 0; x < W; x += 14) {
      g.moveTo(x, trussY);
      g.lineTo(x + 7, trussY + 7);
      g.lineTo(x + 14, trussY);
    }
    g.stroke();
    const penW = Math.min(30, (W - 24) / TEAMS.length - 4);
    const gap = (W - TEAMS.length * penW) / (TEAMS.length + 1);
    TEAMS.forEach((t, i) => {
      const x = gap + i * (penW + gap);
      const y = trussY + 8;
      const ph = penW * 1.6;
      g.fillStyle = t.color;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + penW, y);
      g.lineTo(x + penW, y + ph);
      g.lineTo(x + penW / 2, y + ph - penW * 0.35);
      g.lineTo(x, y + ph);
      g.closePath();
      g.fill();
      g.fillStyle = t.stripe;
      g.fillRect(x, y + 3, penW, Math.max(2, penW * 0.1));
      g.fillStyle = t.on;
      g.font = `${Math.max(7, Math.round(penW * (t.abbr.length > 3 ? 0.3 : 0.38)))}px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(t.abbr, x + penW / 2, y + ph * 0.48);
    });
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
    const standFoot = floorY - 0.95 * s;
    deckSeed = 5;
    for (let i = 0; i < Math.round(W * 1.6); i++) {
      const x = rnd() * W;
      const y = standTop + rnd() * (standFoot - standTop);
      const team = rnd() < 0.1;
      g.fillStyle = team ? kit.color : `rgba(${200 + rnd() * 55},${195 + rnd() * 45},${185 + rnd() * 50},${0.05 + rnd() * 0.14})`;
      g.globalAlpha = team ? 0.35 : 1;
      g.fillRect(x, y, 1.6, 1.6);
    }
    g.globalAlpha = 1;
    // Spotlight haze from above the basket.
    const haze = g.createRadialGradient(X(RIM_CX), 0, 0, X(RIM_CX), 0, H * 0.9);
    haze.addColorStop(0, "rgba(255,241,214,0.16)");
    haze.addColorStop(1, "rgba(255,241,214,0)");
    g.fillStyle = haze;
    g.fillRect(0, 0, W, H);

    // The LED ribbon along the base of the stands.
    const rh = Math.max(14, 0.3 * s);
    g.fillStyle = "#070b14";
    g.fillRect(0, standFoot, W, rh);
    g.fillStyle = "#ffa62b";
    g.font = `${Math.round(rh * 0.72)}px ${font}`;
    g.textBaseline = "middle";
    const label = "MARCH MADNESS 2027  ·  $MADNESS  ·  ";
    const lw = g.measureText(label).width;
    for (let x = -((W * 0.37) % lw); x < W; x += lw) g.fillText(label, x, standFoot + rh / 2 + 1);

    // The floor: stained hardwood with plank seams, the lane in team colours, the 3-point mark.
    const fl = g.createLinearGradient(0, floorY, 0, H);
    fl.addColorStop(0, "#9c6534");
    fl.addColorStop(1, "#4a2c16");
    g.fillStyle = fl;
    g.fillRect(0, floorY, W, H - floorY);
    g.strokeStyle = "rgba(0,0,0,0.22)";
    g.lineWidth = 1;
    for (let x = -W; x < W * 2; x += Math.max(10, 0.35 * s)) {
      g.beginPath();
      g.moveTo(x, floorY);
      g.lineTo(x + (x - W / 2) * 0.5, H);
      g.stroke();
    }
    const slant = (x: number) => x + (x - W / 2) * 0.5;
    const l0 = X(RIM_CX - 4.6);
    const l1 = X(BOARD_X + 0.35);
    g.fillStyle = kit.color;
    g.globalAlpha = 0.55;
    g.beginPath();
    g.moveTo(l0, floorY);
    g.lineTo(l1, floorY);
    g.lineTo(slant(l1), H);
    g.lineTo(slant(l0), H);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(246,243,236,0.75)";
    g.lineWidth = 2;
    for (const x of [X(RIM_CX - THREE), l0, l1]) {
      g.beginPath();
      g.moveTo(x, floorY);
      g.lineTo(slant(x), H);
      g.stroke();
    }
    g.fillStyle = "rgba(246,243,236,0.8)";
    g.font = `${Math.round(Math.max(11, 0.3 * s))}px ${font}`;
    g.textAlign = "center";
    g.fillText("3PT", (X(RIM_CX - THREE) + slant(X(RIM_CX - THREE))) / 2 - 18, floorY + (H - floorY) * 0.5);
    g.textAlign = "left";

    // The basket support: post, arm and padding in team colours.
    const px = X(BOARD_X + 0.72);
    const pw = Math.max(5, 0.16 * s);
    g.fillStyle = "#2a3350";
    g.fillRect(px - pw / 2, Y(3.75), pw, floorY - Y(3.75));
    g.strokeStyle = "#2a3350";
    g.lineWidth = Math.max(3, 0.08 * s);
    g.beginPath();
    g.moveTo(px, Y(3.7));
    g.lineTo(X(BOARD_X + 0.05), Y(3.45));
    g.moveTo(px, Y(3.0));
    g.lineTo(X(BOARD_X + 0.05), Y(3.2));
    g.stroke();
    g.fillStyle = kit.color;
    g.fillRect(px - pw * 1.6, Y(1.3), pw * 3.2, floorY - Y(1.3));
    g.fillStyle = kit.stripe;
    g.fillRect(px - pw * 1.6, Y(1.3), pw * 3.2, Math.max(3, 0.08 * s));
    g.fillStyle = "#151c2e";
    g.fillRect(px - pw * 2.4, floorY - Math.max(6, 0.22 * s), pw * 4.8, Math.max(6, 0.22 * s));
  }

  function resize(w: number, h: number, dpr: number) {
    W = w;
    H = h;
    DPR = dpr;
    const vw = WORLD_W - VIEW_X0;
    const s = Math.min(W / vw, (H - 96) / 5.8);
    // Tall screens lift the court off the bottom edge and show more of the floor.
    const floorY = Math.min(H - Math.max(46, H * 0.11), Math.max(H * 0.64, 120 + 5.6 * s));
    view = { s, ox: (W - vw * s) / 2 - VIEW_X0 * s, floorY };
    bgKey = "";
  }

  function scoreboard(g: CanvasRenderingContext2D, w: World, kit: Kit, font: string) {
    const bw = Math.min(W - 20, 380);
    const bh = 58;
    const x0 = (W - bw) / 2;
    const y0 = 12;
    g.fillStyle = "rgba(7,11,20,0.92)";
    g.strokeStyle = "rgba(255,166,43,0.45)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.roundRect(x0, y0, bw, bh, 10);
    g.fill();
    g.stroke();
    // Home team chip.
    g.fillStyle = kit.color;
    g.beginPath();
    g.roundRect(x0 + 8, y0 + 8, 54, bh - 16, 6);
    g.fill();
    g.fillStyle = kit.on;
    g.font = `${kit.abbr.length > 3 ? 15 : 18}px ${font}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(kit.abbr, x0 + 35, y0 + bh / 2 + 1);
    // Score.
    g.shadowColor = "rgba(255,166,43,0.6)";
    g.shadowBlur = 10;
    g.fillStyle = "#ffa62b";
    g.font = `34px ${font}`;
    g.textAlign = "left";
    g.fillText(String(w.score), x0 + 72, y0 + bh / 2 + 2);
    // Clock.
    const secs = Math.ceil(w.clock);
    const low = w.clock <= 10;
    g.fillStyle = low ? "#ff4d5a" : "#ffa62b";
    g.shadowColor = low ? "rgba(255,77,90,0.7)" : "rgba(255,166,43,0.6)";
    g.font = `34px ${font}`;
    g.textAlign = "center";
    const clock = w.clock < 10 && w.clock > 0 ? w.clock.toFixed(1) : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
    g.fillText(clock, x0 + bw * 0.6, y0 + bh / 2 + 2);
    g.shadowBlur = 0;
    // Shot value and streak.
    g.textAlign = "right";
    g.fillStyle = "rgba(246,243,236,0.6)";
    g.font = `12px ${font}`;
    g.fillText(w.streak >= 2 ? "ON FIRE" : "SHOT", x0 + bw - 12, y0 + 19);
    g.fillStyle = w.streak >= 2 ? "#ffd36b" : "#f6f3ec";
    g.font = `22px ${font}`;
    g.fillText(w.value === 3 ? "3PT" : "2PT", x0 + bw - 12, y0 + 41);
    g.textAlign = "left";
    g.textBaseline = "alphabetic";
  }

  // The shooter: a plain silhouette in the team's jersey and shorts. Arms up to the ball while
  // aiming, a follow-through just after the release, then down.
  function shooter(g: CanvasRenderingContext2D, w: World, kit: Kit) {
    const x = w.spotX;
    const body = "#232c44";
    const jersey = kit.color === "#1c1c1c" || kit.color === "#000e2f" ? kit.stripe : kit.color;
    const trim = jersey === kit.color ? kit.stripe : kit.color;
    const { s } = view;
    g.fillStyle = body;
    g.fillRect(X(x - 0.14), Y(0.9), 0.11 * s, 0.9 * s);
    g.fillRect(X(x + 0.03), Y(0.9), 0.11 * s, 0.9 * s);
    g.fillStyle = jersey;
    g.fillRect(X(x - 0.17), Y(1.0), 0.34 * s, 0.38 * s);
    g.fillRect(X(x - 0.18), Y(1.56), 0.36 * s, 0.62 * s);
    g.fillStyle = trim;
    g.fillRect(X(x - 0.18), Y(1.0), 0.36 * s, Math.max(2, 0.04 * s));
    g.fillRect(X(x - 0.04), Y(1.42), 0.08 * s, 0.2 * s);
    g.fillStyle = body;
    g.beginPath();
    g.arc(X(x), Y(1.71), 0.115 * s, 0, Math.PI * 2);
    g.fill();
    const follow = w.phase === "flight" && w.shotT < 0.6;
    const hand = w.phase === "aim" ? { x: x + 0.02, y: 2.05 } : follow ? { x: x + 0.24, y: 2.22 } : { x: x + 0.16, y: 1.0 };
    g.strokeStyle = body;
    g.lineCap = "round";
    g.lineWidth = Math.max(3, 0.075 * s);
    g.beginPath();
    for (const sx of [-0.15, 0.15]) {
      g.moveTo(X(x + sx), Y(1.5));
      g.lineTo(X(hand.x + sx * 0.35), Y(hand.y));
    }
    g.stroke();
  }

  function ball(g: CanvasRenderingContext2D, w: World) {
    const b = w.ball;
    const r = BALL_R * view.s;
    // Shadow on the floor, smaller the higher the ball.
    const k = clamp(1 - b.y / 6, 0.2, 1);
    g.fillStyle = `rgba(0,0,0,${0.35 * k})`;
    g.beginPath();
    g.ellipse(X(b.x), view.floorY + 3, r * 1.2 * k, r * 0.3 * k, 0, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(X(b.x), Y(b.y));
    const shade = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    shade.addColorStop(0, "#ffb25a");
    shade.addColorStop(0.6, "#e2702a");
    shade.addColorStop(1, "#9c3f12");
    g.fillStyle = shade;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.clip();
    g.rotate(b.rot);
    g.strokeStyle = "rgba(42,18,6,0.85)";
    g.lineWidth = Math.max(1, r * 0.1);
    g.beginPath();
    g.moveTo(-r, 0);
    g.lineTo(r, 0);
    g.moveTo(0, -r);
    g.lineTo(0, r);
    g.moveTo(-r * 0.62, -r);
    g.quadraticCurveTo(-r * 0.12, 0, -r * 0.62, r);
    g.moveTo(r * 0.62, -r);
    g.quadraticCurveTo(r * 0.12, 0, r * 0.62, r);
    g.stroke();
    g.restore();
  }

  function hoop(g: CanvasRenderingContext2D, w: World) {
    const { s } = view;
    // Backboard glass and frame, the shooter's square lit after a make.
    g.fillStyle = "rgba(200,220,255,0.22)";
    g.fillRect(X(BOARD_X), Y(BOARD_TOP), Math.max(4, 0.06 * s), (BOARD_TOP - BOARD_BOTTOM) * s);
    g.strokeStyle = "rgba(246,243,236,0.9)";
    g.lineWidth = 1.5;
    g.strokeRect(X(BOARD_X), Y(BOARD_TOP), Math.max(4, 0.06 * s), (BOARD_TOP - BOARD_BOTTOM) * s);
    if (w.glow > 0) {
      g.save();
      g.shadowColor = `rgba(255,166,43,${w.glow})`;
      g.shadowBlur = 20 * w.glow;
      g.fillStyle = `rgba(255,166,43,${0.8 * w.glow})`;
      g.fillRect(X(BOARD_X) - 1, Y(3.5), Math.max(5, 0.07 * s), 0.45 * s);
      g.restore();
    }
    // Net: strands from the rim to a narrower bottom ring, swinging after a make.
    const len = 0.42 + w.net.pop * 0.14;
    const sway = clamp(w.net.sway, -0.25, 0.25);
    const N = 6;
    const top = (i: number) => ({ x: RIM_FRONT + ((RIM_BACK - RIM_FRONT) * i) / N, y: RIM_Y });
    const at = (i: number, k: number) => ({ x: RIM_FRONT + 0.1 * k + ((RIM_BACK - RIM_FRONT - 0.2 * k) * i) / N + sway * k * k, y: RIM_Y - len * k });
    g.strokeStyle = "rgba(246,243,236,0.8)";
    g.lineWidth = Math.max(1, 0.018 * s);
    g.beginPath();
    for (let i = 0; i <= N; i++) {
      const a = top(i);
      const m = at(Math.min(N, i + 0.5), 0.5);
      const e = at(i, 1);
      g.moveTo(X(a.x), Y(a.y));
      g.lineTo(X(m.x), Y(m.y));
      g.lineTo(X(e.x), Y(e.y));
      const m2 = at(Math.max(0, i - 0.5), 0.5);
      g.moveTo(X(a.x), Y(a.y));
      g.lineTo(X(m2.x), Y(m2.y));
      g.lineTo(X(e.x), Y(e.y));
    }
    for (const k of [0.5, 1]) {
      g.moveTo(X(at(0, k).x), Y(at(0, k).y));
      g.lineTo(X(at(N, k).x), Y(at(N, k).y));
    }
    g.stroke();
    // Rim and its bracket.
    g.save();
    g.strokeStyle = "#ff7a1f";
    g.lineCap = "round";
    g.lineWidth = Math.max(3, 0.05 * s);
    g.shadowColor = `rgba(255,166,43,${0.3 + w.glow * 0.7})`;
    g.shadowBlur = 4 + w.glow * 18;
    g.beginPath();
    g.moveTo(X(RIM_FRONT), Y(RIM_Y));
    g.lineTo(X(BOARD_X), Y(RIM_Y));
    g.stroke();
    g.restore();
  }

  function frame(g: CanvasRenderingContext2D, w: World, kit: Kit, font: string, fx: boolean, aim: Aim | null, hud = true) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    const key = `${W}x${H}@${DPR}:${kit.color}:${kit.stripe}:${font}`;
    if (!bg || key !== bgKey) {
      bg = bg ?? document.createElement("canvas");
      bg.width = Math.round(W * DPR);
      bg.height = Math.round(H * DPR);
      const bgx = bg.getContext("2d")!;
      bgx.setTransform(DPR, 0, 0, DPR, 0, 0);
      paintBackground(bgx, kit, font);
      bgKey = key;
    }
    g.drawImage(bg, 0, 0);
    g.setTransform(DPR, 0, 0, DPR, 0, 0);

    // The shooting spot.
    if (w.phase === "aim" && !w.over) {
      g.strokeStyle = kit.color === "#1c1c1c" ? kit.stripe : kit.color;
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(X(w.spotX), view.floorY + 5, 0.32 * view.s, 0.08 * view.s, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "rgba(246,243,236,0.85)";
      g.font = `${Math.round(Math.max(13, 0.34 * view.s))}px ${font}`;
      g.textAlign = "center";
      g.fillText(w.value === 3 ? "3" : "2", X(w.spotX), view.floorY + 5 + Math.max(22, 0.5 * view.s));
      g.textAlign = "left";
    }

    // Aiming dots and the power meter.
    if (aim && w.phase === "aim" && !w.over) {
      const pts = previewPath(w, aim);
      pts.forEach((p, i) => {
        g.fillStyle = `rgba(255,241,214,${0.85 - i * 0.06})`;
        g.beginPath();
        g.arc(X(p.x), Y(p.y), Math.max(1.6, 3.2 - i * 0.18), 0, Math.PI * 2);
        g.fill();
      });
      const r = BALL_R * view.s + 9;
      g.strokeStyle = "rgba(246,243,236,0.18)";
      g.lineWidth = 4;
      g.beginPath();
      g.arc(X(w.ball.x), Y(w.ball.y), r, Math.PI * 0.75, Math.PI * 2.25);
      g.stroke();
      g.strokeStyle = aim.power > 0.85 ? "#ff4d5a" : "#ffa62b";
      g.beginPath();
      g.arc(X(w.ball.x), Y(w.ball.y), r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(aim.power, 0, 1)));
      g.stroke();
    }

    if (!w.over || w.phase === "aim") shooter(g, w, kit);
    ball(g, w);
    hoop(g, w);

    if (fx)
      for (const s of w.sparks) {
        g.fillStyle = s.color;
        g.globalAlpha = 1 - s.t;
        g.fillRect(X(s.x) - 2, Y(s.y) - 2, 4, 4);
      }
    g.globalAlpha = 1;
    for (const p of w.pops) {
      const a = p.t < 1 ? 1 : 1 - (p.t - 1) / 0.4;
      g.globalAlpha = clamp(a, 0, 1);
      g.fillStyle = p.color;
      g.font = `${p.big ? 34 : 18}px ${font}`;
      g.textAlign = "center";
      g.shadowColor = "rgba(0,0,0,0.6)";
      g.shadowBlur = 6;
      g.fillText(p.text.toUpperCase(), clamp(X(p.x), 70, W - 70), Y(p.y) - p.t * 26);
      g.shadowBlur = 0;
      g.textAlign = "left";
    }
    g.globalAlpha = 1;

    if (hud) scoreboard(g, w, kit, font);

    // The buzzer: a red flash over the court.
    if (fx && w.buzzerAt !== null && w.t - w.buzzerAt < 0.7) {
      g.fillStyle = `rgba(255,77,90,${0.28 * (1 - (w.t - w.buzzerAt) / 0.7)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  return { resize, frame };
}
