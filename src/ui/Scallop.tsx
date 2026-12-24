/** Carved wooden fringe, the same one that hangs under every window. */
export function Scallop({ flip }: { flip?: boolean }) {
  return (
    <svg className={`scallop ${flip ? "flip" : ""}`} aria-hidden="true" height="44" width="100%">
      <defs>
        <pattern id={flip ? "sc2" : "sc1"} width="56" height="44" patternUnits="userSpaceOnUse">
          <path d="M0 44V28a28 24 0 0 1 56 0V44Z" fill="currentColor" />
          <path d="M28 14l5 9-5 9-5-9Z" className="pip" />
        </pattern>
      </defs>
      <rect width="100%" height="44" fill={`url(#${flip ? "sc2" : "sc1"})`} />
    </svg>
  );
}
