import { expect } from "vitest";
import { tabTo } from "#support/focus.mjs";

/**
 * The shipped stories' inputs. `items` is the word USWDS JS uses in its
 * instructions and status: "file" for a single input, "files" with `multiple`.
 */
export const single = {
  id: "file-input-single",
  label: "Input accepts a single file",
  hint: "",
  items: "file",
};
export const errorField = {
  id: "file-input-error",
  label: "Input has an error",
  hint: "Select any valid file",
  error: "Display a helpful error message",
  items: "file",
};
export const multiple = {
  id: "file-input-multiple",
  label: "Input accepts multiple files",
  hint: "Select one or more files",
  items: "files",
};
export const specific = {
  id: "file-input-specific",
  label: "Input accepts only specific file types",
  hint: "Select PDF or TXT files",
  items: "files",
};
export const wildcard = {
  id: "file-input-wildcard",
  label: "Input accepts any kind of image",
  hint: "Select any type of image format",
  items: "files",
};

/**
 * packages/usa-file-input/src/index.js, updateStatusMessage: the status text
 * changes 1000 ms after a selection "to encourage screen reader readout".
 */
export const statusDelay = 1000;

/** The message preventInvalidFiles shows when a file fails `accept`. */
export const invalidTypeMessage = "Error: This is not a valid file type.";

/** Files for setInputFiles and drops. The image is a real 1 by 1 PNG. */
export const report = {
  name: "report.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
};
export const photo = {
  name: "photo.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  ),
};
export const notes = {
  name: "notes.txt",
  mimeType: "text/plain",
  buffer: Buffer.from("Meeting notes\n"),
};

/** The visible instructions and the input's initial name. */
export const instructions = (field) =>
  `Drag ${field.items} here or choose from folder`;

/** The status USWDS settles on once `files` are selected. */
export function settledStatus(field, files) {
  const names = files.map(({ name }) => name);
  if (names.length === 0) return `No ${field.items} selected.`;
  if (names.length === 1) return `You have selected the file: ${names[0]}`;
  return `You have selected ${names.length} files: ${names.join(", ")}`;
}

/** The preview heading USWDS shows once `files` are selected. */
export const selectedHeading = (files) =>
  files.length === 1
    ? "Selected file Change file"
    : `${files.length} files selected Change files`;

export const fieldLocator = (page, field) => page.locator(`#${field.id}`);

/**
 * What the component shows and exposes for `field`: the selected file names,
 * the screen-reader status and its politeness, the input's aria-label, the
 * preview heading, the preview names, the rejected-type message and whether
 * the drop target is in its invalid or drag state. Null marks a missing part.
 */
export const fileState = (page, field) =>
  fieldLocator(page, field).evaluate((element) => {
    const root = element.closest(".usa-file-input");
    const target = root.querySelector(".usa-file-input__target");
    const status = root.querySelector(":scope > .usa-sr-only");
    const text = (node) =>
      node?.textContent.replace(/\s+/g, " ").trim() ?? null;
    return {
      files: Array.from(element.files, (file) => file.name),
      status: text(status),
      live: status?.getAttribute("aria-live") ?? null,
      name: element.getAttribute("aria-label"),
      heading: text(target.querySelector(".usa-file-input__preview-heading")),
      previews: Array.from(
        target.querySelectorAll(".usa-file-input__preview"),
        text,
      ),
      error: text(
        target.querySelector(".usa-file-input__accepted-files-message"),
      ),
      invalid: target.classList.contains("has-invalid-file"),
      dragging: target.classList.contains("usa-file-input--drag"),
    };
  });

/**
 * Tabs from the sentinel until `field` has focus. Every earlier input must be
 * a tab stop.
 */
export const tabToInput = (page, field, limit = 2) =>
  tabTo(page, `#${field.id}`, { from: "#before-file-input", limit });

/**
 * Keeps Playwright intercepting file choosers for the page's whole life.
 * Playwright starts intercepting when the first filechooser listener is added
 * and does not wait for the browser to apply it, so a key that activates on
 * keydown, as Enter does in Chromium, could open the chooser first and no
 * event arrived. With this listener added before the page loads, a test's own
 * listener never switches interception on or off.
 */
export const preparePage = (page) => {
  page.on("filechooser", () => {});
};

/**
 * Presses `key` on the focused input and returns the file chooser it opens.
 * The press is trusted input; the chooser is the browser's own dialog.
 */
export async function openChooserWith(page, key) {
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.keyboard.press(key),
  ]);
  return chooser;
}

/**
 * Selects `files` as if chosen in the dialog. setInputFiles is untrusted: it
 * assigns the files whatever `accept` says, as a native drop does, and fires
 * input and change.
 */
export const chooseFiles = (page, field, files) =>
  fieldLocator(page, field).setInputFiles(files);

/**
 * Drags `files` over the drop target and drops them with a DataTransfer that
 * carries them, then assigns them. Synthetic drag events are untrusted, so the
 * browser does not assign dropped files itself: they drive the USWDS drag
 * handlers, and setInputFiles stands in for the browser's assignment.
 */
export async function dropFiles(page, field, files) {
  const input = fieldLocator(page, field);
  const dataTransfer = await page.evaluateHandle(
    (entries) => {
      const transfer = new window.DataTransfer();
      for (const { name, mimeType, bytes } of entries)
        transfer.items.add(
          new File([new Uint8Array(bytes)], name, { type: mimeType }),
        );
      return transfer;
    },
    files.map(({ name, mimeType, buffer }) => ({
      name,
      mimeType,
      bytes: [...buffer],
    })),
  );
  await input.dispatchEvent("dragenter", { dataTransfer });
  await input.dispatchEvent("dragover", { dataTransfer });
  expect(
    (await fileState(page, field)).dragging,
    "The drop target must show its drag state while files are over it",
  ).toBe(true);
  await input.dispatchEvent("drop", { dataTransfer });
  expect(
    (await fileState(page, field)).dragging,
    "The drop target must leave its drag state after the drop",
  ).toBe(false);
  await dataTransfer.dispose();
  await chooseFiles(page, field, files);
}

/**
 * Selects `files` and waits for the previews and the settled status on the
 * real clock.
 */
export async function selectFiles(page, field, files) {
  await chooseFiles(page, field, files);
  await expect
    .poll(async () => (await fileState(page, field)).status, {
      timeout: statusDelay + 2000,
    })
    .toBe(settledStatus(field, files));
  expect((await fileState(page, field)).previews).toHaveLength(files.length);
}
