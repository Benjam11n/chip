import { defineConfig, devices } from "@playwright/test";

// Runs against the production build in the real Workers runtime.
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: {
    baseURL: "http://localhost:4173",
  },
  projects: [
    { name: "chromium", use: { ...devices["iPhone 15"], browserName: "chromium" } },
    { name: "mobile-safari", use: { ...devices["iPhone SE (3rd gen)"], browserName: "webkit" } },
  ],
  webServer: {
    command: "vp build && vp preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: false,
  },
});
