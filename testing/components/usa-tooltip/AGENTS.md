# usa-tooltip agent notes

Learnings about this component's suite. Add new ones here, never in the root `AGENTS.md`. Shared conventions: [docs/harness-conventions.md](../../../docs/harness-conventions.md).

- Tooltip's test pattern stories run as variants. Its hover checks leave out the triggers marked `imageFilled` in `tooltips.mjs`, which never show a tooltip on hover (see the suite README), and its Escape check asserts only that the escaped tooltip hides, since a side tooltip can cover the neighboring trigger, which then shows its own. Its test pattern renders a footer, so `TT-P04` and `TT-V03` carry the footer suite's `FT-CONTACT-TARGET-SIZE` and `FT-SOCIAL-LINK-FOCUS-CONTRAST`, whose causes are in `_usa-footer.scss`.
