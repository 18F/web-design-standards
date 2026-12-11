# usa-input-prefix-suffix accessibility tests

Vitest and Playwright tests against the real `usa-input-prefix` and `usa-input-suffix` Twig templates and compiled USWDS assets, in the shipped `prefix`, `suffix`, disabled and `aria-disabled` stories and in consumer examples. They check that each field is named by its label while the credit card icon and the "lbs." suffix stay hidden from screen readers and never repeat the value, keyboard, mouse and touch use, focus rings, border, icon and text contrast, that each affix paints clear of the typed text, forced colors, reflow at 320px, with text spacing and at browser zoom up to 400%, a consumer checkout's error and review steps, NVDA and VoiceOver speech and Windows high contrast. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "input-prefix-suffix/*"
```

This builds unchanged USWDS source, then runs every `input-prefix-suffix/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "input-prefix-suffix/chromium" -t PS-V08
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-A01` axe reports no violations with a value typed, in the disabled and `aria-disabled` stories, in the sticky header and card examples and in the checkout with the error shown and during review. |
| `copy.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-C01` each label carries the shipped wording. `PS-C02` the weight label spells out the unit the suffix abbreviates. |
| `errors.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-E01` submitting a short card number shows a linked error and returns focus to the field. `PS-E02` the error says how many digits the field accepts, the field's pattern accepts such a number and the error clears once the number is complete. `PS-E03` the checkout blocks a short number and pays only after review and correction, with a control for a checkout that pays on submit. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-K01` Tab and Shift+Tab move into and out of each field, with a control for a field taken out of the tab order. `PS-K02` typing enters a card number or weight unchanged. `PS-K03` and `PS-K04` no context change on focus or while typing, with controls for a field that submits on focus or keyup and one that moves focus once full. `PS-K05` the disabled field is skipped, with a control for a field without its `disabled` attribute. `PS-K06` the `aria-disabled` field stays reachable. |
| `markup.unit.test.mjs` | `unit` | `PS-M01-template`, `PS-M01` and `PS-M01-consumer` the Twig markup, each rendered response and the composed checkout, sticky header and card pages have valid nesting, closing tags and unique attributes and IDs, with a control per validator rule. |
| `markup.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-M01-consumer` the checkout stays valid with the error shown and during review, with a duplicated error message ID control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `PS-N01` Tab to each field announces its label and an edit role but not the icon or suffix. `PS-N02` typing and returning to the field read the value once and never the affix. `PS-N03` the `aria-disabled` fields are announced as unavailable. `PS-N04` submitting a short card number returns focus to the field and speaks the error. |
| `speech.unit.test.mjs` | `unit` | `PS-N01` to `PS-N04` controls for the field and affix speech parsers the native test uses. |
| `reading-order.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-O01` the labels and fields are read in the order they are painted and the icon and suffix are not read, while the icon paints before the typed text and the suffix after it, with controls for a label painted below its field and a prefix painted at the end of the field. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-P01` each field is at least 24px and uncovered, with a short field control and a 24px positive control. `PS-P02` a mouse press on the field that moves off only moves focus to it, with controls for a field that types on press and a prefix that covers the field. `PS-P03` a press on the icon or suffix that moves off types nothing and at most moves focus to the field, with controls for a suffix that types on press or moves focus to another control and a positive control for a suffix that passes the press to the field. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-R01` text, fields and affixes fit at 320px, with controls for a clipped label and a label past the right edge. `PS-R02` text spacing keeps the labels readable and each affix clear of the typed text, with controls for a fixed-height label and a prefix icon over the typed text. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-S01` each field is named by its visible label. `PS-S02` the icon and suffix are hidden from the accessibility tree and the value is read once. `PS-S03` disabled and `aria-disabled` fields are exposed as disabled. `PS-S04` typing into the `aria-disabled` field leaves it empty, with an enabled negative and a read-only positive control. `PS-S05` the card number field names its autofill purpose. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `PS-T02` a tap focuses the field, and the typed card number or weight and its affix fit a phone in portrait and landscape, with controls for a clipped label and a suffix over the typed text. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `PS-T01` a touch press on the field that slides off types nothing, with a control for a field that types on touch start. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-V01` and `PS-V02` painted focus rings and their contrast, including on the error and `aria-disabled` fields. `PS-V03` label, typed text and suffix contrast. `PS-V04` icon contrast. `PS-V05` group border contrast. `PS-V06` disabled lightness. `PS-V07` the error state shows in the label and a thicker border. `PS-V08` each affix stays clear of typed text longer than the field. `PS-V09` the focused field stays below the sticky header. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `PS-V10` group borders, `PS-V11` focus rings and `PS-V12` the affix clear of the typed text under emulated forced colors. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `PS-W01` installed light and dark palettes keep each group border, focus ring and affix visible, with the affix clear of the typed text. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `PS-Z01` and `PS-Z02` text, fields and affixes fit with each affix clear of the typed text from 125% to 200% and at 400% browser zoom, with fit and affix controls. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openInputPrefixSuffix` fixture. |
| `fixture.mjs` | The input prefix or suffix page server, its variants and integrations, the checkout's error text and the CLI entry. |
| `fields.mjs` | The shipped card number, error and weight fields, the sentinels, the Tab stop before each field and the locator, Tab and typing helpers. |
| `paint.mjs` | The affix check, measured from separate screenshots of the typed value and the affix, the text parts whose contrast is checked, and the ring and group boundary checks that also measure system colors. |
| `fit.mjs` | The text, field and affix fit check. |
| `speech.mjs` | The spoken-text parsers for the field's label, edit role, value, error and unavailable state, and for the icon's role or the suffix's unit. |
| `zoom.mjs` | The zoom driver: `openZoomedInputPrefixSuffix`, `expectActualZoom` and `expectZoomUnchanged`. |
| `known-issues.mjs` | The suite's known issues. |

## Fixtures

`fixture.mjs` renders the upstream Twig templates with the disabled state of each shipped story, chosen with the `variant` query parameter. The stories have no default story, so a request without `?variant` renders `prefix`, the first story. Fixtures never repair product behavior.

- Variants: `prefix`, `prefix-disabled`, `prefix-aria-disabled`, `suffix`, `suffix-disabled` and `suffix-aria-disabled`. The `prefix` story renders the card number field and the same field in its error state; its disabled stories render only the first.
- Integrations: `checkout` takes the first card number group of the `prefix` story unchanged and adds a submit button, an error message the consumer shows and links for a number that is not 15 or 16 digits, and a review step with Edit card number and Pay now, recording payments instead of navigating.
- Query parameters: `layout=sticky` places the rendering below a sticky page header, and `layout=card` inside a scrollable card. The tests put the `prefix` story below the sticky header and the `suffix` story in the card.
- Sentinels: the "Before input groups" and "After input groups" buttons sit before and after the example.
- Assets: the prefix template references the credit card icon at `./img/sprite.svg`, which a site serves beside its pages, so `/img/` serves the built images.

## Notes

### Measuring the affix

USWDS positions the prefix icon and the suffix absolutely over the input's padding. `paint.mjs` screenshots the field's padding box twice, once with only the typed value painted and once with only the affix, and checks that the icon ends before the first typed glyph, or the suffix starts after the last, on the same line and inside the field. Typed text longer than the field is clipped at the padding edge, so `PS-V08` types past the width. Under browser zoom it uses `deviceCapture`, because sampling one pixel per CSS pixel at 125% or 175% skips device rows.

### Lanes not tested

- Status (`L`): nothing in the input prefix or suffix announces a change. The checkout's receipt is consumer content.
- Text-only zoom (`Z03`): not written. USWDS sizes the group, its padding and both affixes in rem, so Firefox text-only zoom scales them with the text.

### Behavior not registered as a known issue

Observed in `packages/usa-input-prefix-suffix/src`:

- A click on the icon or the suffix does not focus the field: measured in Chromium, Firefox and WebKit, focus stays on the page body. The field itself is at least 24px in both stories, so `PS-P01` measures the input. `PS-P03` checks that a press on the affix types nothing and accepts focus staying on the page or moving to the field, so letting the press reach the field would still pass.
- The error story shows its state only by "(Error)" in the label and a 4px `error-dark` border: there is no message and no `aria-invalid`. The label text carries the state to screen readers, and the checkout example shows a linked message, `aria-invalid` and the same border.
- The suffix story's form holds one text field, so Enter in it submits the form, as HTML implicit submission does. Pressing Enter is a request, so it is not a change of context on input.
- The `aria-disabled` field's focus ring, blue-40v (#2491ff), has 1.93:1 contrast with the disabled-lighter (#c9c9c9) fill beside it. An inactive control is exempt from contrast, so `PS-V01` checks only that the ring paints.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `PS-ARIA-DISABLED` | USWDS defect | every environment | `PS-S04` |
| `PS-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `PS-V06` |
| `PS-ERROR-FIELD-FOCUS-CONTRAST` | USWDS defect | every environment | `PS-V02` |
| `PS-PURPOSE-MISSING` | USWDS defect | every environment | `PS-S05` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `PS-V10`, `PS-V11`, `PS-V12` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project input-prefix-suffix/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Every key is sent through the screen reader. `PS-N02` checks each typing echo for the affix, then Shift+Tabs to the sentinel and Tabs back so the return speech must carry the value on its own, exactly once. `PS-N04` types a short card number in the checkout, submits it and waits for focus to return to the field, so it uses the longer validation test timeout.

