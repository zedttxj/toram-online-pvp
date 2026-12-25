import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  // Local dev uses "/"; production uses the GitHub Pages subpath.
  base: command === "serve" ? "/" : "/toram-online-pvp/",

  server: {
    port: 5173,
  },

  build: {
    chunkSizeWarningLimit: 2000,
  },
}));
