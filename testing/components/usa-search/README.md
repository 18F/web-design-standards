# usa-search accessibility tests

Vitest and Playwright tests against the real `usa-search` Twig template and compiled USWDS assets, in the shipped default, big and small stories and their Spanish versions. They check that the form is a search landmark inside its named region, that the hidden label names the field and the button's text or icon alt text names the button exactly once at every width, including in forced colors, keyboard, mouse and touch submission with pointer cancellation, context changes, target size, focus rings, text, border and icon contrast, forced colors, the sticky header example, reflow at 320px, with text spacing and at browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "search/*"
```

This builds unchanged USWDS source, then runs every `search/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "search/chromium" -t SR-K02
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-A01` and `SR-A01-narrow` axe reports no violations in every story at the desktop width and at 320px. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-C01` the label, button text and icon alt text read Search, or Buscar in the Spanish stories. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-K01` Tab and Shift+Tab move from the field to the button and out of the form. `SR-K02` Enter in the field submits the query once. `SR-K03` Enter and Space on the button each submit it once. `SR-K04` and `SR-K05` focusing and typing do not submit, navigate or move focus. Controls for a double submission, a submission on focus and one while typing. |
| `markup.unit.test.mjs` | `unit` | `SR-M01-template` and `SR-M01` the Twig markup and each rendered response have valid structure, unique IDs and labels that name a field, with controls for a dropped duplicate attribute, a search rendered twice and a label whose `for` names nothing. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `SR-N00` prerequisites: a plain labelled search field and submit button announce their names and roles. `SR-N01` Tab announces the field's label and an edit role. `SR-N02` Tab announces the button's name, from its text or its icon's alt text, and a button role. |
| `speech.unit.test.mjs` | `unit` | `SR-N01` and `SR-N02` controls for the field and button speech parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-O01` the field is read before the button and painted before it at 320px, 768px and 1280px, with a control for a button painted first. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-P01` a mouse press submits nothing until release on the button, and a release away cancels. `SR-P02` and `SR-P02-narrow` the field and button are at least 24px or spaced apart. `SR-P03` the button and field names contain the button's visible text. Controls for a submission on mousedown, an undersized button and a name without the visible text. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-R01` text spacing keeps the button text readable. `SR-R02` the field and button fit at 320px. Controls for a clipped button and a field wider than the viewport. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-S01` the form is a search landmark inside the region its section names. `SR-S02` the field is a search box named by its label. `SR-S03` the button is named once at 320px, 768px and 1280px. `SR-S04` the same under forced colors. `SR-S05` the button's text or search icon shows beside the field as its visible label. A control per check, `SR-S04`'s a positive one. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `SR-T01` a tap focuses the field and a tap on the button submits the query once, with a control for a submission on touch start. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `SR-T02` a touch press submits nothing until release on the button, and moving off before release cancels, with a control for a submission on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-V01` keyboard focus paints a ring on the field and the button. `SR-V02` both rings reach 3:1. `SR-V03` button text reaches 4.5:1 idle, hovered and pressed. `SR-V04` typed text reaches 4.5:1. `SR-V05` the search icon reaches 3:1. `SR-V06` the field border and the button reach 3:1 with the page. A control per check. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-V07` forced colors keep the search icon visible. `SR-V08` forced colors keep the field border, the button edge and its text visible. `SR-V09` forced colors keep a focus ring on the field and the button. A control per check. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `SR-V10` the focused field and button stay visible below the sticky header, with a control for a header that fills the viewport. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `SR-W01` installed light and dark palettes keep the search icon, field border, button edge, button text and button focus ring visible. `SR-W02` the field keeps a focus ring on all four sides. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `SR-Z01` and `SR-Z02` the field and button fit and submit by keyboard from 125% to 200% and at 400% browser zoom, with a fit control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openSearch` fixture. |
| `fixture.mjs` | The search page server, its variants, the plain HTML probe page for the native prerequisites and the CLI entry. |
| `assertions.mjs` | Each story's region name and word, the layout and icon widths, locators, submission recording and the button name check. |
| `paint.mjs` | The focus ring, icon contrast and boundary checks, and their forced colors form, shared by the visual and Windows high contrast tests. |
| `fit.mjs` | The field and button fit check. |
| `speech.mjs` | The spoken-text parsers for the field's name and edit role and the button's name and role. |
| `zoom.mjs` | The zoom driver: `openZoomedSearch` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with each shipped story's content file, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `big`, `small`, `lang-es`, `big-lang-es` and `small-lang-es`.
- Integrations: none. The form has no `action`, so a consumer script records each submission's fields instead of letting the page navigate.
- Query parameters: `layout=sticky` places the rendering below a sticky "Site header" heading.
- Assets: the template references the search icon at `./img/`, which the server maps to the built `dist/img`.
- Probe: `/native-prerequisite` is a bare page without USWDS assets holding a labelled search field and a submit button in a named region.
- Sentinels: the "Before search forms" and "After search forms" buttons sit before and after the example.

