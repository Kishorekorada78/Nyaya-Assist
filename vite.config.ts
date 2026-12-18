import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  server: { proxy: { "/api": "http://127.0.0.1:8086" } },
  plugins: [tailwind()],
});
