import { useEffect, useRef, useState, type RefObject } from "react";
import { PROJECTS } from "../data";

/** Windows of the little facade, listed the way they sit on the house. */
const FACADE = [0, 1, 3, 2, 4, 5, 7, 6, 8, 9];

export function Header({ stop, goTo, gauge }: { stop: number; goTo: (s: string | number) => void; gauge: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key);
    addEventListener("pointerdown", out);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", out); };
  }, [open]);
  const jump = (s: string | number) => { setOpen(false); goTo(s); };
  return (
    <header className={`top ${stop === 0 ? "at-top" : ""} ${stop === 11 ? "on-sheet" : ""}`} data-solid>
      <div className="ident">
        <button className="me" onClick={() => jump(0)} aria-label="Abdulaziz Al-Fadhli, back to the top" lang="ar">عبدالعزيز</button>
        <p className="gauge" aria-hidden="true">
          <svg viewBox="0 0 40 34" width="30" height="26">
            <g fill="#7cc65a"><path d="M27 9C31 3 36 2 39 3c-1 5-5 9-10 10ZM27 25c4 6 9 7 12 6-1-5-5-9-10-10ZM12 10C9 6 6 5 3 6c1 3 4 6 8 7ZM12 24c-3 4-6 5-9 4 1-3 4-6 8-7Z" /><circle cx="35" cy="17" r="4.4" /></g>
            <ellipse cx="20" cy="17" rx="12.5" ry="10" fill="#c9812f" /><path d="M15 10h9l4 7-4 7h-9l-4-7Z" fill="none" stroke="#5a3a18" strokeWidth="1.8" />
          </svg>
          <b ref={gauge}>0 m</b>
        </p>
      </div>
      <nav aria-label="Main">
        <button className="link" onClick={() => jump("#about")}>About</button>
        <button className="link" onClick={() => jump("#contact")}>Contact</button>
        <div ref={box}>
          <button ref={btn} className="rooms-btn" aria-expanded={open} aria-controls="room-map" onClick={() => setOpen((o) => !o)}>
            <span className="mini" aria-hidden="true">{FACADE.map((i) => <i key={i} className={stop === i + 1 ? "lit" : ""} />)}</span>
            Rooms
          </button>
          <div id="room-map" className="map" hidden={!open}>
            {FACADE.map((i) => (
              <button key={i} className={stop === i + 1 ? "lit" : ""} aria-current={stop === i + 1 ? "location" : undefined} style={{ "--ground": PROJECTS[i].ground, "--ink": PROJECTS[i].ink } as React.CSSProperties} onClick={() => jump(i + 1)}>
                <b>{PROJECTS[i].title}</b>
                <span>{PROJECTS[i].room}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </header>
  );
}
