import { defineConfig } from "@playwright/test";

// Pictures drawn on different computers do not match closely enough to compare.
// The set that counts is drawn with WebGL on GitHub and kept in tests/views.
// Other computers keep their own in browser-captures, which Git ignores.
const official = process.platform === "linux";

export default defineConfig({
  testDir: "tests",
  testMatch: "views.spec.js",
  outputDir: "browser-captures/views-results",
  snapshotPathTemplate: official
    ? "tests/views/{projectName}/{arg}{ext}"
    : "browser-captures/views-saved/{platform}-{projectName}/{arg}{ext}",
  // On GitHub a missing picture is a failure, never a new standard.
  updateSnapshots: process.env.CI ? "none" : "missing",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  workers: 2,
  timeout: 150_000,
  // Measured in plans/01-lighting-tests.md. Repeated pictures never differ at
  // this threshold. The usual 0.2 misses the whole room getting 10% brighter.
  expect: {
    timeout: 15_000,
    toHaveScreenshot: { threshold: 0.01, maxDiffPixels: 100 },
  },
  reporter: "list",
  use: {
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    // The full browser, because the smaller headless one has no WebGPU.
    channel: "chromium",
    launchOptions: {
      args: official
        ? [
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
          ]
        : ["--enable-unsafe-webgpu"],
    },
  },
  projects: official
    ? [{ name: "webgl" }]
    : [{ name: "webgl" }, { name: "webgpu" }],
});
