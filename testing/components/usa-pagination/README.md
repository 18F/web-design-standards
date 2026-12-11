# usa-pagination accessibility tests

Vitest and Playwright tests against the real `usa-pagination` Twig templates and compiled USWDS assets. They cover the default, unbounded, buttons, Spanish and Spanish unbounded stories, the two upstream test pattern stories and two consumer examples: the rendered markup, the navigation landmark and page list, the current page, labels and their language, keyboard and mouse activation, touch, target size, focus rings, text and icon contrast, the non-color current page, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, a status message on a page that swaps results in place, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px, where the arrows show, and the mobile layout at 320px, where they hide. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "pagination/*"
```

This builds unchanged USWDS source, then runs every `pagination/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "pagination/chromium" -t PG-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-A01` axe reports no violations at 1280px and 320px in every story and consumer example, with a control for a page link without a name. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-C01` the landmark name and the arrow and page labels of the default, unbounded, buttons, Spanish and Spanish unbounded stories are the reviewed wording. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `PG-W01` in the installed light and dark palettes, the current page of the default and buttons stories stays distinct and keyboard focus paints a ring on every control. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-K01` Tab reaches every control in order and then leaves, at 1280px in every story and `PG-K01-narrow` at 320px. `PG-K02` Shift+Tab reaches every control in reverse order and then leaves. `PG-K03` Enter activates each focused control once. `PG-K04` Space activates each focused button once. `PG-K05` focusing each control opens no window and changes no URL. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `PG-M01-template` raw Twig output for every story has valid structure and unique IDs, with a duplicate attribute control. `PG-M01` each served story and consumer example validates, with controls for an item outside a list and an implicitly closed item. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-P01` arrows and pages are at least 24px or spaced apart at 1280px and 320px. `PG-P02` a link or button activates only when the mouse is released on it. `PG-P03` accessible names contain the visible labels. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-O01` items are shown in reading order at 1280px and 320px, with a control for a list shown in reverse. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-R01` every item fits inside the viewport at 320px. `PG-R02` text spacing keeps every item readable at 1280px and `PG-R02-narrow`, in the single-page and four-page lists, at 320px. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `PG-Z01` items fit and Tab reaches every control from 125% to 200% zoom in the default, buttons and Spanish stories and at 200% zoom in the test pattern, with a control for items too wide for 200% zoom. `PG-Z02` the same at 400% zoom, in the default story and in the single-page and four-page lists. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `PG-N00` prerequisites on a plain HTML probe: a navigation list announces its landmark, a list of three items and a link, an `aria-current` link named by `aria-label` announces its name, role and current state, and a status message is announced after Enter on a button. `PG-N01` the screen reader cursor reaching the first control announces the "Pagination" landmark, a list of nine items and the link role, and Tab to the last page and to a page button announces their names and roles. `PG-N02` the current page announces its current state as a link and as a button. `PG-N03` Enter on a page and Space on the next arrow in the consumer status example announce the new page. `PG-N04` the screen reader cursor walking the default and unbounded lists to the next arrow reads each ellipsis item in list order as an item of its own, never as a link, button or image. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-S01` the navigation landmark holds the arrows, pages and ellipses as a named list, compared as an accessibility snapshot. `PG-S02` only the page styled as current has `aria-current="page"`. `PG-S03` in a consumer wrapper marked as Spanish, the Spanish navigation and page names resolve to Spanish. `PG-S04` each ellipsis name resolves there to the language it is written in. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `PG-N01` to `PG-N04` controls for the speech parsers in `speech.mjs`: the landmark name and role, the link or button role and current state apart from page names, attribution of a list announcement to the control it precedes, VoiceOver group interaction, the status message and the list items read by a cursor walk, an ellipsis item among them by its name or glyph and without a control or image role. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-L01` in the consumer status example a page chosen by click, Enter or Space is written to one atomic status region, the results and current page follow, and focus moves to the same arrow or the new current page, with controls for a message without the status role, a status region that is not atomic and a page change that drops focus. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `PG-T02` a trusted touch activates the current page link and a page button only on release inside, and moving outside before release cancels. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `PG-T01` the shown items fit the device and a single-finger tap activates each page once. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `PG-V01` keyboard focus paints a ring on every control at 1280px and `PG-V01-narrow` on every page at 320px. `PG-V02` focus rings have at least 3:1 contrast with their surroundings. `PG-V03` pagination text has at least 4.5:1 contrast idle, hovered and keyboard-focused. `PG-V04` the current page fills at least half its item at 3:1, so it does not rely on color alone. `PG-V05` arrow icons have at least 3:1 contrast. `PG-V06` forced colors keep the current page distinct and a focus ring on every control. Each check has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openPagination` fixture. |
| `fit.mjs` | Item fit checks for every list or for the test pattern's single-page and four-page lists alone, shared by reflow, touch and zoom. |
| `fixture.mjs` | The pagination page server, its variants, the status and Spanish wrapper integrations with the status example's page count, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The pagination's known issues. |
| `pagination.mjs` | Each story's and integration's landmark names, items, labels and current pages, the shown items at the current width, the Tab walk over every control and the recorded activations (`recordsOf` from `#support/activation.mjs`). |
| `paint.mjs` | The focus ring walk and the forced-colors current page check shared by the visual and Windows tests. |
| `speech.mjs` | The native speech parsers for the landmark, control role, current state, list attribution, status message and the items a cursor walk reads in a list, ellipsis items among them. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig files with each story's JSON, or the test pattern's own template, between the `#before-pagination` and `#after-pagination` sentinels, which give Tab a known start and end. The controls' `javascript:void(0);` placeholder hrefs go nowhere, so a consumer script records each activation as the control's trimmed `aria-label` in `window.paginationClicks`, and no test follows a link. The stories reference the arrow icons at `./img/sprite.svg`, so the server serves the built images there. Fixtures never repair product behavior.

