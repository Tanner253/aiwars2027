import { useId } from "react";

// The shared ink silhouette keeps the counters dark over moving traffic.
export default function Title({ className }: { className?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paint = (name: string) => `url(#${id}-${name})`;
  return (
    <svg
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1040 424"
      role="img"
      aria-label="AI Wars 2027"
      fillRule="evenodd"
      strokeLinejoin="round"
    >
      <defs>
        <linearGradient id={`${id}-chrome`} x2="0" y2="1">
          <stop stopColor="#a4dcff" />
          <stop offset=".08" stopColor="#fff" />
          <stop offset=".37" stopColor="#f6fdff" />
          <stop offset=".48" stopColor="#cde8ff" />
          <stop offset=".485" stopColor="#618dd7" />
          <stop offset=".535" stopColor="#86c4ff" />
          <stop offset=".79" stopColor="#ecfdff" />
          <stop offset=".94" stopColor="#fff" />
          <stop offset="1" stopColor="#98ccff" />
        </linearGradient>
        <linearGradient id={`${id}-flare`} x2="0" y2="1">
          <stop stopColor="#fff8ac" />
          <stop offset=".12" stopColor="#ffed38" />
          <stop offset=".5" stopColor="#ffcc00" />
          <stop offset=".53" stopColor="#ff9a00" />
          <stop offset="1" stopColor="#ff5b00" />
        </linearGradient>
        <path id={`${id}-a`} d="M0 184 42 18 63 0H124L155 184H101L98 152H58L51 184ZM65 115H94L88 52H81Z" />
        <g id={`${id}-letters`} transform="translate(78 20) skewX(-15) scale(1 1.11)">
          <use href={`#${id}-a`} />
          <path d="M166 0H218V159L196 184H166Z" />
          <path d="M262 0H319L326 105 350 13H395L418 105 427 0H484L456 165 436 184H396L372 107 347 184H287Z" />
          <use href={`#${id}-a`} x="460" />
          <path d="M627 184V0H747L774 26V97L743 123 780 184H714L686 130H680V184ZM680 42V88H711L722 78V49L714 42Z" />
          <path d="M940 0H820L793 29V85L818 108H886V131L880 139H790V184H909L940 154V92L914 68H848V49L854 43H923L940 23Z" />
        </g>
        <path id={`${id}-two`} d="M1 42V20L21 0H90L109 19V54L41 96H109V126H0V83L73 37V30H36V42Z" />
        <g id={`${id}-year`} transform="translate(305 237) skewX(-17) scale(1.04 1.14)">
          <use href={`#${id}-two`} />
          <path d="M122 20 142 0H212L232 20V106L212 126H142L122 106ZM159 36V90L165 96H189L195 90V36L189 30H165Z" />
          <use href={`#${id}-two`} x="245" />
          <path d="M366 0H473V28L419 126H377L434 32H366Z" />
        </g>
        <path id={`${id}-wings`} d="M21 251H282L272 282H103ZM90 295H268L260 321H160ZM166 334H256L249 357ZM807 251H1017L973 282H797ZM793 295H937L877 321H785ZM781 334H848L774 357Z" />
        <mask id={`${id}-polish`} maskUnits="userSpaceOnUse" x="0" y="0" width="1040" height="240">
          <use href={`#${id}-letters`} fill="white" />
        </mask>
        <g id={`${id}-outline`}>
          <path d="M135 37H930L961 113 915 224H778L686 366H273L256 277 234 229H42Z" />
          <use href={`#${id}-letters`} />
          <use href={`#${id}-wings`} />
          <use href={`#${id}-year`} />
        </g>
      </defs>

      <use href={`#${id}-outline`} y="13" fill="#070922" stroke="#070922" strokeWidth="37" />
      <use href={`#${id}-outline`} y="12" fill="#ff136a" stroke="#ff136a" strokeWidth="29" />
      <use href={`#${id}-outline`} y="2" fill="#090f32" stroke="#090f32" strokeWidth="28" />
      <use href={`#${id}-letters`} y="5" fill="#1c3b75" stroke="#193468" strokeWidth="6" />
      <use href={`#${id}-letters`} fill={paint("chrome")} stroke="#fff" strokeWidth="3" />
      <path
        mask={paint("polish")}
        d="M43 220 201 20H249L89 220ZM103 220 260 20H272L115 220ZM378 220 535 20H577L421 220ZM454 220 612 20H628L470 220ZM730 220 888 20H920L763 220ZM778 220 935 20H947L790 220Z"
        fill="white" opacity=".28"
      />
      <use href={`#${id}-wings`} fill={paint("flare")} stroke="#ffde36" strokeWidth="2" />
      <use href={`#${id}-year`} y="5" fill="#c92720" stroke="#cf2e1c" strokeWidth="4" />
      <use href={`#${id}-year`} fill={paint("flare")} stroke="#fff39c" strokeWidth="3" />
    </svg>
  );
}
