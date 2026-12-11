# usa-link accessibility tests

Vitest and Playwright tests against the real `usa-link` Twig template and compiled USWDS assets. They cover the default story and two consumer examples, visited links and long labels that wrap: the rendered markup, link roles and names with the hidden external labels, reading order within each sentence, the copy, keyboard and mouse activation, new tabs, touch, target size, focus rings, text and icon contrast, underlines in every state, forced colors and Windows high contrast, focus below a sticky header, reflow and text spacing at 320px, browser zoom up to 400%, text-only zoom, and NVDA and VoiceOver announcements on hosted runners. Checks run at 1280px and at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "link/*"
```

This builds unchanged USWDS source, then runs every `link/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "link/chromium" -t LK-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-A01` axe reports no violations at 1280px and 320px in the default story and both consumer examples, with controls for a link without text and pale link text on the dark background. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-C01` each link's visible text, the hidden label its ::before generates and the sentence around it are the reviewed wording, and no link is renamed with `aria-label`, in the default story and the long labels. Controls cover a renamed link, an `aria-label`, a new-tab link with the same-tab label and a sentence cut short. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `LK-W01` keyboard focus and the underline in every state stay visible on every link. `LK-W02` the external link icon stays visible at 1280px and 320px. Both run in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-K01` Tab reaches every link in order and then leaves. `LK-K02` Shift+Tab reaches every link in reverse order and then leaves. `LK-K03` Enter activates each focused link once. `LK-K04` Enter opens a new tab only from the link whose name says it does: the same-tab external links request their page in the same tab, no link calls `window.open`, and after each Enter the page's record of clicks on links that ask for a new tab must match before the tabs are counted once a barrier tab the test opens is listed. `LK-K05` focusing each link leaves the page context unchanged. Each runs in the default story and the long labels, and each check has a control. |
| `markup.unit.test.mjs` | `unit` | `LK-M01-template` raw Twig output has valid structure and unique IDs, with a duplicate attribute control. `LK-M01` the served default story and both consumer examples validate, with controls for a link nested in a link, a paragraph inside a link inside a paragraph and a duplicate ID. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-P01` the shipped links are at least 24px or spaced apart at 1280px and 320px. `LK-P02` each link sits inline in its sentence at the height of its text, in the default story and the long labels. `LK-P03` a link activates only when the mouse is released on it. `LK-P04` each link's computed accessible name contains its visible text, with controls for an `aria-label` that drops the text and visible text hidden with `aria-hidden`. Each check has a control. |
| `reading-order.chromium.test.mjs` | `chromium` | `LK-O02` the text Chromium's accessibility tree holds for each sentence reads in order with any hidden external label just before its link text, with controls for a label moved after the link text and a new-tab link without its label. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-O01` each link is read in its place within its sentence, compared as an accessibility snapshot, in the default story and both consumer examples, with controls for a link moved to the end of its sentence and a hidden label after the link text. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-R01` links fit inside the viewport at 320px, the long labels wrapping inside their sentences, with each external icon on the line of its last word. `LK-R02` text spacing keeps every link readable at 1280px and 320px. Each runs in the default story and the long labels, and each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `LK-Z01` links fit and Tab reaches every link from 125% to 200% zoom. `LK-Z02` the same at 400% zoom. Each runs in the default story and the long labels, with controls for a sentence that cannot wrap and an icon on a line of its own. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `LK-N00` prerequisite on a plain HTML probe: a link whose name starts with generated off-screen text announces that text, its name and its role. `LK-N01` a text link announces its name and link role and no external label. `LK-N02` and `LK-N02-dark` the external links on the light and dark backgrounds announce the hidden "External." label. `LK-N03` the new-tab link announces "External, opens in a new tab." |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-S01` each link exposes the link role, its href and a name with any hidden external label first, in the default story and both consumer examples, with controls for an external link without its class, a new-tab link renamed with `aria-label` and an icon that adds text. |
| `speech.unit.test.mjs` | `unit` | `LK-N01` to `LK-N03` controls for the speech parser in `speech.mjs`: the link role, "external" and "opens in a new tab" count only when spoken apart from the link's label, and never from another link's name or the sentence around the links. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `LK-T02` a trusted touch activates a text link and an external link only on release inside, and moving outside before release cancels. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `LK-T01` a single-finger tap activates each link once, in the default story and the long labels. |
| `text-zoom.firefox.test.mjs` | `firefox` | `LK-Z03` links fit at 200% text-only zoom in the default story and the long labels, with a control for a link clipped at its unzoomed text height. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-V09` each link focused with Tab or Shift+Tab stays visible below the sticky header, with a control for a header that fills the viewport. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | In forced colors, `LK-V06` keeps a focus ring on every link at 1280px and 320px, `LK-V07` keeps every link underlined idle, hovered, pressed and focused, and `LK-V08` keeps the external link icon visible. `LK-V06` and `LK-V08` also run on the long labels. Each check has a control, and `LK-V07`'s controls drop the underline idle, on focus and when pressed. |
| `visual.firefox.test.mjs` | `firefox` | In the visited consumer example, `LK-V03-visited` visited link text, measured without its underline and icon, has at least 4.5:1 contrast, `LK-V04-visited` every visited link is underlined idle, hovered, pressed and focused, and `LK-V05-visited` the visited external icon has at least 3:1 contrast. Each check has a control, and a control shows the visited prerequisite rejects links without the visited color. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `LK-V01` keyboard focus paints a ring on every link, at both ends of every line of a wrapped link, at 1280px and 320px. `LK-V02` focus rings have at least 3:1 contrast with their surroundings. `LK-V03` link text has at least 4.5:1 contrast idle, hovered and pressed. `LK-V04` every link is underlined idle, hovered, pressed and focused. `LK-V05` the external link icon has at least 3:1 contrast. `LK-V01` and `LK-V05` also run on the long labels. Each check has a control, and `LK-V04`'s controls drop the underline idle, hovered, pressed and focused. |

## Modules

| Module | Purpose |
| --- | --- |
| `assertions.mjs` | The focus ring walk (`expectFocusPaintedThroughLinks` from `#support/color.mjs` with `lineEnds` for a wrapped link), the underline check in each state (read with the focus outline's style removed, since forced colors replace its color but keep its style), the external icon paint check and the link fit check, shared by the visual, reflow, zoom and Windows tests. |
| `browser.mjs` | The browser test with its `openLink` fixture. |
| `fixture.mjs` | The link page server, its variant, the visited and long-labels consumer examples, the raw Twig markup, the click recorder, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The link's known issues. |
| `links.mjs` | Each example's links with their labels, hidden labels, backgrounds, hrefs and sentences, the expected accessibility tree and sentence text, the shared Tab walk run over the link's own links, per-sentence selectors, and the offline routes for the external site with the record of new-tab link clicks and the barrier tab that `LK-K04` checks. |
| `speech.mjs` | The native speech parser for the link role and the hidden external and new tab labels. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per example, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file between the `#before-link` and `#after-link` sentinels. The shipped `javascript:void(0);` hrefs go nowhere, and a consumer script records each click on a link as its position in `window.linkClicks`. The external links point at a giphy URL that no test loads: `routeExternalLinks` in `links.mjs` answers a same-tab request with 204 No Content, which leaves the page where it is, and gives a new tab a blank page. Fixtures never repair product behavior.

