// Runs `check` for one row of a table, such as one zoom factor, and names the
// row in any failure: the error's message gains a `${label}: ` prefix and the
// error is rethrown, so its stack and cause stay intact.
export async function forRow(label, check) {
  try {
    await check();
  } catch (error) {
    error.message = `${label}: ${error.message}`;
    throw error;
  }
}

// Sets the viewport of `page` to each of `sizes` in turn and runs `check`
// there, given the size, as one row per viewport: a failure names the width,
// "320px: ...", as forRow does.
export async function atEachViewport(page, sizes, check) {
  for (const viewport of sizes) {
    await page.setViewportSize(viewport);
    await forRow(`${viewport.width}px`, () => check(viewport));
  }
}
