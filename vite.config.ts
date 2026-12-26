import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 800,
    rollupOptions: { input: { main: "index.html", ideas: "ideas.html" }, output: { manualChunks: { three: ["three"] } } },
  },
});
