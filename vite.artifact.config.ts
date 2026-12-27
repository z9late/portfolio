import { readFileSync, readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Puts the whole site, pictures and films included, into one page that can be opened anywhere: `npx vite build -c vite.artifact.config.ts`. */
const oneFile: Plugin = {
  name: "one-file", enforce: "post",
  generateBundle(_, out) {
    const page = out["index.html"]; if (page?.type !== "asset") return; let html = String(page.source);
    const files: Record<string, string> = {}, type: Record<string, string> = { webp: "image/webp", mp4: "video/mp4" };
    for (const dir of ["media", "stills"]) for (const n of readdirSync(`public/${dir}`)) files[`/${dir}/${n}`] = `data:${type[n.split(".").pop()!]};base64,${readFileSync(`public/${dir}/${n}`).toString("base64")}`;
    /* films play from memory, because some browsers refuse to play them from text */
    const load = `window.FILES=${JSON.stringify(files)};for(const k in FILES)if(k.endsWith(".mp4"))FILES[k]=URL.createObjectURL(new Blob([Uint8Array.from(atob(FILES[k].split(",")[1]),(c)=>c.charCodeAt(0))],{type:"video/mp4"}));`;
    let code = "";
    for (const [name, f] of Object.entries(out)) {
      if (f.type === "chunk") { code = f.code.replaceAll("__VITE_PRELOAD__", "void 0").replace(/<\/script/g, "<\\/script"); html = html.replace(/\s*<script type="module"[^>]*src=[^>]*><\/script>/, ""); delete out[name]; }
      else if (name.endsWith(".css")) { html = html.replace(/\s*<link rel="stylesheet"[^>]*>/, () => `<style>${f.source}</style>`); delete out[name]; }
    }
    html = html.replace(/\s*<link rel="(?:icon|preload)"[^>]*>|\s*<meta property="og:[^>]*>|\s*<meta name="twitter:[^>]*>/g, "").replace("</title>", '</title>\n    <meta name="claude:search" content="Portfolio website of Abdulaziz Al-Fadhli, a computer engineer in Jeddah. Scrolling moves through three connected 3D worlds: a spreadsheet that sorts itself into dashboards, a white scale model of a factory, and a control room wall of screens that shows each project." />');
    page.source = html.replace("</body>", () => `<script>${load}</script>\n<script type="module">${code}</script>\n</body>`);
  },
};
export default defineConfig({ base: "./", plugins: [react(), oneFile], build: { target: "es2022", outDir: "dist-artifact", copyPublicDir: false, assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 9000, rollupOptions: { output: { inlineDynamicImports: true } } } });
