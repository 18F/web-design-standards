# usa-banner accessibility tests

Vitest and Playwright tests against the real `usa-banner` Twig template and compiled USWDS assets, in the shipped `default`, `default-spanish`, `mil` and `mil-spanish` stories and in consumer examples, and against the shipped `<usa-banner>` web component in English, Spanish and .mil. They check the region landmark and its label, the button's name, expanded state and the guidance it controls, the hidden decorative images and the named lock icon, the language of the banner's copy and of the lock name, reading order, Enter, Space, Tab and Shift+Tab, mouse and touch cancellation, target size, focus rings, text and icon contrast, the action text's underline, reflow at 320px, text spacing, browser zoom up to 400%, forced colors, Windows high contrast and screen reader announcements. Below tablet width the default story and the English web component are also checked in their mobile layout. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "banner/*"
```

This builds unchanged USWDS source, then runs every `banner/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "banner/chromium" -t BN-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-A01` axe reports no violations with the guidance closed and open in every story and web component, and `BN-A01-mobile` in the mobile layout of the default story and the English web component. The web component checks switch off `aria-valid-attr-value`, which flags the button's `aria-controls` reference that `BN-S04` owns. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-C01` the region label, header text, header action and button text carry each story's and web component's wording. `BN-C02` the guidance lead-ins name the domain and the HTTPS guidance names the lock in words, in bold and as the lock icon's name. All `reviewed-copy`. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-K01` and `BN-K02` Enter and Space open and close the guidance with focus kept on the button. `BN-K03` Tab moves from the button past the guidance, closed or open. `BN-K04` Shift+Tab moves back past the open guidance to the button, then before the banner. `BN-K05` focus alone opens nothing and moves nothing. Each runs in every story and the English web component, `BN-K01` to `BN-K04` also as `-mobile` in the default story and the English web component, and each has a control. |
| `markup.unit.test.mjs` | `unit` | `BN-M01-template` and `BN-M01` the Twig markup and each rendered response, and a page with the default and .mil banners, have valid structure, resolving references and unique IDs, with controls for a duplicate attribute that parsing would drop, a repeated banner, a `div` inside a guidance paragraph and an `aria-controls` value that names nothing. `BN-M02` each button controls the one guidance that directly follows its header, with a control for guidance that does not. `BN-M03` each lock icon takes its name from its own desc, with a negative control. Positive controls show a second lock with IDs of its own passes `BN-M01-template` and `BN-M03`. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `BN-N01` Tab announces the button's name, role and collapsed state. `BN-N02` and `BN-N03` Space announces expanded and collapsed. The default story only. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-O01` the button and both guidance blocks are shown and read in the same order. `BN-O02` the closed guidance and the header text stay out of the accessibility tree. Each runs in every story and web component, also as `-mobile` in the default story and the English web component, with controls for guidance shown above its button, closed guidance left in the tree and header text left in the tree. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-P01` a mouse press toggles nothing until release on the button, and releasing away cancels. `BN-P02` the button meets the 24 by 24 target size or spacing. `BN-P03` the button's name contains the action text it shows, closed and, from tablet width up, open. `BN-P01` and `BN-P02` run in every story and the English web component, `BN-P03` in every story and web component, each also as `-mobile` in the default story and the English web component, and each has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-R01` text spacing keeps the header, action text and guidance whole, closed and open, also as `-mobile` in the default and both Spanish stories and the English and Spanish web components. `BN-R02` the banner fits at 320px, closed and open. Both run in every story and web component. Controls for clipped guidance, overwide guidance, header text that cannot wrap and a box over the header text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-S01` the banner is a region named by its label. `BN-S02` the button is named by its action text. `BN-S03` it is collapsed with its guidance hidden on load. `BN-S04` it controls the guidance after its header. `BN-S05` its expanded state follows each click. `BN-S06` the flag and guidance icons are hidden and the lock icon is the one named image. `BN-S07` the lock icon's name resolves to the language it is written in. `BN-S08` the region label, button text and guidance resolve to the language they are written in. Each runs in every story and web component. `BN-S01` to `BN-S08` have negative controls and `BN-S07` a positive control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `BN-T01` a trusted tap opens the guidance and a second tap closes it, in every story and the English web component. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `BN-T02` a touch press toggles nothing until release on the button, and moving off the button before release cancels, in every story and the English web component. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-V01` keyboard focus paints a ring on the button, closed and open. `BN-V02` header, action and guidance text contrast. `BN-V03` the chevron, the mobile close icon and the lock icon contrast with what is behind them. `BN-V04` the focus ring contrasts with its surroundings. `BN-V05` the action text keeps its underline idle, hovered and focused. Each runs in every story and the English web component, also as `-mobile` in the default story and the English web component, and each has a control. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `BN-V06` emulated forced colors keep the closed banner's text, underline and chevron. `BN-V07` they keep the open guidance's text, the open button's icon and the lock icon. `BN-V08` they keep a focus ring on the closed banner's button. Each runs in every story and the English web component, also as `-mobile` in the default story and the English web component, with negative controls for a missing outline and an invisible lock icon and positive controls for a close icon and a web component chevron filled with `ButtonText`. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `BN-W01` installed light and dark palettes keep the header and action text, the underline, the chevron and the lock icon visible, closed and open, in every story. `BN-W02` they keep keyboard focus visible on the closed banner's button in every story. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `BN-Z01` from 125% to 200% zoom the banner fits closed and open and the keyboard opens the guidance and moves past it. `BN-Z02` the same at 400%, with a fit control. Both run in every story and web component. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openBanner` fixture. |
| `fixture.mjs` | The banner page server, its variants, consumer examples and web component pages, and the CLI entry. |
| `assertions.mjs` | Each story's and web component's copy, the lock name and lock icon, the banner, button and guidance locators, the guidance state check and keyboard open helper built on `#support/disclosure.mjs`, the Tab helper, the layout test and the shown action text. |
| `fit.mjs` | The banner fit check at 320px, under text spacing and under browser zoom. |
| `paint.mjs` | The chevron, close icon and lock icon contrast measurements and the forced colors checks shared by `BN-V06`, `BN-V07`, `BN-V08`, `BN-W01` and `BN-W02`. |
| `zoom.mjs` | The zoom driver: `openZoomedBanner` and `expectActualZoom`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig template with each shipped story's content, the default story's JSON with the story's own JSON spread over it as the story file does, chosen with the `variant` query parameter (default `default`). Fixtures never repair product behavior.

