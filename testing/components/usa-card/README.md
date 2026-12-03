# usa-card accessibility tests

Vitest and Playwright tests against the real `usa-card` Twig template and compiled USWDS assets, in the shipped default, flag, media and test stories. They cover the rendered markup, the card group as a list of cards with level 2 headings, image alternatives and links, the reading order of each card's parts and of the cards in their grid rows, keyboard, mouse and touch activation with pointer cancellation, context changes, target size, the link wording, focus rings and their contrast, text contrast, forced colors and Windows high contrast, focus below a sticky header, reflow with long content and text spacing at 320px, browser zoom up to 400% and text-only zoom, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the stacked layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "card/*"
```

This builds unchanged USWDS source, then runs every `card/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "card/chromium" -t CD-K01
```

macOS WebKit cannot Tab through links like CI's Linux WebKit, so run `card/webkit` with `npm run test:accessibility:linux -- --project "card/webkit"`. Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-A01` axe reports no violations in every story at 1280px and 320px, with controls for an image without alt text and a pale heading. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-C01` every card link reads "Visit Florida Keys" and exposes it as its link name. Tagged `reviewed-copy`. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `CD-W00` the installed light and dark palettes are active and the browser follows them. `CD-W01` in each palette, every story's card links keep their edges and labels and paint a focus ring at 1280px and 320px. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-K01` Tab reaches the link in every card in order and leaves. `CD-K02` Shift+Tab does the same in reverse. `CD-K03` Enter activates each focused link once. `CD-K04` focus alone opens no window and changes neither the URL nor the document. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `CD-M01-template` raw Twig output of every story has valid structure and unique IDs. `CD-M01` each served story validates. Each check has controls. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-P01` every card link is at least 24px or spaced apart at 1280px and 320px. `CD-P02` a link activates only when the mouse is released on it. `CD-P03` each link's name contains its visible text. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-O01` each card reads its heading, image, text and link in that order. `CD-O02` the cards show in reading order in their grid rows at 1280px and stacked at 320px. `CD-O03` each card's heading, text and link stack in the order read, with the image where its classes put it. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-R01` long titles and text fit inside each card at 320px. `CD-R02` text spacing keeps every card readable at 1280px and 320px. Each check has controls. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `CD-Z01` every story fits and Tab, Shift+Tab and Enter work from 125% to 200% zoom. `CD-Z02` at 400% zoom every story's cards also stack in one column. Each check has a control, and `CD-Z02` a second for a two-column grid. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `CD-N00` prerequisites on a plain HTML list of cards. `CD-N01` the default card group is announced as a list of five items. `CD-N02` the first two default card titles and the first flag card title are announced as level 2 headings. `CD-N03` Tab announces each default card link's name and link role. `CD-N04` the first image in the default and flag stories is announced by its alt text as an image. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-S01` the card group is a list with one item per card holding its heading, image and link. `CD-S02` card headings are level 2 and named by the titles, read with `snapshotHeadings` from `#support/accessibility-tree.mjs`. `CD-S03` each image is named by its alt text. `CD-S04` each link has a link role, its text as its name and a destination. Each check has a control. |
| `speech.unit.test.mjs` | `unit` | `CD-N01` to `CD-N04` controls for the speech parsers in `speech.mjs`: the list announcement and a VoiceOver list group, a title apart from longer titles and fixture text, a title that holds a shorter title, the heading level, the image role apart from the alt text, and the link role apart from a button role. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `CD-T02` a trusted touch activates nothing until it is released on a card link, and moving outside before release cancels, on the first default card and the second flag card, whose image is on the right. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `CD-T01` a single-finger tap activates each card link once in every story. |
| `text-zoom.firefox.test.mjs` | `firefox` | `CD-Z03` at 200% text-only zoom the card text doubles and every card still fits, with a control for a body clipped at its unzoomed height. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-V05` Tab onto each card link from below the viewport scrolls it fully into view below a sticky header, with a control for a header that fills the viewport. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-V04` forced colors keep every card link's edge, label and focus ring visible. Each check has controls. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `CD-V01` keyboard focus paints a ring on every card link at 1280px and 320px. `CD-V02` focus rings have at least 3:1 contrast with their surroundings. `CD-V03` card text has at least 4.5:1 contrast, and link text idle and hovered. `CD-V03-visited` visited link text, idle and hovered, has at least 4.5:1 contrast. Each check has controls. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openCard` fixture. |
| `fixture.mjs` | The card page server, its variants, the raw Twig markup, the plain HTML screen reader probe and the CLI entry. |
| `known-issues.mjs` | The card's known issues. |
| `cards.mjs` | The stories' card layouts, titles, link text and alt text, the Tab walk through the cards, and the focus paint, forced-colors and fit checks shared by several test files. |
| `speech.mjs` | The native speech parsers for card titles, heading levels, the image role and the link role, with the roles the Tab walk reads for a link. The list announcement parser, `announcesListWithItems`, the heading level parser, `spokenLevelsOfHeading`, the link role parser, `spokenRoleOfLink`, and `removePhrases` are shared from `#support/native/speech.mjs`. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file with each story's JSON between the `#before-card` and `#after-card` sentinels, which give Tab a known start and end. Fixtures never repair product behavior.

