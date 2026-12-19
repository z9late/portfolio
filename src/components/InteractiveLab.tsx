import { motion } from "framer-motion";
import { Pause, Play, Sparkles, Waves } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { WordsPullUp } from "@/components/ui/prisma-hero";

/* ---------------- Canvas 01: Neural Signal Propagation ---------------- */
const NeuralCanvas = ({ pulseSeed }: { pulseSeed: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const layers = [4, 6, 6, 3];
    let animId = 0;
    let time = pulseSeed * 1.4;
    let pointerX = -999;
    let pointerY = -999;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
    };
    const onLeave = () => {
      pointerX = -999;
      pointerY = -999;
    };

    canvas.addEventListener("mousemove", onMove);
    canvas.addEventListener("mouseleave", onLeave);

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);

      time += 0.022;

      const padX = w * 0.14;
      const padY = h * 0.16;
      const layerStep = (w - padX * 2) / (layers.length - 1);

      const positions: { x: number; y: number; act: number }[][] = layers.map(
        (count, li) => {
          const x = padX + li * layerStep;
          const usableH = h - padY * 2;
          const stepY = count > 1 ? usableH / (count - 1) : 0;
          return Array.from({ length: count }, (_, ni) => {
            const y = count > 1 ? padY + ni * stepY : h / 2;
            const wave =
              0.5 + 0.5 * Math.sin(time * 1.6 - li * 0.95 + ni * 0.7);
            const dist = Math.hypot(pointerX - x, pointerY - y);
            const boost = dist < 90 ? (1 - dist / 90) * 0.65 : 0;
            return { x, y, act: Math.min(1, wave * 0.72 + 0.18 + boost) };
          });
        }
      );

      // Draw weighted edges
      for (let li = 0; li < positions.length - 1; li++) {
        for (const a of positions[li]) {
          for (const b of positions[li + 1]) {
            const strength = (a.act + b.act) * 0.5;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(225, 224, 204, ${0.05 + strength * 0.22})`;
            ctx.lineWidth = 0.6 + strength * 1.1;
            ctx.stroke();

            // Traveling activation pulse dot
            const progress = (time * 0.45 + (a.y + b.y) * 0.002) % 1;
            if (strength > 0.62) {
              const px = a.x + (b.x - a.x) * progress;
              const py = a.y + (b.y - a.y) * progress;
              ctx.beginPath();
              ctx.arc(px, py, 1.5, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(225, 224, 204, ${0.4 + strength * 0.5})`;
              ctx.fill();
            }
          }
        }
      }

      // Draw neurons
      positions.forEach((layer, li) => {
        layer.forEach((node) => {
          // Outer halo
          ctx.beginPath();
          ctx.arc(node.x, node.y, 11 + node.act * 5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(225, 224, 204, ${node.act * 0.1})`;
          ctx.fill();

          // Node body
          ctx.beginPath();
          ctx.arc(node.x, node.y, 5.2, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(225, 224, 204, ${0.35 + node.act * 0.65})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(node.x, node.y, 8.5, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(225, 224, 204, ${0.18 + node.act * 0.35})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        // Subtle layer labels
        ctx.font = '10px "JetBrains Mono", monospace';
        ctx.fillStyle = "rgba(225, 224, 204, 0.42)";
        ctx.textAlign = "center";
        const labels = ["INPUT", "HIDDEN 1", "HIDDEN 2", "OUTPUT"];
        ctx.fillText(labels[li], layer[0].x, h - 14);
      });

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mouseleave", onLeave);
    };
  }, [pulseSeed]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full cursor-crosshair"
      aria-label="Interactive neural network activation canvas"
    />
  );
};

/* ---------------- Canvas 02: Multi-Channel Sensor Telemetry ---------------- */
const TelemetryCanvas = ({
  noisy,
  paused,
}: {
  noisy: boolean;
  paused: boolean;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const channels = [
      { freq: 0.022, amp: 0.24, speed: 1.0, alpha: 0.92, width: 1.75, label: "CH-01 · PID" },
      { freq: 0.036, amp: 0.16, speed: 1.45, alpha: 0.48, width: 1.25, label: "CH-02 · MQTT" },
      { freq: 0.014, amp: 0.12, speed: 0.7, alpha: 0.26, width: 1.0, label: "CH-03 · BUS" },
    ];

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      ctx.clearRect(0, 0, w, h);

      if (!paused) phase += 0.045;

      // Subtle architectural baseline ticks (not a full grid background)
      ctx.strokeStyle = "rgba(225, 224, 204, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, h / 2);
      ctx.lineTo(w - 20, h / 2);
      ctx.stroke();

      // Waveforms
      channels.forEach((ch, ci) => {
        ctx.beginPath();
        const midY = h * (0.34 + ci * 0.16);
        for (let x = 20; x <= w - 20; x += 3) {
          const base =
            Math.sin(x * ch.freq + phase * ch.speed) * (h * ch.amp * 0.55) +
            Math.sin(x * ch.freq * 2.1 - phase * 0.6) * (h * ch.amp * 0.2);
          const jitter = noisy
            ? (Math.sin(x * 0.37 + phase * 9 + ci) * 6.5)
            : 0;
          const y = midY + base + jitter;
          if (x === 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(225, 224, 204, ${ch.alpha})`;
        ctx.lineWidth = ch.width;
        ctx.stroke();
      });

      // Right-edge live channel labels
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = "left";
      channels.forEach((ch, ci) => {
        ctx.fillStyle = `rgba(225, 224, 204, ${Math.max(0.4, ch.alpha)})`;
        ctx.fillText(ch.label, 22, 24 + ci * 16);
      });

      animId = requestAnimationFrame(draw);
    };

    animId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [noisy, paused]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full"
      aria-label="Live sensor telemetry oscilloscope canvas"
    />
  );
};

