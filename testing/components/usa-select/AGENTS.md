# usa-select agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Select tests no keys that open the native popup, since each platform maps them differently; its README's "Native key map" lists them. Typing a letter (type-ahead) and clicking are the tested ways to choose. `target-size.mjs` asks a list box select, not its options, whether they are visible, since WebKit's `checkVisibility` is false for list box options it paints and hit-tests.
