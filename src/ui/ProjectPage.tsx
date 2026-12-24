import { useEffect, useRef } from "react";
import { PROJECTS, type Shot } from "../data";
import { DEMOS } from "./demos";
import { Scallop } from "./Scallop";

export function ProjectPage({ index, onClose }: { index: number; onClose: () => void }) {
  const p = PROJECTS[index], next = PROJECTS[(index + 1) % PROJECTS.length];
  const box = useRef<HTMLDivElement>(null);
  const Demo = DEMOS[p.id];
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    const title = document.title;
    document.title = `${p.title}, Abdulaziz Al-Fadhli`;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    addEventListener("keydown", key);
    return () => { document.title = title; removeEventListener("keydown", key); };
  }, [p, onClose]);
  return (
    <div ref={box} className="project" role="dialog" aria-modal="true" aria-label={p.title} tabIndex={-1} style={{ "--ground": p.ground, "--ink": p.ink, "--accent": p.accent } as React.CSSProperties}>
      <div className="p-bar">
        <button className="btn" onClick={onClose}>Back to the house</button>
      </div>
      <header className="p-head wrap">
        <h1>{p.title}</h1>
        <p className="p-kind">{p.kind}, {p.when}</p>
        <p className="p-line">{p.line}</p>
        {p.links.length > 0 && <div className="row">{p.links.map((l, i) => <a key={l.href} className={`btn ${i ? "quiet" : ""}`} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</div>}
      </header>

      {p.shots.length > 0 && <Gallery shots={p.shots} />}
      {Demo && <div className="wrap"><Demo /></div>}

      <dl className="facts wrap">
        {p.facts.map(([n, t]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}
      </dl>

      <div className="p-body wrap">
        <section><h2>Why it exists</h2><p className="big">{p.problem}</p></section>
        <section>
          <h2>What I built</h2>
          <ul>{p.built.map((b) => <li key={b}>{b}</li>)}</ul>
          {p.note && <p className="p-note">{p.note}</p>}
        </section>
        <section><h2>Made with</h2><p>{p.stack.join(", ")}</p></section>
      </div>

      <a className="p-next" href={`#/${next.id}`} style={{ "--ground": next.ground, "--ink": next.ink } as React.CSSProperties}>
        <Scallop />
        <span className="wrap"><small>Next room: {next.room.toLowerCase()}</small><b>{next.title}</b></span>
      </a>
    </div>
  );
}

function Gallery({ shots }: { shots: Shot[] }) {
  const tall = shots.every((s) => s.tall);
  return (
    <div className={`shots ${tall ? "tall" : "wide"} n${shots.length}`}>
      {shots.map((s) => (
        <figure key={s.src}>
          {s.video
            ? <video src={s.video} poster={s.src} aria-label={s.alt} muted loop playsInline controls={!tall} autoPlay={tall && !matchMedia("(prefers-reduced-motion: reduce)").matches} preload="metadata" />
            : <img src={s.src} alt={s.alt} loading="lazy" />}
        </figure>
      ))}
    </div>
  );
}