## Notes

### Stories and widths

The button shows its text from mobile-lg (480px) up and only the search icon below it; the small button shows only the icon at every width. Checks that depend on which one shows run at 320px, 768px and 1280px. Layout, paint, pointer, touch and zoom checks run on the three English stories: the Spanish stories share their CSS and change only the words. Axe, semantics, keyboard, reading order, copy, markup, label in name and speech run on all six.

### Language of the Spanish stories

The Spanish stories pass Spanish words as the label and button text and set no `lang`; their section names stay English. Every word the search shows or names is a template parameter, so the site that passes Spanish words marks its page or a wrapper as Spanish, and 3.1.2 is `not-triggered`. The native tests run on the Spanish stories because "Buscar" cannot come from a search landmark, role or region name, where the word "search" can.

### Search landmark announcement

`SR-S01` checks the landmark and region in the accessibility tree. The native tests do not assert that the screen reader announces the landmark, because NVDA and VoiceOver announce landmarks on entry by their own settings, not by anything the search markup controls.

### Header search toggle

`packages/usa-search/src/index.js` shows and hides a form marked `js-search-form` from a `.js-search-button`. Every search story sets `search_js` to false and no shipped template renders that button, so the suite does not test the toggle.

### Lanes not run

- Errors (`E`): the search accepts any text and ships no error state.
- Status (`L`): the search ships no results or status messages; announcing a count of results is the site's.

### Behavior not registered as a known issue

Observed in `packages/usa-search/src/usa-search.twig` and `packages/usa-search/src/styles/_usa-search.scss`:

- The label is `usa-sr-only`, so the field shows no label text of its own. The button beside it carries the word, or below 480px and in the small story only the search icon, whose alt text is the word. `SR-S05` checks that one of them always shows.
- The form has no `action` or `method`, so submitting sends `?search=` to the page itself until the site sets them.
- The icon's `src` is the relative `./img/usa-icons-bg/search--white.svg`, so a page that is not beside an `img` directory shows a broken image; its alt text still names the button.
- `.usa-search__input` and `[type="search"]` float left, but the form is `display: flex`, so the float has no effect.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `SR-BUTTON-NAME-MISSING-FORCED-COLORS` | USWDS defect | every environment | `SR-S04` |
| `SR-SEARCH-FIELD-FOCUS-OBSCURED` | USWDS defect | every environment | `SR-V01`, `SR-V09`, `SR-W02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `SR-S04`, `SR-V07`, `SR-V08`, `SR-V09` |


## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project search/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Both readers' browsers are 1280px wide, so the `lang-es` button shows its text and the `small-lang-es` button only its icon, whose alt text names it. Each test presses Tab from the before-control through `pressToFocus` from `#support/native/tab-walk.mjs`, which asserts DOM focus before the last press's speech is read. The `SR-N00` probe tests first show how the reader announces a plain labelled search field and submit button, so a story failure can be told apart from the reader's phrasing. The field parser accepts NVDA's "edit" and VoiceOver's "text field"; the NVDA and VoiceOver phrasing is unverified until the first hosted run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette and waits for the browser to follow it. In the default and small stories it checks the icon USWDS draws in ButtonText, the field border, the button edge and text and the button's focus ring; a separate test checks the field's focus ring, which the button covers on its right side.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The search has no media, error state, status messages or sign-in, so those criteria are `not-triggered`. The small button shows no text, so 1.4.12 and 2.5.3 rest on the default, big and Spanish stories. The sticky header is a consumer example, so 2.4.11 is `consumer-example`, and the single-tap check runs only on emulated phones, so 2.5.1 is `device-emulation`. A passing test establishes only its named scenario, never a whole criterion.
