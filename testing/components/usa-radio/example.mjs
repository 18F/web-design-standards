/** The shipped example's legend and choice labels. */
export const legend = "Select one historical figure";
export const labels = [
  "Sojourner Truth",
  "Frederick Douglass",
  "Booker T. Washington",
  "George Washington Carver",
];
/** The description inside the second tile label. */
export const description =
  "This is optional text that can be used to describe the label in more detail.";
/** The tile examples show the description inside the second option's label. */
export const tileLabels = [
  "Sojourner Truth",
  `Frederick Douglass ${description}`,
  "Booker T. Washington",
  "George Washington Carver",
];

/** The tile examples render the same choices with a "-2" id suffix. */
export const radioIds = (variant) => {
  const suffix = variant.endsWith("tile") ? "-2" : "";
  return ["truth", "douglass", "washington", "carver"].map(
    (name) => `historical-${name}${suffix}`,
  );
};

export const isChecked = (page, id) => page.locator(`#${id}`).isChecked();
export const checkedCount = (page) =>
  page.locator('input[type="radio"]:checked').count();

export const labelAt = (page, index) =>
  page.locator(".usa-radio__label").nth(index);
export const inputAt = (page, index) =>
  page.locator('input[type="radio"]').nth(index);
/** The fourth upstream option is natively disabled. */
export const enabledIndices = [0, 1, 2];
