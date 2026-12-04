# usa-file-input agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- File input choices come from a system dialog no test can drive, so browser tests set files with Playwright's `setInputFiles` and the native lanes cover only reaching the input, its label and hint and the `aria-disabled` state. The status text is proven in Chromium's accessibility tree with `axText`.