export const InteractiveLab = () => {
  const [pulseSeed, setPulseSeed] = useState(1);
  const [noisy, setNoisy] = useState(false);
  const [paused, setPaused] = useState(false);

  return (
    <section id="lab" className="w-full bg-black px-4 py-20 sm:px-6 md:px-10 md:py-28">
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <div className="mb-12 flex flex-col justify-between gap-6 border-b border-[#E1E0CC]/14 pb-8 md:flex-row md:items-end">
          <div>
            <span className="mb-3 block font-mono text-[11px] uppercase tracking-[0.22em] text-[#E1E0CC]/55">
              04 / Interactive Lab
            </span>
            <h2 className="text-3xl font-medium leading-[0.98] tracking-[-0.04em] text-[#E1E0CC] sm:text-5xl md:text-6xl">
              <WordsPullUp text="Systems in Motion" />
            </h2>
          </div>

          <p className="max-w-md text-sm text-[#E1E0CC]/65 md:text-right">
            Live browser-rendered studies inspired by my pure-NumPy neural network and embedded
            IoT telemetry projects. Move your cursor or trigger controls to interact.
          </p>
        </div>

        {/* Two Interactive Studies */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Study 01 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7 }}
            className="relative overflow-hidden rounded-2xl border border-[#E1E0CC]/14 bg-[#0B0B0A] md:rounded-[1.75rem]"
          >
            <div className="noise-overlay pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay" />
            <div className="relative z-10 flex items-center justify-between border-b border-[#E1E0CC]/10 px-6 py-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/45">
                  Lab 01 · Pure NumPy Study
                </span>
                <h3 className="text-base font-medium text-[#E1E0CC]">
                  Neural Activation Propagation
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setPulseSeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E0CC]/25 px-3.5 py-1.5 font-mono text-[11px] text-[#E1E0CC] transition-colors hover:bg-[#E1E0CC] hover:text-black"
              >
                <Sparkles className="h-3 w-3" />
                Pulse Epoch
              </button>
            </div>

            <div className="relative h-[290px] w-full bg-[#070706] sm:h-[320px]">
              <NeuralCanvas pulseSeed={pulseSeed} />
            </div>

            <div className="flex items-center justify-between border-t border-[#E1E0CC]/10 px-6 py-3.5 font-mono text-[11px] text-[#E1E0CC]/55">
              <span>Hover nodes to amplify weights</span>
              <span className="text-[#E1E0CC]">MNIST · 96.8% ACC</span>
            </div>
          </motion.div>

          {/* Study 02 */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative overflow-hidden rounded-2xl border border-[#E1E0CC]/14 bg-[#0B0B0A] md:rounded-[1.75rem]"
          >
            <div className="noise-overlay pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay" />
            <div className="relative z-10 flex items-center justify-between border-b border-[#E1E0CC]/10 px-6 py-4">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E1E0CC]/45">
                  Lab 02 · Embedded & MQTT Study
                </span>
                <h3 className="text-base font-medium text-[#E1E0CC]">
                  Multi-Channel Sensor Telemetry
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNoisy((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                    noisy
                      ? "border-[#E1E0CC] bg-[#E1E0CC] text-black"
                      : "border-[#E1E0CC]/25 text-[#E1E0CC] hover:border-[#E1E0CC]/60"
                  }`}
                >
                  <Waves className="h-3 w-3" />
                  {noisy ? "Noise On" : "Inject Noise"}
                </button>

                <button
                  type="button"
                  onClick={() => setPaused((v) => !v)}
                  aria-label={paused ? "Resume waveform" : "Pause waveform"}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E1E0CC]/25 text-[#E1E0CC] transition-colors hover:bg-[#E1E0CC] hover:text-black"
                >
                  {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="relative h-[290px] w-full bg-[#070706] sm:h-[320px]">
              <TelemetryCanvas noisy={noisy} paused={paused} />
            </div>

            <div className="flex items-center justify-between border-t border-[#E1E0CC]/10 px-6 py-3.5 font-mono text-[11px] text-[#E1E0CC]/55">
              <span>3-Channel Harmonic Stream</span>
              <span className="text-[#E1E0CC]">
                {paused ? "HOLD" : noisy ? "RAW SIGNAL" : "FILTERED"}
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
