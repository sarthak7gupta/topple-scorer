import { defineConfig } from "@playwright/test";
const baseURL = process.env.TOPPLE_URL || "http://localhost:5173/";
export default defineConfig({
    testDir: "./tests/e2e",
    fullyParallel: true,
    workers: 3,
    retries: process.env.CI ? 1 : 0,
    forbidOnly: !!process.env.CI,
    use: { baseURL, channel: process.env.CHROME_CHANNEL, trace: "retain-on-failure" },
    webServer: process.env.TOPPLE_URL
        ? undefined
        : { command: "pnpm run dev -- --port 5173 --strictPort", url: baseURL, reuseExistingServer: !process.env.CI },
});
