import type { Team } from "@/config/candidates";

// Original team emblems. Distinct silhouettes remain recognizable in monochrome.
function Emblem({ code }: { code: string }) {
  switch (code) {
    case "OAI": return <g fill="none" stroke="currentColor" strokeWidth="2.2">
      {[0,1,2,3,4].map(i => <rect key={i} x="11" y="2.7" width="10" height="17" rx="5" transform={`rotate(${i*72} 16 16)`}/>)}
    </g>;
    case "ANT": return <path d="M1 26 11 6h5L8 26zm11 0 6-13 6 13zm6-20h5l9 20h-5z"/>;
    case "GOO": return <g>
      {["#ff735c","#ffd34a","#44cf89","#4489ff"].map((x,i) =>
        <path key={x} d="M15 2A14 14 0 0 0 2 15H9A7 7 0 0 1 15 9Z" fill={x} transform={`rotate(${90*i} 16 16)`}/>)}
      <circle cx="16" cy="16" r="4" fill="#4489ff" />
    </g>;
    case "META": return <path d="M2 8q3-5 9 0l5 5 5-5q6-5 9 0v16q-3 5-9 0l-5-5-5 5q-6 5-9 0z"/>;
    case "XAI": return <path d="M3 27 22 5h7L10 27zm0-22h7l5 6-4 4zm14 16 4-5 8 11h-7z"/>;
    default: return null;
  }
}

export default function TeamBadge({ c, size = 44, square = false, dim = true }: {
  c: Pick<Team, "abbr" | "color" | "stripe" | "on" | "status">;
  size?: number;
  square?: boolean;
  dim?: boolean;
}) {
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center ${dim && c.status === "out" ? "grayscale" : ""}`}
      style={{ width: size, height: size, borderRadius: square ? "28%" : "50%", color: c.on, background: c.color, boxShadow: "inset 0 0 0 1px #ffffff1a" }}>
      <svg width="70%" height="70%" viewBox="0 0 32 32" fill="currentColor"><Emblem code={c.abbr} /></svg>
    </span>
  );
}
