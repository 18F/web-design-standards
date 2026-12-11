import { recordsOf } from "#support/activation.mjs";
import { expectTabThroughLinks, focusedIndex } from "#support/focus.mjs";

export const identifier = ".usa-identifier";
export const links = ".usa-identifier a";
export const logoLinks = ".usa-identifier__logo";
export const requiredLinks = ".usa-identifier__required-link";
export const usagovLink = ".usa-identifier__section--usagov a";
export const textLinks = ".usa-identifier a:not(.usa-identifier__logo)";

/**
 * The wording each language's stories share. The disclaimer's "An" is in an
 * aria-hidden span, so the accessibility tree reads only "official website
 * of the", and the template adds "and the" (English) or "y" (Spanish) before
 * a second agency. Playwright quotes "y" in a snapshot because YAML reads it
 * as a boolean.
 */
const languages = {
  en: {
    masthead: "Agency identifier",
    identity: "Agency description",
    requiredLinks: "Important links",
    usagov: "U.S. government information and services",
    disclaimer: "An official website of the",
    disclaimerRead: "official website of the",
    joiner: "and the",
    joinerRead: "and the",
    taxpayer: ". Produced and published at taxpayer expense.",
    required: [
      "About <Parent shortname>",
      "Accessibility statement",
      "FOIA requests",
      "No FEAR Act data",
      "Office of the Inspector General",
      "Performance reports",
      "Privacy policy",
    ],
    usagovText: "Looking for U.S. government information and services?",
    usagovLink: "Visit USA.gov",
  },
  es: {
    masthead: "Identificador de la agencia",
    identity: "Descripción de la agencia",
    requiredLinks: "Enlaces importantes",
    usagov: "Información y servicios del Gobierno de EE. UU.",
    disclaimer: "Un sitio web oficial de",
    disclaimerRead: "Un sitio web oficial de",
    joiner: "y",
    joinerRead: '"y"',
    taxpayer:
      ". Producido y publicado con dinero de los contribuyentes de impuestos.",
    required: [
      "Acerca de <Parent shortname>",
      "Declaración de accesibilidad",
      "Solicitud a través de FOIA",
      "Datos de la ley No FEAR",
      "Oficina del Inspector General",
      "Informes de desempeño",
      "Política de privacidad",
    ],
    usagovText: "¿Necesita información y servicios del Gobierno?",
    usagovLink: "Visite USAGov en Español",
  },
};

/**
 * What each story shows: its language, the commas the story appends to every
 * section name to keep the names apart, the agencies with a logo, the
 * agencies named in the disclaimer and whether the taxpayer sentence follows.
 */
const stories = {
  default: { language: "en", commas: 1, logos: 1, agencies: 1 },
  "default-spanish": { language: "es", commas: 1, logos: 1, agencies: 1 },
  "multiple-logos": { language: "en", commas: 3, logos: 2, agencies: 2 },
  "multiple-logos-spanish": {
    language: "es",
    commas: 3,
    logos: 2,
    agencies: 2,
  },
  "no-logos": { language: "en", commas: 2, logos: 0, agencies: 1 },
  "no-logos-spanish": { language: "es", commas: 2, logos: 0, agencies: 1 },
  "taxpayer-disclaimer": {
    language: "en",
    commas: 4,
    logos: 1,
    agencies: 1,
    taxpayer: true,
  },
  "taxpayer-disclaimer-spanish": {
    language: "es",
    commas: 4,
    logos: 1,
    agencies: 1,
    taxpayer: true,
  },
};

const agencies = ["<Parent agency>", "<Other agency>"];

/**
 * The named regions and navigation landmark of `variant`: the story's
 * wording followed by its commas.
 */
export function sectionNames(variant) {
  const { language, commas } = stories[variant];
  const words = languages[language];
  const suffix = ",".repeat(commas);
  return {
    masthead: `${words.masthead}${suffix}`,
    identity: `${words.identity}${suffix}`,
    requiredLinks: `${words.requiredLinks}${suffix}`,
    usagov: `${words.usagov}${suffix}`,
  };
}

/** The wording of `variant`'s language. */
export const wording = (variant) => languages[stories[variant].language];

/**
 * The links of `variant` in document order, each with its accessible name
 * and its kind: a logo, a disclaimer link, a required link or the USA.gov
 * link.
 */
