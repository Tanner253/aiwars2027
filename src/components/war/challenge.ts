// The browser and ranked verifier share exactly one fixed-step simulation.
export const HZ = 60;
export const MAX_INPUTS = 24_000;
export const SHIELDS = 3;
export const OVERDRIVE = 5;
export const RADIUS = 1.7;
const MAX_TICKS = HZ * 9 * 60;

// Six-gate patterns begin and end close enough to join in either direction.
// Independent integer hashes keep random access cheap for the 3D renderer.
const lines = [
  [34, 54, 24, -23, -51, -11],
  [27, -21, -54, -15, 31, 8],
  [30, 51, 25, -18, -50, -4],
  [33, -13, 24, 52, 13, -15],
  [32, 7, -39, -56, -21, 14],
  [29, 55, 16, -33, 13, -12],
];
function mix(i: number) {
  const n = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  const m = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return (m ^ (m >>> 16)) >>> 0;
}

// The opening rings teach the line: dead ahead, a nudge, a short move, then the full pattern.
const warmup = [0, .4, .7];
export function gateX(i: number) {
  if (i < 0) return 0;
  const seed = mix(Math.floor(i / 6));
  const line = lines[(seed >>> 1) % lines.length];
  const jitter = i === 0 ? 0 : mix(i) % 9 - 4;
  const x = (line[i % 6] + jitter) * (seed & 1 ? -1 : 1) / 10;
  return i < warmup.length ? x * warmup[i] : x;
}

const tempos = [43, 39, 35, 31, 27, 24, 23, 22, 21];
// Ten rings a stage through stage 5, then twenty: top speed after about a minute of clean flying.
export function stage(gates: number) {
  return gates < 50 ? 1 + Math.floor(gates / 10) : Math.min(9, 6 + Math.floor((gates - 50) / 20));
}
export function gateDuration(gates: number) {
  return tempos[stage(gates) - 1];
}

export function createRace() {
  return {
    tick:0, gates:0, gateTick:0, x:0, speed:0, bank:0, flash:0, damage:0, boost:0,
    hits:0, streak:0, longest:0, shields:SHIELDS, score:0, lastPoints:0, perfect:false, done:false,
  };
}
type Race = ReturnType<typeof createRace>;

// -1 / 0 / 1 are held steering or coasting. 2..130 select a drag target
// in eighths of a track unit, from -8 through +8.
const clamp = (n: number, limit: number) => Math.max(-limit, Math.min(n, limit));
export const dragControl = (x: number) => 66 + Math.round(clamp(x, 8) * 8);

export function stepRace(s: Race, control: number) {
  if (s.done) return;
  const maxSpeed = .31 + (stage(s.gates) - 1) * .012;
  const target = control > 1 ? clamp(((control - 66) / 8 - s.x) * .30, maxSpeed) : control * maxSpeed;
  s.speed += (target - s.speed) * (target === 0 ? .57 : .43);
  s.x = clamp(s.x + s.speed, 8);
  s.bank = clamp(s.speed / maxSpeed, 1);
  s.flash = Math.max(0, s.flash - .058);
  s.damage = Math.max(0, s.damage - .043);
  s.tick++;
  if (++s.gateTick === gateDuration(s.gates)) {
    const error = Math.abs(s.x - gateX(s.gates));
    s.gates++;
    s.gateTick = 0;
    s.perfect = error <= .55;
    s.lastPoints = 0;
    if (error <= RADIUS) {
      s.hits++;
      s.streak++;
      s.longest = Math.max(s.longest,s.streak);
      s.lastPoints = (s.perfect ? 150 : 100) * (s.streak >= OVERDRIVE ? 2 : 1);
      s.score += s.lastPoints;
      s.flash = 1;
    } else {
      s.shields--;
      s.streak = 0;
      s.damage = 1;
    }
  }
  s.boost = s.streak >= OVERDRIVE ? Math.min(1, s.boost + .08) : Math.max(0, s.boost - .1);
  s.done = s.shields === 0 || s.tick >= MAX_TICKS;
}

export function replayRace(inputs: number[]): { score: number; elapsed: number; detail: number } | null {
  if (!Array.isArray(inputs) || inputs.length > MAX_INPUTS || inputs.length % 2) return null;
  // Canonical change log: one change per tick, no redundant controls or
  // inputs at/after the terminal tick. A held control lasts until changed.
  for (let i = 0; i < inputs.length; i += 2) {
    const tick = inputs[i], control = inputs[i + 1];
    if (!Number.isInteger(tick) || tick < 0 || tick >= MAX_TICKS || (i && tick <= inputs[i - 2])) return null;
    if (!Number.isInteger(control) || control < -1 || control > 130 || control === (i ? inputs[i - 1] : 0)) return null;
  }
  const s = createRace();
  let index = 0, control = 0;
  while (!s.done) {
    if (inputs[index] === s.tick) {
      control = inputs[index + 1];
      index += 2;
    }
    stepRace(s,control);
  }
  if (index !== inputs.length) return null;
  return { score:s.score, elapsed:Math.round(s.tick * 1000 / HZ), detail:s.hits };
}
