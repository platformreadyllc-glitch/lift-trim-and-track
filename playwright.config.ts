import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173/lift-trim-and-track/";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL },
  projects: [{ name: "android-chrome", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: "pnpm build && pnpm preview --port 4173 --strictPort",
    url: baseURL,
    timeout: 120_000,
  },
});
