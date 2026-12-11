import { describe, expect, test } from "vitest";
import {
  awaitsGroupInteraction,
  expandedStates,
  expectComboboxSpeech,
  normalize,
  phrase,
  removePhrases,
  speaksEditRole,
  speaksName,
  speechThroughLink,
  speechThroughText,
  spokenEditRole,
  spokenExpandedState,
  spokenLevelsOfHeading,
  spokenRoleOfLink,
  spokenStates,
  timesSpoken,
  unavailable,
  wordsFrom,
} from "#support/native/speech.mjs";

// Native speech parsing controls, not component accessibility passes. Each
// suite's speech.unit.test.mjs pins the names and state words it adds.

const checkedStates = [
  ["unchecked", /\b(?:not checked|unchecked)\b/],
  ["checked", /\bchecked\b/],
];

// A page's link labels, normalized and longest first.
const pageLabels = ["winter storm guide", "storm guide", "shelter map"];
// A page whose groups are regions and lists, with a heading name that holds
// the word "region".
const regionPage = {
  labels: pageLabels,
  removed: ["region overview"],
  roles: ["region", "list"],
};

describe("normalized speech", () => {
  test("keeps only lowercase letters and digits separated by single spaces", () => {
    expect(normalize("  Select a fruit,\tcombo-box: 1 of 43!  ")).toBe(
      "select a fruit combo box 1 of 43",
    );
    expect(normalize("<Current section>")).toBe("current section");
    expect(normalize("...")).toBe("");
  });

  test("drops straight and curly apostrophes inside a word", () => {
    expect(normalize("You’ve been inactive")).toBe("youve been inactive");
    expect(normalize("you've been inactive")).toBe("youve been inactive");
  });

  test("keeps accented letters", () => {
    expect(normalize("Açaí, 1 of 43")).toBe("açaí 1 of 43");
  });

  test("splits a digit from the letter before it, as NVDA speaks it", () => {
    expect(normalize("For example, A1B 2C3.")).toBe("for example a 1b 2c 3");
    expect(normalize("1B 5th, 2:45pm")).toBe("1b 5th 2 45pm");
  });
});

describe("times a value is spoken", () => {
  // VoiceOver on the macos-15 runner image of November 2026, after Option+Tab
  // back into the filled card number field.
  const returned =
    "4111 Insertion on word: 4111 , between characters: and Credit card number edit text";

  test("leaves out VoiceOver's insertion point report", () => {
    expect(timesSpoken([returned], "4111")).toBe(1);
    expect(
      timesSpoken(
        [
          "4111 Insertion on word: 4111 , between characters: 1 and 1 Credit card number edit text",
        ],
        "4111",
      ),
    ).toBe(1);
  });

  test("keeps the words that follow the report", () => {
    expect(timesSpoken([returned], "Credit card number")).toBe(1);
    expect(
      timesSpoken(
        ["180 Insertion on word: 180 , between characters: and a weight"],
        "a weight",
      ),
    ).toBe(1);
  });

  test("still counts a value the reader speaks twice", () => {
    expect(
      timesSpoken(["4111 4111 Credit card number edit text"], "4111"),
    ).toBe(2);
    expect(
      timesSpoken(["4111", "Credit card number 4111 edit text"], "4111"),
    ).toBe(2);
  });

  test("counts nothing when the value is not spoken", () => {
    expect(timesSpoken(["Credit card number edit text"], "4111")).toBe(0);
  });
});

describe("whole-word phrases", () => {
  test("matches whole words only", () => {
    expect("unordered list").not.toMatch(phrase("ordered list"));
    expect("closed captions").not.toMatch(phrase("Close"));
    expect("list ordered list item").toMatch(phrase("Ordered list"));
  });

  test("matches a phrase that ends in an accented letter", () => {
    expect(normalize("Açaí, 1 of 43")).toMatch(phrase("Açaí"));
    expect(normalize("Açaíx")).not.toMatch(phrase("Açaí"));
  });

  test("refuses a value with nothing to match", () => {
    expect(() => phrase("")).toThrow("No letters or digits to match");
    expect(() => phrase(", ")).toThrow("No letters or digits to match");
  });

  test("replaces each removed phrase with a marker that keeps its neighbors apart", () => {
    expect(
      removePhrases("list unstyled list item 3 items", ["unstyled list item"]),
    ).toBe("list _ 3 items");
    expect(
      removePhrases("card with media card", ["card with media", "card"]),
    ).toBe("_ _");
    expect(removePhrases("cards card", ["card"])).toBe("cards _");
  });

  test("finds a name spoken across phrases", () => {
    expect(speaksName(["Go", "back, button"], "Go back")).toBe(true);
    expect(speaksName(["Go backward, button"], "Go back")).toBe(false);
    expect(speaksName([], "Go back")).toBe(false);
  });
});

