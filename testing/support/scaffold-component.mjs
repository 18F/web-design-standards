#!/usr/bin/env node
// Starts a component's requirements.csv from the proposed applicability
// matrix, so the requirements report tracks the component before any test
// exists.
//
//   npm run scaffold:accessibility -- <component-id> [name]
//
// <component-id> is a component_id in
// docs/accessibility/component-applicability.csv; name is the directory
// suffix, testing/components/usa-<name>/ (default: the component ID). The
// matrix is a proposal, so the scaffold decides nothing it cannot know:
//
//   COMPONENT_ASSESSMENT, STANDARD_INTERPRETATION  component (untested)
//   PAGE_OR_PAGE_SET                               consumer-page
//   CONDITIONAL_*                                  unreviewed
//
// When tests are written, review every row: add check IDs, say what each
// untested component row's test must show, and settle each unreviewed row as
// component, not-triggered (the reason says which feature is absent) or
// another scope. Coverage starts blank, meaning full.
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { config, root } from "./harness-config.mjs";
import { parseCsv } from "./requirements-report.mjs";
import { directory } from "./vitest-projects.mjs";

const planning = (file) =>
  readFile(path.join(root, config.catalog, file), "utf8").then(parseCsv);

const scopes = {
  COMPONENT_ASSESSMENT: "component",
  STANDARD_INTERPRETATION: "component",
  PAGE_OR_PAGE_SET: "consumer-page",
};

export const consumerPageReason =
  "Applies to whole pages and sites, so the team building the site checks it on their own pages.";

function reason(scope, criterion, rationale) {
  if (scope === "consumer-page") return consumerPageReason;
  if (scope === "component")
    return `A test must show the component meets ${criterion.criterion_name}.`;
  return rationale;
}

// The oldest standard that requires the criterion, and its normative text:
// Section 508 for WCAG 2.0 criteria, otherwise the WCAG version that added it.
export function standard(criterion) {
  const anchor = new URL(criterion.criterion_reference_url).hash;
  if (criterion.introduced_in === "2.0")
    return ["section508", criterion.section508_normative_url];
  if (criterion.introduced_in === "2.1")
    return ["additional-wcag21", `https://www.w3.org/TR/WCAG21/${anchor}`];
  return ["additional-wcag22", `https://www.w3.org/TR/WCAG22/${anchor}`];
}

const field = (value) =>
  /[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

export async function scaffoldRows(componentId) {
  const [criteria, applicability] = await Promise.all([
    planning("criteria.csv"),
    planning("component-applicability.csv"),
  ]);
  const rows = applicability.filter((row) => row.component_id === componentId);
  if (rows.length === 0)
    throw new Error(`No applicability rows for component "${componentId}"`);
  return rows.map((row) => {
    const criterion = criteria.find(
      ({ requirement_id: id }) => id === row.requirement_id,
    );
    const [profile, sourceUrl] = standard(criterion);
    const scope = scopes[row.applicability_proposal] ?? "unreviewed";
    return {
      criterion_id: criterion.criterion_id,
      name: criterion.criterion_name,
      profile,
      scope,
      check_ids: "",
      reason: reason(scope, criterion, row.rationale),
      source_url: sourceUrl,
      coverage: "",
    };
  });
}

async function main([componentId, name = componentId]) {
  if (!componentId)
    throw new Error("Usage: scaffold-component.mjs <component-id> [name]");
  const file = path.join(root, directory(name), "requirements.csv");
  const exists = await access(file).then(
    () => true,
    () => false,
  );
  if (exists) throw new Error(`${file} already exists`);
  const rows = await scaffoldRows(componentId);
  const header = Object.keys(rows[0]);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(
    file,
    `${[header, ...rows.map((row) => header.map((key) => row[key]))]
      .map((values) => values.map(field).join(","))
      .join("\n")}\n`,
  );
  process.stdout.write(`Wrote ${path.relative(root, file)}\n`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  await main(process.argv.slice(2));
