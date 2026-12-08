import { defineConfig } from "@playwright/test";
import { e2eSlot } from "./e2e/env";

// Tests end-to-end contra el front y el back levantados en local, con una base de Atlas
// aparte (recitales-e2e) que se crea y se borra en cada corrida: nunca tocan los datos reales.
// Puertos propios para no chocar con `npm run dev` ni con otra corrida en paralelo (E2E_SLOT).
const { apiPort, webPort, serverEnv } = e2eSlot();

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  globalSetup: "./e2e/global-setup.ts",
  globalTeardown: "./e2e/global-teardown.ts",
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${webPort}`,
    browserName: "chromium",
    locale: "es-AR",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npx tsx --env-file-if-exists=.env src/index.ts",
      cwd: "../backend",
      url: `http://localhost:${apiPort}/api/health`,
      env: serverEnv,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `npx vite --port ${webPort} --strictPort --bypass-lock`,
      url: `http://localhost:${webPort}`,
      env: { VITE_DEV_API_TARGET: `http://localhost:${apiPort}` },
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