describe("spoken states", () => {
  const stateOf = (phrases, name, otherNames = []) =>
    spokenStates(phrases, { name, otherNames, states: checkedStates });

  test("reads a phrase before the word it contains", () => {
    expect(stateOf(["Apple, not checked"], "Apple")).toEqual(["unchecked"]);
    expect(stateOf(["Apple, checked"], "Apple")).toEqual(["checked"]);
  });

  test("gives no state for empty speech or a state word in the name", () => {
    expect(stateOf([], "Apple")).toEqual([]);
    expect(stateOf(["Checked bags, check box"], "Checked bags")).toEqual([]);
  });

  test("keeps state-only speech for the target", () => {
    expect(stateOf(["checked"], "Apple", ["Banana"])).toEqual(["checked"]);
  });

  test("refuses speech that also names another control", () => {
    expect(stateOf(["Apple", "Banana, checked"], "Apple", ["Banana"])).toEqual(
      [],
    );
  });

  test("does not take a longer name that contains the target for the target", () => {
    expect(stateOf(["Green apple, checked"], "Apple", ["Green apple"])).toEqual(
      [],
    );
    expect(stateOf(["Green apple, checked"], "Green apple", ["Apple"])).toEqual(
      ["checked"],
    );
  });

  test("preserves conflicting states so the caller rejects them", () => {
    expect(stateOf(["checked", "not checked"], "Apple")).toEqual([
      "unchecked",
      "checked",
    ]);
  });

  test("gives the same answer when the same patterns are read again", () => {
    const speech = ["Menu, button, not expanded"];
    const read = () =>
      spokenStates(speech, { name: "Menu", states: expandedStates });
    expect(read()).toEqual(["collapsed"]);
    expect(read()).toEqual(["collapsed"]);
  });
});

describe("spoken expanded states", () => {
  test("reads NVDA and VoiceOver collapsed and expanded phrasings", () => {
    expect(spokenExpandedState(["Menu, button, collapsed"], "Menu")).toEqual([
      "collapsed",
    ]);
    expect(spokenExpandedState(["Menu, not expanded"], "Menu")).toEqual([
      "collapsed",
    ]);
    expect(spokenExpandedState(["Menu, expanded, button"], "Menu")).toEqual([
      "expanded",
    ]);
  });

  test("refuses speech that also names another control", () => {
    expect(
      spokenExpandedState(["Menu, button", "Close, expanded"], "Menu", [
        "Close",
      ]),
    ).toEqual([]);
  });

  test("preserves conflicting states so the caller rejects them", () => {
    expect(spokenExpandedState(["collapsed", "expanded"], "Menu")).toEqual([
      "collapsed",
      "expanded",
    ]);
  });
});

describe("unavailable status", () => {
  test("matches each word readers use for a disabled control", () => {
    for (const speech of [
      "save draft button unavailable",
      "save draft dimmed button",
      "disabled save draft button",
    ])
      expect(speech).toMatch(unavailable);
  });

  test("matches whole words only", () => {
    expect("available options button").not.toMatch(unavailable);
    expect("undimmed disabledness").not.toMatch(unavailable);
  });
});

describe("spoken edit role", () => {
  test("matches each phrase readers use for a text field", () => {
    for (const speech of [
      "appointment date edit",
      "appointment date edit text",
      "appointment date text field",
      "notes text entry area",
    ])
      expect(speech).toMatch(spokenEditRole);
  });

  test("matches whole words only", () => {
    expect("edited text fields").not.toMatch(spokenEditRole);
  });

  test("finds the role in the joined phrases of a capture", () => {
    expect(speaksEditRole(["Notes,", "multi line edit"])).toBe(true);
    expect(speaksEditRole(["Notes", "text", "field"])).toBe(true);
    expect(speaksEditRole(["Notes, edited"])).toBe(false);
    expect(speaksEditRole([])).toBe(false);
  });
});

describe("speech captures", () => {
  test("gives the normalized words of a list of text", () => {
    expect(wordsFrom(["Save draft,", "button"])).toBe("save draft button");
  });

  test("refuses a capture that is empty, not a list or holds more than text", () => {
    expect(() => wordsFrom([])).toThrow("Speech: [] must not be empty");
    expect(() => wordsFrom([", "])).toThrow('Speech: [", "] must not be empty');
    expect(() => wordsFrom("Save draft")).toThrow(
      'Speech: "Save draft" must be a list',
    );
    expect(() => wordsFrom(["Save", 1])).toThrow(
      'Speech: ["Save",1] must hold only text',
    );
  });
});

