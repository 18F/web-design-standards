# usa-header agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Header is page-level: its fixture renders the header directly in `<body>` before `<main>`, not in the shared shell, where `<header>` would not be a banner landmark and the component's `aria-hidden` sweep would hide the open navigation. Native reader windows are desktop-sized, so `?breakpoint=wide` compiles unchanged USWDS Sass with `$theme-header-min-width` raised to widescreen to show the menu button and slide-in navigation at 1280px; the `HD-N00` prerequisite proves it. Safari reaches links through the driver's Option+Tab, so both readers Tab to the site title first.
- Header search form checks carry the search suite's `SR-SEARCH-FIELD-FOCUS-OBSCURED` tag, since `_usa-search.scss` causes it; see [usa-search/AGENTS.md](../usa-search/AGENTS.md).
