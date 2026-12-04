# usa-table agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Table's sticky header story has nothing focusable under its header, so its focus check runs on a consumer example with row header links. Its dark forced-colors check (`TB-V06-dark`) emulates Chromium's dark forced palette, as the icon list's `IL-V04-dark` and the process list's `PL-V03-dark` do, so a local run checks a dark palette while the Windows lane is off. Keyboard scrolling in a table container waits on `settleScroll(page, container)` from `#support/isolation.mjs`, which settles the container's `scrollLeft`.