describe("combobox speech", () => {
  const country = { label: "Country" };

  test("accepts the label, the combobox role and the expected states", () => {
    expectComboboxSpeech(["Country, combo box, collapsed"], {
      ...country,
      expanded: false,
    });
    expectComboboxSpeech(["Country combobox expanded", "France"], {
      ...country,
      value: "France",
      expanded: true,
    });
    expectComboboxSpeech(["Country, combo box, unavailable"], {
      ...country,
      disabled: true,
    });
    expectComboboxSpeech(["Country, combo box, Choose where you live"], {
      ...country,
      description: "Choose where you live",
    });
  });

  test("refuses speech without the label, the role or the value", () => {
    expect(() => expectComboboxSpeech(["Region, combo box"], country)).toThrow(
      "must name the label",
    );
    expect(() => expectComboboxSpeech(["Country, list box"], country)).toThrow(
      "must speak the combo box role",
    );
    expect(() =>
      expectComboboxSpeech(["Country, combo box"], {
        ...country,
        value: "France",
      }),
    ).toThrow("must speak the value");
  });

  test("refuses speech that contradicts the expected states", () => {
    expect(() =>
      expectComboboxSpeech(["Country, combo box, expanded"], {
        ...country,
        expanded: false,
      }),
    ).toThrow("must speak the collapsed state");
    expect(() =>
      expectComboboxSpeech(["Country, combo box, collapsed, expanded"], {
        ...country,
        expanded: false,
      }),
    ).toThrow("must not speak the expanded state");
    expect(() =>
      expectComboboxSpeech(["Country, combo box, expanded, collapsed"], {
        ...country,
        expanded: true,
      }),
    ).toThrow("must not speak the collapsed state");
    expect(() =>
      expectComboboxSpeech(["Country, combo box, unavailable"], country),
    ).toThrow("must not speak an unavailable state");
    expect(() =>
      expectComboboxSpeech(["Country, combo box"], {
        ...country,
        disabled: true,
      }),
    ).toThrow("must speak an unavailable state");
  });
});

describe("speechThroughLink", () => {
  test("returns the phrases through the step that reads the link, past a longer label that contains it", () => {
    expect(
      speechThroughLink(
        [["list 2 items"], ["Winter storm guide, link"], ["Storm guide, link"]],
        "Storm guide",
        pageLabels,
      ),
    ).toEqual({
      reached: true,
      phrases: [
        "list 2 items",
        "Winter storm guide, link",
        "Storm guide, link",
      ],
    });
  });

  test("returns reached false when the steps read only the page's other labels", () => {
    expect(
      speechThroughLink(
        [["list 2 items", "Winter storm guide, link"], ["Shelter map, link"]],
        "Storm guide",
        pageLabels,
      ),
    ).toMatchObject({ reached: false });
  });
});

describe("speechThroughText", () => {
  test("returns the phrases through the first step that reads the text, plus that step", () => {
    const steps = [
      ["Probe heading, heading level 2"],
      ["Probe text,", "link"],
      ["Probe text again"],
    ];
    expect(speechThroughText(steps, "Probe text")).toEqual({
      reached: true,
      phrases: ["Probe heading, heading level 2", "Probe text,", "link"],
      step: ["Probe text,", "link"],
    });
  });

  test("returns every phrase, with reached false and an empty step, when no step reads the text", () => {
    expect(
      speechThroughText([["Probe heading"], ["Other text"]], "Probe text"),
    ).toEqual({
      reached: false,
      phrases: ["Probe heading", "Other text"],
      step: [],
    });
  });

  test("matches whole words only", () => {
    expect(
      speechThroughText([["Probe texts"], ["Probe text"]], "probe text"),
    ).toEqual({
      reached: true,
      phrases: ["Probe texts", "Probe text"],
      step: ["Probe text"],
    });
  });

  test("skips a removed phrase that contains the text and stops at a later step that reads it", () => {
    const steps = [["Before probe text"], ["Probe text"]];
    expect(speechThroughText(steps, "probe text").step).toEqual([
      "Before probe text",
    ]);
    expect(
      speechThroughText(steps, "probe text", {
        removed: ["before probe text"],
      }),
    ).toEqual({
      reached: true,
      phrases: ["Before probe text", "Probe text"],
      step: ["Probe text"],
    });
  });
});

