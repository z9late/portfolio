import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import type { World } from "./world/world";
import { LINKS, MORE, PROJECTS, TIMELINE } from "./data";
import { ProjectPage } from "./ui/ProjectPage";
import { Header } from "./ui/Header";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fromHash = () => {
  const m = location.hash.match(/^#\/([\w-]+)$/);
  return m ? PROJECTS.findIndex((p) => p.id === m[1]) : -1;
};
/** Where a project's button sits. The first project is told in three steps, and its button is on the last. */
const stopOf = (project: number) => project + 3;

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const [scene, setScene] = useState<"loading" | "ready" | "none">("loading");
  const [stop, setStop] = useState(0);
  const [want, setWant] = useState(fromHash);
  // the page stays mounted while it slides away
  const [shown, setShown] = useState(want);
  /** A project page has scrolled over the whole view, so the desert can rest. */
  const covered = useRef(false);

  /* ---- scroll drives the sheets ---- */
  useEffect(() => {
    const still = reduced(), c = canvas.current!;
    let raf = 0, dead = false, lastStop = -1, mids: number[] = [];
    if (!still) {
      lenis.current = new Lenis({ autoRaf: false, lerp: 0.12 });
      if (fromHash() >= 0) lenis.current.stop();
    }
    const measure = () => {
      mids = [...document.querySelectorAll<HTMLElement>("[data-stop]")].map((s) => {
        const r = s.getBoundingClientRect();
        return Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
      });
      mids[0] = 0;
      mids[mids.length - 1] = Math.min(mids[mids.length - 1], document.documentElement.scrollHeight - innerHeight);
      world.current?.resize(c.clientWidth, c.clientHeight);
    };
    const position = () => {
      let i = 0;
      while (i < mids.length - 2 && scrollY > mids[i + 1]) i++;
      return i + Math.min(1, Math.max(0, (scrollY - mids[i]) / Math.max(1, mids[i + 1] - mids[i])));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    document.fonts.ready.then(measure);

    let drawn = -1, fresh = 0;
    const loop = (ms: number) => {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      lenis.current?.raf(ms);
      const s = position(), n = Math.round(s);
      if (n !== lastStop) { lastStop = n; setStop(n); }
      if (!world.current || covered.current) return;
      // with reduced motion nothing moves by itself, so a still view is drawn only when it changes
      if (still) { if (s !== drawn) fresh = 40; drawn = s; if (fresh-- <= 0) return; }
      world.current.render(s, ms / 1000);
    };
    raf = requestAnimationFrame(loop);

    // the prints use the site's typeface, so wait for it
    Promise.all(["500", "650"].map((w) => document.fonts.load(`${w} 40px "Mona Sans Variable"`))).catch(() => {}).then(() => import("./world/world")).then(({ World }) => {
      if (dead) return;
      const w = new World(c, still, () => { world.current = null; setScene("none"); setTimeout(() => w.dispose()); });
      return w.warm(position()).then(() => w);
    }).then((w) => {
      if (!w) return;
      if (dead) { w.dispose(); return; }
      world.current = w;
      if (fromHash() >= 0) w.focus = 1;
      w.resize(c.clientWidth, c.clientHeight);
      world.current.render(position(), performance.now() / 1000);
      setScene("ready");
      if (import.meta.env.DEV) Object.assign(window, { world: world.current, hold: () => cancelAnimationFrame(raf), stepStop: setStop });
    }).catch((e) => { console.warn("3D is off:", e); setScene("none"); });

    const move = (e: PointerEvent) => {
      world.current?.point((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    };
    const off = () => world.current?.point(0, 0, false);
    const touch = (e: TouchEvent) => { const t = e.touches[0]; if (t) world.current?.point((t.clientX / innerWidth) * 2 - 1, 1 - (t.clientY / innerHeight) * 2); };
    addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", off);
    addEventListener("touchmove", touch, { passive: true });
    addEventListener("touchend", off);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", off);
      removeEventListener("touchmove", touch);
      removeEventListener("touchend", off);
      lenis.current?.destroy();
      world.current?.dispose();
      world.current = null;
    };
  }, []);

  const goTo = useCallback((sel: string | number, instant = false) => {
    const el = typeof sel === "number" ? document.querySelectorAll<HTMLElement>("[data-stop]")[sel] : document.querySelector<HTMLElement>(sel);
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const y = typeof sel === "number" && sel > 0 ? top + el.offsetHeight / 2 - innerHeight / 2 : top;
    if (lenis.current && !instant) lenis.current.scrollTo(y, { duration: Math.min(2.4, 0.9 + Math.abs(y - scrollY) / 7000), force: true });
    else { lenis.current?.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); }
  }, []);

  /* ---- project pages live in the address bar ---- */
  useEffect(() => {
    const f = () => setWant(fromHash());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    const open = want >= 0;
    document.documentElement.classList.toggle("locked", open);
    if (open) {
      setShown(want);
      lenis.current?.stop();
      // once the page covers the screen, wait behind it at the same project
      covered.current = false;
      if (world.current) world.current.focus = 1;
      goTo(stopOf(want), true);
      return;
    }
    if (world.current) world.current.focus = 0;
    covered.current = false;
    lenis.current?.start();
    const id = setTimeout(() => setShown(-1), reduced() ? 0 : 520);
    return () => clearTimeout(id);
  }, [want, goTo, scene]);
  const last = useRef(want);
  useEffect(() => {
    if (want < 0 && last.current >= 0) document.querySelector<HTMLElement>(`[data-open="${PROJECTS[last.current].id}"]`)?.focus({ preventScroll: true });
    last.current = want;
  }, [want]);

  const open = (id: string) => { location.hash = `#/${id}`; };
  const close = useCallback(() => {
    history.pushState(null, "", location.pathname + location.search);
    setWant(-1);
  }, []);

  const step = (at: number, id: string, body: ReactNode, img?: string) => (
    <section key={id} id={`work-${id}`} data-stop className="step">
      <div className="pin">
        <article className={`note ${stop === at ? "on" : ""}`}>
          {scene === "none" && img && <img className="flat" src={img} alt="" loading="lazy" />}
          {body}
        </article>
      </div>
    </section>
  );
  const sap = PROJECTS[0];

  return (
    <div className="site" data-scene={scene}>
      <a className="skip" href="#work" onClick={(e) => { e.preventDefault(); goTo(1); }}>Skip to projects</a>
      <div className="behind" inert={want >= 0}>
        <canvas ref={canvas} className="stage" aria-hidden="true" />
        <Header stop={stop} goTo={goTo} />
        <main>
          <section className="hero" data-stop>
            <div className="pin">
              <div className="hero-copy">
                <h1>Abdulaziz Al-Fadhli</h1>
                <p>Computer engineer in Jeddah. I turn reports made by hand into live dashboards, and I build websites, simulations and tools.</p>
                <div className="row">
                  <button className="btn" onClick={() => goTo(1)}>See the work</button>
                  <button className="btn quiet" onClick={() => goTo("#contact")}>Contact me</button>
                </div>
              </div>
              <p className="hint">Move your pointer. The mirrors follow it.</p>
            </div>
          </section>

          <div id="work">
            {step(1, "sap-1", <>
              <h2>122 reports, made by hand</h2>
              <p>Sales, warehousing, HR, production and finance at an industrial group each kept their own. Many were typed from paper or messages, every day.</p>
              <p>I mapped every one of them. Here each report is a mirror, and every mirror points its own way.</p>
            </>)}
            {step(2, "sap-2", <>
              <h2>All of HR on one page</h2>
              <p>Thirteen mirrors, one picture. This finished page answers what used to take 12 or 13 separate reports, and each role sees only its own part.</p>
              <p className="small">The figures shown are examples, not company data.</p>
            </>)}
            {step(3, "sap-3", <>
              <h2>About 14 pages finished so far</h2>
              <p>I build them with my manager. A typical page gathers 8 or 9 reports and reads SAP directly, so nobody types the numbers again.</p>
              <p className="fact"><b>{sap.facts[2][0]}</b> {sap.facts[2][1]}</p>
              <div className="row"><button className="btn" data-open={sap.id} onClick={() => open(sap.id)}>How it works</button></div>
            </>)}
            {PROJECTS.slice(1).map((p, i) => step(i + 4, p.id, <>
              <h2>{p.title}</h2>
              <p className="kind">{p.kind}</p>
              <p>{p.line}</p>
              <p className="fact"><b>{p.facts[0][0]}</b> {p.facts[0][1]}</p>
              <div className="row">
                <button className="btn" data-open={p.id} onClick={() => open(p.id)} aria-label={`Open the ${p.title} project`}>Open project</button>
                {p.links[0] && <a className="btn quiet" href={p.links[0].href} target="_blank" rel="noreferrer">{p.links[0].label}</a>}
              </div>
            </>, p.shots[0]?.src))}
          </div>

          <section id="about" data-stop className="about">
            <div className="wrap about-top">
              <h2>I build the whole thing, from the data to the screen.</h2>
              <div>
                <p>I studied computer engineering in Istanbul and now live in Jeddah. By day I turn paper and spreadsheets into live systems. The rest of the time I build sites for local businesses, make tools and run a one-person animation studio.</p>
                <p>I work closely with AI tools and check what they give me. The numbers on this site come from the projects themselves.</p>
              </div>
            </div>
            <div className="wrap">
              <ol className="time">
                {TIMELINE.map((t) => (
                  <li key={t.what}>
                    <span className="when">{t.when}</span>
                    <h3>{t.what}</h3>
                    <p className="where">{t.where}</p>
                    <p>{t.text}</p>
                  </li>
                ))}
              </ol>
              <h2 className="more-h">Also built</h2>
              <ul className="more">
                {MORE.map((m) => {
                  const inner = <><span className="m-t">{m.title}</span><span>{m.what}</span><span className="m-y">{m.year}</span></>;
                  return <li key={m.title}>{m.href ? <a href={m.href} target="_blank" rel="noreferrer">{inner}</a> : <div>{inner}</div>}</li>;
                })}
              </ul>
            </div>
          </section>

          <section id="contact" data-stop className="contact">
            <div className="note on">
              <h2>What should I build for you?</h2>
              <p>Tell me what takes your team too long, and I'll write back.</p>
              <a className="mail" href={`mailto:${LINKS.email}`}>{LINKS.email.split("@")[0]}<wbr />@{LINKS.email.split("@")[1]}</a>
              <div className="row">
                <a className="btn quiet" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
                <a className="btn quiet" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
              </div>
            </div>
          </section>
        </main>
      </div>
      {shown >= 0 && <ProjectPage key={shown} index={shown} leaving={want < 0} onClose={close} onScroll={(y) => { covered.current = y > innerHeight * 1.02; }} />}
    </div>
  );
}
