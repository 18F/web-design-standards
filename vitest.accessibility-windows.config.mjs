import { defineConfig } from "vitest/config";
import { windowsConfig } from "./testing/support/vitest-config.mjs";

// Windows contrast themes. Changes system settings, so it runs only on
// disposable GitHub-hosted Windows runners; see testing/support/windows-contrast.ps1.
export default defineConfig(windowsConfig());