- Variants: `default`, the upstream story, which renders the Twig file with no arguments: four links on a light background and two on a dark one, two of them external and one of those opening a new tab.
- Integrations: `visited`, the story with every href pointing at the default story page (`/?variant=default`), which each visited check opens first; and `long-labels`, four long links in running sentences, on the light and the dark background, with and without the external icon and a new tab, which wrap at 320px and at 400% browser zoom.
- `?layout=sticky` puts the default story below the shared shell's sticky header for `LK-V09`.
- `/native-prerequisite` serves the bare probe for `LK-N00`: a sentence whose link generates "External." in a ::before moved off screen, without USWDS.

## Notes

### Visited links

Browsers hide visited styles from scripts, so only screenshots show them, and under Playwright only Firefox paints them. The visited checks are in `visual.firefox.test.mjs`, and each starts with a prerequisite that every link on the light background paints the visited color, #54278f. On the dark background visited links keep #dfe1e2, the unvisited color. The story's "a visited link" carries `usa-color-text-visited`, a class no USWDS style sheet defines, and its `javascript:void(0);` href is never visited, so in the story it paints as an ordinary link. The `visited` consumer example is what the visited checks measure.

### External links

`external-link` in `packages/uswds-core/src/styles/mixins/general/external-link.scss` generates the hidden label in a visually hidden ::before, "External." or, with `target="_blank"`, "External, opens in a new tab.", and draws the icon in the ::after as a mask over `currentColor`. The label is part of the link's name and is read before its text, which `LK-S01`, `LK-O01` and `LK-O02` check; `LK-K04` checks that only the link whose name says so opens a new tab. Playwright lists a new tab only once its first page has loaded, and not in the order the tabs opened: under load WebKit has listed a later tab before an earlier one. So the page records each click on a link that asks for a new tab that the key, or a script handling it, dispatches before the key returns, and after each Enter `LK-K04` checks that record first, then opens a barrier tab on the external site and counts the tabs once that barrier is listed. The record counts the request, so a tab WebKit drops still counts. A tab opened some other way, such as by a form or by a click a script makes later from a timer, is found only by the count, which can list it after the barrier, so at a later Enter or not at all.

