import { Stripes } from "./Brand";

export default function PageHero({
  kicker, title, subtitle, children, aside, titleClass = "",
}: {
  variant?: "hoop" | "volt" | "cobalt";
  kicker?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  titleClass?: string;
}) {
  return (
    <section className={aside ? "page-head with-side" : "page-head"}>
      <div className="wrap">
        <div className="min-w-0">
          {kicker && <div className="eyebrow section-tag"><Stripes />{kicker}</div>}
          <h1 className={"font-display " + titleClass}>{title}</h1>
          {subtitle && <div className="subtitle">{subtitle}</div>}
          {children}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </section>
  );
}
