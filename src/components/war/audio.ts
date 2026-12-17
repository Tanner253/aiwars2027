type Cue = "hover" | "select" | "launch" | "fire" | "hit" | "finish" | "close" | "ring" | "perfect" | "boost" | "damage";

export type RaceSound = {
  enabled: boolean;
  toggle: () => void;
  rack: { current: ReturnType<typeof createAudio> | null };
};

// Construction is silent and SSR-safe. Only enable(), called during a user gesture,
// creates an audio context. All timing lives on the audio clock.
export function createAudio() {
  let rack: ReturnType<typeof synth> | undefined;
  let disposed = false;
  let paused = false;

  function visibility() {
    if (rack) rack.pause(paused || document.hidden);
  }
  function disable() {
    paused = false;
    if (!rack) return;
    document.removeEventListener("visibilitychange", visibility);
    rack.close();
    rack = undefined;
  }
  return {
    enable() {
      if (disposed || typeof window === "undefined") return false;
      if (!rack) {
        let ctx: AudioContext | undefined;
        try {
          const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!Audio) return false;
          ctx = new Audio({ latencyHint: "interactive" });
          rack = synth(ctx);
          document.addEventListener("visibilitychange", visibility);
        } catch {
          void ctx?.close().catch(() => {});
          return false;
        }
      }
      visibility();
      return true;
    },
    disable,
    pause(value: boolean) {
      if (!rack) return;
      paused = value;
      visibility();
    },
    drive(level: number, bank: number, boost: number) {
      if (rack && !paused && !document.hidden) rack.drive(level,bank,boost);
    },
    play(event: Cue) {
      if (rack && !paused && !document.hidden) rack.play(event);
    },
    dispose() {
      disposed = true;
      disable();
    },
  };
}

function synth(ctx: AudioContext) {
  const bus = ctx.createGain();
  bus.gain.value = .54;
  bus.connect(ctx.destination);
  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  // Open fifth with a slow beat between the two bass voices and a breathing overtone.
  for (const [hz, volume] of [[55, .013], [55.72, .009], [82.41, .008], [164.88, .004]]) {
    const drone = ctx.createOscillator();
    drone.frequency.value = hz;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime).linearRampToValueAtTime(volume, ctx.currentTime + 1.6);
    drone.connect(gain).connect(bus);
    drone.start();
  }

  // These continuous voices belong only to an active race. The menu and
  // Scale Up share this synth but never instantiate the engine.
  let drive: ReturnType<typeof engine> | undefined;
  const active = new Set<AudioScheduledSourceNode>();
  const last: Partial<Record<Cue, number>> = {};
  const resume = () => { if (ctx.state !== "running") void ctx.resume().catch(() => {}); };

  // Pitch sweeps and filtered noise share the same click-free envelope.
  function voice(from: number, to: number, duration: number, volume: number, delay = 0,
                 kind: "sine" | "triangle" | "noise" = "sine", attack = .003) {
    const t = ctx.currentTime + delay;
    const envelope = ctx.createGain();
    const source = kind === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
    let pitch: AudioParam;
    if ("buffer" in source) {
      source.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = .8;
      pitch = filter.frequency;
      source.connect(filter).connect(envelope);
    } else {
      source.type = kind === "triangle" ? "triangle" : "sine";
      pitch = source.frequency;
      source.connect(envelope);
    }
    pitch.setValueAtTime(from, t).exponentialRampToValueAtTime(to, t + duration);
    envelope.gain.setValueAtTime(0, t)
      .linearRampToValueAtTime(volume, t + attack)
      .exponentialRampToValueAtTime(.0001, t + duration);
    envelope.connect(bus);
    active.add(source);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      envelope.disconnect();
    };
    source.start(t);
    source.stop(t + duration + .005);
  }

  return {
    drive(level: number, bank: number, boost: number) {
      if (!drive && level) drive = engine(ctx,bus,noise);
      drive?.(level,bank,boost);
    },
    pause(hidden: boolean) {
      if (!hidden) {
        bus.gain.setTargetAtTime(.54,ctx.currentTime,.018);
        return resume();
      }
      bus.gain.setValueAtTime(0,ctx.currentTime);
      for (const source of active) source.stop();
      void ctx.suspend().catch(() => {});
    },
    close() {
      active.clear();
      drive = undefined;
      void ctx.close().catch(() => {});
    },
    play(cue: Cue) {
      resume();
      const now = ctx.currentTime;
      const gap = cue === "hover" ? .075 : cue === "hit" ? .05 : .028;
      if (now - (last[cue] ?? -1) < gap) return;
      last[cue] = now;
      switch (cue) {
        case "hover":
          voice(1720, 1180, .043, .038);
          break;
        case "select":
          voice(1950, 650, .06, .1, 0, "noise");
          voice(660, 660, .105, .079);
          voice(990, 990, .13, .05, .038);
          break;
        case "launch":
          voice(190, 1540, .66, .24, 0, "noise", .31);
          voice(85, 275, .44, .076, 0, "triangle", .27);
          voice(224, 44, .47, .27, .32);
          voice(2150, 170, .38, .16, .32, "noise");
          break;
        case "fire":
          voice(660, 275, .15, .094, 0, "triangle");
          voice(260, 64, .092, .094);
          break;
        case "ring":
        case "perfect":
          voice(115, 63, .14, .091);
          voice(440, 495, .103, .098);
          if (cue === "perfect") voice(660, 660, .2, .071, .045);
          break;
        case "boost":
          voice(92, 175, .38, .14, 0, "triangle", .035);
          voice(210, 1400, .55, .27, 0, "noise", .13);
          [330, 440, 660].forEach((hz, i) => voice(hz, hz, .5, .078, i * .07, "sine", .016));
          break;
        case "damage":
          voice(156, 38, .36, .26, 0, "triangle");
          voice(1060, 134, .32, .40, 0, "noise");
          voice(356, 90, .22, .086, .03, "triangle");
          voice(490, 105, .28, .13, .056, "noise");
          break;
        case "hit":
          voice(4800, 360, .136, .17, 0, "noise");
          voice(198, 48, .2, .18);
          voice(2320, 1760, .08, .033, .012);
          break;
        case "finish":
          [330, 495, 660, 825, 990].forEach((hz, i) => voice(hz, hz, .82, .088, i * .087, "sine", .01));
          voice(165, 165, 1.3, .11, .26, "triangle", .07);
          break;
        case "close":
          voice(980, 320, .16, .068);
          voice(1500, 175, .24, .1, 0, "noise", .045);
      }
    },
  };
}


