# usa-collection accessibility tests

Vitest and Playwright tests against the real `usa-collection` Twig templates and compiled USWDS assets. They cover the default, fancy-date, media and only-headers stories: the rendered markup, the list of items with their title headings, named lists and hidden source icons, the list role on items without markers, reading order, keyboard and mouse activation, touch, target size, focus rings and their contrast, text contrast, underlined links, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400%, focus below a sticky header in a consumer example, the reviewed titles, list names and alt text, and NVDA and VoiceOver announcements on hosted runners. Desktop checks run at 1280px and the mobile layout at 320px. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "collection/*"
```

This builds unchanged USWDS source, then runs every `collection/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "collection/chromium" -t CL-K01
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-A01` axe reports no violations at 1280px and 320px in every story, with controls for a title link without text and a picture without alt text. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-C01` each title link is named by its article's title alone, in every story. `CL-C02` the author, date and source lists are named More information and the tag lists Topics. `CL-C03` each media picture's alt text names what it shows. All three are `reviewed-copy`. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `CL-W01` title links stay underlined and keyboard focus stays visible on every title link of the default story at 1280px and 320px, in the installed light and dark palettes. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-K01` Tab reaches every title link in order, with no stop on a picture, date or tag, and then leaves. `CL-K02` Shift+Tab reaches every title link in reverse order and then leaves. `CL-K03` Enter activates each focused title link once and keeps focus. `CL-K04` focusing each title link opens no window and changes no URL. Each check has a control. |
| `markup.unit.test.mjs` | `unit` | `CL-M01-template` raw Twig output for every story has valid structure and unique IDs, with a duplicate attribute control. `CL-M01` each served story validates, with controls for an item outside a list, an item that is not a list item and an implicitly closed item. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-P01` every line of each title link is at least 24px or spaced apart from other titles at 1280px and 320px. `CL-P02` a title link activates only when the mouse is released on it. `CL-P03` accessible names contain the visible titles. Each check has a control. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-O01` items are shown top to bottom in reading order at 1280px and 320px. `CL-O02` each item shows its picture or date, title, description and lists in reading order. Each check has a control. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-R01` long titles wrap inside the viewport at 320px, with controls for a title that cannot wrap and a picture of fixed width. `CL-R02` text spacing keeps every title and item text readable at 1280px and, with long titles, at 320px, with a control that fixes each description at its unspaced height, which the spaced text then overflows. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `CL-Z01` titles, item text, pictures and calendar dates fit and Tab reaches every title link at 200% zoom, and from 125% in the default and media stories. `CL-Z02` the same at 400% zoom, with long titles in the default and media stories. Each check has a control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `CL-N00` prerequisites on a plain HTML probe: a list of three headed items announces a list of three items, its heading link announces level 3 and the link role, and its picture announces its alt text and image role. `CL-N00-unmarked` the same list with `list-style: none` announces a list of three items. `CL-N01` the first title of the default and only-headers stories announces level 3 and the link role. `CL-N02` the default, fancy-date and media collections announce a list of three items before the first title. `CL-N03` the first media picture announces its alt text and image role. |
| `semantics.chromium.test.mjs` | `chromium` | `CL-S02` Chromium's accessibility tree keeps the list role on the collection, the list item role on each item without a marker and a level 3 heading in each, in every story, with a control for an item without its list item role. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-S01` each story's accessibility snapshot: a list with one item per entry, each picture's alt text or the calendar date as a time, a level 3 heading holding the title link, the description, a list named More information with dates as times and a list named Topics, and no source icon. Controls cover a collection without its list role, a visible source icon and a title that is not a heading. |
| `speech.unit.test.mjs` | `unit` | `CL-N01` to `CL-N03` controls for the speech parsers in `speech.mjs`: the heading level and link role apart from title words, the image role apart from alt text, attribution of a list announcement to the title it precedes and VoiceOver group interaction. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `CL-T02` a trusted touch activates a wrapped default title and a one-line only-headers title only on release inside, and moving outside before release cancels. Each case first checks the title's line count and has a control. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `CL-T01` the collection fits the device and a single-finger tap activates each title link once, with a control for a link that also activates on touch. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-V08` on the sticky header consumer example, the first line of each focused title link stays visible below the header in every story, with a control for a header that fills the viewport. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `CL-V01` keyboard focus paints a ring on every title link at 1280px and 320px. `CL-V02` focus rings on one-line titles and `CL-V02-wrapped` on wrapped titles have at least 3:1 contrast with their surroundings. `CL-V03` title link text has at least 4.5:1 contrast idle and hovered, and `CL-V03-visited` visited title link text too. `CL-V04` descriptions, authors, dates, tags, calendar dates and sources have at least 4.5:1 contrast. `CL-V05` title links are underlined idle and hovered. `CL-V06` forced colors keep a focus ring and `CL-V07` an underline on every title link. Each check runs in every story and has a control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openCollection` fixture. |
| `fixture.mjs` | The collection page server, its variants, the local picture stand-in, the click-recording consumer script, the raw Twig markup, the plain HTML probe and the CLI entry. |
| `known-issues.mjs` | The collection's known issues. |
| `collection.mjs` | Each story's titles, alt text, dates, author and date lists and topics, the item text selectors, the per-line title spans, the recorded activations (`recordsOf` from `#support/activation.mjs`) and the Tab walk over every title link (`expectTabThroughLinks` from `#support/focus.mjs`). |
| `assertions.mjs` | The focus ring paint and contrast walks and the underline check shared by the visual and Windows tests. |
| `fit.mjs` | The check that every title, text part and picture fits, and the long titles used by reflow and zoom. |
| `speech.mjs` | The native speech parsers for the link role, image role, title attribution and VoiceOver group interaction; the heading level parser, `spokenLevelsOfHeading`, is shared from `#support/native/speech.mjs`, bound to the titles and alt texts. |
| `zoom.mjs` | The zoom driver for `resize.zoom.test.mjs`. |

