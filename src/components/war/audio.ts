type Cue = "hover" | "select" | "launch" | "fire" | "hit" | "finish" | "close";

// Construction is silent and SSR-safe. Only enable(), called during a user gesture,
// creates an audio context. All timing lives on the audio clock.
export function createAudio() {
  let rack: ReturnType<typeof synth> | undefined;
  let disposed = false;

  function visibility() {
    if (rack) rack.pause(document.hidden);
  }
  function disable() {
    if (!rack) return;
    document.removeEventListener("visibilitychange", visibility);
    rack.close();
    rack = undefined;
  }
  return {
    enable() {
      if (disposed || typeof window === "undefined") return;
      if (!rack) {
        let ctx: AudioContext | undefined;
        try {
          const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          if (!Audio) return;
          ctx = new Audio({ latencyHint: "interactive" });
          rack = synth(ctx);
          document.addEventListener("visibilitychange", visibility);
        } catch {
          void ctx?.close().catch(() => {});
          return;
        }
      }
      visibility();
    },
    disable,
    play(event: Cue) {
      if (rack && !document.hidden) rack.play(event);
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
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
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
    pause(hidden: boolean) {
      if (!hidden) return resume();
      for (const source of active) source.stop();
      void ctx.suspend().catch(() => {});
    },
    close() {
      active.clear();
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
          voice(190, 3900, .66, .24, 0, "noise", .31);
          voice(85, 275, .44, .076, 0, "triangle", .27);
          voice(224, 44, .47, .27, .32);
          voice(2150, 170, .38, .16, .32, "noise");
          break;
        case "fire":
          voice(1260, 108, .16, .088, 0, "triangle");
          voice(260, 64, .092, .094);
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
