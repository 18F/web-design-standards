import { expect } from "vitest";

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const navigationNames = [
  "Navigate back one year",
  "Navigate back one month",
  "Navigate forward one month",
  "Navigate forward one year",
];
const dateName =
  /^\d{1,2} [A-Z][a-z]+ \d{4} (?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day$/;

/**
 * The open `calendar` Locator names its navigation buttons and its grid,
 * exposes seven full weekday column headers and gives every date cell one
 * non-submitting button named with its full date.
 */
export async function expectGridExposed(calendar, month, year) {
  for (const name of [
    ...navigationNames,
    `${month}. Select month`,
    `${year}. Select year`,
  ])
    expect(
      await calendar.getByRole("button", { name, exact: true }).count(),
      `"${name}" button count`,
    ).toBe(1);
  const grid = calendar.getByRole("grid", {
    name: `${month} ${year}`,
    exact: true,
  });
  expect(await grid.count(), "Named grid count").toBe(1);
  const headers = await grid
    .getByRole("columnheader")
    .evaluateAll((cells) =>
      cells.map((cell) => [cell.getAttribute("aria-label"), cell.scope]),
    );
  expect(headers, "Column headers").toEqual(
    weekdays.map((day) => [day, "col"]),
  );
  const rows = grid.getByRole("row");
  expect(await rows.count(), "Grid row count").toBeGreaterThanOrEqual(5);
  const cells = await grid.getByRole("gridcell").evaluateAll((elements) =>
    elements.map((cell) => {
      const buttons = cell.querySelectorAll("button");
      return {
        buttons: buttons.length,
        type: buttons[0]?.type,
        name: buttons[0]?.getAttribute("aria-label"),
        text: buttons[0]?.textContent.trim(),
      };
    }),
  );
  expect(cells.length % 7, "Grid cells past the last whole week").toBe(0);
  for (const [index, cell] of cells.entries()) {
    expect(cell.buttons, `Cell ${index + 1} button count`).toBe(1);
    expect(cell.type, `Cell ${index + 1} button type`).toBe("button");
    expect(cell.name, `Cell ${index + 1} button name`).toMatch(dateName);
    expect(
      cell.name.startsWith(`${cell.text} `),
      `Cell ${index + 1} name must start with its visible day number`,
    ).toBe(true);
  }
  expect(
    await grid.getByRole("button", { name: `${month} ${year}` }).count(),
    `${month} ${year} date count`,
  ).toBeGreaterThanOrEqual(28);
}
