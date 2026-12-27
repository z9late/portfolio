import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { MOVES, athlete, repAt } from "../world/athlete";
import { rng } from "../world/random";

/* ---------------- reports: find the dead stock ---------------- */
const NAMES = ["Elbow 20 mm", "Tee 25 mm", "Drain cap", "Pipe 32 mm", "Union 40 mm", "Valve 20 mm", "Clamp 63 mm", "Pipe 110 mm", "Reducer 50", "Socket 25", "Bend 75 mm", "Gasket set"];
function DeadStock() {
  const [days, setDays] = useState(90);
  const items = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: 96 }, (_, i) => ({ name: `${NAMES[i % 12]}, lot ${100 + i}`, idle: Math.round(Math.pow(r(), 1.7) * 360), value: Math.round(300 + r() * 9000) }));
  }, []);
  const dead = items.filter((i) => i.idle >= days), tied = dead.reduce((a, i) => a + i.value, 0);
  return (
    <section className="demo" aria-label="Dead stock demo">
      <h2>Try the idea: what counts as dead stock?</h2>
      <p>Each square is a stock item. Slide the limit and see how much money has stopped moving.</p>
      <div className="stockgrid" role="img" aria-label={`${dead.length} of 96 sample items are idle for ${days} days or more`}>
        {items.map((i) => <i key={i.name} title={`${i.name}: ${i.idle} days without a sale`} className={i.idle >= days ? "dead" : ""} style={{ "--v": 0.45 + (i.value / 9300) * 0.55 } as React.CSSProperties} />)}
      </div>
      <label className="slider"><span>No movement for <b>{days} days</b> or more</span>
        <input type="range" min={15} max={330} step={5} value={days} onChange={(e) => setDays(+e.target.value)} />
      </label>
      <p className="readout" aria-live="polite"><b>{dead.length}</b> items, <b>{tied.toLocaleString("en")} SAR</b> standing still</p>
      <p className="sample">Sample data, made up for this page.</p>
    </section>
  );
}

/* ---------------- plant: run a shift ---------------- */
function Plant() {
  const [n, setN] = useState(5);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(400); return; }
    const id = setInterval(() => setT((x) => x + 1), 50);
    return () => clearInterval(id);
  }, []);
  const cells = [...Array(12)].map((_, i) => ({ x: 80 + (i % 4) * 160, y: 46 + Math.floor(i / 4) * 104, on: i < n }));
  const bottles = cells.flatMap((c, i) => c.on ? [0, 1, 2, 3].map((k) => {
    const u = ((t * 0.006 * (0.85 + ((i * 7) % 5) * 0.07) + k / 4 + i * 0.13) % 1), belt = c.y + 58, from = c.x + 44, run = 760 - from;
    return { key: `${i}-${k}`, x: from + u * run, y: belt };
  }) : []);
  const load = Math.round((n * 100) / 12);
  return (
    <section className="demo" aria-label="Plant demo">
      <h2>Try the idea: how much can the floor take?</h2>
      <p>Add machines and watch the belts and the store fill up.</p>
      <svg viewBox="0 0 860 340" className="plantsvg" role="img" aria-label={`Plan with ${n} machines running`}>
        <rect x="6" y="6" width="848" height="328" rx="10" className="floor" />
        {[0, 1, 2].map((r) => <rect key={r} x="60" y={94 + r * 104} width="704" height="20" rx="4" className="belt" />)}
        {cells.map((c, i) => (
          <g key={i} className={c.on ? "mc on" : "mc"}>
            <rect x={c.x} y={c.y} width="88" height="42" rx="6" />
            <circle cx={c.x + 20} cy={c.y + 21} r="10" style={{ transform: `scale(${c.on ? 0.8 + 0.2 * Math.sin(t * 0.3 + i) : 0.8})`, transformOrigin: `${c.x + 20}px ${c.y + 21}px` }} />
          </g>
        ))}
        {bottles.map((b) => <rect key={b.key} x={b.x} y={b.y - 8} width="8" height="14" rx="3" className="bot" />)}
        <rect x="776" y="30" width="60" height="280" rx="6" className="store" />
        <rect x="780" y={306 - 272 * (load / 100)} width="52" height={272 * (load / 100)} rx="4" className="fill" />
      </svg>
      <label className="slider"><span><b>{n}</b> machines</span>
        <input type="range" min={1} max={12} value={n} onChange={(e) => setN(+e.target.value)} />
      </label>
      <p className="sample">An illustration of the method. The layout and rates are not the real plant's.</p>
    </section>
  );
}

