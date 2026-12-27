import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const SERVER_URL = "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": SERVER_URL,
      "/ws": { target: SERVER_URL, ws: true },
      "^/r/[^/]+/card.png": SERVER_URL,
    },
  },
  test: { include: ["tests/**/*.test.ts"], fileParallelism: false },
});
