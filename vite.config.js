import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Keep the same port the CRA dev server used.
    port: 3000,
    // Mirrors the old CRA "proxy" field: relative API calls go to Flask.
    proxy: {
      "/api": "http://localhost:8080",
      "/mobillm": "http://localhost:8080",
      "/llm": "http://localhost:8080",
    },
  },
  build: {
    // Keep CRA's output folder so existing deploy scripts keep working.
    outDir: "build",
    // Pages are lazy-loaded (see src/routes.tsx). The largest remaining chunk
    // is MUI X Data Grid itself (~545 kB), which cannot be split further.
    chunkSizeWarningLimit: 600,
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
