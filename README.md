<div align="center">

# Abdulaziz Al-Fadhli

**Computer engineer in Jeddah. I turn reports made by hand into live dashboards, and I build websites, simulations and tools.**

[**View the live site**](https://portfolio-hurb.vercel.app) · [LinkedIn](https://www.linkedin.com/in/abdulaziz-al-fadhli-173569244/) · [Email](mailto:abdulaziz.alfadhli0@gmail.com)

<a href="https://portfolio-hurb.vercel.app"><img src="docs/journey.webp" width="880" alt="A spreadsheet breaks into blocks, sorts itself into dashboards, becomes a factory, and ends on a control room wall that shows each project"></a>

</div>

## About

This is the source of my portfolio, a 3D site that tells one story as you scroll. A spreadsheet sorts itself into dashboards. Its cells fly off and build a factory. Then the camera pulls back, and the factory turns out to be playing on a control room wall. My other projects take over that wall one at a time.

Everything in the three worlds is modelled, lit and animated in code, with no imported 3D models.

<table>
  <tr>
    <td width="50%"><img src="docs/dashboards.webp" alt="Dashboards built from spreadsheet cells"></td>
    <td width="50%"><img src="docs/factory.webp" alt="A white scale model of a factory with its roof lifted"></td>
  </tr>
  <tr>
    <td><img src="docs/control-room.webp" alt="A control room wall of screens"></td>
    <td><img src="docs/ideal-home.webp" alt="The Ideal Home project on the wall"></td>
  </tr>
  <tr>
    <td><img src="docs/indicator.webp" alt="The trading indicator project on the wall"></td>
    <td><img src="docs/alpha-pt.webp" alt="The Alpha PT trainer project on the wall"></td>
  </tr>
</table>

## Featured work

| Project | What it is | Built with |
| --- | --- | --- |
| **SAP reports, live** | Multiple reports in one dashboard, for HR and other divisions, read straight from SAP | SAP, OData, n8n, JavaScript |
| **A factory floor, tested first** | Factory layout drawn to scale, then simulated | AutoCAD, FlexSim, Three.js, Python |
| **drivechat** | Customer support agent that answers from a business's own documents | Python, Claude API, Google Drive API, ManyChat |
| [**Ideal Home**](https://ideal-home-site-one.vercel.app) | Arabic-first website for a Saudi prefab builder | Next.js, React, Three.js, Tailwind CSS |
| **The see-through villa** | Website concept that opens a house to show its pipes | Three.js, WebGL |
| **Price Action Concept** | TradingView indicator for market structure, gaps and volume | Pine Script v5 |
| **Branchboard** | Local studio for AI images and video | Node.js, JavaScript |
| **Alpha PT** | Personal trainer app that works out your next weight | JavaScript, SVG |
| [**MARWI**](https://www.instagram.com/the.athraqissa/) | Arabic history films drawn by code | Canvas 2D, Three.js, Python, FFmpeg |

Each project has its own page on the site, and several have a small demo you can try.

## How it is built

| Part | Tools |
| --- | --- |
| **Interface** | React 19, TypeScript, plain CSS |
| **3D** | Three.js, with custom shaders for lighting, depth of field, glow and the blends between worlds |
| **Motion** | Scroll position drives the whole story, smoothed with Lenis |
| **Build and hosting** | Vite, deployed to Vercel on every push to `main` |

- **Fast start.** The page and its first picture appear before the 3D code arrives. The pictures on the wall are painted in a background worker, so scrolling does not wait for them.
- **Adapts to the machine.** The site lowers its resolution and effects when frames run slow. Without a graphics card it shows finished pictures instead.
- **Accessible.** It supports reduced motion and the keyboard, and has a skip link and separate layouts for phones.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or later.

```bash
git clone https://github.com/z9late/portfolio.git
cd portfolio
npm install
npm run dev
```

Then open http://localhost:5173. Add `?q=low` or `?q=high` to the address to choose a quality level.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run build` | Checks types and builds to `dist/` |
| `npm run preview` | Serves the finished build |
| `npm run lint` | Checks types only |

## Project structure

```text
src/
├── data.ts          All project text, in page order
├── App.tsx          The page, scroll position and project links
├── ui/              Header, project pages and live demos
└── world/
    ├── world.ts     Chooses the world for each stop and blends them
    ├── sheet.ts     World 1: the spreadsheet and dashboards
    ├── plant.ts     World 2: the factory
    ├── room.ts      World 3: the control room
    ├── shows.ts     What the wall plays for each project
    ├── painter.ts   Sends the wall pictures to a background worker
    └── studio.ts    Renderer, lighting and effects
public/
├── media/           Project pictures and films
└── stills/          Finished pictures for machines without 3D
docs/                Pictures used in this README
```

To add a project, add its text to `data.ts`, a show to `shows.ts` and a camera view to `room.ts`.

## A note on the data

The dashboard figures and the factory on the site are illustrations. They contain no company data.

---

<div align="center">

© 2026 Abdulaziz Al-Fadhli

</div>
