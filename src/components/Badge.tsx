// The $AIWARS mark: two code brackets facing off, a violet one and a cyan one, with a hot pink
// spark between them, on a black tile with a violet rim. Drawn by us; brand/render.js draws the
// same artwork for the PNG logo, icons and banners.
export default function Badge({ size = 48, className = "" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} aria-hidden="true">
      <rect x="5" y="5" width="190" height="190" rx="44" fill="#07060b" stroke="#6d35ff" strokeWidth="6" />
      <g fill="none" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
        <path d="M76 58L34 100L76 142" stroke="#8b5cff" />
        <path d="M124 58L166 100L124 142" stroke="#35e8d5" />
      </g>
      <path d="M114 28L78 108H99L86 172L126 86H104L124 28Z" fill="#ff3d71" stroke="#07060b" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
}