describe("awaitsGroupInteraction", () => {
  test("accepts a group of the given roles and rejects a navigation outside them", () => {
    expect(awaitsGroupInteraction([["Key facts, region"]], regionPage)).toBe(
      true,
    );
    expect(awaitsGroupInteraction([["list 2 items"]], regionPage)).toBe(true);
    expect(
      awaitsGroupInteraction([["Side navigation, navigation"]], regionPage),
    ).toBe(false);
  });

  test("rejects a step that reads one of the page's links", () => {
    expect(
      awaitsGroupInteraction(
        [["list 2 items", "Storm guide, link"]],
        regionPage,
      ),
    ).toBe(false);
  });

  test("takes a role as a pattern", () => {
    const footerPage = {
      ...regionPage,
      roles: ["content ?info(?:rmation)?", "list"],
    };
    expect(awaitsGroupInteraction([["content information"]], footerPage)).toBe(
      true,
    );
    expect(
      awaitsGroupInteraction([["content info landmark"]], footerPage),
    ).toBe(true);
    expect(awaitsGroupInteraction([["Key facts, region"]], footerPage)).toBe(
      false,
    );
  });

  test("takes no role word from a removed phrase", () => {
    expect(
      awaitsGroupInteraction(
        [["Region overview, heading level 2"]],
        regionPage,
      ),
    ).toBe(false);
    expect(
      awaitsGroupInteraction([["Region overview, heading level 2"]], {
        ...regionPage,
        removed: [],
      }),
    ).toBe(true);
  });
});

describe("spokenLevelsOfHeading", () => {
  // The page's headings, longest first.
  const headings = ["storm guide overview", "storm guide", "shelters"];

  test("gives the level NVDA speaks before the name and VoiceOver after it, in either form", () => {
    expect(
      spokenLevelsOfHeading(
        ["heading level 2, Storm guide"],
        "Storm guide",
        headings,
      ),
    ).toEqual([2]);
    expect(
      spokenLevelsOfHeading(
        ["Storm guide, heading level 2"],
        "Storm guide",
        headings,
      ),
    ).toEqual([2]);
    expect(
      spokenLevelsOfHeading(
        ["Storm guide", "heading 2"],
        "Storm guide",
        headings,
      ),
    ).toEqual([2]);
  });

  test("gives every level spoken, so a step that reads two headings is rejected", () => {
    expect(
      spokenLevelsOfHeading(
        ["heading level 2 Storm guide heading level 3 Shelters"],
        "Storm guide",
        ["storm guide"],
      ),
    ).toEqual([2, 3]);
  });

  test("gives nothing when the speech does not name the heading or names another", () => {
    expect(
      spokenLevelsOfHeading(["heading level 2"], "Storm guide", headings),
    ).toEqual([]);
    expect(
      spokenLevelsOfHeading(
        ["Storm guide overview, heading level 2"],
        "Storm guide",
        headings,
      ),
    ).toEqual([]);
    expect(
      spokenLevelsOfHeading(
        ["Shelters, heading level 1", "Storm guide"],
        "Storm guide",
        headings,
      ),
    ).toEqual([]);
  });

  test("takes no level from the heading's own words", () => {
    expect(
      spokenLevelsOfHeading(
        ["Heading 2 of the guide"],
        "Heading 2 of the guide",
      ),
    ).toEqual([]);
    expect(
      spokenLevelsOfHeading(
        ["Heading 2 of the guide, heading level 3"],
        "Heading 2 of the guide",
      ),
    ).toEqual([3]);
  });
});

describe("spokenRoleOfLink", () => {
  test("gives every role listed that the speech speaks, the link role alone by default", () => {
    const spoken = ["Storm guide, link, button"];
    expect(spokenRoleOfLink(spoken, "Storm guide", pageLabels)).toEqual([
      "link",
    ]);
    expect(
      spokenRoleOfLink(spoken, "Storm guide", pageLabels, [
        ["link", /\blink\b/],
        ["button", /\bbutton\b/],
      ]),
    ).toEqual(["link", "button"]);
  });

  test("gives the link role, or nothing when the speech also names another of the page's labels", () => {
    expect(
      spokenRoleOfLink(["Storm guide, link"], "Storm guide", pageLabels),
    ).toEqual(["link"]);
    expect(
      spokenRoleOfLink(
        ["link Storm guide and link Shelter map"],
        "Storm guide",
        pageLabels,
      ),
    ).toEqual([]);
  });
});
