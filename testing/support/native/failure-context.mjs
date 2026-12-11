// Failure messages for native reader assertions. An assertion on a capture
// alone prints only the words heard, so a Tab that lands on the wrong control
// reads as "expected -1 to be greater than -1". `expectAfter` says which
// command ran, what the test expected, what the reader said and where DOM
// focus ended up. It reads the page only when the assertion fails.

// Runs in the page: the focused element as `tag#id "text"`, or the page
// body, and whether the page itself has focus.
const focusedElement = () => {
  const active = document.activeElement;
  const clean = (value) => (value ?? "").replace(/\s+/g, " ").trim();
  let where = "the page body";
  if (active && active !== document.body) {
    // An icon button's name is often its image's alt text.
    const text = (
      clean(active.getAttribute("aria-label")) ||
      clean(active.value) ||
      clean(active.textContent) ||
      clean(active.querySelector("img[alt]")?.getAttribute("alt"))
    ).slice(0, 80);
    const element = `${active.tagName.toLowerCase()}${active.id ? `#${active.id}` : ""}`;
    where = text ? `${element} "${text}"` : element;
  }
  return document.hasFocus() ? where : `${where} (the page is not focused)`;
};

export async function focusSummary(reader) {
  try {
    return await reader.evaluate(focusedElement);
  } catch (error) {
    return `unavailable (${error.message})`;
  }
}

// Runs `assertion` and, if it fails, puts the context in front of its
// message:
//
//   After Tab, expected VoiceOver to name "Open default modal" as a button.
//   Heard: ["After modals button"]
//   Focus: button#after-modal "After modals"
//
// `speech` is the capture the assertion is about; `expected` finishes the
// sentence "After <command>, expected ...".
export async function expectAfter(reader, speech, expected, assertion) {
  try {
    await assertion();
  } catch (error) {
    const settled = reader.settledBefore?.(speech);
    const cursor = reader.cursorAfter?.(speech);
    const context = [
      `After ${reader.commandOf?.(speech) ?? "the command"}, expected ${expected}.`,
      `Heard: ${JSON.stringify(speech)}`,
      `Focus: ${await focusSummary(reader)}`,
      settled?.length &&
        `Discarded before the command: ${JSON.stringify(settled)}`,
      cursor !== undefined && `VoiceOver cursor: ${JSON.stringify(cursor)}`,
    ].filter(Boolean);
    error.message = `${context.join("\n")}\n${error.message}`;
    throw error;
  }
}