The affix check in `speech.mjs` matches the icon's image role, NVDA's "graphic" or VoiceOver's "image", since the sprite symbol has no title, and the suffix's "lbs". The NVDA and VoiceOver phrasing is unverified until the first hosted run.

## Windows high contrast

The `windows-contrast` jobs run `high-contrast.windows.test.mjs` on disposable Windows runners with an installed light and dark palette. Each test applies, checks and restores its palette, waits for the browser to follow it, then checks that each group border and focus ring has 3:1 contrast with the page in system colors and that the icon or suffix still paints clear of the typed text.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The credit card icon is decoration beside a label that names the field, so 1.1.1 is `component`: the icon is hidden from screen readers and never spoken. The card number field asks for the user's own data, so 1.3.5 is `component`; a weight is not a listed purpose. The affixes paint over the field's padding, where they could cover typed text, so the check that they never do counts toward 1.4.3. Input mask's placement checks count toward 1.4.1 instead, since its mask characters sit after the typed text and are told apart from it by position as well as color. Forced colors replace the author's colors, so the affix check in forced colors counts toward 1.4.11 only. The error story ships no message, and the sticky header and checkout are consumer examples, so 2.4.11, 3.3.1, 3.3.3 and 3.3.4 are `consumer-example`. A passing test establishes only its named scenario, never a whole criterion.