/* ---------------- indicator: gaps found live ---------------- */
interface Candle { o: number; c: number; h: number; l: number }
function walk(seed: number): Candle[] {
  const r = rng(seed), out: Candle[] = [];
  let p = 100, drift = 0;
  for (let i = 0; i < 64; i++) {
    if (i % 9 === 0) drift = (r() - 0.5) * 2.6;
    const o = p, jump = r() > 0.92 ? (r() - 0.5) * 16 : 0, c = o + drift + (r() - 0.5) * 4.4 + jump;
    out.push({ o, c, h: Math.max(o, c) + r() * 1.7, l: Math.min(o, c) - r() * 1.7 });
    p = c;
  }
  return out;
}
/** A gap opens when candle one and candle three don't overlap, and closes once price trades back through it. */
function findGaps(cs: Candle[]) {
  const g: { from: number; to: number; top: number; bot: number; up: boolean; open: boolean }[] = [];
  for (let i = 2; i < cs.length; i++) {
    const a = cs[i - 2], c = cs[i], up = c.l > a.h, dn = c.h < a.l;
    if (!up && !dn) continue;
    const top = up ? c.l : a.l, bot = up ? a.h : c.h;
    if (top - bot < 0.7) continue;
    let end = i + 1;
    while (end < cs.length && !(up ? cs[end].l <= bot : cs[end].h >= top)) end++;
    g.push({ from: i - 1, to: Math.min(end, cs.length - 1), top, bot, up, open: end >= cs.length });
  }
  return g;
}
function findSwings(cs: Candle[], n = 4) {
  return cs.flatMap((c, i) => {
    if (i < n || i >= cs.length - n) return [];
    const near = cs.slice(i - n, i + n + 1);
    if (near.every((k) => k.h <= c.h)) return [{ i, y: c.h, high: true }];
    if (near.every((k) => k.l >= c.l)) return [{ i, y: c.l, high: false }];
    return [];
  });
}
function Chart() {
  const [seed, setSeed] = useState(47);
  const [gapsOn, setGaps] = useState(true);
  const [swingsOn, setSwings] = useState(true);
  const cs = useMemo(() => walk(seed), [seed]);
  const gaps = useMemo(() => findGaps(cs), [cs]), swings = useMemo(() => findSwings(cs), [cs]);
  const lo = Math.min(...cs.map((c) => c.l)) - 1, hi = Math.max(...cs.map((c) => c.h)) + 1;
  const X = (i: number) => 14 + i * 13.2, Y = (v: number) => 340 - ((v - lo) / (hi - lo)) * 320;
  const open = gaps.filter((g) => g.open).length;
  return (
    <section className="demo" aria-label="Indicator demo">
      <h2>Try the idea: read a chart</h2>
      <p>This page finds the swings and gaps itself, with the same kind of rules the indicator uses.</p>
      <svg viewBox="0 0 860 350" className="chart" role="img" aria-label={`Candlestick chart with ${gaps.length} gaps, ${open} still open`}>
        {gapsOn && gaps.map((g, i) => <rect key={i} x={X(g.from)} y={Y(g.top)} width={X(g.to) - X(g.from)} height={Y(g.bot) - Y(g.top)} className={g.open ? "gap open" : "gap"} />)}
        {cs.map((c, i) => (
          <g key={`${seed}-${i}`} className={c.c >= c.o ? "cd up" : "cd dn"} style={{ animationDelay: `${i * 9}ms` }}>
            <rect x={X(i) - 0.8} y={Y(c.h)} width="1.6" height={Y(c.l) - Y(c.h)} />
            <rect x={X(i) - 4.2} y={Y(Math.max(c.o, c.c))} width="8.4" height={Math.max(1.5, Math.abs(Y(c.o) - Y(c.c)))} rx="1" />
          </g>
        ))}
        {swingsOn && swings.map((s) => <path key={s.i} d={s.high ? `M${X(s.i)} ${Y(s.y) - 5}l-6 -10h12Z` : `M${X(s.i)} ${Y(s.y) + 5}l-6 10h12Z`} className="swing" />)}
      </svg>
      <div className="row">
        <button className="btn" onClick={() => setSeed((s) => s + 1)}>New chart</button>
        <button className="btn quiet" aria-pressed={gapsOn} onClick={() => setGaps((v) => !v)}>{gapsOn ? "Hide" : "Show"} gaps</button>
        <button className="btn quiet" aria-pressed={swingsOn} onClick={() => setSwings((v) => !v)}>{swingsOn ? "Hide" : "Show"} swings</button>
      </div>
      <p className="readout" aria-live="polite"><b>{gaps.length}</b> gaps found, <b>{open}</b> still open</p>
      <p className="sample">Random prices, not a market and not advice.</p>
    </section>
  );
}

