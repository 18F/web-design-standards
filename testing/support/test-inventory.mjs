// Static inventory of the component test files. Parses each file (without
// running it) and lists every file with the environments its suffix selects,
// and every test with its check ID, tags, describe path and doc comment. The traceability
// unit test uses it to hold the suite to its conventions, and the requirements
// report uses it to say where a check lives when a run produced no evidence
// for it.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";
import { titleCheckIds } from "./check-ids.mjs";
import { root } from "./harness-config.mjs";
import {
  directory,
  suffixEnvironments,
  trackedComponents,
} from "./vitest-projects.mjs";

// The engine's own directory, relative to the project root: its unit tests
// are inventoried as the harness's.
const engine = path
  .relative(root, path.dirname(fileURLToPath(import.meta.url)))
  .split(path.sep)
  .join("/");

// The environments a test file's suffix selects, or none for a suffix no
// project knows.
export function fileEnvironments(file) {
  const suffix = path
    .basename(file)
    .match(/^[^.]+(?:\.([a-z-]+))?\.test\.mjs$/);
  return suffix ? (suffixEnvironments[suffix[1] ?? ""] ?? []) : [];
}

const testFunctions = new Set(["test", "it", "describe"]);
const loopStatements = new Set([
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
]);
const iterationMethods = new Set(["forEach", "map", "flatMap", "reduce"]);
const conditionalOptions = new Set(["skip", "skipIf", "runIf", "only", "todo"]);

// test, test.skip, describe.each(...) and friends: the root name and the
// member names chained after it.
function testCallee(callee) {
  const members = [];
  let node = callee;
  for (;;) {
    if (node.type === "MemberExpression" && !node.computed) {
      members.unshift(node.property.name);
      node = node.object;
    } else if (node.type === "CallExpression") node = node.callee;
    else break;
  }
  return node.type === "Identifier" && testFunctions.has(node.name)
    ? { name: node.name, members }
    : null;
}

const literalStrings = (node) =>
  node?.type === "ArrayExpression"
    ? node.elements
        .filter((element) => element?.type === "Literal")
        .map((element) => element.value)
    : [];

function optionsOf(node) {
  if (node?.type !== "ObjectExpression") return { tags: [], keys: [] };
  const keys = node.properties.map((property) => property.key?.name);
  const tags = node.properties.find(
    (property) => property.key?.name === "tags",
  );
  return { tags: literalStrings(tags?.value), keys };
}

const isBrowserName = (node) =>
  (node.type === "Identifier" && node.name === "browserName") ||
  (node.type === "CallExpression" &&
    node.callee.type === "Identifier" &&
    node.callee.name === "inject" &&
    node.arguments[0]?.value === "browserName");

// Positions where reading the browser name makes a test branch on it.
function branchesOn(parent, child) {
  switch (parent.type) {
    case "IfStatement":
    case "ConditionalExpression":
      return parent.test === child;
    case "SwitchStatement":
      return parent.discriminant === child;
    case "BinaryExpression":
    case "LogicalExpression":
      return true;
    default:
      return false;
  }
}

// The expect(...) call at the root of a matcher chain such as
// expect(value, message).not.toBe(true), or null.
function expectCall(node) {
  let object = node.callee.object;
  while (object?.type === "MemberExpression") object = object.object;
  return object?.type === "CallExpression" &&
    object.callee.type === "Identifier" &&
    object.callee.name === "expect"
    ? object
    : null;
}

// Native tests only run on hosted runners, so the failure message is all a
// reader of the run gets. An assertion that fails with only a number or a
// boolean says nothing about what was expected.
function opaqueAssertion(node) {
  if (
    node.type !== "CallExpression" ||
    node.callee.type !== "MemberExpression" ||
    node.callee.computed
  )
    return null;
  const expectation = expectCall(node);
  if (!expectation) return null;
  const matcher = node.callee.property.name;
  const [expected] = node.arguments;
  if (
    matcher === "toBeGreaterThan" &&
    expected?.type === "UnaryExpression" &&
    expected.operator === "-" &&
    expected.argument.value === 1
  )
    return "compares an index with -1, so a failure prints no text";
  const bareBoolean =
    (matcher === "toBe" &&
      expected?.type === "Literal" &&
      typeof expected.value === "boolean") ||
    matcher === "toBeTruthy" ||
    matcher === "toBeFalsy";
  if (bareBoolean && expectation.arguments.length < 2)
    return "asserts a boolean with no message, so a failure prints only true or false";
  return null;
}

