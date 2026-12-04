import { expect } from "vitest";

// Opens a DevTools protocol session, finds the accessibility node for the
// first element matching `selector` and returns `read(cdp, node)`.
async function readAXNode(page, selector, read) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { result } = await cdp.send("Runtime.evaluate", {
      expression: `document.querySelector(${JSON.stringify(selector)})`,
    });
    expect(result.objectId, `${selector} must exist`).toBeDefined();
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", {
      objectId: result.objectId,
      fetchRelatives: false,
    });
    return await read(cdp, nodes[0]);
  } finally {
    await cdp.detach();
  }
}

// Returns the accessibility-tree properties Chromium hands to screen readers
// for the first element matching `selector`, read through the DevTools
// protocol: `ignored`, `role` and each property by name (`invalid`, `live`,
// `valuemax`); `valuetext` holds the numeric value, never `aria-valuetext`.
// Chromium only, since other browsers have no protocol.
export async function axProperties(page, selector) {
  return readAXNode(page, selector, (cdp, node) => ({
    ignored: node.ignored,
    role: node.role?.value,
    ...Object.fromEntries(
      (node.properties ?? []).map(({ name, value }) => [name, value.value]),
    ),
  }));
}

// Returns the children Chromium gives `node` itself, in tree order. Chromium
// also lists the descendants of an ignored child, and every node of a
// generated subtree, among a node's children, so only its own children count;
// each one's own walk reaches the rest once. Chromium leaves some elements,
// such as the tag's `span` or a `role="none"` element, out of its tree. Such an
// element still has a node when it is the matched `root`, but Chromium gives
// its children to its parent, so the root also keeps those.
async function childrenOf(cdp, node, root) {
  const { nodes } = await cdp.send("Accessibility.getChildAXNodes", {
    id: node.nodeId,
  });
  return nodes.filter(
    ({ parentId }) =>
      parentId === node.nodeId || (node === root && parentId === root.parentId),
  );
}

// Returns the text Chromium exposes inside the first element matching
// `selector`: the names of its non-ignored StaticText descendants in tree
// order, whitespace collapsed. A generic live region has no name in Chromium,
// so its text is only there. An ignored node that is not text, such as a plain
// wrapper `div` or the node that holds generated `::before` text, is replaced
// by its children, as Chromium hands them to screen readers in its place;
// ignored text, such as text under `aria-hidden`, contributes nothing.
export async function axText(page, selector) {
  return readAXNode(page, selector, async (cdp, root) => {
    await cdp.send("Accessibility.enable");
    const textOf = async (node) => {
      if (node.role?.value === "StaticText")
        return node.ignored ? "" : (node.name?.value ?? "");
      const texts = [];
      for (const child of await childrenOf(cdp, node, root))
        texts.push(await textOf(child));
      return texts.join("");
    };
    return (await textOf(root)).replace(/\s+/g, " ").trim();
  });
}

/** The Chromium roles of an image: `img`, a role of img, an SVG or a symbol. */
const imageRoles = new Set(["image", "graphics-document", "graphics-symbol"]);

/**
 * Returns the names of the images Chromium exposes inside the first element
 * matching `selector`, in tree order, an image with no name as "". Generated
 * content drawn with `content: url(...)` is an image, named by the alternative
 * text after its slash; a CSS background or mask is not in the tree. As in
 * `axText`, an ignored node is replaced by its children, and an ignored image
 * contributes nothing.
 */
export async function axImages(page, selector) {
  return readAXNode(page, selector, async (cdp, root) => {
    await cdp.send("Accessibility.enable");
    const imagesIn = async (node) => {
      if (imageRoles.has(node.role?.value))
        return node.ignored ? [] : [node.name?.value ?? ""];
      const images = [];
      for (const child of await childrenOf(cdp, node, root))
        images.push(...(await imagesIn(child)));
      return images;
    };
    return imagesIn(root);
  });
}

// The name and level of each heading in an ARIA snapshot, in order, from its
// `- heading "Name" [level=N]` lines at any depth, with or without children.
export const snapshotHeadings = (snapshot) =>
  snapshot
    .split("\n")
    .map((line) => line.match(/^\s*- heading "([^"]*)" \[level=(\d)\]:?$/))
    .filter(Boolean)
    .map(([, name, level]) => ({ name, level: Number(level) }));

// The role, name and flags Playwright reads from the browser's accessibility
// tree, from the first line of the element's ARIA snapshot. Unlike the
// DevTools protocol readers above, which are Chromium only, it works in every
// browser. Playwright wraps that line in YAML single quotes when the name
// holds a colon, so the quotes come off first.
export async function accessibleNode(locator) {
  const [snapshotLine] = (await locator.ariaSnapshot()).split("\n");
  const line = snapshotLine.replace(
    /^- '(.*)'(:?)$/,
    (_, quoted, colon) => `- ${quoted.replaceAll("''", "'")}${colon}`,
  );
  const match = line.match(/^- ([a-z]+)(?: "((?:[^"\\]|\\.)*)")?(.*?):?$/);
  expect(match, `Unexpected ARIA snapshot line: ${line}`).not.toBeNull();
  return {
    role: match[1],
    name: (match[2] ?? "").replace(/\\(.)/g, "$1"),
    flags: match[3],
  };
}
