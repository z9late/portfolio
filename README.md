# Abdulaziz Al-Fadhli

A portfolio built as a scuba dive in the Red Sea. A Jeddah tower house stands on the reef, every project has its own room behind a carved wooden window, and scrolling takes you from the surface to the sea floor with a sea turtle for a guide.

Live at https://portfolio-hurb.vercel.app

## Run it

```
npm install
npm run dev
```

`npm run build` type-checks and writes `dist/`.

## Where things are

- `src/data.ts`: every word about the projects, the timeline and the links. Start here to change content.
- `src/scene/house.ts`: the building, water colours, camera and light.
- `src/scene/sea.ts`: turtles, diver, fish, coral, jellyfish, the surface and the boat.
- `src/scene/rooms.ts`: the ten room interiors, in the same order as `PROJECTS`.
- `src/ui/`: header, page transition, project pages and the small demos inside them.
- `public/media/`: screenshots and film clips.

Made with React, Three.js and Vite. All 3D is generated in code, with no model files. Visitors who prefer reduced motion get still scenes, and browsers without WebGL get a picture of the house.