- Variants: `default`, `default-spanish`, `mil` and `mil-spanish`. USWDS says to "Use the Spanish version of the banner for Spanish-language websites", so the Spanish stories' pages declare `lang="es"`; the others declare `lang="en"`.
- Integrations: `two-banners` renders the default and .mil stories on one page, as a page of examples does. `web-component`, `web-component-spanish` and `web-component-mil` are English pages holding `<usa-banner>`, `<usa-banner lang="es">` and `<usa-banner tld="mil">`, with the built `dist/components/usa-banner.js.mjs` run inline, since the shared server has no type for `.mjs` files.
- Shell: the banner is page-level, so it sits directly in `<body>` before `<main>`, as USWDS places it, instead of in the shared shell's 40rem `<main>`, which would narrow the full-width banner. `/img/` serves the built images the Twig references at `./img/`.
- Sentinels: the `#before-banner` and `#after-banner` buttons sit before and after the `#banner-example` wrapper and give Tab a known start and end.
- Mobile layout: below 40em (640px) the button spans the whole header and the header action shows the action text. Checks suffixed `-mobile` use the 320px viewport. At 200% browser zoom the banner still shows its tablet layout, and at 400% its mobile layout.

## Notes

### Viewport clipping

USWDS sets `overflow-x: hidden` on `body`, so content past the right edge is clipped rather than scrollable. The fit checks therefore require the header text, the action text, both guidance paragraphs and their text to lie inside the viewport and unclipped, not only `scrollWidth <= clientWidth`.

### Web component

`<usa-banner>` (`usa-banner.component.js`) is a Lit element that renders the banner into an open shadow root, styled by the package's compiled `_index.scss`, which carries `_usa-banner.scss`, followed by `_usa-banner.component.css`. It picks its copy only by `lang` (`en` or `es`; any other value falls back to English) and `tld` (`mil`, otherwise `gov`), in one template, so the Spanish and .mil elements differ from the English element only in copy. The English element runs every browser and touch lane, at desktop and mobile widths. The Spanish and .mil elements run the lanes where copy matters: semantics, copy, axe, reading order and label in name (`BN-P03`), and reflow, text spacing and zoom, where longer text could overflow.

