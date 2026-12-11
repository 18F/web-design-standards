import { defineConfig } from "vitest/config";
import { nativeConfig } from "./testing/support/vitest-config.mjs";

// Hosted screen readers. Runs only on disposable GitHub-hosted runners; see
// testing/support/native/driver.mjs for the guard.
export default defineConfig(nativeConfig());
