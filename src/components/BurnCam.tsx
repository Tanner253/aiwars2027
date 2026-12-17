"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SITE } from "@/config/site";
import { fmtCompact, fmtNum, fmtPct } from "@/lib/format";
import { useMarket } from "@/lib/market-context";
import { CycleTimer } from "./Countdown";
import styles from "./BurnCam.module.css";

// Small, tileable noise field for the heat currents. A fixed-size texture
// keeps the number of samples independent of the device pixel ratio.
function makePlasma() {
  const size = 144;
  const texture = document.createElement("canvas");
  texture.width = texture.height = size;
  const ctx = texture.getContext("2d");
  if (!ctx) return;
  const pixels = ctx.createImageData(size, size);
  const field = Float32Array.from({ length: 4096 }, () => Math.random() * 2 - 1);
  const sample = (x: number, y: number) => field[(x & 63) + ((y & 63) << 6)];
  function noise(x: number, y: number) {
    const u = Math.floor(x), v = Math.floor(y);
    const a = x - u, b = y - v;
    const fx = a * a * (3 - 2 * a), fy = b * b * (3 - 2 * b);
    return (sample(u,v) * (1-fx) + sample(u+1,v) * fx) * (1-fy)
      + (sample(u,v+1) * (1-fx) + sample(u+1,v+1) * fx) * fy;
  }

  return (time: number, boost: number) => {
    for (let row = 0; row < size; row++) {
      const h = 1 - row / size;
      const drift = h * .24 * Math.sin(h * 8 - time * 2.1);
      for (let col = 0; col < size; col++) {
        const x = 2 * col / size - 1;
        const curl = noise(2*x + time*.4, h*3 - time*1.4);
        const axis = x + drift + (.10 + .22*h) * curl;
        const wave = noise(axis*5, h*4 - time*2.3);
        const eddy = noise(axis*11 + wave*.74, h*8 - time*4);
        const ripple = noise(axis*21 + eddy, h*13 - time*5);
        const heat = .98 + boost*.15 - h - Math.abs(axis) * (1.22 - .35*h)
          - .18*Math.abs(x) + .31*wave + .18*eddy + .10*curl + .10*ripple;
        const i = (row*size + col)*4;
        pixels.data[i] = heat*830 + 133;
        pixels.data[i+1] = heat*410 - 17;
        pixels.data[i+2] = heat*heat*heat*390;
        pixels.data[i+3] = heat*1560;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    return texture;
  };
}

function BurnDial({ percentage, paused }: { percentage: number; paused: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const rotor = useRef<SVGGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frozen = useRef(paused);
  const restart = useRef(() => {});
  useEffect(() => { frozen.current = paused; restart.current(); }, [paused]);

  useEffect(() => {
    const dial = stage.current!;
    const fan = rotor.current!;
    const layer = canvas.current!;
    const meter = dial.closest("section")!;
    const ctx = layer.getContext("2d");
    const plasma = makePlasma();
    if (!ctx || !plasma) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0, y = 0, targetX = 0, targetY = 0, active = false, boost = 0;
    let phase = 0, angle = 0, prior = 0, frame = 0, visible = false;
    const sparks = Array.from({length: 50}, () => ({
      seed: Math.random(), angle: Math.random()*Math.PI*2, speed: .4+Math.random()*.86,
    }));
    ctx.setTransform(2,0,0,2,224,224);

    function draw(dt: number) {
      const ease = 1 - Math.exp(-dt*8);
      boost += (Number(active)-boost)*ease;
      x += (targetX-x)*ease;
      y += (targetY-y)*ease;
      phase += dt*(.77+boost*.68);
      angle = (angle + dt*(16+boost*62)) % 360;
      fan.style.transform = `rotate(${angle}deg)`;
      dial.style.transform = `rotateX(${-y*11}deg) rotateY(${x*14}deg)`;
      const c = ctx!;
      c.clearRect(-112,-112,224,224);
      c.save();
      c.beginPath();
      c.arc(0,0,54,0,Math.PI*2);
      c.clip();
      c.drawImage(plasma!(phase,boost),-54,-54,108,108);
      c.restore();

      // The luminous arcs sit inside the fan, away from the supply scale.
      c.save();
      c.globalCompositeOperation = "lighter";
      c.lineCap = "round";
      c.shadowColor = "#ff4500";
      c.shadowBlur = 10;
      for (let i = 0; i < 4; i++) {
        const a = phase*.73 + i*Math.PI/2;
        const length = .3 + .18*Math.sin(phase*2+i) + .42*boost;
        c.beginPath();
        c.arc(0,0,56,a,a+length);
        c.strokeStyle = "#ff641c";
        c.lineWidth = 1.2 + boost;
        c.stroke();
        if (boost > .05) {
          c.beginPath();
          for (let j = 0; j <= 14; j++) {
            const r = 56 + boost*Math.sin(j*Math.PI/14)*(5 + Math.sin(j*42+phase*30)*3);
            const t = a + j*length/14;
            c.lineTo(r*Math.cos(t), r*Math.sin(t));
          }
          c.lineWidth = .8;
          c.strokeStyle = `rgba(255,140,34,${boost})`;
          c.stroke();
        }
      }
      c.shadowBlur = 0;
      for (const [i,spark] of sparks.entries()) {
        const age = (spark.seed + phase*spark.speed) % 1;
        const arc = spark.angle + age*.5;
        const r = 34 + age*(36 + boost*37);
        const strength = Math.sin(age*Math.PI) * (i < 14 ? .86 : boost);
        if (strength < .05) continue;
        c.beginPath();
        c.moveTo(Math.cos(arc)*r, Math.sin(arc)*r);
        c.lineTo(Math.cos(arc-.02)*(r-2-boost*2),Math.sin(arc-.02)*(r-2-boost*2));
        c.lineWidth = spark.speed;
        c.strokeStyle = `rgba(255,164,66,${strength})`;
        c.stroke();
      }
      c.restore();
    }

    function animate(now: number) {
      frame = 0;
      if (!visible || document.hidden || motion.matches || frozen.current) {
        prior = 0;
        return;
      }
      if (now-prior >= 1000/30 - 1) {
        draw(Math.min(.08,(now-prior)/1000));
        prior = now;
      }
      frame = requestAnimationFrame(animate);
    }
    function resume() {
      if (!frame) frame = requestAnimationFrame(animate);
    }
    function move(e: PointerEvent) {
      if (motion.matches || frozen.current) return;
      const box = meter.getBoundingClientRect();
      targetX = 2*(e.clientX-box.left)/box.width-1;
      targetY = 2*(e.clientY-box.top)/box.height-1;
      if (e.type === "pointerdown") boost = 1;
      active = true;
    }
    function leave() { targetX = targetY = 0; active = false; }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      resume();
    });
    observer.observe(dial);
    restart.current = resume;
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change",resume);
    meter.addEventListener("pointermove", move);
    meter.addEventListener("pointerdown", move);
    meter.addEventListener("pointerleave", leave);
    meter.addEventListener("pointercancel", leave);
    draw(0);
    dial.dataset.ready = "true";
    layer.style.opacity = "1";
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("visibilitychange",resume);
      motion.removeEventListener("change",resume);
      meter.removeEventListener("pointermove", move);
      meter.removeEventListener("pointerdown", move);
      meter.removeEventListener("pointerleave", leave);
      meter.removeEventListener("pointercancel", leave);
    };
  }, []);

  return (
    <div className={styles.dial} ref={stage} aria-hidden="true">
      <svg viewBox="-112 -112 224 224">
        <defs>
          <linearGradient id="steel" x1=".25" y1="0" x2=".75" y2="1">
            <stop stopColor="#909296"/><stop offset=".18" stopColor="#303238"/>
            <stop offset=".5" stopColor="#111216"/><stop offset=".8" stopColor="#37363a"/>
            <stop offset="1" stopColor="#101114"/>
          </linearGradient>
          <radialGradient id="hot-blade" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="85">
            <stop offset=".65" stopColor="#ff5911"/><stop offset=".78" stopColor="#5e3020"/>
            <stop offset=".91" stopColor="#333139"/><stop offset="1" stopColor="#16171a"/>
          </radialGradient>
          <radialGradient id="plasma">
            <stop stopColor="#8b2605"/><stop offset=".6" stopColor="#5b1704"/>
            <stop offset=".87" stopColor="#360c01"/><stop offset="1" stopColor="#ff5c0f"/>
          </radialGradient>
        </defs>
        <circle r="109" fill="url(#steel)" stroke="#ffffff18" />
        <circle r="105" fill="#090a0c" stroke="#000b" strokeWidth="2" />
        <circle r="86" fill="url(#steel)" />
        <circle r="83" fill="#08090a" />
        <g ref={rotor}>
          {Array.from({length:18}, (_,i) => (
            <g key={i} transform={`rotate(${i*20})`}>
              <path d="M-13 -81Q3 -77 26 -53L12 -57Q-6 -71 -31 -76Z" fill="url(#hot-blade)" />
              <path d="M-13 -81Q3 -77 26 -53" stroke="#ffffff42" fill="none" />
            </g>
          ))}
        </g>
        <circle r="59" fill="#190905" stroke="#ff804452" strokeWidth="2" />
        <circle r="55" fill="url(#plasma)" stroke="#ff7d2f" />
        <path className={styles.fallback} d="M4 -36C7 -16 -12 -19 -11 2Q-18 -4 -17 -12C-35 10 -21 32 0 32C24 32 33 5 16 -18Q17 -6 11 -2C15 -18 12 -27 4 -36Z" fill="#ffb343" />
      </svg>
      <canvas ref={canvas} width="448" height="448" />
      <svg viewBox="-112 -112 224 224" className={styles.glass}>
        <defs>
          <linearGradient id="burn-glass" x1=".15" y1="0" x2=".55" y2="1">
            <stop stopColor="#ffffff70"/><stop offset=".43" stopColor="#ffffff00"/>
            <stop offset=".47" stopColor="#ffffff15"/><stop offset=".48" stopColor="#00000015"/>
            <stop offset="1" stopColor="#24100200"/>
          </linearGradient>
        </defs>
        <circle r="53" fill="url(#burn-glass)" />
        <path d="M-43 -22A49 49 0 0 1 -10 -47" stroke="#ffffff70" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* This scale is fixed to the case and only changes with the actual supply. */}
        <circle r="96" fill="none" stroke="#ffffff3d" pathLength="100" strokeDasharray=".61 .39" strokeWidth="9" />
        <circle r="96" fill="none" stroke="#ffffff9a" pathLength="100" strokeDasharray=".61 9.39" strokeWidth="9" />
        <circle transform="rotate(-90)" r="96" fill="none" stroke="var(--accent)" pathLength="100"
          strokeDasharray={`${Math.min(100,Math.max(0,percentage))} 100`} strokeWidth="9" />
      </svg>
    </div>
  );
}

