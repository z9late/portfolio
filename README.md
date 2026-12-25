# Abdulaziz Al-Fadhli, portfolio

A walk through a desert from sunrise to night, where every project is a monument in the sand. The 122 SAP reports are a field of 122 mirrors that aim the sun at your pointer, then fly together into dashboards.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, then dist/
```

- `src/data.ts`: all project copy and its order on the page.
- `src/world/stops.ts`: where the camera stands, the hour and the sun for each stop, in page order. A new project needs a stop here and a scene in `src/world/sites/`.
- `src/world/sites/`: one file per scene. All models are made in code. `kit.ts` holds the shared parts.
- `src/world/screens.ts`: what is shown on the mirrors. All dashboard figures are made up.
- `src/world/glsl.ts`, `terrain.ts`, `sky.ts`, `material.ts`, `wind.ts`, `post.ts`: dunes, light, surfaces, blowing sand and the lens.
- `src/App.tsx`: the page, the scroll position and project links (`#/reports`).
- `src/ui/`: header, project page and the small live demos.

The picture lowers its resolution by itself on slower machines. Add `?q=low` or `?q=high` to choose a quality. Without WebGL the page shows still pictures. With reduced motion nothing moves by itself.
