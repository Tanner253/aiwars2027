// Countdown digit tile: a paper card with the number set big. Keyed by value so each change replays the flip.
export default function FlipTile({ value, unit, size = "md" }: { value: string; unit: string; size?: "md" | "lg" }) {
  return (
    <div className="relative min-w-0 flex-1 overflow-hidden rounded-xl border-2 border-edge bg-night">
      <div
        key={value}
        className={`animate-flip-in px-1 pb-1 pt-2 text-center font-display font-black leading-none tracking-[-0.01em] tabular-nums ${
          size === "lg" ? "text-[clamp(38px,6vw,68px)]" : "text-[clamp(24px,4vw,40px)]"
        }`}
      >
        {value}
      </div>
      <div className="border-t-2 border-edge bg-royal py-1 text-center font-narrow text-[12px] font-bold uppercase leading-none tracking-[0.1em] text-snow sm:text-[13px]">
        {unit}
      </div>
    </div>
  );
}
