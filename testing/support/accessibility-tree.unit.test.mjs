// Proves the text and image readers walk the child lists Chromium returns:
// text and images under an ignored node count, hidden text does not, and a
// node Chromium lists both under its parent and under an ancestor counts once.
import { describe, expect, test } from "vitest";
import { axImages, axText, snapshotHeadings } from "./accessibility-tree.mjs";

// A page whose DevTools session serves `tree`, nodes by id, from the node
// `root`. Each node names its parent and lists, in order, the ids Chromium's
// Accessibility.getChildAXNodes returned for it, if any. The trees below come
// from Chromium, shortened.
function fakePage(tree, root) {
  const axNode = (id) => {
    const { parent, role, name = "", ignored = false } = tree[id];
    return {
      nodeId: id,
      parentId: parent,
      ignored,
      role: { value: role },
      name: { value: name },
    };
  };
  const cdp = {
    send: async (method, params) => {
      if (method === "Runtime.evaluate")
        return { result: { objectId: "matched" } };
      if (method === "Accessibility.getPartialAXTree")
        return { nodes: [axNode(root)] };
      if (method === "Accessibility.getChildAXNodes")
        return { nodes: (tree[params.id].list ?? []).map(axNode) };
      return {};
    },
    detach: async () => {},
  };
  return { context: () => ({ newCDPSession: async () => cdp }) };
}

// The emergency site alert: the region's plain wrapper `div` is ignored, and
// Chromium also lists the wrapper's child under the region.
const siteAlert = {
  14: { role: "region", name: "Site alert,,", list: ["15", "16"] },
  15: { role: "none", ignored: true, parent: "14", list: ["16"] },
  16: { role: "generic", parent: "15", list: ["17", "18"] },
  17: { role: "heading", parent: "16", list: ["27"] },
  27: { role: "StaticText", name: "Emergency alert message", parent: "17" },
  18: { role: "paragraph", parent: "16", list: ["28", "19", "30"] },
  28: { role: "StaticText", name: "Additional context with ", parent: "18" },
  19: { role: "link", name: "a link", parent: "18", list: ["29"] },
  29: { role: "StaticText", name: "a link", parent: "19" },
  30: { role: "StaticText", name: ".", parent: "18" },
};

// A default process list step: its `::before` number is an ignored node
// holding a generic and its text, and Chromium lists every node of that
// generated subtree under the step and under each node in it.
const processStep = {
  19: { role: "listitem", list: ["37", "-4", "-5", "-6", "20"] },
  37: { role: "none", ignored: true, parent: "19", list: ["-4", "-5", "-6"] },
  "-4": { role: "generic", parent: "37", list: ["-5", "-6"] },
  "-5": { role: "StaticText", name: "1", parent: "-4", list: ["-6"] },
  "-6": { role: "InlineTextBox", name: "1", parent: "-5" },
  20: { role: "heading", parent: "19", list: ["38"] },
  38: { role: "StaticText", name: "Start a process", parent: "20" },
};

// A button named by hidden text with `aria-labelledby`: Chromium keeps the
// hidden text as ignored nodes, which give screen readers no text.
const hiddenLabel = {
  35: { role: "generic", list: ["36", "37", "7", "38", "8", "9"] },
  36: { role: "button", name: "Label bold", parent: "35", list: ["6"] },
  6: { role: "StaticText", name: "Send", parent: "36" },
  37: { role: "none", ignored: true, parent: "35", list: ["7", "38", "8"] },
  7: { role: "none", ignored: true, parent: "37" },
  38: { role: "none", ignored: true, parent: "37", list: ["8"] },
  8: { role: "none", ignored: true, parent: "38" },
  9: { role: "StaticText", name: " shown", parent: "35" },
};

// The emergency site alert with its icon drawn as an image named "Warning".
const imageIcon = {
  81: { role: "region", name: "Site alert,,", list: ["82", "83"] },
  82: { role: "none", ignored: true, parent: "81", list: ["83"] },
  83: { role: "generic", parent: "82", list: ["94", "84"] },
  94: { role: "image", name: "Warning", parent: "83" },
  84: { role: "heading", parent: "83", list: ["95"] },
  95: { role: "StaticText", name: "Emergency alert message", parent: "84" },
};