export function inventoryFile(source, file) {
  const ast = espree.parse(source, {
    ecmaVersion: "latest",
    sourceType: "module",
    loc: true,
    comment: true,
  });
  // A /** */ comment ending on the line before a test or describe is its doc
  // comment.
  const docs = new Map(
    ast.comments
      .filter(({ type, value }) => type === "Block" && value.startsWith("*"))
      .map(({ loc, value }) => [loc.end.line, value]),
  );
  const tests = [];
  const describes = [];
  const problems = [];
  const problem = (node, message) =>
    problems.push({ file, line: node.loc.start.line, message });
  const native = file.endsWith(".native.test.mjs");

  function visit(node, ancestors) {
    if (!node || typeof node.type !== "string") return;
    if (isBrowserName(node)) {
      const parent = ancestors.at(-1);
      if (parent && branchesOn(parent, node))
        problem(node, "branches on the browser name");
    }
    const opaque = native && opaqueAssertion(node);
    if (opaque) problem(node, opaque);
    const callee = node.type === "CallExpression" && testCallee(node.callee);
    // In test.skipIf(condition)(title, fn) the outer call holds the title.
    const chainHead = ancestors.at(-1)?.callee === node;
    if (callee && !chainHead) {
      const [title, maybeOptions] = node.arguments;
      const { tags, keys } = optionsOf(maybeOptions);
      const enclosing = ancestors.filter((ancestor) => ancestor.testEntry);
      const describePath = enclosing.map(
        (ancestor) => ancestor.testEntry.title,
      );
      const inherited = enclosing.flatMap(
        (ancestor) => ancestor.testEntry.tags,
      );
      const entry = {
        file,
        line: node.loc.start.line,
        title: title?.type === "Literal" ? title.value : null,
        describePath,
        tags: [...new Set([...inherited, ...tags])],
        ownTags: tags,
        doc: docs.get(node.loc.start.line - 1) ?? null,
      };
      if (title?.type !== "Literal" || typeof title.value !== "string")
        problem(node, `${callee.name} title is not a static string`);
      if (callee.members.includes("each"))
        problem(node, `${callee.name}.each generates tests`);
      for (const member of callee.members.filter((name) =>
        conditionalOptions.has(name),
      ))
        problem(node, `${callee.name}.${member} makes the test conditional`);
      for (const key of keys.filter((name) => conditionalOptions.has(name)))
        problem(
          node,
          `${callee.name} option ${key} makes the test conditional`,
        );
      const loop = ancestors.find(
        (ancestor, index) =>
          loopStatements.has(ancestor.type) ||
          (ancestor.type === "CallExpression" &&
            ancestor.callee.type === "MemberExpression" &&
            iterationMethods.has(ancestor.callee.property.name) &&
            ancestor.arguments.includes(ancestors[index + 1])),
      );
      if (loop) problem(node, `${callee.name} is generated by a loop`);
      if (callee.name === "describe") describes.push(entry);
      else
        tests.push({
          ...entry,
          ids: titleCheckIds(entry.title ?? ""),
          // Each enclosing describe's own tags and doc comment, outermost
          // first, so a tag can be traced to the describe that sets it.
          describes: enclosing.map(({ testEntry }) => ({
            tags: testEntry.ownTags,
            doc: testEntry.doc,
          })),
        });
      node.testEntry = entry;
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "testEntry") continue;
      const children = Array.isArray(value) ? value : [value];
      for (const child of children)
        if (child && typeof child.type === "string")
          visit(child, [...ancestors, node]);
    }
  }
  visit(ast, []);
  return { tests, describes, problems };
}

// Every test file in every tracked component directory, plus the harness's
// own unit tests.
export async function readInventory() {
  const groups = [
    ...trackedComponents.map((component) => ({
      component,
      dir: directory(component),
    })),
    { component: "harness", dir: engine, recursive: true },
  ];
  const inventory = { files: [], tests: [], describes: [], problems: [] };
  for (const { component, dir, recursive } of groups) {
    const files = (await readdir(path.join(root, dir), { recursive }))
      .filter((name) => name.endsWith(".test.mjs"))
      .sort();
    for (const name of files) {
      const file = path.posix.join(dir, name.split(path.sep).join("/"));
      const result = inventoryFile(
        await readFile(path.join(root, file), "utf8"),
        file,
      );
      const environments = fileEnvironments(file);
      inventory.files.push({ file, component, environments });
      inventory.tests.push(
        ...result.tests.map((entry) => ({ ...entry, component, environments })),
      );
      inventory.describes.push(
        ...result.describes.map((entry) => ({ ...entry, component })),
      );
      inventory.problems.push(...result.problems);
    }
  }
  return inventory;
}
