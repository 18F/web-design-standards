import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-prose/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { sampleHeadings } from "#components/usa-prose/headings.mjs";
import { reachedEnd, spokenHeadings } from "#components/usa-prose/speech.mjs";

/**
 * Screen reader cursor steps from the before-control to the level 5 heading:
 * the two demo headings, the five sample headings and five paragraphs, with
 * room for NVDA to read a long paragraph as several lines.
 */
const maximumSteps = 26;
/**
 * In CI, VoiceOver took longer than the native project's 180 second test
 * timeout to walk about 14 steps past the list suite's earlier lists, so a
 * walk of up to 26 steps gets a longer limit. Not yet measured for this walk.
 */
const headingWalkTimeout = 420000;

const { reader, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-prose",
});

/**
 * Moves the screen reader cursor from the before-control until it has read
 * the five sample headings, reached the button after the example, or taken
 * `maximumSteps` steps. Nothing in the example is focusable, so only the
 * screen reader's own cursor reaches it. Each step keeps the speech from the
 * one cursor action that produced it.
 */
async function readSampleHeadings() {
  await open("default");
  await reader.beginBrowse();
  const steps = [];
  for (let step = 0; step < maximumSteps; step += 1) {
    steps.push(await reader.next());
    if (
      spokenHeadings(steps).length >= sampleHeadings.length ||
      reachedEnd(steps)
    )
      break;
  }
  return { steps, headings: spokenHeadings(steps) };
}

describe("default variant", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control through
   * the demo headings into the sample.
   * Expected: the five sample headings are read in order, each announced as a
   * heading with its level, from level 1 to level 5.
   */
  test(
    "[PR-N01] The screen reader cursor reads the sample headings with levels 1 to 5",
    { timeout: headingWalkTimeout },
    async () => {
      const reading = await readSampleHeadings();
      const steps = `Steps: ${JSON.stringify(reading.steps)}`;
      await expectAfter(
        reader,
        reading.steps.at(-1),
        "the screen reader cursor to have read the five sample headings with their levels",
        () => {
          expect(reading.headings, `Spoken headings. ${steps}`).toEqual(
            sampleHeadings,
          );
        },
      );
    },
  );
});
