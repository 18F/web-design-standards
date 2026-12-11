// `text` with every run of whitespace collapsed to one space and both ends
// trimmed.
export const normalizeSpace = (text) => text.replace(/\s+/g, " ").trim();

// The text content of the element at `locator` with both ends trimmed. Inner
// whitespace is kept, unlike normalizeSpace, so it equals what a fixture
// recorder that stores textContent.trim() wrote down.
export const trimmedText = (locator) =>
  locator.evaluate((element) => element.textContent.trim());

// The focused element's trimmed text content, or null when no element has
// focus.
export const focusedText = (page) =>
  page.evaluate(() => document.activeElement?.textContent.trim() ?? null);
