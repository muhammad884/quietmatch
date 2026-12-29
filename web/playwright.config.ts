import { defineConfig } from "@playwright/test";

/** Screen tests: the real built app, with a fake wallet and a mocked RPC. No network, no funds. */
export default defineConfig({
  testDir: "./ui",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: 1,
  reporter: "list",
  use: { baseURL: "http://localhost:4173", viewport: { width: 360, height: 740 } },
  webServer: {
    command: "npx vite build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    timeout: 180_000,
  },
});
