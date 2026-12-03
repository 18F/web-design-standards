# usa-footer accessibility tests

Vitest and Playwright tests against the real `usa-footer` Twig templates and compiled USWDS assets. They cover the default, big and slim stories and a consumer sign-up example on the big footer: the rendered markup, the contentinfo and navigation landmarks, link lists and the contact address, the big footer's section buttons below 480px, the sign-up field's label and input purpose, keyboard order and activation, Return to top, mouse and touch activation and cancellation, target size, focus rings, text contrast, link underlines, social icons and section chevrons, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, the sign-up example's errors and status message, the reviewed wording, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the mobile layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "footer/*"
```

This builds unchanged USWDS source, then runs every `footer/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "footer/chromium" -t FT-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-A01` axe reports no violations at 1280px and at 320px in every story, with each big footer section opened in turn, and a control for a social link without a name. `FT-A01-consumer` axe reports no violations in the sign-up example with its error and then its status message shown. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-C01` the navigation landmark name, the link labels, the big footer's headings and the sign-up label and button of every story are the reviewed wording, with controls for a link renamed by `aria-label` and a sign-up button reading Submit. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | In the sign-up example, `FT-E01` an empty address names the error in text tied to the field and returns focus to it, `FT-E02` a malformed address keeps its value and the error gives the expected format, and `FT-E03` a corrected address clears the error. Controls for an error not tied to the field, focus left on the button and a field left invalid. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | In the installed light and dark palettes, `FT-W00` prerequisites: the palette is active and the browser follows it. `FT-W01` the big footer's social icons, section chevrons and sign-up field border stay visible. `FT-W02` keyboard focus stays visible on every control of the default, big and slim footers at 1280px and of the big footer at 320px. `FT-W03` social link focus rings have at least 3:1 contrast. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-K01` Tab reaches every control in order and then leaves, and `FT-K01-mobile` reaches each big footer section button and then the links it opens at 320px. `FT-K02` Shift+Tab reaches every control in reverse order and then leaves. `FT-K03` Enter activates each focused link once. `FT-K04` Enter opens and Space closes each section with focus kept on its button. `FT-K05` each section button's state matches its list as sections open in turn. `FT-K06` focusing each control leaves the page context unchanged. `FT-K07` typing in the sign-up field neither submits the form nor moves focus. `FT-K08` Return to top brings the top of the main content into view and moves focus to it, where Tab continues. Each check has a control. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-M01-script` the page keeps valid structure and unique IDs after USWDS builds the big footer's section buttons at 320px and turns them back into headings at 1280px, with a repeated list ID control. `FT-M01-consumer` the sign-up example keeps them with its error and then its status message shown. |
| `markup.unit.test.mjs` | `unit` | `FT-M01-template` raw Twig output for every story has valid structure and unique IDs, with controls for a duplicate attribute and a big footer rendered twice. `FT-M01` each served story validates, with controls for a link item outside a list and an implicitly closed item. `FT-M01-consumer` the composed sign-up example page validates. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-P01` a link activates, and in the sign-up example the Sign up button submits, only when the mouse is released on it, and `FT-P01-mobile` a big footer section opens only when the mouse is released on its button. `FT-P02` links, section buttons and the sign-up field and button are at least 24px or spaced apart at 1280px, 480px and 320px, with the phone and email links, which wrap at 480px, in their own test there. `FT-P03` accessible names contain the visible labels. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-O01` every text block, social link and the sign-up field is read after the one shown before it at 1280px and 320px, with each big footer section opened in turn, and a control for a primary link row laid out in reverse. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-R01` footer text wraps inside the viewport at 320px, with each big footer section opened in turn. `FT-R02` text spacing keeps footer text inside its block and the viewport at 1280px and 320px. Each check has a control. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `FT-Z01` footer text fits and Tab reaches every control from 125% to 200% zoom. `FT-Z02` the same at 400% zoom, where the big footer's sections open with Enter, with a control for a secondary link that cannot wrap. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `FT-N00` prerequisites on a plain HTML probe: a footer announces its landmark and first link, and a navigation list its landmark, four items and a link. `FT-N01` reading into the default footer announces the contentinfo landmark and the Return to top link. `FT-N02` the first navigation link announces the "Footer navigation" landmark and a list of four items. |
| `screen-reader-signup.native.test.mjs` | `macos-voiceover`, `windows-nvda` | Shift+Tab from the after-control. `FT-N00` prerequisites on a plain HTML probe: a status message announces the reply to a submitted form, and a field returned to with an error its error. In the sign-up example, `FT-N03` signing up announces the reply with focus kept in the field and `FT-N04` a rejected sign-up returns focus to the field and announces its error. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-S01` the footer is the page's one contentinfo landmark, holding one named navigation of link lists, each big footer list after its section heading, and the contact links in an address. `FT-S02` each big footer section button exposes its name, its list and whether it is expanded at 320px. `FT-S03` the sign-up field is labeled, typed for email and declares its purpose. `FT-S04` social links are named by their icons and the agency logo is decorative. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `FT-N01` to `FT-N04` controls for the speech parsers in `speech.mjs`: landmark roles apart from names and fixture text, list size, attribution of speech to the link it reaches, the link role apart from labels, VoiceOver group interaction, the whole sign-up reply with its address as written or read out, and the field error, label, edit role and invalid state. |
| `status.test.mjs` | `chromium`, `firefox`, `webkit` | In the sign-up example, `FT-L01` signing up puts the reply in the polite status message without moving focus and `FT-L02` a later error clears the earlier reply. Controls for a status message without its role, with live updates off and hidden. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `FT-T01` a trusted touch activates a navigation link, opens a big footer section and, in the sign-up example, submits the form only on release inside, and moving off before release cancels, with a control for a Sign up button that submits on touch start. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `FT-T02` single-finger taps activate each link once and open and close each big footer section. `FT-T03` every footer fits the device in portrait and landscape. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `FT-V01` keyboard focus paints a ring on every control at 1280px and `FT-V01-mobile` at 320px, where the default and slim footers' navigation links are a test apart from their other links. `FT-V02` focus rings have at least 3:1 contrast with their surroundings at 1280px, the Return to top link's in every story, and `FT-V02-mobile` the section buttons' at 320px. `FT-V03` text has at least 4.5:1 contrast at 1280px and 320px and when hovered. `FT-V04` text links are underlined. `FT-V05` section chevrons have at least 3:1 contrast and turn when opened. `FT-V06` social icons and the sign-up field border have at least 3:1 contrast. `FT-V07` forced colors keep a focus ring on every control at 1280px and 320px, with the navigation links a test apart at 320px as in `FT-V01-mobile`. `FT-V08` forced colors keep social icons, section chevrons and the field border visible. `FT-V09` forced colors keep social link focus rings at 3:1. Each check but `FT-V09`, which runs the ring contrast check `FT-V02`'s controls guard, has a control, and `FT-V01-mobile`, `FT-V02` and `FT-V02-mobile` have a passing control as well. |