### Wrapping

No link in the default story wraps at 1280px, 390px or 320px, so the `long-labels` consumer example supplies links that do: its four links take 2, 2, 1 and 1 lines at 1280px and 3, 3, 3 and 2 at 320px. A wrapped inline link breaks its focus ring at each line end unless the ring is an outline, so `LK-V01` and `LK-V06` look for the ring at both ends of every line fragment, above the first and below the last, through the `lineEnds` option of `expectFocusPaintedOnFocused` in `#support/color.mjs`. `LK-V02` samples one box around each ring and runs on the default story only.

### Target size

Every link is inline in running text, which the inline exception of Target Size (Minimum) covers, so `LK-P02` checks each link shares a line with its sentence and is no taller than the text around it. `LK-P01` also measures the shipped links, which pass as 24px targets or by spacing.

### Sticky header

The shared shell's sticky page gives `.usa-link` a `scroll-margin-top` of 6rem. USWDS sets none, so `LK-V09` shows a consumer example that keeps focused links below its header, not a property of the link.

### Native reader approach

The native tests Tab from `#before-link` with `tabToLink` from `#support/native/link-walk.mjs`, which asserts DOM focus before a link's speech is read, so no test depends on the screen reader cursor. `speech.mjs` removes every link label before reading "external", "opens in a new tab" or "link", since "external website", "a text link" and the sentences around the links hold the same words, and gives nothing when a capture names another link or reads the sentence text. The probe link generates "External." exactly as the external link does.

### No status or error checks

The link announces no status and takes no input, so there are no live status (`L`) or error (`E`) checks.

### Behavior not registered as a known issue

- The alternate external link's whole text is "This", in "This is an alternate external text link on a dark background." The sentence describes the link, not where it goes. It is story copy, which `LK-C01` pins, and Link Purpose leaves a site's link text to each site.
- The focus ring on the dark background measures about 3.03:1 against the background, so `LK-V02` passes with little margin.
- The story's visited link is not styled as visited (see Visited links), which is a story defect with no effect on a site's real visited links.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `LK-EXTERNAL-ICON-CONTRAST-FORCED-COLORS` | USWDS defect | `chromium`, `windows-contrast` | `LK-V08`, `LK-W02` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `LK-V06`, `LK-V07`, `LK-V08` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project link/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so no link wraps. Safari reaches links through the driver's Option+Tab. The `LK-N00` prerequisite separates the screen reader's own behavior from USWDS: if the probe test fails too, the screen reader does not speak generated off-screen text in a link name, and the gap is not in the link.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the default story in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The link shows no media, takes no input, gives no instructions and shows nothing on hover or focus, so media, error, input and hover content criteria are `not-triggered`, and page-level criteria (bypass blocks, page title, consistent navigation, multiple ways) are `consumer-page`. Focus Not Obscured is a `consumer-example`, shown on the shared sticky header page. Link Purpose is `shared`: the tests pin each link's text, hidden label and sentence, and whether a site's link text describes its destination is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS link](https://designsystem.digital.gov/components/link/), [USWDS link accessibility tests](https://designsystem.digital.gov/components/link/accessibility-tests/).