## Fixtures

`fixture.mjs` serves one page per story, chosen with the `variant` query parameter (default `default`). It renders the upstream Twig file between the `#before-collection` and `#after-collection` sentinels. The title links point to other sites, so a consumer script records each activation as the link's position among the titles in `window.collectionClicks` and keeps the page, and no test follows a link. Fixtures never repair product behavior.

- Variants: `default`, `fancy-date`, `media` and `only-headers`. The only-headers story's third item, a link on the consumer's own site, shows no source.
- The media story's pictures are sample content hosted on performance.gov, which the isolated browser never loads. The served page shows the built `/img/hero.jpg` in their place and keeps every alt text; the markup checks read the story as rendered. The only-headers story's source icons reference `./img/sprite.svg`, so the server serves `dist/img` at `/img/`.
- `?layout=sticky` is the shared sticky header consumer example: a "Latest updates" header that stays at the top of the page while the collection scrolls under it. `CL-V08` opens it at 390 by 650.
- `/native-prerequisite` serves the bare probe for `CL-N00`: a list of three items, each a picture with alt text "Probe picture N", a level 3 heading whose only content is the link "Probe title N", and a paragraph. `?unmarked=1` gives the list `list-style: none` for `CL-N00-unmarked`.

## Notes

### Wrapped titles

Title links are inline, so a wrapped title's bounding box also holds the empty end of its shorter line, where a center-based target, tap or hit test can miss the link. `splitTitleLines` in `collection.mjs` wraps each line of each title in an unstyled span, checks that no title moved and that each span sits on one line, and `CL-P01`, `CL-P02`, `CL-T02` and `CL-V08` measure or press those lines. In the shared page's 40rem `main`, the last title of every story wraps at 1280px in all three browsers, and every default title wraps at 320px.

### Focus rings on wrapped titles