// The emergency site alert with its icon drawn as generated text and an
// image in a `display: flex` box: the ignored `::before` node holds a generic,
// and Chromium lists every node of that subtree under the alert body too.
const flexIcon = {
  16: { role: "region", name: "Site alert,,", list: ["17", "18"] },
  17: { role: "none", ignored: true, parent: "16", list: ["18"] },
  18: { role: "generic", parent: "17", list: ["29", "-3", "-4", "-5", "-6"] },
  29: {
    role: "none",
    ignored: true,
    parent: "18",
    list: ["-3", "-4", "-5", "-6"],
  },
  "-3": { role: "generic", parent: "29", list: ["-4", "-5", "-6"] },
  "-4": { role: "StaticText", name: "Warning", parent: "-3", list: ["-5"] },
  "-5": { role: "InlineTextBox", name: "Warning", parent: "-4" },
  "-6": { role: "image", parent: "-3" },
};

// A default tag matched by `.usa-tag`: Chromium leaves the `span` out of its
// tree and gives its text to the parent.
const leftOutTag = {
  15: { role: "none", ignored: true, parent: "14", list: ["39"] },
  39: { role: "StaticText", name: "INFO", parent: "14" },
};

// A `role="presentation"` span holding text and an image: Chromium leaves the
// span out of its tree and gives its children to the parent.
const leftOutImage = {
  27: { role: "none", ignored: true, parent: "19", list: ["46", "30"] },
  46: { role: "StaticText", name: "inner", parent: "19" },
  30: { role: "image", name: "pic", parent: "19" },
};

describe("axText", () => {
  test("reads the text under an ignored wrapper once", async () => {
    await expect(
      axText(fakePage(siteAlert, "14"), ".usa-site-alert"),
    ).resolves.toBe("Emergency alert messageAdditional context with a link.");
  });

  test("reads generated text under an ignored node once, before the text after it", async () => {
    await expect(axText(fakePage(processStep, "19"), "li")).resolves.toBe(
      "1Start a process",
    );
  });

  test("leaves out hidden text that Chromium keeps as ignored nodes", async () => {
    await expect(axText(fakePage(hiddenLabel, "35"), "div")).resolves.toBe(
      "Send shown",
    );
  });

  test("reads the text inside an element Chromium leaves out of its tree", async () => {
    await expect(axText(fakePage(leftOutTag, "15"), ".usa-tag")).resolves.toBe(
      "INFO",
    );
  });
});

describe("snapshotHeadings", () => {
  test("reads each heading's name and level at any depth, with or without children", () => {
    const snapshot = [
      '- heading "Probe page" [level=1]',
      "- list:",
      "  - listitem:",
      '    - heading "Probe card" [level=2]:',
      '      - link "Probe link"',
      '    - paragraph: A heading "Not one" [level=4] in text',
      '- heading "Probe aside" [level=3]',
    ].join("\n");
    expect(snapshotHeadings(snapshot)).toEqual([
      { name: "Probe page", level: 1 },
      { name: "Probe card", level: 2 },
      { name: "Probe aside", level: 3 },
    ]);
  });

  test("finds no heading in a snapshot without one", () => {
    expect(snapshotHeadings('- link "Probe link"')).toEqual([]);
  });
});

describe("axImages", () => {
  test("names an image under an ignored wrapper", async () => {
    await expect(
      axImages(fakePage(imageIcon, "81"), ".usa-site-alert"),
    ).resolves.toEqual(["Warning"]);
  });

  test("counts a generated image once", async () => {
    await expect(
      axImages(fakePage(flexIcon, "16"), ".usa-site-alert"),
    ).resolves.toEqual([""]);
  });

  test("names an image inside an element Chromium leaves out of its tree", async () => {
    await expect(
      axImages(fakePage(leftOutImage, "27"), "span"),
    ).resolves.toEqual(["pic"]);
  });

  test("finds no image in text alone", async () => {
    await expect(
      axImages(fakePage(siteAlert, "14"), ".usa-site-alert"),
    ).resolves.toEqual([]);
  });
});