Playwright locators pierce the open shadow root. The shared focus, disclosure, target size, touch and tight label fit helpers look into it, and `addPageStyle` in `#support/pixels.mjs` adopts the text spacing style and the styles that hide paint before a capture into the shadow root, where document style sheets do not reach. The button names an `aria-controls` id that no element has (`BN-WEB-COMPONENT-RELATION-MISSING`), so `guidanceFor` finds the guidance by its place after the header.

Not tested for the web component:

- The markup lane (`BN-M01` to `BN-M03`): the element's markup exists only in its shadow root once its script runs, and the unit lane parses Twig output and served HTML. `BN-S04` and `BN-S06` check its references and images in the browser.
- The native lane, `BN-W01` and `BN-W02`, which run the stories only. The element's forced-colors paint is checked by emulation in `BN-V06`, `BN-V07` and `BN-V08`.
- Slot content: the six slots (`banner-text`, `banner-action`, `domain-heading`, `domain-text`, `https-heading`, `https-text`) hold copy a consumer supplies, so each element runs with its built-in copy.
- Two elements on one page: each renders into its own shadow root, so their IDs cannot collide. The `two-banners` example covers repeated Twig banners.
- A blocked script: without its module the element renders nothing, and the component procedures treat script failure as a resilience condition, not a WCAG criterion.

Differences from the Twig banner, recorded and not registered as known issues: the English action reads "Here's how you know" with a straight apostrophe, where the stories use ’; the .mil region label has no trailing comma; the Spanish HTTPS guidance has no period after its ".gov" or ".mil" ("un sitio web .gov Comparta información sensible…"); `.usa-banner__inner` does not wrap; the close icon is the default below tablet width, flipped to a chevron from tablet up; and the lock is a `span` with `role="img"` and an `aria-label`, painted as a mask and background image, not an svg with a desc.

### Lanes not run

- Errors (E): the banner takes no input and shows no error, so the error criteria are `not-triggered`.
- Live regions (L): the banner announces nothing through a live region or status message, so status messages are `not-triggered`.
- The native lane runs the default story only. `BN-W01` and `BN-W02` run at the 1280px desktop width only, so the mobile close icon is checked under forced colors by `BN-V07-mobile` alone.

### Behavior not registered as a known issue

Observed in `packages/usa-banner/src` and the styles it uses:

- The header text and header action sit in a `div` with `aria-hidden="true"`, so a screen reader never reads "An official website of the United States government". The region's `aria-label`, "Official website of the United States government", carries the same words and the button carries the action text, so nothing shown is lost; `BN-O02` checks that the closed banner reads as its region and button only.
- The .mil stories' region labels end with a comma, "Official website of the United States government," in `usa-banner~mil.json` and "Un sitio oficial del Gobierno de Estados Unidos," in `usa-banner~mil-lang-es.json`. A reader may pause after it; the name is otherwise the same as the .gov stories', and the web component's .mil label has no comma. `BN-C01` records each label as shipped.
- The guidance lead-ins, such as "Official websites use .gov", are `<strong>` text followed by `<br/>` inside each paragraph, not headings. Each lead-in is read first in its own paragraph, and `BN-O01` checks they read in the order shown.
- `init` in `index.js` reads `button.getAttribute("usa-banner__header--expanded")`, the expanded class name, as an attribute no template sets, so every button starts collapsed whatever its `aria-expanded`. No story or web component renders an open banner, and `BN-S03` checks each starts collapsed.
- The lock svg also has `<title id="banner-lock-title">Lock</title>`, which nothing references: its `aria-labelledby` names only the desc, so its accessible name is "Locked padlock icon" in `chromium`, `firefox` and `webkit`.
- The header text and header action set `line-height($theme-banner-font-family, 2)`, 14.08px for 12.8px text, so their text runs are 16px tall in `chromium` and 17px in `firefox`, taller than their lines, although nothing is clipped. The header action's chevron also makes its one line 16.89px tall in `chromium` and 16.45px in `firefox`. `fit.mjs` checks both with the line-by-line tight label check `expectTightLabelsFit`, passing `tallLines`, which accepts a label taller than its lines, and the transparent mobile button as its `overlay`. The shared label fit check skips the lock svg's title and desc, which are never painted.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `BN-BUTTON-FOCUS-CONTRAST` | USWDS defect | every environment | `BN-V04`, `BN-V04-mobile` |
| `BN-CLOSE-ICON-FORCED-COLORS` | USWDS defect | every environment | `BN-V07-mobile` |
| `BN-CLOSE-FOCUS-OBSCURED` | USWDS defect | every environment | `BN-V01-mobile` |
| `BN-LOCK-DUPLICATE-ID` | USWDS defect | every environment | `BN-M01-template`, `BN-M01`, `BN-M03` |
| `BN-LOCK-NAME-LANGUAGE` | USWDS defect | every environment | `BN-S07` |
| `BN-WEB-COMPONENT-CHEVRON-FORCED-COLORS` | USWDS defect | every environment | `BN-V06` |
| `BN-WEB-COMPONENT-RELATION-MISSING` | USWDS defect | every environment | `BN-S04` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `BN-V06`, `BN-V06-mobile`, `BN-V07`, `BN-V07-mobile`, `BN-V08`, `BN-V08-mobile` |

