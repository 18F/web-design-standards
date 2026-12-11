# usa-button accessibility tests

Vitest and Playwright tests against the real `usa-button` and `usa-button--links` Twig templates and compiled USWDS assets. They cover the rendered markup, roles, names and disabled states, keyboard, mouse and touch activation, target size, focus rings, contrast and underlines in each state, forced colors and Windows high contrast, reflow and text spacing at 320px, browser zoom up to 400% and text-only zoom, and NVDA and VoiceOver announcements on hosted runners. Shared conventions (project names, flat test titles, check IDs, the `control`, `prerequisite` and `reviewed-copy` tags, known issues, evidence and the requirements report) are in [docs/harness-conventions.md](../../../docs/harness-conventions.md).

## Run

Use the Node version in `.nvmrc` and the committed lockfile:

```sh
npm ci --ignore-scripts
npx playwright install chromium firefox webkit
npm run test:accessibility -- --project "button/*"
```

This builds unchanged USWDS source, then runs every `button/*` browser project. After a build, focus one project and check:

```sh
npx vitest run --config vitest.accessibility.config.mjs --project "button/chromium" -t BT-K03
```

Results go to `ACCESSIBILITY_RESULTS_DIR` (default `test-results/all`). Run `npm run report:accessibility` to turn `evidence.json` into the requirements report.

## Test files

| File | Environment | Checks |
| --- | --- | --- |
| `axe.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-A01` axe reports no violations in every story and consumer example. |
| `keyboard.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-K01` Tab and Shift+Tab visit focusable buttons in order and leave the demo. `BT-K02` Enter activates each enabled button once. `BT-K03` Space activates each enabled button once on release. `BT-K04` and `BT-K05` Enter and Space follow each enabled link button. `BT-K06` Enter and Space submit the form once with the pressed button. `BT-K07` the aria-disabled control does not submit or navigate. `BT-K08` focusing a control does not click, submit or navigate. |
| `markup.unit.test.mjs` | `unit` | `BT-M01-template` raw Twig output for every story and consumer example has valid structure and unique IDs, with a duplicate attribute control. `BT-M01` each served story validates, with duplicate ID and nesting controls. `BT-M01-consumer` each composed consumer page validates, with a missing closing tag control. |
| `screen-reader.native.test.mjs` | `macos-voiceover`, `windows-nvda` | `BT-N01` Tab announces a button's label and button role. `BT-N02` browse navigation announces a link button's label and link role. `BT-N03` Tab announces an aria-disabled button as unavailable. `BT-N04` browse navigation announces a disabled button as unavailable. |
| `speech.unit.test.mjs` | `unit` | `BT-N01` to `BT-N04` controls for the speech parsers: the announced name and role of a button and a link, and the unavailable state, alone, on a line of buttons and across browse lines, and the other control names, image role and role-only line the icon suite's native tests pass them. |
| `pointer.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-P01` clicking the disabled button does not submit the form. `BT-P02` mouse activation happens on release and moving off cancels it. `BT-P03` every enabled button is at least 24px or spaced apart at 1280px and stacked at 320px, with a control for tiny packed buttons. |
| `reflow.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-R01` long labels fit at 320px, with controls for labels that cannot wrap and a button past the right edge. `BT-R02` text spacing keeps labels readable, with a fixed-width control. |
| `semantics.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-S01` every button is a typed native button named by its visible text. `BT-S02` every link button is a link named by its visible text. `BT-S03` disabled and aria-disabled buttons are exposed as disabled. `BT-S04` the icon is hidden and follows the label. |
| `tap.touch.test.mjs` | `chromium-touch`, `webkit-touch` | `BT-T01` a trusted tap activates each enabled button once, and a tap on a disabled button activates nothing. |
| `tap-cancellation.chromium-touch.test.mjs` | `chromium-touch` | `BT-T02` touch down does nothing, release inside activates once, and moving outside before release cancels. |
| `visual.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-V01` keyboard focus paints a visible ring on each focusable button and a complete ring on stacked buttons at 320px. `BT-V02` enabled labels have at least 4.5:1 contrast in each state. `BT-V03` outline strokes have at least 3:1 contrast in each state. `BT-V04` focus rings have at least 3:1 contrast with adjacent colors. `BT-V05` unstyled buttons stay underlined in each state. `BT-V06` disabled buttons differ from enabled ones in lightness. Each check has a control. |
| `visual-focus-obscured.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-V07` each focused button stays visible below the sticky header, with a control for a header that fills the viewport. |
| `visual-forced-colors.test.mjs` | `chromium`, `firefox`, `webkit` | `BT-V08` forced colors keep button boundaries, labels and focus rings visible. `BT-V09` forced colors keep unstyled buttons underlined. `BT-V10` forced colors paint disabled buttons in GrayText. Each check has a control. |
| `high-contrast.windows.test.mjs` | `windows-contrast` | `BT-W01` button boundaries, labels and focus rings stay visible. `BT-W02` unstyled buttons stay underlined. `BT-W03` disabled buttons use GrayText. Each runs in the installed light and dark palettes. |
| `resize.zoom.test.mjs` | `chromium-zoom` | `BT-Z01` labels fit and Tab, Shift+Tab and Enter work from 125% to 200% zoom. `BT-Z02` the same at 400% zoom. |
| `text-zoom.firefox.test.mjs` | `firefox` | `BT-Z03` labels double in size and fit at 200% text-only zoom, with a clipping control. |

