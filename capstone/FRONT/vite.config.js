import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "127.0.0.1",
    port: 5174,
    strictPort: true,
    proxy: {
      "/api": {
        target: process.env.VTEKI_API_TARGET || "http://127.0.0.1:8000",
        changeOrigin: false,
      },
      "/health": {
        target: process.env.VTEKI_API_TARGET || "http://127.0.0.1:8000",
        changeOrigin: false,
      },
    },
  },
});