export function linksOf(variant) {
  const { logos, agencies: named } = stories[variant];
  const words = wording(variant);
  return [
    ...agencies
      .slice(0, logos)
      .map((agency) => ({ label: `${agency} logo`, kind: "logo" })),
    ...agencies
      .slice(0, named)
      .map((agency) => ({ label: agency, kind: "disclaimer" })),
    ...words.required.map((label) => ({ label, kind: "required" })),
    { label: words.usagovLink, kind: "usagov" },
  ];
}

/** Every link label the stories show, each once. */
export const storyLinkLabels = [
  ...new Set(
    Object.keys(stories).flatMap((variant) =>
      linksOf(variant).map(({ label }) => label),
    ),
  ),
];

/**
 * The disclaimer as shown: the lead-in, each agency's link, the joining
 * words before a second agency and the taxpayer sentence.
 */
export function disclaimerText(variant) {
  const { agencies: named, taxpayer } = stories[variant];
  const words = wording(variant);
  const parts = [words.disclaimer, agencies[0]];
  if (named > 1) parts.push(words.joiner, agencies[1]);
  const text = parts.join(" ");
  return taxpayer ? `${text} ${words.taxpayer}` : text;
}

/**
 * The accessibility tree `variant` implies, without link URLs: the masthead
 * region with each logo link and the identity region inside it, the
 * required links as a list in the navigation landmark, then the USA.gov
 * region.
 */
export function expectedTree(variant) {
  const { agencies: named, taxpayer } = stories[variant];
  const words = wording(variant);
  const names = sectionNames(variant);
  const lines = [`- region "${names.masthead}":`];
  for (const { label, kind } of linksOf(variant))
    if (kind === "logo")
      lines.push(`  - link "${label}":`, `    - img "${label}"`);
  lines.push(
    `  - region "${names.identity}":`,
    "    - paragraph: domain.gov",
    "    - paragraph:",
    `      - text: ${words.disclaimerRead}`,
    `      - link "${agencies[0]}"`,
  );
  if (named > 1)
    lines.push(
      `      - text: ${words.joinerRead}`,
      `      - link "${agencies[1]}"`,
    );
  if (taxpayer) lines.push(`      - text: ${words.taxpayer}`);
  lines.push(`- navigation "${names.requiredLinks}":`, "  - list:");
  for (const label of words.required)
    lines.push("    - listitem:", `      - link "${label}"`);
  lines.push(
    `- region "${names.usagov}":`,
    `  - text: ${words.usagovText}`,
    `  - link "${words.usagovLink}"`,
  );
  return lines.join("\n");
}

/**
 * A snapshot without its link URLs, which are the stories' placeholders. A
 * line left with no children loses its trailing colon.
 */
export function withoutUrls(snapshot) {
  const lines = snapshot
    .split("\n")
    .filter((line) => !/^\s*- \/url:/.test(line));
  const indent = (line) => line.length - line.trimStart().length;
  return lines
    .map((line, index) =>
      line.endsWith(":") &&
      !(index + 1 < lines.length && indent(lines[index + 1]) > indent(line))
        ? line.slice(0, -1)
        : line,
    )
    .join("\n");
}

/**
 * The position of the focused element among the identifier's links, or -1
 * when focus is elsewhere.
 */
export const focusedLinkIndex = (page) => focusedIndex(page, links);

/**
 * The Tab walk's options for `variant`'s links, from the sentinel before the
 * identifier. A failure names the link, since a logo link has no text of its
 * own to describe it.
 */
export const walkOptions = (variant) => ({
  selector: links,
  name: "identifier",
  labels: linksOf(variant).map(({ label }) => label),
  nameFailures: true,
});

/**
 * Focuses the sentinel before the identifier, then presses Tab once per link
 * in `variant`, expecting each press to land on the next link in document
 * order. `visit(index, before)` runs on each link, as expectTabThroughLinks
 * runs it, given the other `options` it takes.
 */
export const walkLinks = (page, variant, visit, options = {}) => {
  const { labels, ...walk } = walkOptions(variant);
  return expectTabThroughLinks(page, labels, { ...options, visit, ...walk });
};

/** The page's record of each activated link's position. */
export const clicks = recordsOf("identifierClicks");
