# usa-language-selector agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Language selector's in-header example has a page-level shell, since the header's desktop layout breaks inside the shared page's 40rem `main`; its other stories wrap `sharedShell`. Its link focus rings are judged with `expectFocusRingContrastOnFocused` against the surfaces inside and outside them, since the 1px divider that meets a ring's top edge is not the surface it sits on.