- Variants: `default`, `unbounded`, `buttons`, `spanish`, `spanish-unbounded`, `test` and `test-elements`. `test` renders `test-pagination-all.twig`, 19 navigations from a single page to nine pages, and `test-elements` renders `test-pagination-elements.twig`, the bounded story with links and with buttons and an unbounded story with buttons. They are the only stories that show a first page without a previous arrow, a single page and lists shorter than seven items.
- Integrations, both consumer examples: `status` is the buttons story acting on the page it sits on. All 24 pages are rendered in advance by the unchanged template, and a consumer script swaps the pagination for the chosen page, updates a results line, moves focus to the same arrow or the new current page and writes "Page N of 24" in an atomic status region. `spanish-wrapper` puts both Spanish stories inside `<div lang="es">` on the English page, as a site marks a Spanish section.
- `/native-prerequisite` serves the bare probe for `PG-N00`: a "Reader probe" navigation landmark with a list of three links named "Probe page 1" to "Probe page 3" by `aria-label`, the second with `aria-current="page"`, then an "Update probe" button that writes "Probe updated" into a status region.

## Notes

### Short lists at 320px

Below the tablet breakpoint every story except the test pattern shows seven items, which do not fit 320px (see Known issues). The test pattern's single-page and four-page lists are the only short lists, so `PG-R01`, `PG-R02-narrow`, `PG-V01-narrow` and `PG-Z02` check them alone. The fit checks hide the seven-item lists while they measure, since those lists' own overflow would otherwise decide the page's scroll width.

### Test pattern copy

The test pattern stories are upstream regression pages, and their labels are test data rather than wording USWDS ships: the single page is named " page 1" with a leading space, and the last pages "Last page page N" without the stories' comma. `PG-C01` reviews the five shipped stories only. The other checks run on the test patterns' own labels, trimmed.

### Spanish stories

The Spanish stories set no `lang` attribute, so on an English page screen readers read them in an English voice unless the site marks the section. Marking it is the consumer's job, so `PG-S03` and `PG-S04` use the `spanish-wrapper` example, as `requirements.csv` records for 3.1.2. Inside it the ellipsis items keep the template's English name, which then resolves to Spanish. `PG-S04` accepts either fix: the English name marked as English (any `en` tag), or a translated name that resolves to Spanish. `PG-S01` pins the English name, so a changed English name cannot pass as a translation unnoticed.

### Lanes not run

- Errors (E): the pagination takes no input and shows no error, so the error criteria are `not-triggered`.