export default function BurnCam() {
  const [paused, setPaused] = useState(false);
  const { stats, statsFailed, mints, loaded } = useMarket();
  const burned = stats?.totalBurned ?? 0;
  const percentage = (burned / SITE.totalSupply) * 100;
  const hasData = !!stats && (burned > 0 || stats.cycles > 0);
  const offline = statsFailed && !!mints.main;
  const timer = !statsFailed && stats?.nextCycleAt;
  return (
    <section className={`panel ${styles.meter}`} aria-label="Burn meter">
      <button type="button" className={styles.pause} onClick={() => setPaused(v => !v)}
        aria-label={paused ? "Play burn meter animation" : "Pause burn meter animation"}>
        {paused ? <Play size={15}/> : <Pause size={15}/>}
      </button>
      <div className={styles.readout}>
        <BurnDial percentage={percentage} paused={paused} />
        <div aria-live="polite">
          <h2 className="eyebrow">{hasData ? `$${SITE.ticker} burned` : "Burn meter"}</h2>
          <p className={`font-display ${styles.amount}`}>
            {!loaded ? "—" : hasData ? fmtCompact(burned) : offline ? "Offline" : "Standby"}
          </p>
          <p className="text-[13px] leading-relaxed text-fog sm:text-sm">
            {!loaded ? "Loading supply…" : hasData ? (
              <>{percentage > 0 && percentage < 0.01 ? "<0.01%" : fmtPct(percentage, false)} of supply{statsFailed && " · Last known"}</>
            ) : offline ? "Supply unavailable" : mints.main ? "Awaiting the first burn" : "Burns start at launch"}
          </p>
        </div>
      </div>
      <dl className={styles.foot}>
        <div>
          <dt className="eyebrow">Initial supply</dt>
          <dd>{fmtNum(SITE.totalSupply)}</dd>
        </div>
        <div>
          <dt className="eyebrow">{timer ? "Next cycle" : "Cycle time"}</dt>
          <dd>
            {timer && stats ? <CycleTimer next={timer} intervalMs={stats.cycleIntervalMs} /> : "5 min"}
          </dd>
        </div>
      </dl>
    </section>
  );
}