## Modules

| Module | Purpose |
| --- | --- |
| `assertions.mjs` | The focus ring paint walk and the ring contrast walk over chosen kinds of control, shared by the visual and Windows tests. |
| `browser.mjs` | The browser test with its `openFooter` fixture. |
| `fit.mjs` | Each story's text block count and the fit checks for every story and for the mobile big footer with each section opened in turn. |
| `fixture.mjs` | The footer page server, its variants, the sign-up integration and its consumer script, the page-level shell, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `footer.mjs` | Selectors, the 480px breakpoint and the contact link viewport, `resizeFooter`, each story's Tab stops with their kinds and labels, the long labels, the landmark names, the section state check and the Tab walk. |
| `known-issues.mjs` | The footer's known issues. |
| `paint.mjs` | The social icon, section chevron and sign-up field border contrast checks. |
| `signup.mjs` | The sign-up example's submit helpers and its error, cleared error and status region checks. |
| `speech.mjs` | The native speech parsers for landmarks, list size, link attribution and role, VoiceOver group interaction (`awaitsGroupInteraction` from `#support/native/speech.mjs`, given the link labels, the landmark names and the landmark and list roles), the sign-up reply and the field error, the focus state and the Tab walk to a control that both native test files use, built on `pressToFocus` from `#support/native/tab-walk.mjs`, and the cursor walk to a link with its step budget, built on `readToLink` from `#support/native/link-walk.mjs`. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON. The footer is page-level, so the page shell puts it directly in `<body>`, after `<main id="main-content">`, as the USWDS guidance shows; nested in the shared shell's `<main>`, `<footer>` would not be a contentinfo landmark. The `#before-footer` button ends `<main>` and the `#after-footer` button follows the footer. `/img/` serves the built images, since the templates load the logo and social icons from `./img/`. The links' `javascript:void(0);` placeholder hrefs go nowhere, so a consumer script records each activation as the link's position in `window.footerClicks` and keeps the phone and email links from handing off to another app. A capture-phase listener counts form submissions in `window.footerSubmissions` before the sign-up script handles them, so the pointer tests can tell when the Sign up button submitted. Fixtures never repair product behavior.

