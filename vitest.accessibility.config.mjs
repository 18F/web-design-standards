import { defineConfig } from "vitest/config";
import { browserConfig } from "./testing/support/vitest-config.mjs";

// Browser suite: every environment that runs on any Linux, macOS or Windows
// machine. Select one component with `--project 'checkbox/*'`. The engine
// builds the projects; see testing/support/vitest-config.mjs.
export default defineConfig(browserConfig());