- Variants: `default` (the Default story, `usa-card~standard.json`), `flag`, `media` and `test` (the Test story, `test-usa-card.json`). `content/usa-card.json` is not used by any story.
- Integrations: none. The consumer script records each card link activation in `window.cardClicks` by the link's position, since every link reads the same.
- Query parameters: `layout=sticky` places the rendering below a sticky "Page actions" header. The shared shell's `scroll-margin-top` lands on the `.usa-card` items, not on the links that take focus, so it does not change where Tab scrolls a link.
- `/native-prerequisite` is a bare page without USWDS: a list of three items, each with a level 2 heading, an image, a paragraph and a link. `unmarked=1` gives the list `list-style: none`, as `.usa-card-group` has.
- Every story image is the template's fallback photo on designsystem.digital.gov. Test pages reach only the fixture origin, so the built `dist/img/hero.jpg` replaces its source; the alt text stays.
- The shared shell caps `main` at 40rem. Storybook lays the stories out across its whole canvas, and in a 40rem column the flag cards' text is 52px wide at 1280px, so the fixture lifts the cap.

## Notes

### Link text

`usa-card.twig` prints every card's link as `<a href="#" class="usa-button">Visit Florida Keys</a>`. The test story's JSON gives each card a `cta_text` ("Stick out", "Read More" and others) and two a `cta_modifier`, which the template ignores. So every link in every story reads "Visit Florida Keys", which `CD-C01`, `CD-S04` and `CD-N03` expect.

### Visited links

Browsers report a visited link's unvisited colors to scripts, so `CD-V03` reads the colors of links never visited. `CD-V03-visited` points every card link at the page itself, which shows it visited, and measures it in screenshot pixels with `expectVisitedTextContrast` from `#support/color.mjs`: each link must paint the color its `:visited` rules declare, white on `#005ea2` idle and on `#1a4480` hovered, at 4.5:1.

### Image position

`.usa-card__media` has `order: first` in `_usa-card.scss`, so a card's image shows above the heading it follows in the source; `usa-card--header-first` keeps it below the heading, and `usa-card--flag` sets it beside the text from the tablet breakpoint, on the right with `usa-card--media-right`. This is the design, so `CD-O03` checks that every card's image takes the place its classes give it and that the heading, text and link keep their reading order.

### Focus walk

Tab scrolls a link that already partly shows at the fold at most until its box shows, which leaves the ring around it past the viewport edge. Checks that read the pixels around a ring (`CD-V01`, `CD-V02`, `CD-V04`, `CD-W01`) therefore scroll the next link to the middle of the viewport before each Tab (`walkCards` with `centered`).

How much of a partly showing link is enough also differs by browser and operating system: Chromium scrolls it until its box shows, while Firefox leaves a 40px link put once 17px of it show in macOS and once 22px show in Linux. The sticky header page leaves the first flag card link 20px in view, so `CD-V05` would measure that threshold rather than the card. It scrolls each next link one link height below the viewport before each Tab instead (`walkCards` with `belowFold`), so every browser must bring the focused link into view, which is what it checks.

