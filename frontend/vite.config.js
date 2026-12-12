import { defineConfig } from "vite";

export default defineConfig({
  base: "/app/",
  build: {
    outDir: "../src/voice_agent/web",
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    proxy: {
      "/app-config": "http://localhost:7860",
      "/start": "http://localhost:7860",
      "/status": "http://localhost:7860",
      "/sessions": "http://localhost:7860",
    },
  },
});
