import type { Team } from "@/config/candidates";
import { emblems } from "./emblems";

export function Emblem({ code }: { code: string }) {
  return emblems[code]?.map(({path,rotation=0,stroke,color},i)=>(
    <path key={i} d={path} transform={`rotate(${rotation} 16 16)`}
      fill={stroke ? "none" : color ?? "currentColor"}
      stroke={stroke ? "currentColor" : undefined} strokeWidth={stroke} />
  ));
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
