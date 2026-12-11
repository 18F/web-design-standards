import { describe } from "vitest";
import { test, expect } from "#components/usa-radio/browser.mjs";

/**
 * With reduced motion off, drives idle, hover, press, keyboard focus and arrow
 * selection, and after each step lists any keyframe animation or transition
 * longer than five seconds on the example's elements and rendered
 * pseudo-elements, so nothing can blink, scroll or flash. This backs the
 * component claims that nothing moves or flashes.
 */
async function motionProblemsThroughStates(page) {
  const problems = [];
  let checked = 0;
  const read = async (step) => {
    const result = await page.evaluate(() => {
      const found = [];
      const root = document.querySelector("#radio-example");
      let count = 0;
      const seconds = (value) =>
        value.split(",").map((part) => Number.parseFloat(part));
      for (const element of [root, ...root.querySelectorAll("*")]) {
        for (const pseudo of [null, "::before", "::after"]) {
          const style = getComputedStyle(element, pseudo);
          if (pseudo && style.content === "none") continue;
          count += 1;
          const name = `${element.tagName.toLowerCase()}${element.id ? `#${element.id}` : element.classList.length ? `.${element.classList[0]}` : ""}${pseudo ?? ""}`;
          if (style.animationName.split(",").some((part) => part !== "none"))
            found.push(`${name} animates ${style.animationName}`);
          const delays = seconds(style.transitionDelay);
          if (
            seconds(style.transitionDuration).some(
              (duration, index) =>
                duration + (delays[index % delays.length] || 0) > 5,
            )
          )
            found.push(`${name} transitions for ${style.transitionDuration}`);
        }
      }
      for (const animation of document.getAnimations()) {
        const { endTime } = animation.effect.getComputedTiming();
        if (animation.animationName || !(endTime <= 5000))
          found.push(`${animation.constructor.name} runs until ${endTime}ms`);
      }
      return { count, found };
    });
    checked += result.count;
    problems.push(...result.found.map((problem) => `${step}: ${problem}`));
  };
  await read("idle");
  const optionLabels = page.locator(".usa-radio__label");
  expect(await optionLabels.count()).toBeGreaterThan(0);
  for (const [index, label] of (await optionLabels.all()).entries()) {
    await label.hover({ force: true });
    await read(`hover ${index + 1}`);
  }
  await page.mouse.down();
  await read("press");
  await page.mouse.up();
  await page.locator("#before-radio").focus();
  await page.keyboard.press("Tab");
  await read("keyboard focus");
  await page.keyboard.press("ArrowDown");
  await read("arrow selection");
  expect(checked).toBeGreaterThan(0);
  return problems;
}

async function expectNoMotion(page, openRadio, variant) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await openRadio(variant);
  expect(await motionProblemsThroughStates(page)).toEqual([]);
}

describe("default variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "default");
  });

  /**
   * Scenario: add an infinite 250ms blink animation to every radio circle.
   * Expected: the motion check reports the keyframe animation and its infinite
   * end time.
   */
  test(
    "[RB-V11] A looping keyframe animation fails the motion check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await openRadio("default");
      await page.addStyleTag({
        content:
          "@keyframes rb-blink{50%{opacity:0}}.usa-radio__label::before{animation:rb-blink 250ms infinite}",
      });
      const problems = await motionProblemsThroughStates(page);
      expect(problems).toContain(
        "idle: label.usa-radio__label::before animates rb-blink",
      );
      expect(problems).toContain("idle: CSSAnimation runs until Infinityms");
    },
  );

  /**
   * Scenario: add a six-second color transition to label hover.
   * Expected: the motion check reports the transition at idle and while the
   * first label is hovered.
   */
  test(
    "[RB-V11] A six-second hover transition fails the motion check",
    { tags: ["control"] },
    async ({ page, openRadio }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await openRadio("default");
      await page.addStyleTag({
        content:
          ".usa-radio__label{transition:color 6s}.usa-radio__label:hover{color:red}",
      });
      const problems = await motionProblemsThroughStates(page);
      expect(problems).toContain(
        "idle: label.usa-radio__label transitions for 6s",
      );
      expect(problems).toContain("hover 1: CSSTransition runs until 6000ms");
    },
  );
});

describe("tile variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "tile");
  });
});

describe("disabled variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "disabled");
  });
});

describe("disabled tile variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "disabled-tile");
  });
});

describe("aria-disabled variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "aria-disabled");
  });
});

describe("aria-disabled tile variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "aria-disabled-tile");
  });
});

describe("unselected variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "unselected");
  });
});

describe("unselected tile variant", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "unselected-tile");
  });
});

describe("consumer validation example", () => {
  test("[RB-V11] No state runs an animation or long transition", async ({
    page,
    openRadio,
  }) => {
    await expectNoMotion(page, openRadio, "validation");
  });
});
