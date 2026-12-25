import { defineConfig } from "vite";

export default defineConfig({
  base: "/toram-online-pvp/",
  server: { port: 5173 },
  build: { chunkSizeWarningLimit: 2000 },
});