## Modules

| Module | Purpose |
| --- | --- |
| `browser.mjs` | The browser test with its `openButton` fixture. |
| `fixture.mjs` | The button page server, its variants and integrations, the consumer script that records clicks and submissions, and the CLI entry. |
| `known-issues.mjs` | The button's known issues. |
| `activation.mjs` | The recorders for the fixture's `window.buttonClicks` and `window.buttonSubmissions`, built with `activationRecords` from `#support/activation.mjs`, the enabled controls and their Tab helper, and the Enter, Space and mouse release checks bound to them, shared by the keyboard and pointer tests and by the button group suite. |
| `assertions.mjs` | Button locators, Tab helpers, the focus ring, ring contrast, text contrast in each state and outline stroke checks, which bind the shared drivers in `#support/color.mjs` to the buttons and their sentinel, and the forced-colors boundary and fit checks bound to the buttons, and the underline assertions. |
| `speech.mjs` | The native speech parsers for the demo's labels, built with `createControlSpeech` from `#support/native/speech.mjs`, and the relabeled Disabled and aria-disabled button names. |
| `zoom.mjs` | The zoom driver: `openZoomedButton`, `expectActualZoom` and `expectZoomUnchanged`. |

## Fixtures

`fixture.mjs` serves one page per name, chosen with the `variant` query parameter (default `default`). Each story is rendered with the story file's default arguments merged with its content JSON, exactly as Storybook does. The sentinels are the `#before-button` and `#after-button` buttons around each example.

- Variants: `default`, `secondary`, `accent-cool`, `accent-warm`, `base`, `outline`, `outline-inverse`, `big`, `unstyled`, `icon` and `links`. Each renders the upstream Twig template, which shows the Default button, the Hover, Active and Focus class demos, a Disabled button, an aria-disabled button and an unstyled button side by side. `links` renders the link template.
- Integrations: `links-outline-inverse` and `form` are consumer examples, not USWDS stories. They use documented Twig parameters no story combines: the link template with the outline inverse modifier, and the type set to submit inside a form that records submissions instead of navigating.
- `layout=sticky` adds a sticky header for the focus-obscured check.

The consumer script records clicks and submissions without handling them. Fixtures never repair product behavior.

## Notes

### Test-only content

The long-label reflow check replaces label text, and the native tests relabel the Disabled and aria-disabled buttons, whose labels are the words screen readers use for the state itself.

### Zoom coverage

The color-only variants (`secondary`, the accents, `base` and `outline`) share the default geometry, so the zoom project runs the variants that change size, content or element: `big`, `icon`, `unstyled`, `links` and `outline-inverse` for its dark container.

## Known issues

| Issue | Kind | Environments | Affected checks |
| --- | --- | --- | --- |
| `BT-ARIA-DISABLED` | USWDS defect | every environment | `BT-K07` |
| `BT-DISABLED-COLOR-ONLY` | USWDS defect | every environment | `BT-V06` |
| `BT-OUTLINE-DISABLED-FORCED-COLORS` | USWDS defect | every environment | `BT-V10`, `BT-W03` |
| `BT-UNSTYLED-TARGET-SIZE` | USWDS defect | every environment | `BT-P03` |
| `BT-WRAP-FOCUS-OBSCURED` | USWDS defect | every environment | `BT-V01` |
| `WEBKIT-FORCED-COLORS` | Absent feature | `webkit` | `BT-V08`, `BT-V09`, `BT-V10` |

## Screen readers

The `screen-reader` jobs of the **Component accessibility tests** workflow run `npm run test:accessibility:native -- --project button/native` on disposable GitHub-hosted runners with `ACCESSIBILITY_NATIVE_READER` set to `macos-voiceover` or `windows-nvda`. The driver refuses to start anywhere else.

Enabled and aria-disabled buttons are reached with Tab, through `tabToLabel` from `#support/native/tab-walk.mjs`, which expects the page to keep focus at each press. Native disabled buttons are skipped by Tab, so the disabled test moves the screen reader's own cursor onto the button, through `readUntil` from `#support/native/cursor-walk.mjs` at most 12 steps, and checks that keyboard focus does not follow. The link test also uses the screen reader's cursor; the keyboard tests cover Tab reaching link buttons in every browser.

## Windows high contrast

The `windows-contrast` job of the same workflow installs the real Windows light and dark contrast palettes on a disposable GitHub-hosted runner and runs a headed browser that follows them. The driver refuses to start anywhere else.

## Requirements

[requirements.csv](requirements.csv) lists every catalog criterion with its scope and check IDs; the scope definitions are in [docs/harness-conventions.md](../../../docs/harness-conventions.md). The button takes no input and shows no media, so input, error and media criteria are `not-triggered`, and the focus-obscured criterion is checked on a consumer example with a sticky header. A passing test establishes only its named example, never a whole criterion. Source: [USWDS button accessibility tests](https://designsystem.digital.gov/components/button/accessibility-tests/).