/* ---------------- drivechat: answer or hand over ---------------- */
const QA = [
  { q: "Do you deliver on Fridays?", a: "Yes, from 4 pm to 10 pm.", doc: "Delivery hours" },
  { q: "Can I return an opened item?", a: "Opened items can be exchanged within 7 days, but not refunded.", doc: "Returns policy" },
  { q: "Will you open in Riyadh?", a: "I don't have that written down, so I'm passing you to a person on the team.", doc: "" },
];
function Chat() {
  const [log, setLog] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const last = log[log.length - 1], reading = busy ? QA[last]?.doc : "";
  const ask = (i: number) => {
    setLog((l) => [...l, i]);
    setBusy(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBusy(false), 1100);
  };
  return (
    <section className="demo" aria-label="Support bot demo">
      <h2>Try the idea: ask the shop</h2>
      <p>The bot has three documents. It answers from them, or it calls a person.</p>
      <div className="chatbox">
        <ul className="docs" aria-label="Documents">
          {["Delivery hours", "Returns policy", "Price list"].map((d) => <li key={d} className={reading === d || (!busy && last !== undefined && QA[last].doc === d) ? "on" : ""}>{d}</li>)}
        </ul>
        <div className="log" aria-live="polite">
          {log.length === 0 && <p className="empty">Pick a question below.</p>}
          {log.slice(-3).map((i, k, arr) => {
            const wait = busy && k === arr.length - 1;
            return (
              <div key={`${log.length - arr.length + k}`}>
                <p className="ask">{QA[i].q}</p>
                {wait ? <p className="ans wait">Reading the documents</p> : <p className={`ans ${QA[i].doc ? "" : "hand"}`}>{QA[i].a}{QA[i].doc && <small>From: {QA[i].doc}</small>}</p>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="row">{QA.map((x, i) => <button key={x.q} className="btn quiet" disabled={busy} onClick={() => ask(i)}>{x.q}</button>)}</div>
      <p className="sample">A scripted example with an invented shop. The real bot replies with Claude.</p>
    </section>
  );
}

/* ---------------- Alpha PT: log three sets, get the next weight ---------------- */
const ROW = MOVES[3], LAST = "12, 12 and 12 reps", REST = 5;
interface Logged { kg: number; reps: number; left: number }
/** The app's rule: the top of the range twice in a row, with two or more reps left, and the weight goes up. */
function nextTime(sets: Logged[]) {
  const top = Math.max(...sets.map((s) => s.kg)), strong = sets.every((s) => s.reps >= ROW.reps[1] && s.left >= 2 && s.kg >= top);
  if (strong && top === ROW.kg) return { kg: top + 2.5, why: `You hit ${ROW.reps[1]} reps twice in a row with some left, so the weight goes up.` };
  if (strong) return { kg: top, why: `You hit ${ROW.reps[1]} reps at a new weight. Do it once more and it goes up.` };
  return { kg: top, why: "Keep the weight and beat this by a rep." };
}
function Athlete() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, still = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0;
    const draw = (t: number) => { const k = c.width / 200; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(k, 0, 0, k, 0, 0); athlete(g, ROW, repAt(t)); };
    const loop = (ms: number) => { raf = requestAnimationFrame(loop); draw(ms / 1000); };
    draw(1.4); if (still) return;
    const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(loop); });
    seen.observe(c); return () => { seen.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={ref} width={600} height={570} role="img" aria-label="Drawn athlete doing a dumbbell row" />;
}
function Trainer() {
  const [kg, setKg] = useState(ROW.kg), [reps, setReps] = useState(ROW.reps[1]), [sets, setSets] = useState<Logged[]>([]), [rest, setRest] = useState(0);
  useEffect(() => { if (!rest) return; const id = setTimeout(() => setRest(rest - 1), 1000); return () => clearTimeout(id); }, [rest]);
  const done = sets.length === 3, next = done ? nextTime(sets) : null;
  const log = (left: number) => { setSets([...sets, { kg, reps, left }]); if (sets.length < 2) setRest(REST); };
  const step = (name: string, value: number, by: number, min: number, set: (v: number) => void) => (
    <div className="pt-step"><button onClick={() => set(Math.max(min, value - by))} aria-label={`Less ${name}`}>−</button><p><b>{value}</b>{name}</p><button onClick={() => set(value + by)} aria-label={`More ${name}`}>+</button></div>
  );
  return (
    <section className="demo pt" aria-label="Alpha PT demo">
      <div className="pt-stage">
        {rest > 0 && <i key={sets.length} className="pt-drain" style={{ animationDuration: `${REST}s` }} />}
        <h2>{ROW.name}</h2>
        <p>{done ? "All three sets done" : rest ? `Rest, then set ${sets.length + 1} of 3` : `Set ${sets.length + 1} of 3, ${ROW.reps[0]} to ${ROW.reps[1]} reps`}</p>
        {rest > 0 ? <div className="pt-clock"><b>0:0{rest}</b><button onClick={() => setRest(0)}>Skip rest</button></div> : <Athlete />}
      </div>
      <div className="pt-panel">
        <ol className="pt-sets">{[0, 1, 2].map((i) => <li key={i} className={sets[i] ? "did" : i === sets.length ? "now" : ""}>{sets[i] ? `${sets[i].kg} × ${sets[i].reps}` : `Set ${i + 1}`}</li>)}</ol>
        {next ? <div className="pt-next" aria-live="polite"><p>Next time</p><b>{next.kg} kg</b><p>{next.why}</p><button className="btn" onClick={() => { setSets([]); setKg(ROW.kg); setReps(ROW.reps[1]); }}>Start again</button></div> : <>
          <div className="pt-steps">{step("kg each", kg, 1, 1, setKg)}{step("reps", reps, 1, 1, setReps)}</div>
          <p className="pt-ask">How many more could you have done?</p>
          <div className="pt-left">{[["3+", "easy", 3], ["2", "good", 2], ["1", "hard", 1], ["0", "max", 0]].map(([n, how, left]) => <button key={n} disabled={rest > 0} onClick={() => log(left as number)}><b>{n}</b>{how}</button>)}</div>
          <p>Last time: {ROW.kg} kg for {LAST}.</p>
        </>}
        <p className="sample">Sample log, and the rest is cut to {REST} seconds here.</p>
      </div>
    </section>
  );
}

export const DEMOS: Record<string, ComponentType> = { reports: DeadStock, plant: Plant, indicator: Chart, drivechat: Chat, alpha: Trainer };
