import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "../data";

const GROUPS = [...new Set(PROJECTS.map((p) => p.group))];

/** Stops on the page: the hero, three for the reports, one for each other project, about and contact. */
const STOPS = PROJECTS.length + 5;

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
  const now = stop >= 1 && stop <= 3 ? 0 : stop - 3;
  return (
    <header className={`top ${stop === 0 ? "at-top" : ""} ${stop === STOPS - 2 ? "reading" : ""}`}>
      <button className="me" onClick={() => jump(0)} aria-label="Abdulaziz Al-Fadhli, back to the top">Abdulaziz Al-Fadhli</button>
      <nav aria-label="Main">
        <div ref={box}>
          <button ref={btn} className="link" aria-expanded={open} aria-controls="work-list" onClick={() => setOpen((o) => !o)}>Work</button>
          <div id="work-list" className="list" hidden={!open}>
            {GROUPS.map((g) => (
              <section key={g}>
                <h2>{g}</h2>
                {PROJECTS.map((p, i) => p.group === g && (
                  <button key={p.id} aria-current={now === i ? "location" : undefined} onClick={() => jump(i ? i + 3 : 1)}><b>{p.title}</b><span>{p.kind}</span></button>
                ))}
              </section>
            ))}
          </div>
        </div>
        <button className="link" onClick={() => jump("#about")}>About</button>
        <button className="link" onClick={() => jump("#contact")}>Contact</button>
      </nav>
    </header>
  );
}
