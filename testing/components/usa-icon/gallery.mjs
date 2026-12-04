import { galleryIcons } from "#components/usa-icon/fixture.mjs";

/** The gallery's filter field. */
export const filterField = (page) => page.locator("#icon-filter");

/** The gallery's tiles, each a region named "<name> icon.". */
export const galleryTiles = (page) =>
  page.locator("#icon-example .icon-example");

/** Each tile's copy button, which holds its icon and the icon's name. */
export const copyButtons = (page) => galleryTiles(page).locator("button");

/** Each tile's message holder, the live region its copy button writes to. */
export const messageHolders = (page) =>
  galleryTiles(page).locator(".message-holder");

/**
 * The text in every message holder that shows any, each as "<tile name>
 * <text>", so a message written into the wrong tile names that tile.
 */
export const copiedMessages = (page) =>
  messageHolders(page).evaluateAll((holders) =>
    holders.flatMap((holder) => {
      const text = holder.textContent.replace(/\s+/g, " ").trim();
      return text
        ? [`${holder.parentElement.getAttribute("aria-label")} ${text}`]
        : [];
    }),
  );

/** The names of the icons whose tiles the gallery shows, in order. */
export const shownIconNames = (page) =>
  galleryTiles(page).evaluateAll((tiles) =>
    tiles
      .filter((tile) => tile.getClientRects().length > 0)
      .map((tile) => tile.querySelector("button span").textContent.trim()),
  );

/**
 * The names of the story's icons whose name or `meta` words contain `query`,
 * in order: the icons the filter is meant to show for it.
 */
export async function iconsMatching(query) {
  const words = query.toLowerCase();
  return (await galleryIcons())
    .filter(({ name, meta }) => `${name} ${meta}`.toLowerCase().includes(words))
    .map(({ name }) => name);
}