### Zoom walk

`CD-Z01` and `CD-Z02` check that the cards fit at each Tab stop, not that the focused link is fully in view: at 125% in `chromium-zoom` Tab leaves a link up to 0.475px past the bottom of the viewport, from subpixel scrolling. Focus visibility is checked by `CD-V01` and `CD-V05`.

### Lanes not run

- Errors (E) and status (L): the card takes no input and shows no status message, so the error and status criteria are `not-triggered`.

### Behavior not registered as a known issue

Observed in `packages/usa-card/src`:

- Every story image keeps the template's default alt text, "A placeholder image" (`usa-card.twig`, and `image_alt_text` in `usa-card~flag.json` and `usa-card~media.json`). It names the image, which `CD-S03` checks, but does not describe the photo; a site supplies its own.
- The test story repeats two titles, "Garrulous old Simon Wheeler" and "He never smiled, he never frowned", in its sixth and eighth, and seventh and ninth cards.
- The test story's fifth and sixth cards set `flag_direction` to "right" without `usa-card--flag`. The template still adds `usa-card--media-right`, which has no effect outside a flag card, so their images stay in the column, where `CD-O03` expects them.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `CD-BODY-PARAGRAPH-NESTING` | USWDS defect | every environment | `CD-M01`, `CD-M01-template` |
| `CD-GRAY-CARD-FOCUS-CONTRAST` | USWDS defect | every environment | `CD-V02` |
| `CD-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `CD-N00-unmarked`, `CD-N01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `CD-V04` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project card/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the cards show their desktop rows. The card group, headings and images are not focusable, so `CD-N01`, `CD-N02` and `CD-N04` move the screen reader cursor from the before-control through `readUntil` from `#support/native/cursor-walk.mjs`, entering a VoiceOver list group once, until a step reads the title or alt text looked for or 14 steps pass. `CD-N03` Tabs through the card links with `expectEachTabAnnouncesLink` from `#support/native/link-walk.mjs`, which asserts DOM focus on each card's link, and that the page keeps focus, before it reads the press's speech, and reads the button role beside the link role so a link announced as a button fails; Safari reaches links through the driver's Option+Tab. To find a title, `speech.mjs` first removes the fixture text, which holds the word "card", and every longer title, so "Card" is never found inside "Card with Media" or "Card test", while "Card with Media" is still found. Before reading a role or level it removes the title, and speech that also names another title gives none. The `CD-N00` prerequisites read the plain HTML probe first: if VoiceOver drops the list role there too, the loss comes from WebKit, not USWDS. In the first `card/native` run, VoiceOver's first step into the default story read "heading level 2 Card" with no list, but `CD-N00-unmarked` and `CD-N01` were switched off, so `CD-VOICEOVER-UNSTYLED-LIST` still rests on the list suite's VoiceOver probe (`LS-VOICEOVER-UNSTYLED-LIST`) until a run with known bugs switched on confirms or removes it.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each describe applies its palette once, opens a headed Chromium page that follows it, and checks with `CD-W00` that the browser follows the palette. `CD-W01` then opens each story and runs the same link edge, label and focus ring checks as `CD-V04`, in pixels, without browser forced-color emulation. The original theme is restored after each describe.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The card shows a still image, takes no input and shows nothing on hover, so media, error, input and hover criteria are `not-triggered`. Focus not obscured (2.4.11) is `consumer-example`, since the sticky header is the fixture's, not the card's. 1.1.1, 2.4.4 and 2.4.6 are `shared`: the tests show each image, link and heading is named by the story's text, and whether a site's alt text, link text or titles describe its content is left to each site. A passing test establishes only its named story, never a whole criterion. Sources: [USWDS card](https://designsystem.digital.gov/components/card/), [USWDS card accessibility tests](https://designsystem.digital.gov/components/card/accessibility-tests/), [W3C page structure: lists](https://www.w3.org/WAI/tutorials/page-structure/content/#lists).
