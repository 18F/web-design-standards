# usa-side-navigation agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Side navigation's `grid-container` integration puts the three-levels story in a USWDS grid container on a page-level shell, since the shared page's padded `main` would hide the negative side margins `_usa-sidenav.scss` gives it below tablet. Its native tests rename the stories' "Current page" link to "Section overview", so a spoken current state is never the link's own label.