`BN-BUTTON-FOCUS-CONTRAST` measures the 4px blue-40v (#2491ff) ring against the base-lightest (#f0f0f0) banner at 2.81:1 in all four stories and the web component. `BN-CLOSE-FOCUS-OBSCURED` affects only the open button below tablet width, where the close icon's square sits over the inset ring; the closed mobile button's ring passes. Those two and `BN-CLOSE-ICON-FORCED-COLORS` come from `_usa-banner.scss`, which the web component compiles too, so its checks carry them as the default story's do. `BN-LOCK-DUPLICATE-ID` affects only the two-banners example, since one banner's IDs are unique, and both locks still read "Locked padlock icon". `BN-LOCK-NAME-LANGUAGE` affects the Spanish stories and the Spanish web component. `BN-WEB-COMPONENT-CHEVRON-FORCED-COLORS` affects the web component from tablet width up, where its own styles override the forced-colors fill; below tablet width its closed chevron keeps that fill, so `BN-V06-mobile` passes, and a positive control shows the closed banner passes once the chevron has it. `BN-WEB-COMPONENT-RELATION-MISSING` affects all three web components.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project banner/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else. Empty or ambiguous speech fails. A state-only announcement after Space passes only when Space activated the banner button with exactly one trusted click and the guidance opened or closed with focus kept on the button. The parsers are the shared disclosure button and state change checks (`expectDisclosureButtonSpeech` and `expectDisclosureStateChangeSpeech` in `#support/native/speech.mjs`), passed the banner button's name and the banner's sentinels as `name` and `otherNames`, and their controls sit in the language selector suite's `speech.unit.test.mjs`. The button parser accepts "Here’s how you know" with or without its apostrophe and rejects a menu, toggle or popup button role and speech that also names a sentinel. The NVDA and VoiceOver phrasing is unverified until the first hosted run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners. Each test applies the installed `hcwhite.theme` or `hcblack.theme` palette, requires exact agreement between the OS palette and the browser's `Canvas` and `CanvasText`, then checks, in one test, the header and action text contrast, the action text's underline and the chevron on the closed banner, and the guidance text, the open chevron and the lock icon after Enter opens it, and, in another, the Tab focus ring on the closed banner's button, in pixels without browser forced-color emulation, in all four stories at 1280px. The saved desktop settings are restored afterward.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The banner ships no links, so 2.4.4 is `not-triggered`. It has no sticky or overlaying part and sits above the page header in the page flow, so 2.4.11 is `not-triggered`. Pointer gestures are `device-emulation`, shown by emulated phone taps. For 3.1.2, USWDS says to use the Spanish banner on Spanish-language websites, and the Twig template takes no `lang` setting, so the Spanish stories run on Spanish pages. Spanish banner copy on an English page, the case this requirement first called for, runs through `<usa-banner lang="es">`, the delivery that takes a language: `BN-S08` checks its copy resolves to Spanish, and `BN-S07` checks the English lock name resolves to English in every delivery. 4.1.1 is partly tested, since the markup lane cannot reach the web component's markup. A passing test establishes only its named scenario, never a whole criterion. Sources: [W3C disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), [USWDS banner guidance](https://designsystem.digital.gov/components/banner/), [USWDS banner checklist](https://designsystem.digital.gov/components/banner/accessibility-tests/).
