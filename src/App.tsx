import { useCallback, useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import type { House, HouseFrame } from "./scene/house";
import { LINKS, MORE, PROJECTS, TIMELINE } from "./data";
import { Roshan } from "./ui/Roshan";
import { ProjectPage } from "./ui/ProjectPage";
import { Header } from "./ui/Header";
import { Scallop } from "./ui/Scallop";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fromHash = () => {
  const m = location.hash.match(/^#\/([\w-]+)$/);
  return m ? PROJECTS.findIndex((p) => p.id === m[1]) : -1;
};

type Scene = "loading" | "ready" | "none";

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const house = useRef<House | null>(null);
  const lenis = useRef<Lenis | null>(null);
  const [scene, setScene] = useState<Scene>("loading");
  const [stop, setStop] = useState(0);
  const [found, setFound] = useState<number[]>([]);
  const gauge = useRef<HTMLElement>(null);
  // `want` is what the address bar asks for, `shown` is what sits behind the shutters.
  const [want, setWant] = useState(fromHash);
  const [shown, setShown] = useState(want);
  const covered = useRef(want >= 0);

  /* ---- scroll, scene and sky ---- */
  useEffect(() => {
    const still = reduced();
    const el = root.current!;
    const c = canvas.current!;
    let raf = 0, dead = false, lastStop = -1, lastSky = "";
    if (!still) {
      lenis.current = new Lenis({ autoRaf: false, lerp: 0.11 });
      if (covered.current) lenis.current.stop();
    }

    let mids: number[] = [];
    const measure = () => {
      const vh = innerHeight;
      mids = [...document.querySelectorAll<HTMLElement>("[data-stop]")].map((s) => {
        const r = s.getBoundingClientRect(), top = r.top + scrollY;
        return Math.max(0, top + r.height / 2 - vh / 2);
      });
      mids[0] = 0;
      mids[mids.length - 1] = Math.min(mids[mids.length - 1], document.documentElement.scrollHeight - vh);
      house.current?.resize(c.clientWidth, c.clientHeight);
    };
    const position = () => {
      const y = scrollY;
      let i = 0;
      while (i < mids.length - 2 && y > mids[i + 1]) i++;
      return i + Math.min(1, Math.max(0, (y - mids[i]) / Math.max(1, mids[i + 1] - mids[i])));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("resize", measure);
    document.fonts?.ready.then(measure);

    const about = document.getElementById("about")!;
    const loop = (ms: number) => {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      lenis.current?.raf(ms);
      const s = position(), n = Math.round(s);
      if (n !== lastStop) { lastStop = n; setStop(n); }
      const r = about.getBoundingClientRect();
      const hidden = r.top <= 0 && r.bottom >= innerHeight;
      if (house.current && !hidden && !covered.current) house.current.render(s, ms / 1000);
    };
    raf = requestAnimationFrame(loop);

    const onFrame = (f: HouseFrame) => {
      const key = f.top + f.mid + f.bottom;
      if (key !== lastSky) {
        lastSky = key;
        el.style.setProperty("--sea-1", f.top);
        el.style.setProperty("--sea-2", f.mid);
        el.style.setProperty("--sea-3", f.bottom);
        el.style.setProperty("--night", f.night.toFixed(3));
      }
      el.style.setProperty("--line", `${Math.round(Math.max(-40, Math.min(innerHeight, f.line)))}px`);
      el.dataset.depth = f.s > 3.5 ? "deep" : "shallow";
      const m = `${Math.round(f.metres)} m`;
      if (gauge.current && gauge.current.textContent !== m) gauge.current.textContent = m;
    };
    document.fonts.load("76px Rakkas", "عبدالعزيز").catch(() => {}).then(() => import("./scene/house")).then(({ House }) => {
      if (dead) return;
      try {
        house.current = new House(c, { onFrame, onTurtle: (i) => setFound((l) => (l.includes(i) ? l : [...l, i])), onReady: () => setScene("ready") }, still);
        measure();
        if (import.meta.env.DEV) (window as unknown as { house: House }).house = house.current;
        house.current.render(position(), performance.now() / 1000);
      } catch {
        setScene("none");
      }
    }).catch(() => setScene("none"));

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const x = e.clientX / innerWidth, y = e.clientY / innerHeight;
      house.current?.pointer(x * 2 - 1, y * 2 - 1);
    };
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("a,button,[data-solid]")) return;
      const r = c.getBoundingClientRect();
      house.current?.click((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    addEventListener("pointermove", move, { passive: true });
    addEventListener("click", click);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("pointermove", move);
      removeEventListener("click", click);
      lenis.current?.destroy();
      house.current?.dispose();
      house.current = null;
    };
  }, []);

  /* ---- project pages live in the address bar ---- */
  useEffect(() => {
    const f = () => setWant(fromHash());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    house.current?.enter(want >= 0);
    if (want >= 0) lenis.current?.stop();
    document.documentElement.classList.toggle("locked", want >= 0);
  }, [want]);

  const goTo = useCallback((sel: string | number, instant = false) => {
    const el = typeof sel === "number" ? document.querySelectorAll<HTMLElement>("[data-stop]")[sel] : document.querySelector<HTMLElement>(sel);
    if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY;
    const y = typeof sel === "number" && sel > 0 ? top + el.offsetHeight / 2 - innerHeight / 2 : top;
    if (lenis.current && !instant) lenis.current.scrollTo(y, { duration: Math.min(2.6, 0.9 + Math.abs(y - scrollY) / 6000), force: true });
    else { lenis.current?.scrollTo(y, { immediate: true, force: true }); window.scrollTo(0, y); }
  }, []);

  const open = (id: string) => { location.hash = `#/${id}`; };
  const close = useCallback(() => {
    history.pushState(null, "", location.pathname + location.search);
    setWant(-1);
  }, []);

  /* arriving on a project link: wait in that room, so closing the page lands there */
  useEffect(() => {
    if (covered.current) goTo(fromHash() + 1, true);
  }, [goTo]);

  /** Called while the shutters are fully shut: swap what is behind them. */
  const swap = useCallback(() => {
    setShown(want);
    covered.current = want >= 0;
    if (want >= 0) goTo(want + 1, true);
    else lenis.current?.start();
  }, [want, goTo]);

  /* give the keyboard back to the button that opened the page */
  const wasShown = useRef(shown);
  useEffect(() => {
    if (shown < 0 && wasShown.current >= 0) document.querySelector<HTMLElement>(`#room-${PROJECTS[wasShown.current].id} button`)?.focus({ preventScroll: true });
    wasShown.current = shown;
  }, [shown]);

  return (
    <div ref={root} className="site" data-scene={scene} data-depth="shallow">
      <a className="skip" href="#rooms" onClick={(e) => { e.preventDefault(); goTo(1); }}>Skip to projects</a>
      <div className="behind" inert={shown >= 0}>
        <div className="sky" aria-hidden="true">
          <div className="stars" />
          <div className="sun" />
          <div className="sea" />
        </div>
        <canvas ref={canvas} className="stage" aria-hidden="true" />
        {scene === "none" && <img className="stage poster" src="/house.jpg" alt="" />}

        <Header stop={stop} goTo={goTo} gauge={gauge} />
        <Found n={found.length} />

        <main>
          <section className="hero" data-stop>
            <div className="hero-copy">
              <h1><span>Abdulaziz</span> <span>Al-Fadhli</span></h1>
              <p>Computer engineer in Jeddah who likes scuba diving. I make websites, data systems, simulations and animated films. Every room down here is one of them.</p>
              <div className="row">
                <button className="btn" onClick={() => goTo(1)}>Dive in</button>
                <button className="btn quiet" onClick={() => goTo("#contact")}>Contact me</button>
              </div>
            </div>
          </section>

          <div id="rooms">
            {PROJECTS.map((p, i) => (
              <section key={p.id} id={`room-${p.id}`} data-stop className={`room ${[0, 3, 4, 7, 8].includes(i) ? "left" : "right"}`} style={{ "--ground": p.ground, "--ink": p.ink, "--accent": p.accent } as React.CSSProperties}>
                <div className="pin">
                  <article className={`note ${stop === i + 1 ? "on" : ""}`} data-solid>
                    <h2>{p.title}</h2>
                    <p className="kind">{p.kind}</p>
                    <p className="line">{p.line}</p>
                    <p className="fact"><b>{p.facts[0][0]}</b> {p.facts[0][1]}</p>
                    <div className="row">
                      <button className="btn" onClick={() => open(p.id)} aria-label={`Open the ${p.title} project`}>Step inside</button>
                      {p.links[0] && <a className="btn quiet" href={p.links[0].href} target="_blank" rel="noreferrer">{p.links[0].label}</a>}
                    </div>
                  </article>
                </div>
              </section>
            ))}
          </div>

          <section id="about" data-stop className="about" data-solid>
            <Scallop />
            <div className="wrap about-top">
              <h2>I build the whole thing, usually alone.</h2>
              <div>
                <p>I studied computer engineering in Istanbul and now live in Jeddah. By day I turn paper and spreadsheets into live systems. The rest of the time I run an animation studio of one and build sites for local businesses.</p>
                <p>I also like scuba diving, so I put my work where I like to be: in the Red Sea, with the turtles.</p>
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
                  const inner = <><span className="m-t">{m.title}</span><span className="m-w">{m.what}</span><span className="m-y">{m.year}</span></>;
                  return <li key={m.title}>{m.href ? <a href={m.href} target="_blank" rel="noreferrer">{inner}</a> : <div>{inner}</div>}</li>;
                })}
              </ul>
            </div>
            <Scallop flip />
          </section>

          <section id="contact" data-stop className="contact">
            <div className="contact-copy">
              <h2>The lights are on.</h2>
              <p>If you have something that needs building, write to me.</p>
              <a className="mail" href={`mailto:${LINKS.email}`}>{LINKS.email.split("@")[0]}<wbr />@{LINKS.email.split("@")[1]}</a>
              <div className="row">
                <a className="btn quiet" href={LINKS.github} target="_blank" rel="noreferrer">GitHub</a>
                <a className="btn quiet" href={LINKS.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
                <button className="btn quiet" onClick={() => goTo(0)}>Back to the surface</button>
              </div>
            </div>
          </section>
        </main>
      </div>

      {shown >= 0 && <ProjectPage key={shown} index={shown} onClose={close} />}
      <Roshan target={want} onShut={swap} instant={reduced()} />
    </div>
  );
}

function Found({ n }: { n: number }) {
  return (
    <p key={n} className={`found ${n ? "on" : ""}`} role="status">
      {n > 0 && (n === 10 ? "You found all ten little turtles" : `Little turtle found in ${n} of 10 rooms`)}
    </p>
  );
}
