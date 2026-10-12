import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  vite: {
    server: {
      port: 5173,
      proxy: {
        "/answer": "http://localhost:8000",
        "/generate-sql": "http://localhost:8000",
        "/execute": "http://localhost:8000",
        "/health": "http://localhost:8000",
      },
    },
  },
});
