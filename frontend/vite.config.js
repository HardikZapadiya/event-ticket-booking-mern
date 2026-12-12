import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The API is proxied in development, so the backend needs no CORS setup.
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
});
