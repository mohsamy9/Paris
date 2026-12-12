import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // MapLibre charge son worker à côté de son bundle : ne pas le pré-optimiser
  optimizeDeps: { exclude: ["maplibre-gl"] },
  worker: { format: "es" },
});
