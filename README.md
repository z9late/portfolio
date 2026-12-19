# Abdulaziz Al-Fadhli* — Portfolio

> **Computer Engineering** · Full-Stack Developer · Machine Learning

Personal portfolio redesigned around a cinematic obsidian (`#000000`) and warm-bone (`#E1E0CC`) editorial system, built with **React 19**, **Vite 6**, **TypeScript**, **Tailwind CSS v4**, and **Framer Motion**.

---

## Featured Projects

| Project | Highlights | Stack | Links |
|---|---|---|---|
| **Ideal Home Prefab** | Arabic-first RTL corporate platform with interactive 5-layer 3D modular building anatomy & 60fps scroll polish | Next.js, TypeScript, 3D WebGL, Tailwind CSS | [Live](https://ideal-home-site-one.vercel.app) |
| **GRIND — Workout Tracker** | Offline-first athletic tracker with live set logging, auto rest timers, Epley 1RM PR detection & Chart.js analytics | HTML5, Vanilla JS, Chart.js, LocalStorage | [Live](https://workout-app-iota-woad.vercel.app) · [Repo](https://github.com/z9late/workout-app) |
| **Atlas Workout** | Minimalist 4-day Upper/Lower hypertrophy split tracker with tempo/RPE targets & Gemini AI hooks | React 19, TypeScript, Tailwind v4, Motion, Gemini AI | [Repo](https://github.com/z9late/Workout-1.0) |
| **Santral's L&F** | Dual-role campus Lost & Found portal for Istanbul Bilgi University's Santralistanbul campus | HTML5, CSS3, JavaScript, Bootstrap 5 | [Repo](https://github.com/z9late/Santral-s-LF) |

### Additional Archived & Engineering Builds

- **Neural Network from Scratch** — Pure NumPy fully connected network reaching 96.8% MNIST accuracy
- **Market Sentiment Analyzer** — VADER + fine-tuned BERT financial NLP pipeline
- **IoT Smart Home Hub** — Raspberry Pi + MQTT + Node.js REST API + React dashboard (12 devices)
- **RISC-V CPU Simulator** — 5-stage pipelined C++ processor with hazard detection, forwarding & branch prediction
- **Autonomous Line-Following Robot** — PID-controlled Arduino Mega robot with IR sensors & ultrasonic avoidance
- **Distributed Task Queue** — Redis worker pools with priority scheduling, retries & AWS ECS dashboard
- **Chat-System** — Real-time messaging architecture workspace ([Repo](https://github.com/z9late/Chat-System))
- **Portfolio Editorial v2** — This repository ([Repo](https://github.com/z9late/portfolio))

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

---

## Architecture

- [`src/components/ui/prisma-hero.tsx`](src/components/ui/prisma-hero.tsx) — Framed full-viewport hero with ambient video backdrop, film-grain noise overlay, top-notch navigation, `WordsPullUp` / `WordsPullUpMultiStyle` motion primitives, and warm-bone pill CTA
- [`src/components/FloatingNav.tsx`](src/components/FloatingNav.tsx) — Scroll-triggered floating navigation bar
- [`src/components/StorySection.tsx`](src/components/StorySection.tsx) — Editorial manifesto, bio, stats, and discipline meters
- [`src/components/FeaturedProjects.tsx`](src/components/FeaturedProjects.tsx) — Flagship case-study showcase with bespoke editorial visuals
- [`src/components/ProjectArchive.tsx`](src/components/ProjectArchive.tsx) — Filterable, expandable 12-project index across Web, AI & Data, and Systems & Hardware
- [`src/components/InteractiveLab.tsx`](src/components/InteractiveLab.tsx) — Live interactive Neural Signal Propagation and Multi-Channel Sensor Telemetry canvas studies
- [`src/components/JourneySection.tsx`](src/components/JourneySection.tsx) — Engineering timeline & academic foundation
- [`src/components/ContactSection.tsx`](src/components/ContactSection.tsx) — Framed closing inquiry card & footer

---

## License

MIT License
