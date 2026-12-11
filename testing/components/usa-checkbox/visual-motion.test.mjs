import { describe } from "vitest";
import { PNG } from "pngjs";
import { test, expect } from "#components/usa-checkbox/browser.mjs";
import { isFocused } from "#support/focus.mjs";
import { showError } from "#support/forms.mjs";

/**
 * Lists every element of the example, and its ::before or ::after box, that
 * has an animation name or a nonzero transition or animation duration. The
 * shared browser context requests reduced motion, so callers first ask for
 * `no-preference`, where any unguarded motion would appear. This backs the
 * component claims that nothing moves, blinks or flashes.
 */
function motionDeclarations(page) {
  return page.locator("#checkbox-example").evaluate((root) => {
    const seconds = (value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .map((item) =>
          item.endsWith("ms")
            ? Number.parseFloat(item) / 1000
            : Number.parseFloat(item),
        );
    const found = [];
    let inspected = 0;
    for (const element of [root, ...root.querySelectorAll("*")]) {
      for (const pseudo of [null, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        if (pseudo && ["none", "normal"].includes(style.content)) continue;
        inspected += 1;
        const name = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : ""}${[
          ...element.classList,
        ]
          .map((item) => `.${item}`)
          .join("")}${pseudo || ""}`;
        if (
          style.animationName.split(",").some((item) => item.trim() !== "none")
        )
          found.push(`${name} animation-name: ${style.animationName}`);
        if (Math.max(...seconds(style.animationDuration)) > 0)
          found.push(`${name} animation-duration: ${style.animationDuration}`);
        if (Math.max(...seconds(style.transitionDuration)) > 0)
          found.push(
            `${name} transition: ${style.transitionProperty} ${style.transitionDuration}`,
          );
      }
    }
    return { inspected, found };
  });
}

async function expectNoMotionDeclared(page, state) {
  const { inspected, found } = await motionDeclarations(page);
  expect(inspected, state).toBeGreaterThan(0);
  expect(found, `${state}: ${found.join("; ")}`).toEqual([]);
}

/**
 * Hovers the first enabled label, Tabs to the first enabled checkbox and
 * toggles it with Space, checking for motion declarations in every state.
 */
async function expectNoMotionInAnyState(page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(
    await page.evaluate(
      () =>
        window.matchMedia("(prefers-reduced-motion: no-preference)").matches,
    ),
  ).toBe(true);
  await expectNoMotionDeclared(page, "loaded");
  const input = page.locator('input[type="checkbox"]:not(:disabled)').first();
  const id = await input.getAttribute("id");
  await page.locator(`label[for="${id}"]`).hover();
  await expectNoMotionDeclared(page, "hovered");
  await page.locator("#before-checkbox").focus();
  await page.keyboard.press("Tab");
  expect(await isFocused(input)).toBe(true);
  await expectNoMotionDeclared(page, "focused");
  const before = await input.isChecked();
  await page.keyboard.press("Space");
  expect(await input.isChecked()).toBe(!before);
  await expectNoMotionDeclared(page, "changed");
}

/**
 * After a keyboard change, five screenshots of the example taken
 * 250ms apart match the first, so nothing moves, blinks or flashes during that
 * second. The samples must span wall time for a stillness claim, so the spacing
 * stays: four 250ms gaps cover one second. A match allows rasterizer noise
 * only: at most 0.1% of pixels may have a channel that differs by more than 2.
 * The computed-style check above covers motion that ends before the first
 * screenshot.
 */
async function expectStillAfterKeyboardChange(page) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const input = page.locator('input[type="checkbox"]:not(:disabled)').first();
  await page.locator("#before-checkbox").focus();
  await page.keyboard.press("Tab");
  const before = await input.isChecked();
  await page.keyboard.press("Space");
  expect(await input.isChecked()).toBe(!before);
  return expectStillFor(page, 5);
}

/** A fixed wait, not a poll: stillness is a claim about wall time. */
const paintSampleInterval = 250;

async function paintSamples(page, count) {
  const example = page.locator("#checkbox-example");
  const samples = [];
  for (let sample = 0; sample < count; sample += 1) {
    if (sample) await page.waitForTimeout(paintSampleInterval);
    samples.push(
      PNG.sync.read(await example.screenshot({ animations: "allow" })),
    );
  }
  return samples;
}

/**
 * Pixels of `sample` with a channel more than 2 away from `reference`, and the
 * largest channel difference seen.
 */
function paintDifference(sample, reference) {
  let differing = 0;
  let largest = 0;
  for (let offset = 0; offset < reference.data.length; offset += 4) {
    let delta = 0;
    for (let channel = 0; channel < 4; channel += 1)
      delta = Math.max(
        delta,
        Math.abs(
          sample.data[offset + channel] - reference.data[offset + channel],
        ),
      );
    if (delta > 2) differing += 1;
    largest = Math.max(largest, delta);
  }
  return { differing, largest };
}

async function expectStillFor(page, count) {
  const samples = await paintSamples(page, count);
  expect(samples).toHaveLength(count);
  const [reference] = samples;
  const pixels = reference.width * reference.height;
  expect(pixels).toBeGreaterThan(0);
  for (const [index, sample] of samples.entries()) {
    const message = `Screenshot ${index + 1} differs from the first`;
    expect([sample.width, sample.height], message).toEqual([
      reference.width,
      reference.height,
    ]);
    const { differing, largest } = paintDifference(sample, reference);
    expect(
      differing,
      `${message}: ${differing} pixels, largest channel difference ${largest}`,
    ).toBeLessThanOrEqual(pixels * 0.001);
  }
}

describe("default variant", () => {
  test("[CB-V19] No state declares an animation or transition", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectNoMotionInAnyState(page);
  });

  test("[CB-V19-paint] The example paints identically for one second after a keyboard change", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("default");
    await expectStillAfterKeyboardChange(page);
  });

  /**
   * Scenario: inject a transition on the indicator and a looping animation on
   * the label.
   * Expected: the motion check reports both declarations.
   */
  test(
    "[CB-V19] A page with injected transitions and animations fails the motion check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("default");
      await page.addStyleTag({
        content:
          "@keyframes pulse{to{opacity:.5}}.usa-checkbox__label::before{transition:box-shadow .3s}.usa-checkbox__label{animation:pulse 1s infinite}",
      });
      const { found } = await motionDeclarations(page);
      expect(found.some((item) => item.includes("::before transition"))).toBe(
        true,
      );
      expect(found.some((item) => item.includes("animation-name: pulse"))).toBe(
        true,
      );
    },
  );

  /**
   * Scenario: inject a continuous background fade on every label.
   * Expected: the screenshot stability check reports a differing sample.
   */
  test(
    "[CB-V19-paint] An injected fading label fails the screenshot stability check",
    { tags: ["control"] },
    async ({ page, openCheckbox }) => {
      await openCheckbox("default");
      // A continuous fade whose period no sampling interval can match. A
      // periodic blink can line up with the screenshot cadence and look still.
      await page.addStyleTag({
        content:
          "@keyframes fade{from{background:white}to{background:black}}.usa-checkbox__label{animation:fade 1.1s linear infinite}",
      });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(expectStillFor(page, 5)).rejects.toThrow(/differs/);
    },
  );
});

describe("tile variant", () => {
  test("[CB-V19] No state declares an animation or transition", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectNoMotionInAnyState(page);
  });

  test("[CB-V19-paint] The example paints identically for one second after a keyboard change", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("tile");
    await expectStillAfterKeyboardChange(page);
  });
});

describe("indeterminate variant", () => {
  test("[CB-V19] No state declares an animation or transition", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("indeterminate");
    await expectNoMotionInAnyState(page);
  });
});

describe("consumer validation example", () => {
  test("[CB-V19] No state declares an animation or transition", async ({
    page,
    openCheckbox,
  }) => {
    await openCheckbox("validation");
    await showError(page, "checkbox");
    await expectNoMotionInAnyState(page);
  });
});