- Variants: `default`, `big` and `slim`. The stories name the navigation landmark "Footer navigation" followed by zero, two and one commas, so each example has its own name.
- Integrations: `signup` is a consumer example, not a USWDS story. USWDS ships no sign-up handling, so it gives the big footer's form `novalidate`, an error message in a wrapper the script hides, a `role="status"` message after the form and a script that rejects an empty or malformed address with an error tied to the field, returning focus to it, and otherwise writes the reply from `/signup` into the status message without moving focus.
- `/native-prerequisite` serves the bare probe for `FT-N00`: a footer with a link, a "Reader probe" navigation list of four links and a form wired to the sign-up script, with no USWDS markup.

## Notes

### Section buttons follow the width

Below 480px `packages/usa-footer/src/index.js` replaces each big footer section heading with a button that shows or hides its links, and back at 480px and up. It swaps them at load and on a media query change event, which fires after the layout width changes, so a test that resizes an open page uses `resizeFooter`, which waits for the swap. A test that needs the mobile layout from the start sets the viewport before it opens the page. Each chevron is a CSS mask image the browser requests only once a button shows it, the closed icon when the buttons are built and the open icon when a section first opens, so the chevron checks in `paint.mjs` wait for that image to load before comparing screenshots.

### Repeated labels

The stories repeat labels ("<Primary link>", "<Secondary link>", "<Topic>"), so a text comparison cannot tell a reordered footer from the original. Controls are identified by their position among the footer's links, buttons and field, and `tabStops` in `footer.mjs` gives each its kind (return, primary, secondary, topic, field, submit, social or contact), which the ring contrast walk filters on.

### Wrapped links

At 1280px the big footer's two long secondary links wrap, one onto four lines and the other onto two. An inline link that wraps paints one ring around each line, which no single box encloses, so `FT-V01` holds those links to a ring painted on each side of their box, and holds every other control to its ring color on all four sides.

### Contact links at 480px

From the mobile-lg breakpoint, 480px, to about 600px the default and big footers' contact column is too narrow for the phone and email links side by side, so they wrap onto two lines. `FT-P02` measures every control at 480px as well as at 1280px and 320px, and in the default and big footers holds the phone and email links to their own test there, so the known issue they carry skips nothing else.

### Field border under forced colors

Forced colors paint a border made transparent in a system color again, so removing the sign-up field's border and comparing pixels shows nothing changed. `FT-V06`, `FT-V08` and `FT-W01` compare the field's computed border color with the sign-up form's computed background instead, which hold in every palette.

### Tagged and untagged siblings

A test tagged with a known issue checks only the controls its defect affects. `FT-V02` runs the Return to top link, the navigation and contact links, the sign-up field and button and the social links as separate tests, so a skip never hides evidence for the Return to top link, whose ring passes. `FT-P02` checks the phone and email links at 480px apart from the other controls at 480px and every control at 1280px and 320px. At 320px `FT-V01-mobile` and `FT-V07` check the default and slim footers' navigation links apart from their Return to top, social and contact links, whose rings are not clipped. At 320px in Windows high contrast `FT-W02` checks the big footer's phone link apart from its email link and other controls, whose rings the email link does not cover.

### Native reader approach

`FT-N01` reads from the before-control with the screen reader cursor through `readToLink` from `#support/native/link-walk.mjs`, as the side navigation suite does, and enters a VoiceOver landmark or list group once when it stops on one. `FT-N02` Tabs to Return to top, then moves the cursor to the first navigation link. The sign-up form follows the big footer's 17 navigation links, so Tab from the before-control takes 18 presses to reach its field, and on VoiceOver tests that took that route ran past the native project's 180 second test time. `screen-reader-signup.native.test.mjs` starts at the after-control instead and presses Shift+Tab back past the social and contact links, 8 presses to the Sign up button, and its form probes start there too. `FT-N03` sets the field's value and presses Enter in it. Returning focus to the field a person is already in announces nothing new, so `FT-N04` presses Enter on the Sign up button, from which the script moves focus back to the field. NVDA reads the reply's address "name@example.com" as "name at example dot com", so the reply check accepts the address as written or read out, and still needs the whole reply with the submitted address.

