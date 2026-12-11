# usa-search agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Search's native tests run the Spanish stories, since "Buscar" never comes from a landmark, role or region name, where the word "search" can. `SR-SEARCH-FIELD-FOCUS-OBSCURED` is caused by `_usa-search.scss`, which the header's search form shares, so the header checks carry the search suite's tag.
