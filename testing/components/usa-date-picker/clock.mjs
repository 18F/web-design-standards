/**
 * The default calendar opens on today. A fixed UTC clock keeps every expected
 * date stable across machines and days.
 */
const calendarTime = new Date("2026-06-15T12:00:00Z");
export const contextOptions = { timezoneId: "UTC" };
export const preparePage = (page) => page.clock.setFixedTime(calendarTime);
