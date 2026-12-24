import { useEffect, useRef, useState } from "react";

/**
 * The page transition: four carved shutters fold shut over the screen,
 * the page behind them is swapped, then they fold open again in a rush of bubbles.
 */
export function Roshan({ target, onShut, instant }: { target: number; onShut: () => void; instant: boolean }) {
  const [phase, setPhase] = useState<"open" | "shut">("open");
  const [run, setRun] = useState(0);
  const first = useRef(true);
  const shut = useRef(onShut);
  shut.current = onShut;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (instant) { shut.current(); return; }
    setPhase("shut");
    setRun((n) => n + 1);
    const a = setTimeout(() => shut.current(), 640);
    const b = setTimeout(() => setPhase("open"), 780);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [target, instant]);
  return (
    <>
    <div className={`roshan ${phase}`} aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="leaf">
          <svg width="100%" height="100%" preserveAspectRatio="xMidYMid slice" viewBox="0 0 300 800">
            <defs>
              <pattern id={`mash${i}`} width="34" height="34" patternUnits="userSpaceOnUse">
                <rect width="34" height="34" fill="#073c3b" />
                <path d="M0 0 34 34M34 0 0 34" stroke="#13877d" strokeWidth="7" />
                <path d="M17 7l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#4cc3b0" />
              </pattern>
            </defs>
            <rect width="300" height="800" fill="#13877d" />
            <path d="M26 540V170Q34 70 150 34Q266 70 274 170V540Z" fill={`url(#mash${i})`} stroke="#4cc3b0" strokeWidth="8" />
            <rect x="28" y="574" width="244" height="196" fill="none" stroke="#073c3b" strokeWidth="6" />
            <rect x="38" y="584" width="224" height="176" fill="none" stroke="#4cc3b0" strokeWidth="4" />
            <g transform="translate(150 672)" fill="#073c3b">
              {[...Array(8)].map((_, k) => <ellipse key={k} cy="-42" rx="13" ry="30" transform={`rotate(${k * 45})`} />)}
              <circle r="15" fill="#ffc65c" />
            </g>
          </svg>
        </div>
      ))}
    </div>
    {run > 0 && <div key={run} className="burst" aria-hidden="true">{[...Array(22)].map((_, i) => <i key={i} style={{ left: `${(i * 61.8) % 100}%`, width: 14 + ((i * 29) % 46), animationDelay: `${(i * 167) % 460}ms`, animationDuration: `${1100 + ((i * 211) % 600)}ms` }} />)}</div>}
    </>
  );
}
