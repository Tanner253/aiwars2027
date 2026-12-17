import { TEAMS, type Team } from "@/config/candidates";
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
  const index=TEAMS.findIndex(t=>t.abbr===c.abbr);
  return (
    <span aria-hidden="true" className={`driver-icon inline-block shrink-0 ${dim && c.status === "out" ? "grayscale" : ""}`}
      style={{width:size,height:size,backgroundColor:c.color,backgroundPosition:index*25+"% center",borderRadius:square ? "2px" : "10%"}} />
  );
}
