# Abdulaziz Al-Fadhli, portfolio

The page follows 122 sheets of paper, one for each SAP report in the first project. As you scroll, the same sheets sort themselves, become dashboards, and then build a picture of every other project.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, then dist/
```

- `src/data.ts`: all project copy and its order on the page.
- `src/sheets/sheets.ts`: the paper scene. `SCENES` holds one layout per stop, in page order, so a new project needs an entry there too.
- `src/sheets/print.ts`: what is printed on the sheets. All dashboard figures are made up.
- `src/App.tsx`: the page, the scroll position and project links (`#/reports`).
- `src/ui/`: header, project page and the small live demos.

Without WebGL the page shows still pictures. With reduced motion the sheets change place without flying.
