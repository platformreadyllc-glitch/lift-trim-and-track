import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // GitHub Pages serves project sites from /<repository>/.
  base: "/lift-trim-and-track/",
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Lift Trim and Track",
        short_name: "Lift Trim",
        description: "Trim lifting videos to the working set, on your phone.",
        display: "standalone",
        background_color: "#0a0a0a",
        theme_color: "#0a0a0a",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
    }),
  ],
  test: { include: ["src/**/*.test.ts"] },
});
