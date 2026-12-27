import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Lenis from "lenis";
import type { World } from "./world/world";
import { LINKS, MORE, PROJECTS, TIMELINE, file } from "./data";
import { ProjectPage } from "./ui/ProjectPage";
import { Header } from "./ui/Header";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const upright = () => innerWidth / innerHeight < 0.95;
const fromHash = () => {
  const m = location.hash.match(/^#\/([\w-]+)$/);
  return m ? PROJECTS.findIndex((p) => p.id === m[1]) : -1;
};
/** Where a project's button sits. The reports are told in three stops, the factory in two, and one stop introduces the wall. */
const stopOf = (project: number) => (project === 0 ? 3 : project + 4 + (project > 1 ? 1 : 0));
const ABOUT = 14, CONTACT = 15;

/** The finished picture of a stop. A new one fades in over the last, once it has loaded. */
function Poster({ src }: { src: string }) {
  const [shown, setShown] = useState([src]);
  useEffect(() => {
    let live = true; const im = new Image(); im.src = src;
    im.decode().catch(() => {}).then(() => { if (live) setShown((l) => (l[l.length - 1] === src ? l : [l[l.length - 1], src])); });
    return () => { live = false; };
  }, [src]);
  return <>{shown.map((s) => <img key={s} className="poster" src={s} alt="" />)}</>;
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null), tip = useRef<HTMLParagraphElement>(null);
  const world = useRef<World | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const [scene, setScene] = useState<"loading" | "ready" | "none">("loading");
  const [stop, setStop] = useState(0);
  /** The stop whose words are showing. Between stops the words step aside for the picture. */
  const [words, setWords] = useState(0);
  const [tall, setTall] = useState(upright);
  const [want, setWant] = useState(fromHash);
  // the page stays mounted while it slides away
  const [shown, setShown] = useState(want);
  /** A project page has scrolled over the whole view, so the scene can rest. */
  const covered = useRef(false);

  /* ---- scroll drives the scene ---- */
  useEffect(() => {
    const still = reduced(), c = canvas.current!, root = document.documentElement;
    let touched = 0, raf = 0, dead = false, lastStop = -1, lastWords = -2, marks: number[] = [], over = [0, 0];
    if (!still) {
      lenis.current = new Lenis({ autoRaf: false, lerp: 0.12 });
      if (fromHash() >= 0) lenis.current.stop();
    }
    const measure = () => {
      marks = [...document.querySelectorAll<HTMLElement>("[data-stop]")].map((s) => {
        const r = s.getBoundingClientRect(), top = r.top + scrollY;
        if (s.id === "about") { over = [top, top + r.height - innerHeight]; return top; }
        return Math.max(0, top + r.height / 2 - innerHeight / 2);
      });
      marks[0] = 0;
      marks[CONTACT] = Math.min(marks[CONTACT], root.scrollHeight - innerHeight);
      setTall(upright());
      world.current?.size(c.clientWidth, c.clientHeight);
    };
    const position = () => {
      let i = 0;
      while (i < marks.length - 2 && scrollY >= marks[i + 1]) i++;
      return i + Math.min(1, Math.max(0, (scrollY - marks[i]) / Math.max(1, marks[i + 1] - marks[i])));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    document.fonts.ready.then(measure);

    let drawn = -1, fresh = 0, lastDraw = 0, was = -1;
    const loop = (ms: number) => {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      lenis.current?.raf(ms);
      const s = position(), n = Math.round(s), w = Math.abs(s - n) < 0.36 ? n : -1, now = world.current;
      if (n !== lastStop) { lastStop = n; setStop(n); }
      if (w !== lastWords) { lastWords = w; setWords(w); }
      if (!now || covered.current || (scrollY > over[0] + 1 && scrollY < over[1] - 1)) return;
      // with reduced motion nothing moves by itself, so a still view is drawn only when it changes
      if (still) { if (n !== drawn) fresh = 40; drawn = n; if (fresh-- <= 0) return; }
      // 60 pictures a second are enough for fast screens, and 30 while nothing is touched
      if (Math.abs(s - was) > 1e-4) touched = ms; was = s;
      const calm = ms - touched > 3000; if (ms - lastDraw < (calm ? 29 : 10.5)) return; lastDraw = ms;
      now.render(s, ms / 1000, calm);
      root.classList.toggle("dusk", now.dark);
      const at = now.tip, el = tip.current!;
      el.hidden = !at;
      if (at) { el.textContent = at.text; el.style.transform = `translate(${Math.round(((at.x + 1) / 2) * innerWidth)}px, ${Math.round(((1 - at.y) / 2) * innerHeight)}px) translate(-50%, -140%)`; }
    };
    raf = requestAnimationFrame(loop);

    // the sheet is written in the site's typeface, so wait for it
    const code = import("./world/world");
    Promise.all(["440", "700"].map((w) => document.fonts.load(`${w} 40px "Mona Sans Variable"`))).catch(() => {}).then(() => code).then(async ({ World }) => {
      if (dead) return;
      const w = new World(c, still, () => { world.current = null; root.classList.remove("dusk"); setScene("none"); setTimeout(() => w.dispose()); });
      await w.build(c.clientWidth, c.clientHeight, position());
      if (dead) { w.dispose(); return; }
      if (fromHash() >= 0) w.focus = 1;
      world.current = w;
      w.size(c.clientWidth, c.clientHeight);
      w.render(position(), performance.now() / 1000);
      setScene("ready");
      if (import.meta.env.DEV) Object.assign(window, { world: w, hold: () => cancelAnimationFrame(raf), stepStop: (n: number) => { setStop(n); setWords(n); } });
    }).catch((e) => { console.warn("3D is off:", e); setScene("none"); });

    const at = (x: number, y: number) => { touched = performance.now(); world.current?.point((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2); };
    const move = (e: PointerEvent) => at(e.clientX, e.clientY);
    const off = () => world.current?.point(0, 0, false);
    const touch = (e: TouchEvent) => { const t = e.touches[0]; if (t) at(t.clientX, t.clientY); };
    const tap = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("a, button, input, .project, .about, .top")) { at(e.clientX, e.clientY); world.current?.tap(); } };
    addEventListener("pointermove", move, { passive: true });
    root.addEventListener("pointerleave", off);
    addEventListener("touchmove", touch, { passive: true });
    addEventListener("touchend", off);
    addEventListener("click", tap);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", off);
      removeEventListener("touchmove", touch);
      removeEventListener("touchend", off);
      removeEventListener("click", tap);
      lenis.current?.destroy();
      world.current?.dispose();
      world.current = null;
    };
  }, []);

  const goTo = useCallback((sel: string | number, instant = false) => {
    const el = typeof sel === "number" ? document.querySelectorAll<HTMLElement>("[data-stop]")[sel] : document.querySelector<HTMLElement>(sel);
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const y = el.classList.contains("step") ? top + el.offsetHeight / 2 - innerHeight / 2 : top;
    if (lenis.current && !instant) lenis.current.scrollTo(y, { duration: Math.min(2.6, 1.1 + Math.abs(y - scrollY) / 7000), force: true });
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
    try { history.pushState(null, "", location.pathname + location.search); } catch { location.hash = ""; }
    setWant(-1);
  }, []);

  const step = (at: number, id: string, body: ReactNode, look: "sheet" | "plant" | "room" = "room") => (
    <section key={id} id={`work-${id}`} data-stop data-world={look} className={`step ${at === 4 || at === 6 ? "long" : ""}`}>
      <div className={`pin ${at === 1 || at === 4 || at === 5 ? "low" : ""}`}><article className={`note ${words === at ? "on" : ""}`}>{body}</article></div>
    </section>
  );
  const [sap, factory] = PROJECTS;
  const button = (id: string, text: string, label?: string) => <button className="btn" data-open={id} onClick={() => open(id)} aria-label={label}>{text}</button>;
  const picture = file(`/stills/${tall ? "tall" : "wide"}-${stop === ABOUT ? CONTACT : stop}.webp`);

  return (
    <div className="site" data-scene={scene}>
      <a className="skip" href="#work" onClick={(e) => { e.preventDefault(); goTo(1); }}>Skip to projects</a>
      <div className="behind" inert={want >= 0}>
        {scene !== "ready" && <Poster src={picture} />}
        <canvas ref={canvas} className="stage" aria-hidden="true" />
        <div className={`shade ${stop >= 6 && stop < ABOUT ? "on" : stop > 0 && stop < 6 ? "pale" : ""}`} />
        <p ref={tip} className="tip" hidden />
        <Header stop={stop} stopOf={stopOf} goTo={goTo} />
        <main>
          <section className="hero" data-stop data-world="sheet">
            <div className={`hero-copy ${words === 0 ? "on" : ""}`}>
              <h1>Abdulaziz Al-Fadhli</h1>
              <p>Computer engineer in Jeddah. I turn reports made by hand into live dashboards, and I build websites, simulations and tools.</p>
              <div className="row">
                <button className="btn" onClick={() => goTo(1)}>See the work</button>
                <button className="btn quiet" onClick={() => goTo("#contact")}>Contact me</button>
              </div>
            </div>
          </section>

          <div id="work">
            {step(1, "sap-1", <>
              <h2>Reports, made by hand</h2>
              <p>Sales, warehousing, HR, production and finance at an industrial group each kept their own. Many were typed from paper or messages, every day.</p>
              <p>I started by finding out who makes what, and how much of it is still manual.</p>
            </>, "sheet")}
            {step(2, "sap-2", <>
              <h2>Multiple reports, one dashboard</h2>
              <p>I build them with my manager. Each dashboard brings together multiple reports and reads SAP directly, so nobody types the numbers again.</p>
              <p className="small">The figures shown are examples, not company data.</p>
            </>, "sheet")}
            {step(3, "sap-3", <>
              <h2>All of HR on one page</h2>
              <p>Multiple HR reports now live in one dashboard, and each role sees only its own part. Other divisions get the same.</p>
              <p className="fact"><b>{sap.facts[2][0]}</b> {sap.facts[2][1]}</p>
              <div className="row">{button(sap.id, "How it works")}</div>
            </>, "sheet")}
            {step(4, "plant-1", <>
              <h2>{factory.title}</h2>
              <p>Machines, storage and forklift routes all share one floor. I draw the whole of it to scale first.</p>
              <p className="small">This model is an illustration, not the real plant. Click it to let a day pass.</p>
            </>, "plant")}
            {step(5, "plant-2", <>
              <h2>See it run first</h2>
              <p>Then I simulate production on it, to see where the work would flow and where it would queue.</p>
              <p className="fact"><b>{factory.facts[1][0]}</b> {factory.facts[1][1]}</p>
              <div className="row">{button(factory.id, "Open project", `Open the ${factory.title} project`)}</div>
            </>, "plant")}
            {step(6, "wall", <>
              <h2>One wall for everything else</h2>
              <p>The factory was playing here all along. The next seven projects take over the same wall.</p>
            </>)}
            {PROJECTS.slice(2).map((p, i) => step(i + 7, p.id, <>
              <h2>{p.title}</h2>
              <p className="kind">{p.kind}</p>
              <p>{p.line}</p>
              <p className="fact"><b>{p.facts[0][0]}</b> {p.facts[0][1]}</p>
              <div className="row">
                {button(p.id, "Open project", `Open the ${p.title} project`)}
                {p.links[0] && <a className="btn quiet" href={p.links[0].href} target="_blank" rel="noreferrer">{p.links[0].label}</a>}
              </div>
            </>))}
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

          <section id="contact" data-stop data-world="sheet" className="contact">
            <div className="ask-me">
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