### Behavior not registered as a known issue

- Below 480px the big footer's section headings become buttons, so they leave the heading outline. The buttons match what the footer shows there: disclosures that open and close their links (`FT-S02`, `FT-K04`, `FT-K05`).
- The big footer's section headings are `h4` and its Sign up heading `h3`, fixed in `usa-footer-nav-primary--big.twig` and `usa-signup.twig`, so after the fixture's `h1` the levels skip. WCAG does not require heading levels in sequence.
- The default and slim footers' contact heading and agency name are styled `p` elements, not headings. Neither starts a section of links a person moves between, and the phone and email links sit in an address.
- `usa-signup.twig` gives the sign-up label `id=""`. One empty id duplicates no other, so the parsing checks pass, and the label names the field through `for`.
- Return to top is handled by `packages/usa-skipnav/src/index.js`, which gives `<main id="main-content">` `tabindex="0"` and an inline `outline: 0`, then focuses it. The main content is not a control and shows no focus ring; Tab continues from it to its first control (`FT-K08`).
- The section buttons' `aria-controls` IDs are `usa-footer-menu-list-` followed by a random number below 100,000, made again each time the width crosses 480px. Two footers on one page could draw the same number, which is unlikely.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `FT-CONTACT-FOCUS-OBSCURED` | USWDS defect | `windows-contrast` | `FT-W02` (phone link at 320px) |
| `FT-CONTACT-TARGET-SIZE` | USWDS defect | every environment | `FT-P02` (phone and email links at 480px) |
| `FT-FOCUS-CONTRAST` | USWDS defect | every environment | `FT-V02`, `FT-V02-mobile` |
| `FT-PRIMARY-LINK-FOCUS-CLIPPED` | USWDS defect | every environment | `FT-V01-mobile`, `FT-V07` (navigation links at 320px) |
| `FT-SOCIAL-LINK-FOCUS-CONTRAST` | USWDS defect | every environment | `FT-V02`, `FT-V09`, `FT-W03` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `FT-V07`, `FT-V08`, `FT-V09` |

The tooltip suite's test pattern renders a footer whose phone and email links wrap at 1280px and whose social links are tooltip triggers, so its `TT-P04` carries `FT-CONTACT-TARGET-SIZE` and its `TT-V03` carries `FT-SOCIAL-LINK-FOCUS-CONTRAST`.

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project footer/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the footer shows its desktop layout and the big footer's sections are headings, never buttons; the native tests cover only the desktop layout. Safari reaches links through the driver's Option+Tab and Option+Shift+Tab. `speech.mjs` removes link labels, landmark names and the fixture text before reading a role or state, and gives no link role when a capture names another link. The `FT-N00` prerequisites separate the screen reader's own behavior from USWDS: if a probe test fails too, the gap is not in the footer.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each palette is applied once per `describe`, and its tests share one headed Chromium page, so a run makes two palette round trips. The `FT-W00` prerequisite asserts that forced colors is active, the browser's `Canvas` and `CanvasText` match the installed colors, and the palette has the expected polarity and contrast. The page emulates reduced motion, as the browser projects do. Each test opens its story at 1280px, since the checks before it may leave the page at 320px. Headed Chromium on Windows gives the page a scrollbar that takes width, so at 320px the phone and email links wrap onto two lines, as they do from 480px to about 600px wide everywhere.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The footer shows no media and has no sticky or overlaying parts, so media and focus-obscured criteria are `not-triggered`, and navigation that spans pages (bypass blocks, consistent navigation, multiple ways) is `consumer-page`. USWDS ships no sign-up handling, so error identification, error suggestion and status messages are `consumer-example` rows tested on the `signup` example. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS footer](https://designsystem.digital.gov/components/footer/), [USWDS footer accessibility tests](https://designsystem.digital.gov/components/footer/accessibility-tests/).
