import { useEffect, useRef } from "react";
import { PROJECTS, file, type Shot } from "../data";
import { DEMOS } from "./demos";

export function ProjectPage({ index, leaving, onClose, onScroll }: { index: number; leaving: boolean; onClose: () => void; onScroll: (y: number) => void }) {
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
    <div ref={box} className={`project ${leaving ? "leaving" : ""}`} data-world={index === 0 ? "sheet" : index === 1 ? "plant" : "room"} role="dialog" aria-modal="true" aria-label={p.title} tabIndex={-1} onScroll={(e) => onScroll(e.currentTarget.scrollTop)}>
      <div className="p-bar">
        <button className="btn" onClick={onClose}>Close</button>
      </div>
      <header className="p-head">
        <div className="wrap">
        <h1>{p.title}</h1>
        <p className="p-kind">{p.kind}, {p.when}</p>
        <p className="p-line">{p.line}</p>
        {p.links.length > 0 && <div className="row">{p.links.map((l, i) => <a key={l.href} className={`btn ${i ? "quiet" : ""}`} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>)}</div>}
        </div>
      </header>
      <div className="p-main">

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

      <a className="p-next" href={`#/${next.id}`}>
        <span className="wrap"><small>Next project</small><b>{next.title}</b></span>
      </a>
      </div>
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
            ? <video src={file(s.video)} poster={file(s.src)} aria-label={s.alt} muted loop playsInline controls={!tall} autoPlay={tall && !matchMedia("(prefers-reduced-motion: reduce)").matches} preload="metadata" />
            : <img src={file(s.src)} alt={s.alt} loading="lazy" />}
        </figure>
      ))}
    </div>
  );
}
