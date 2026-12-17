export function SymbolMark({ size = 40 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size * .74} viewBox="0 0 58 43" fill="currentColor">
      <path d="M0 38 20 5h9l-1 18L39 5h8L27 38h-8l1-18L9 38zM31 38 51 5h7L38 38z" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <SymbolMark size={47} />
      <span>AI Wars</span>
    </span>
  );
}

export function Stripes() {
  return <span className="stripes" aria-hidden="true"><i /><i /><i /></span>;
}
