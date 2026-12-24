# Abdulaziz Al-Fadhli

A portfolio built as a Jeddah tower house. Every project has its own room behind a carved wooden window, and scrolling rides down the front of the building from morning to night.

Live at https://portfolio-hurb.vercel.app

## Run it

```
npm install
npm run dev
```

`npm run build` type-checks and writes `dist/`.

## Where things are

- `src/data.ts`: every word about the projects, the timeline and the links. Start here to change content.
- `src/scene/house.ts`: the building, sky, camera and light.
- `src/scene/rooms.ts`: the ten room interiors, in the same order as `PROJECTS`.
- `src/ui/`: header, page transition, project pages and the small demos inside them.
- `public/media/`: screenshots and film clips.

Made with React, Three.js and Vite. All 3D is generated in code, with no model files. Visitors who prefer reduced motion get still scenes, and browsers without WebGL get a picture of the house.
