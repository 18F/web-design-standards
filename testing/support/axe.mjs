import axe from "axe-core";
import { expect } from "vitest";

// Runs axe-core on the whole page with the given rule tags and expects no
// violations. The default covers WCAG 2.0, 2.1 and 2.2 A and AA rules, the
// levels the requirements map checks to. `disabledRules` turns off rules that
// another check owns, so one known defect does not drop the rest of the run.
// `exclude` lists selectors axe skips, for content WCAG exempts that axe
// cannot tell apart, so the rest of the page keeps every rule.
export async function expectNoAxeViolations(
  page,
  {
    tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    disabledRules = [],
    exclude = [],
  } = {},
) {
  await page.addScriptTag({ content: axe.source });
  const disabled = Object.fromEntries(
    disabledRules.map((id) => [id, { enabled: false }]),
  );
  const { violations } = await page.evaluate(
    ({ values, rules, skipped }) =>
      window.axe.run(
        skipped.length ? { include: [document], exclude: skipped } : document,
        { runOnly: { type: "tag", values }, rules },
      ),
    { values: tags, rules: disabled, skipped: exclude },
  );
  expect(
    violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    })),
  ).toEqual([]);
}
