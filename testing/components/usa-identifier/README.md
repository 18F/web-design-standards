# usa-identifier accessibility tests

Vitest and Playwright tests against the real `usa-identifier` Twig template and compiled USWDS assets, in the shipped default, multiple logos, no logos and taxpayer disclaimer stories and their Spanish versions. They check the rendered markup, the masthead, identity and USA.gov regions and the required links' navigation landmark and list, logo link names, the reviewed wording, keyboard, mouse and touch activation with pointer cancellation, context changes, target size, focus rings on every logo and link, including each line of a wrapped link, text and visited link contrast, link underlines, forced colors, the sticky header example, reflow and text spacing in the one, two and four column layouts, browser zoom up to 400%, NVDA and VoiceOver speech and Windows high contrast. Desktop checks run at 1280px and the mobile layout at 320px, and the layout and focus ring checks also run on the two column layout at 640px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "identifier/*"
```

This builds unchanged USWDS source, then runs every `identifier/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "identifier/chromium" -t ID-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-A01` axe reports no violations at 1280px and 320px in every story, with a control for a logo image without alt text. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-C01` the region, navigation and link names, and the taxpayer sentence where it shows, are the reviewed wording in every story, with controls for a vague landmark name and a link renamed with `aria-label`. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-K01` Tab reaches every link in order and then leaves, in every story. `ID-K02` Shift+Tab reaches every link in reverse order and then leaves. `ID-K03` Enter activates each focused link once and keeps focus. `ID-K04` focusing each link opens no window and changes neither the URL nor the document. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `ID-M01-template` raw Twig output for every story has valid structure and unique IDs, with a duplicate attribute control. `ID-M01` each served story and the sticky header page validate, with controls for a required link item outside a list, a link placed directly in the list and an implicitly closed item. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `ID-N00` prerequisites on a plain HTML probe: a named section announces its region and an image link its alt text and role, and a navigation list announces its landmark, a list of seven items and a link. `ID-N01` the first logo link announces the masthead region, the logo's alt text and a link role. `ID-N02` the first required link announces the navigation landmark, a list of seven items and its role, including past the taxpayer sentence. |
| `speech.unit.test.mjs` | `unit` | `ID-N01` and `ID-N02` controls for the speech parsers in `speech.mjs`: the masthead region, the link role apart from label words, the navigation landmark and list of seven, attribution of an announcement to the link it precedes, VoiceOver group interaction, which a stop leaving a region never needs, and a cursor walk that moves past those stops. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-O01` every logo, the domain, the disclaimer, the required links list and the USA.gov text and link are found and shown in reading order at 1280px and 320px. `ID-O02` the required links read down one, two and four columns at 320px, 640px and 1280px. Each check has a control. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-P01` logo, required and USA.gov links are at least 24px or spaced apart at 1280px and 320px in every story. `ID-P02` a link activates only when the mouse is released on it. `ID-P03` accessible names contain the visible labels. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-R01` long labels wrap inside the viewport at 320px in every story. `ID-R02` text spacing keeps every part readable at 1280px, 640px and, with long labels, 320px. Each check has a control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-S01` the regions, the navigation landmark and the required links list expose every part and link, compared as an accessibility snapshot in every story. `ID-S02` each logo link is named by its image alone, whose alt text names the agency. Each check has controls. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `ID-T01` a single-finger tap activates each logo and link once, with a control for a link that also activates on touch start. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `ID-T02` a trusted touch activates the logo and a required link only on release inside, and moving outside before release cancels, with a control for a link that activates on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-V01` keyboard focus paints a ring on all four sides of every logo and link in every story, at 1280px, at 640px and, with each line of a wrapped link, at 320px. `ID-V02` focus rings have at least 3:1 contrast with their surroundings. `ID-V03` text has at least 4.5:1 contrast, and links keep it idle and hovered. `ID-V04` visited links keep at least 4.5:1. `ID-V05` every text link is underlined. `ID-V06` forced colors keep every text link underlined. `ID-V08` forced colors keep a focus ring on every logo and link at 1280px and 320px. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `ID-V07` each focused logo and link stays visible below the sticky header with Tab and Shift+Tab, with a control for a header that fills the viewport. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `ID-W01` every text link stays underlined and keyboard focus paints a ring on every logo and link of the multiple logos story at 1280px and 320px, in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `ID-Z01` every part fits and Tab reaches every link from 125% to 200% zoom, or at 200% in the other stories. `ID-Z02` the same at 400% zoom, with long labels, and a control for a link that cannot wrap. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openIdentifier` fixture. |
| `fixture.mjs` | The identifier page server, its variants, the sticky header integration, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The identifier's known issues. |
| `identifier.mjs` | Each story's wording, section names, links and accessibility tree, the link selectors, the Tab walk over every link (the shared `expectTabThroughLinks`, given the identifier's links, sentinel and labels) and the activation record (`recordsOf` from `#support/activation.mjs`). |
| `assertions.mjs` | The 1280px, 640px and 320px viewports, the focus ring walk over every logo and link (the shared `expectFocusPaintedThroughLinks`, given the identifier's links, sentinel and labels), and the underline check, shared by the visual, reading order, pointer, reflow and Windows high contrast tests. |
| `fit.mjs` | The text block fit check and the long labels used by reflow and zoom. |
| `speech.mjs` | The native speech parsers for the masthead region, the link role, the navigation list of seven and VoiceOver group interaction, and the cursor walk to a link with its step budgets, built on the shared navigation link parsers and `readToLink` from `#support/native/link-walk.mjs`. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON on a page-level shell: USWDS places the identifier at the end of the page, full width, and the shared shell's 40rem `main` would hide the two and four column layouts the required links take at tablet and desktop widths. The identifier follows `<main>` between the "Before identifier" and "After identifier" buttons. The links' placeholder hrefs reload the page or leave the fixture, so a consumer script records each activation as the link's position in `window.identifierClicks` and cancels the navigation, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default`, `default-spanish`, `multiple-logos`, `multiple-logos-spanish`, `no-logos`, `no-logos-spanish`, `taxpayer-disclaimer` and `taxpayer-disclaimer-spanish`. `default` is the Twig default content, `usa-identifier.json`. The stories append one to four commas to every section name, so each example's names differ.
- Integrations: `sticky-header`, a consumer example that renders the default story below a sticky "Site header" with a viewport of content above it, so Tab must scroll each link into view.
- Assets: the logos reference `./img/circle-gray-20.svg`, which the server maps to the built `dist/img`.
- `/native-prerequisite` serves the bare probe for `ID-N00`: a "Reader probe" section holding an image link and a sentence with one link, then a "Probe links" navigation landmark with a list of seven links.

## Notes

### Stories and widths

The required links take one column below tablet, two at tablet and four at desktop, so `ID-O02`, `ID-R02` and `ID-V01` run at 320px, 640px and 1280px. At 320px the disclaimer's agency link wraps onto a second line, which `ID-V01` checks line by line. Other paint, pointer, touch and zoom checks run on a spread of English and Spanish stories: the Spanish stories share the CSS and change only the words, which are longer. Axe, copy, markup, Tab order, semantics, target size, long label reflow and `ID-V01` run on all eight.

### Placeholder links

The stories leave `placeholder_link` unset and give only the first required link a URL, so the parent agency's disclaimer link, six of the seven required links and, in the default story, the logo link render `href=""`, which points at the page itself. Browsers style those links as visited, and computed styles hide visited colors, so `ID-V04` reads the painted text rather than computed styles. In Firefox forced colors the focus ring of such a link paints `VisitedText`, rgb(85, 26, 139), while its computed outline color reports `LinkText`, rgb(0, 0, 238), so the focus ring walk accepts the visited color for a link to the page itself under forced colors.

### Logo focus rings

A logo link's focus ring sits flush on its logo image, so inside the ring there is no identifier surface, only the agency's artwork. Against the stories' gray placeholder circle, rgb(201, 201, 201), the ring measures 1.93:1. `ID-V02` checks each logo's ring against the dark identifier surface outside it, which passes, and each text link's ring against both sides. A site's own logo artwork decides the inner contrast. Inside a text link's ring the first and last letters fill the box from side to side, so the check reads the surface inside it along the ring's top and bottom only.

### Language of the Spanish stories

The Spanish stories pass Spanish words for every name and link, and the template adds "y" instead of "and the" when `lang` is `es`, but it sets no `lang` attribute. Every word it shows follows a template parameter, so the site that passes Spanish words marks its page or a wrapper as Spanish, as the search suite does, and 3.1.2 is `not-triggered`.

### Focus rings in the column layouts

At 1280px the required links fill four columns of two, two, two and one, and at 640px two columns of four and three. Playwright WebKit on Linux paints the focus ring of a link that starts a column without its top edge, and draws that 4px edge under the column before. At 1280px that happens to the links that start the third and fourth columns, "Office of the Inspector General" and "Privacy policy" or their Spanish names; the link that starts the second column keeps its whole ring. At 640px focusing the fourth link, "No FEAR Act data" or "Datos de la ley No FEAR", paints it at the top of the second column with its top edge under the first, while its box still reports the foot of the first column. A plain HTML list with `column-count` splits a focused link's ring across the column break in WebKit and keeps it whole in Chromium and Firefox, so `ID-WEBKIT-COLUMN-FOCUS-RING` registers a platform limitation. 4px of `padding-top` on the items keeps the whole ring at 1280px but not at 640px, where focus still moves the link to the second column. `ID-V01` runs at 1280px, 640px and 320px as separate tests, so the one column layout keeps its WebKit evidence.

### Sticky header example

The sticky header example is 390px wide, where the required links take one column. Tab scrolls each link into view below the header, but leaves the fractional box of one required link 1.33px past the bottom of the viewport in Firefox and 0.06px in Chromium. `ID-V07` therefore allows 1.5px past the bottom edge; its control's full-height header still fails at the first logo.

### Native reader approach

The stories' names are placeholders such as "<Parent agency> logo". Screen readers speak a bracket inside a name differently or not at all, and normalized speech keeps only letters and digits, so the native tests drop the angle brackets from the identifier's text and alt text after opening a story. `ID-N01` reads from the before-control into the masthead to its first logo link. `ID-N02` Tabs to the disclaimer link, then moves the screen reader cursor past the rest of the sentence into the navigation landmark and its list. Both enter a VoiceOver group once when they stop on one. VoiceOver also stops as the cursor leaves the description and masthead regions, "end of Agency description, region", and interacting there enters the region again at its start, so the walk never interacts on a stop that leaves a group and allows those two stops on the way to the required links.

### Lanes not run

- Errors (`E`) and status (`L`): the identifier takes no input and announces no status.

### Behavior not registered as a known issue

Observed in `packages/usa-identifier/src/usa-identifier.twig` and the story content in `packages/usa-identifier/src/content/`:

- The stories append commas to every section name ("Agency identifier,,,") so each example on the stories page has its own name. Screen readers may read the commas; a site passes its own names.
- The disclaimer's lead-in "An" is in an `aria-hidden` span, so the accessibility tree reads "official website of the" while the page shows "An official website of the". The Spanish stories set no prefix.
- The taxpayer sentence starts on a new line of the template, so a space shows before its period ("<Parent agency> . Produced and published at taxpayer expense.").
- The second logo's link is always `href="javascript:void(0);"`, whatever `masthead.agency.url` says, so a site cannot point it at the agency.
- The condition before the second disclaimer link reads `mashead.agency.name`, an undefined name, so the link shows only when `masthead.agency.shortname` is set. Every story with a second agency sets both.
- Each logo image carries `role="img"`, which an `img` with alt text already has.
- A wrapped disclaimer link paints a separate ring around each line, as inline outlines do, rather than one box; `ID-V01` requires all four sides on each line.
- The disclaimer links sit inside a sentence, so `ID-P01` leaves them out as targets under the inline exception but keeps them as neighbors of the other links.
- `ID-V05` runs at 1280px only, where no label wraps, since a wrapped label's underline breaks at the line end.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `ID-WEBKIT-COLUMN-FOCUS-RING` | Platform limitation | `webkit` | `ID-V01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `ID-V06`, `ID-V08` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project identifier/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the required links show their four column layout. Safari reaches links through the driver's Option+Tab. `speech.mjs` removes every link label and the fixture text before reading a role, and gives no role when a capture names another link. The `ID-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the identifier. VoiceOver's stops leaving a region come from the first hosted run, whose `ID-N02` walk ended before the required links, so VoiceOver's speech inside them is unverified until the next run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the multiple logos story in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The identifier shows no media, takes no input and shows no status, so media, error, input and status criteria are `not-triggered`, and 3.1.2 is `not-triggered` for the reason under "Language of the Spanish stories". The sticky header is a consumer example, so 2.4.11 is `consumer-example`. Link purpose is `shared`: the tests show each link's name and context, and where a site points it is left to each site, since the stories use placeholder URLs. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS identifier](https://designsystem.digital.gov/components/identifier/), [USWDS identifier accessibility tests](https://designsystem.digital.gov/components/identifier/accessibility-tests/).
