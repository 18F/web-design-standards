import { describe, expect, test } from "vitest";
import { startFixtureServer } from "#components/usa-identifier/fixture.mjs";
import { useNativeReader } from "#support/native/lifecycle.mjs";
import { expectAfter } from "#support/native/failure-context.mjs";
import { announcesNavigationLandmark } from "#support/native/speech.mjs";
import {
  linksOf,
  sectionNames,
  wording,
} from "#components/usa-identifier/identifier.mjs";
import { tabToLink } from "#support/native/link-walk.mjs";
import {
  announcesListOfSeven,
  announcesRegion,
  linkSteps,
  readToIdentifierLink,
  requiredLinkSteps,
  spokenLinkRole,
} from "#components/usa-identifier/speech.mjs";

const { reader, server, open } = useNativeReader(startFixtureServer, {
  sentinelId: "before-identifier",
});

/**
 * The focused link's position among the elements matching the CSS
 * `selector`, and its name: its text, or a logo link's image alt text.
 * Serialized into the browser: no references outside the function.
 */
const focusedLink = (selector) => {
  const link = document.activeElement;
  return {
    index: [...document.querySelectorAll(selector)].indexOf(link),
    label:
      link.textContent.trim().replace(/\s+/g, " ") ||
      link.querySelector("img")?.getAttribute("alt") ||
      "",
  };
};

/**
 * Opens a story with the angle brackets dropped from its placeholder names,
 * such as "<Parent agency> logo". Readers speak a bracket inside a name
 * differently, or not at all, and normalized speech keeps only letters and
 * digits, so the parsers read every name without its brackets.
 */
async function openStory(variant) {
  await open(variant);
  await reader.evaluate(() => {
    const identifier = document.querySelector(".usa-identifier");
    const walker = document.createTreeWalker(
      identifier,
      window.NodeFilter.SHOW_TEXT,
    );
    while (walker.nextNode())
      walker.currentNode.data = walker.currentNode.data.replace(/[<>]/g, "");
    for (const image of identifier.querySelectorAll("img[alt]"))
      image.alt = image.alt.replace(/[<>]/g, "");
  });
}

const withoutBrackets = (label) => label.replace(/[<>]/g, "");

/**
 * Presses Tab from the before-control until focus reaches link `index` of
 * the page, named `label`, and returns the last press's speech.
 */
const tabToIdentifierLink = (index, label) =>
  tabToLink(reader, index, label, { selector: "a", focused: focusedLink });

/**
 * Reads from the before-control to the first link and expects the region
 * `name` and the link `label` with its link role. The failure context names
 * the last cursor action and where the screen reader stopped; the messages
 * keep every step.
 */
async function expectRegionEntry(name, label) {
  const reading = await readToIdentifierLink(reader, label, linkSteps);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" region and "${label}" as a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesRegion(reading.phrases, name),
        `The screen reader must name the "${name}" region. ${steps}`,
      ).toBe(true);
      expect(spokenLinkRole(reading.steps.at(-1), label), steps).toEqual([
        "link",
      ]);
    },
  );
}

/**
 * Reads from the focused link, out of the sections around it, to the next
 * link `label` and expects the navigation landmark `name`, a list of seven
 * items and the link role.
 */
async function expectNavigationEntry(name, label) {
  const reading = await readToIdentifierLink(reader, label, requiredLinkSteps);
  const steps = `Steps: ${JSON.stringify(reading.steps)}`;
  await expectAfter(
    reader,
    reading.steps.at(-1),
    `the screen reader to announce the "${name}" navigation landmark, a list of seven items and "${label}" as a link`,
    () => {
      expect(
        reading.reached,
        `The screen reader must read "${label}". ${steps}`,
      ).toBe(true);
      expect(
        announcesNavigationLandmark(reading.phrases, name),
        `The screen reader must name the "${name}" navigation landmark. ${steps}`,
      ).toBe(true);
      expect(
        announcesListOfSeven(reading.phrases),
        `The screen reader must announce a list of seven items. ${steps}`,
      ).toBe(true);
      expect(spokenLinkRole(reading.steps.at(-1), label), steps).toEqual([
        "link",
      ]);
    },
  );
}

/**
 * Reads into `variant`'s masthead from the before-control and expects the
 * masthead region and its first logo link.
 */
async function expectMastheadEntry(variant) {
  await openStory(variant);
  await expectRegionEntry(
    sectionNames(variant).masthead,
    withoutBrackets(linksOf(variant)[0].label),
  );
}

/**
 * Tabs to `variant`'s disclaimer link, then reads on into the required
 * links and expects their landmark, a list of seven items and the first
 * link.
 */
async function expectRequiredLinksEntry(variant) {
  await openStory(variant);
  const layout = linksOf(variant);
  const disclaimer = layout.findIndex(({ kind }) => kind === "disclaimer");
  await tabToIdentifierLink(
    disclaimer,
    withoutBrackets(layout[disclaimer].label),
  );
  await expectNavigationEntry(
    sectionNames(variant).requiredLinks,
    withoutBrackets(wording(variant).required[0]),
  );
}

const openProbe = () => reader.open(`${server.url}/native-prerequisite`);

/**
 * Environment prerequisites, not product coverage. They show how this
 * runner's screen reader announces an ordinary named section, image link
 * and navigation list without USWDS, so a failure on a story can be
 * attributed to USWDS or to the screen reader.
 */
describe("plain HTML probe", () => {
  /**
   * Scenario: the screen reader cursor moves from the before-control into
   * the probe's named section to its image link.
   * Expected: the screen reader names the "Reader probe" region and reads
   * the image's alt text, "Probe agency logo", as a link.
   */
  test(
    "[ID-N00] A plain named section announces its region and an image link its alt text and role",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await expectRegionEntry("Reader probe", "Probe agency logo");
    },
  );

  /**
   * Scenario: Tab from the before-control to "Probe parent", then move the
   * screen reader cursor into the probe's navigation landmark to its first
   * link.
   * Expected: the screen reader names the "Probe links" navigation
   * landmark, announces a list of seven items and reads "Probe link one" as
   * a link.
   */
  test(
    "[ID-N00] A plain navigation list announces its landmark, a list of seven items and a link",
    { tags: ["prerequisite"] },
    async () => {
      await openProbe();
      await tabToIdentifierLink(1, "Probe parent");
      await expectNavigationEntry("Probe links", "Probe link one");
    },
  );
});

describe("default variant", () => {
  test("[ID-N01] The first logo link announces the masthead region, the logo's alt text and a link role", async () => {
    await expectMastheadEntry("default");
  });

  test("[ID-N02] The first required link announces the navigation landmark, a list of seven items and its role", async () => {
    await expectRequiredLinksEntry("default");
  });
});

describe("multiple-logos-spanish variant", () => {
  test("[ID-N01] The first logo link announces the masthead region, the logo's alt text and a link role", async () => {
    await expectMastheadEntry("multiple-logos-spanish");
  });
});

describe("taxpayer-disclaimer-spanish variant", () => {
  /**
   * Scenario: Tab to the disclaimer link, then move the screen reader cursor
   * past the taxpayer sentence into the required links.
   * Expected: the screen reader names the "Enlaces importantes,,,," navigation
   * landmark, announces a list of seven items and reads "Acerca de Parent
   * shortname" as a link.
   */
  test("[ID-N02] The first required link announces the navigation landmark, a list of seven items and its role", async () => {
    await expectRequiredLinksEntry("taxpayer-disclaimer-spanish");
  });
});
