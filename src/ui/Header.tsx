import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "../data";

/** Windows of the little facade, listed the way they sit on the house. */
const FACADE = [0, 1, 3, 2, 4, 5, 7, 6, 8, 9];

export function Header({ stop, goTo }: { stop: number; goTo: (s: string | number) => void }) {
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
      <button className="me" onClick={() => jump(0)} aria-label="Abdulaziz Al-Fadhli, back to the top" lang="ar">عبدالعزيز</button>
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