### Native reader approach

`PG-N01` and `PG-N04` read from the before-control with the screen reader cursor, as the side navigation suite does, and enter a VoiceOver landmark or list group once when they stop on one. `PG-N04` walks the whole list to the next arrow, which took VoiceOver 15 steps and about three minutes in CI, so it allows 16 steps and five minutes. The other checks Tab to a control and assert DOM focus before reading its speech. `PG-N03` requires exactly one trusted click on the activated button and one "Page 11 of 24" in the key's own capture, since the consumer writes the message synchronously in the click handler.

### Behavior not registered as a known issue

Observed in `packages/usa-pagination/src` and its styles:

- Each page has a 1px border of `color.adjust(color($pagination-current-color), $alpha: -0.8)` in `_usa-pagination.scss`, about 1.55:1 against white. The page numbers identify every page and meet text contrast, so the border carries no information 1.4.11 requires.
- In forced colors `_usa-pagination.scss` gives the current page `$border-high-contrast`, a 2px border, and all the other pages keep their 1px border, each painted in a system color. In the link stories the other pages' text and border also change to the link color. In the buttons story all the pages share one text and border color, black in Chromium and `rgb(143, 143, 157)` in Firefox, so the extra pixel of border is the only cue that reaches 3:1 (Firefox also fills the current page with a faint `ButtonFace`). That pixel is a cue of thickness, not color, and paints the at least 100 pixels at 3:1 that `PG-V06` and `PG-W01` require, so it is not registered, though it is a weak cue.
- `_pagination-arrow.twig` names each arrow its label followed by the lower-case page word, so the Spanish arrows read "Anterior página" and "Siguiente página" rather than the usual "Página anterior". Each name still contains the visible word, as `PG-P03` checks, and its meaning is clear.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `PG-ELLIPSIS-NAME-LANGUAGE` | USWDS defect | every environment | `PG-S04` |
| `PG-PAGE-LIST-CLIPPED` | USWDS defect | every environment | `PG-R01`, `PG-V01-narrow`, `PG-Z02` |
| `PG-VOICEOVER-STATUS-SILENT` | Platform limitation | `macos-voiceover` | `PG-N03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `PG-V06` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project pagination/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so every story shows its arrows. Safari reaches links through the driver's Option+Tab. `PG-N01` and `PG-N04` move the screen reader cursor from the before-control through `readUntil` from `#support/native/cursor-walk.mjs` and enter a VoiceOver landmark or list group once when they stop on one. The other tests Tab from the before-control through `pressToFocus` from `#support/native/tab-walk.mjs`, which asserts DOM focus before a control's speech is read. NVDA browse mode and VoiceOver both turn Enter and Space on a button into a trusted click. `speech.mjs` removes every control name, longest first so "Last page, page 24" is never read as "Page 24", and the fixture text before reading a role or state, and gives no state when a capture names another control. The `PG-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the pagination. On the consumer status example VoiceOver spoke the refocused page or arrow and not the status message written in the same handler, always after Space on the arrow and once after Enter on a page in four hosted runs, so both `PG-N03` tests carry `PG-VOICEOVER-STATUS-SILENT`; NVDA announces both. In the cursor walk NVDA reads each ellipsis item as "..." on a line of its own, its glyph without the item's `aria-label`, and VoiceOver reads the label as a group with its place in the list, "ellipsis indicating non-visible pages group (3 of 9)", then "…" and the end of the group. Both read it in its place between the pages, with no link or image role, so `PG-N04` accepts the name or the glyph.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the default story in a headed Chromium page at 1280px, waits for the browser to follow the palette, runs the same current page and focus ring checks as `PG-V06` on the default and buttons stories without browser forced-color emulation, and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The pagination shows no media, takes no input, opens nothing on hover and has no sticky or overlaying parts, so media, error, input, hover and focus-obscured criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. Language of parts (3.1.2) is `consumer-example`, since only a site can mark the Spanish stories' language, and status messages (4.1.3) are `consumer-example`, since the stories ship no script and the `status` example supplies the page change. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS pagination](https://designsystem.digital.gov/components/pagination/), [USWDS pagination accessibility tests](https://designsystem.digital.gov/components/pagination/accessibility-tests/).
