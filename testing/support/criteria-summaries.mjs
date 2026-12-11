// One plain-language sentence per requirement for the requirements report,
// written for readers who are not accessibility specialists. Keyed by the
// criterion_id column of each component's requirements.csv; the traceability
// unit test requires an entry for every row.
export const criteriaSummaries = {
  "1.1.1":
    "Images and icons have a text alternative, so people who can't see them get the same information.",
  "1.2.1":
    "Audio-only and video-only recordings have a text or audio alternative.",
  "1.2.2": "Prerecorded videos have captions.",
  "1.2.3":
    "Prerecorded videos have an audio description or a full text alternative.",
  "1.2.4": "Live videos have captions.",
  "1.2.5":
    "Prerecorded videos have an audio description of important visual details.",
  "1.3.1":
    "Structure shown visually, such as labels and groups, is also built into the code, so screen readers can convey it.",
  "1.3.2": "Screen readers read the content in an order that makes sense.",
  "1.3.3":
    'Instructions don\'t rely only on shape, size, position or sound, such as "select the round button on the right".',
  "1.3.4":
    "Content works in both portrait and landscape; it isn't locked to one orientation.",
  "1.3.5":
    "Fields that ask for personal information, such as name or email, are marked so browsers can fill them in automatically.",
  "1.4.1": "Color is never the only way information is shown.",
  "1.4.2": "Audio that plays automatically can be paused or muted.",
  "1.4.3":
    "Text has enough contrast against its background to be readable (at least 4.5 to 1 for normal text).",
  "1.4.4": "Text can be enlarged to 200% without losing content or features.",
  "1.4.5": "Text is real text, not a picture of text.",
  "1.4.10":
    "Content fits a narrow screen, 320 pixels wide like a phone or a desktop at 400% zoom, without scrolling horizontally.",
  "1.4.11":
    "Controls, their borders and focus outlines have enough contrast to be seen (at least 3 to 1).",
  "1.4.12":
    "Nothing breaks or gets cut off when people increase letter, word or line spacing.",
  "1.4.13":
    "Pop-ups that appear on hover or focus can be dismissed, can be hovered over, and stay until closed.",
  "2.1.1": "Everything can be done with a keyboard alone, without a mouse.",
  "2.1.2":
    "Keyboard users can always move away from a control; they never get stuck.",
  "2.1.4":
    "Single-key shortcuts can be turned off or changed, so they aren't triggered by accident.",
  "2.2.1": "Time limits can be turned off, adjusted or extended.",
  "2.2.2":
    "Moving, blinking or automatically updating content can be paused, stopped or hidden.",
  "2.3.1":
    "Nothing flashes more than three times a second, which can trigger seizures.",
  "2.4.1":
    'Pages offer a way to skip repeated content, such as a "skip to main content" link.',
  "2.4.2": "Every page has a title that describes it.",
  "2.4.3": "Pressing Tab moves through the page in a logical order.",
  "2.4.4":
    "The purpose of each link is clear from its text or its surroundings.",
  "2.4.5":
    "There is more than one way to find a page in a site, such as search and a site map.",
  "2.4.6": "Headings and labels describe their topic or purpose.",
  "2.4.7": "Keyboard users can see which control has focus.",
  "2.4.11":
    "The focused control isn't completely hidden by other content, such as a sticky header.",
  "2.5.1":
    "Anything done with a multi-finger or swipe gesture can also be done with a single tap.",
  "2.5.2":
    "Actions happen when the finger or mouse button is released, so people can slide off to cancel a mistake.",
  "2.5.3":
    "The name that screen reader and voice control users hear includes the visible label text.",
  "2.5.4":
    "Features triggered by shaking or tilting a device also have a regular control and can be turned off.",
  "2.5.7":
    "Anything done by dragging can also be done with simple taps or clicks.",
  "2.5.8":
    "Click and tap targets are at least 24 by 24 pixels, or spaced far enough apart.",
  "3.1.1":
    "Each page declares its language so screen readers pronounce it correctly.",
  "3.1.2":
    "Passages in another language are marked so screen readers switch pronunciation.",
  "3.2.1":
    "Moving to a control doesn't cause a surprise, such as opening a new page.",
  "3.2.2":
    "Changing a setting doesn't cause a surprise change unless people are warned first.",
  "3.2.3":
    "Navigation repeated across pages appears in the same order each time.",
  "3.2.4":
    "Things that do the same job are labeled the same way across a site.",
  "3.2.6":
    "Help options, such as contact details or chat, appear in the same place across pages.",
  "3.3.1": "When an entry error is found, the problem is described in text.",
  "3.3.2": "Form fields have labels or instructions.",
  "3.3.3":
    "When an error is found and a fix is known, people are told how to fix it.",
  "3.3.4":
    "For legal, financial or data submissions, people can review, correct or undo before it's final.",
  "3.3.7":
    "People aren't asked to enter the same information twice in one process.",
  "3.3.8":
    "Signing in doesn't require memorizing or solving a puzzle unless an alternative is offered.",
  "4.1.1":
    "The HTML is well formed: tags are properly nested and closed, and IDs are unique.",
  "4.1.2":
    'Assistive technology can tell what each control is, what it\'s called and its current state, such as "checked".',
  "4.1.3":
    'Status updates, such as "Saved" or "3 results", are announced by screen readers without moving focus.',
  "APG-RADIO":
    "Arrow keys wrap from the last option back to the first, as the W3C's recommended radio group pattern describes.",
  "HTML-VALID":
    "The component's raw templates and served pages are well-formed HTML: tags nested and closed, no duplicate attributes or IDs. A project requirement beyond WCAG, whose 4.1.1 the standard records as satisfied for HTML.",
};