// Low, slightly detuned layered turbines. Stage changes momentarily drop
// pitch and torque, while steering and boost open up the filtered wind.
function engine(ctx: AudioContext, bus: AudioNode, noise: AudioBuffer) {
  const clutch = ctx.createGain();
  clutch.connect(bus);
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 285;
  tone.Q.value = .38;
  tone.connect(clutch);

  const turbine = (ratio: number, type: OscillatorType) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 51 * ratio;
    gain.gain.value = 0;
    oscillator.connect(gain).connect(tone);
    oscillator.start();
    return { oscillator, gain:gain.gain, ratio };
  };
  const low = turbine(1,"triangle");
  const mid = turbine(2.016,"triangle");
  const boostTone = turbine(1.498,"sine");
  const turbines = [low,mid,boostTone];
  const wind = ctx.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const air = ctx.createBiquadFilter();
  air.type = "bandpass";
  air.Q.value = .85;
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 1550;
  soft.Q.value = .4;
  const level = ctx.createGain();
  level.gain.value = 0;
  const pan = ctx.createStereoPanner?.();
  wind.connect(air).connect(soft).connect(level);
  if (pan) level.connect(pan).connect(clutch);
  else level.connect(clutch);
  wind.start();

  let gear = 0, steering = 0, charge = 0;
  return (stage: number, bank: number, boost: number) => {
    // Avoid scheduling identical automation events on every video frame.
    const turn = Math.round(bank * 10) / 10;
    const power = Math.round(boost * 10) / 10;
    if (stage === gear && steering === turn && power === charge) return;
    const now = ctx.currentTime;
    if (gear && stage > gear) {
      clutch.gain.setValueAtTime(1,now);
      clutch.gain.linearRampToValueAtTime(.43,now+.042);
      clutch.gain.linearRampToValueAtTime(1,now+.19);
      for (const { oscillator } of turbines) {
        oscillator.detune.setValueAtTime(0,now);
        oscillator.detune.linearRampToValueAtTime(-310,now+.056);
        oscillator.detune.linearRampToValueAtTime(0,now+.26);
      }
    }
    gear = stage;
    steering = turn;
    charge = power;
    const speed = stage ? Math.min(1,(stage - 1) / 8) : 0;
    const load = Math.abs(turn);
    const hz = 63 + speed * 27 + power * 14 - load * 4;
    for (const { oscillator, ratio } of turbines) {
      oscillator.frequency.setTargetAtTime(hz * ratio,now,.13);
    }
    low.gain.setTargetAtTime(stage ? .113 + speed * .021 : 0,now,.07);
    mid.gain.setTargetAtTime(stage ? .038 + power * .016 : 0,now,.08);
    boostTone.gain.setTargetAtTime(stage ? power * .052 : 0,now,.11);
    tone.frequency.setTargetAtTime(245 + 115 * speed + 170 * power,now,.13);
    air.frequency.setTargetAtTime(380 + 235 * speed + 200 * load + 240 * power,now,.085);
    level.gain.setTargetAtTime(stage ? .093 + .08 * speed + .14 * load + .075 * power : 0,now,.07);
    pan?.pan.setTargetAtTime(-turn * .37,now,.072);
  };
}