The `[href]:focus` outline is drawn at offset 0 around the link. Chromium draws one ring around the outer edge of a wrapped title's lines. Firefox outlines each line box, so its ring also runs between the lines, over the first line's descenders and against its underline. `CL-V02` measures one-line titles and `CL-V02-wrapped` wrapped titles, so the Firefox defect switches off only the wrapped check: there the band between lines contrasts 2.10:1 with the underline, which is `CL-WRAPPED-TITLE-FOCUS-CONTRAST`. The check counts a color only when it makes up at least 5% of the ring's surroundings, and the underline reaches that only at 320px, where titles wrap across several full-width lines: at 1280px the same 2.10:1 contact is a smaller share, and at 320px the fourth only-headers title, on two lines, stays under it too. Wrapped titles pass in Chromium and WebKit.

### Visited title links

Browsers report a visited link's unvisited colors to scripts, so `CL-V03` reads the colors of titles never visited. `CL-V03-visited` points every title link at the page itself, which shows it visited, and measures it in screenshot pixels with `expectVisitedTextContrast` from `#support/color.mjs`: each title must paint the color its `:visited` rules declare, `#54278f` idle and `#1a4480` hovered, at 4.5:1 on the white page.

### Sticky header

Chromium scrolls a focused link into view in whole pixels. The last line of a wrapped title focused at the bottom of the 650px viewport ends at 650.1px, a tenth of a pixel past the edge, while every line above it shows in full. `CL-V08` therefore checks the first line of each focused title: a sticky header covers it first, so a title whose first line is clear is never entirely hidden.

### Item text without links

Descriptions, authors, dates, tags, sources and calendar dates are not focusable, so only the title links are walked by keyboard, pointer and touch checks. Text contrast and reading order cover the rest.

### No status or error checks

The collection announces no status and takes no input, so there are no live status (`L`) or error (`E`) checks.

### Accessibility snapshot versus WebKit

Playwright's `ariaSnapshot` computes roles itself. It does not model WebKit's rule that drops the list role from a list with `list-style: none` unless the list has an explicit `role="list"`, so `CL-S01` passes for the collection in every browser project and says nothing about that rule, and `CL-S02` reads only Chromium's tree. Only VoiceOver in Safari observes the rule, which is why `CL-N02` exists.

### Native reader approach

Lists, headings and pictures are not focusable, so each native test moves the screen reader's own cursor from the before-control, through `readUntil` from `#support/native/cursor-walk.mjs`, until it reads the first title or picture, as the list suite does, and enters a VoiceOver list group once when it stops on one. `CL-N02` reads the list announcement with `announcesListWithItems` from `#support/native/speech.mjs` in the speech up to the first title, so it leaves out the only-headers story, whose list holds five items in the same markup and styles as the other stories.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `CL-VOICEOVER-UNSTYLED-LIST` | Platform limitation | `macos-voiceover` | `CL-N02`, `CL-N00-unmarked` |
| `CL-WRAPPED-TITLE-FOCUS-CONTRAST` | USWDS defect | `firefox` | `CL-V02-wrapped` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `CL-V06`, `CL-V07` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project collection/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

NVDA's Chromium viewport is 1280 by 800 and VoiceOver's Safari window 1280 by 900, so the desktop layout shows. A picture's alt text shares words with its item's title, so `speech.mjs` matches every title and alt text as a whole phrase, longest first, removes the fixture text before reading a role, and gives no role when a step names another title or picture. The `CL-N00` prerequisites separate the screen reader's own behavior from USWDS: if the unmarked probe also loses its list role, the gap is not in the collection.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. The driver refuses to start anywhere else. Each test applies its palette, opens the default story in a headed Chromium page, waits for the browser to follow the palette, runs its checks and restores the original theme.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The collection shows no audio or video, takes no input and changes nothing after load, so media, error, input and status criteria are `not-triggered`, and page-wide criteria are `consumer-page`. The collection itself has nothing sticky, so focus not obscured is a `consumer-example` on the sticky header page. Non-text content and link purpose are `shared`: the tests show the alt text and titles of the stories, and whether a site's own alt text and titles describe its pictures and articles is left to each site. A passing test establishes only its named example, never a whole criterion. Sources: [USWDS collection](https://designsystem.digital.gov/components/collection/), [USWDS collection accessibility tests](https://designsystem.digital.gov/components/collection/accessibility-tests/).
