// The hosted workflow, .github/workflows/accessibility.yml, repeats a few
// settings the engine and the harness configuration hold, because a workflow
// cannot import them. These tests keep each copy in step, and the re-run
// workflow in step with the run it watches.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { adapter } from "./adapter.mjs";
import { config, root } from "./harness-config.mjs";
import {
  ALOUD_COMMIT,
  ALOUD_DIRECTORY,
  ALOUD_REPOSITORY,
} from "./native/driver.mjs";
import { contrastStateFile } from "./windows-contrast.mjs";

const workflows = path.join(root, ".github/workflows");
const workflow = await readFile(
  path.join(workflows, "accessibility.yml"),
  "utf8",
);
const rerunWorkflow = await readFile(
  path.join(workflows, "rerun-unavailable-readers.yml"),
  "utf8",
);
// The harness's own workflows, which may start hosted readers.
const harnessWorkflows = {
  "accessibility.yml": workflow,
  "rerun-unavailable-readers.yml": rerunWorkflow,
};
// A workflow-level setting, from the top-level env block.
const setting = (name) =>
  workflow.match(new RegExp(`^  ${name}: (.+)$`, "m"))?.[1];
// Each step's text, from its `name:` when it has one.
const steps = workflow.split(/^\s+- /m);
const stepName = (step) => step.match(/^name: (.+)\n/)?.[1];
// A step's `with:` inputs, among its other one-line settings.
const inputs = (step) =>
  Object.fromEntries(
    [...step.matchAll(/^\s+(\w[\w-]*): (.+)$/gm)].map(([, key, value]) => [
      key,
      value,
    ]),
  );

describe("hosted workflow", () => {
  test("runs only in a repository the harness configuration trusts", () => {
    expect(Object.keys(harnessWorkflows)).toContain("accessibility.yml");
    for (const [file, text] of Object.entries(harnessWorkflows)) {
      const named = [...text.matchAll(/github\.repository == '([^']*)'/g)].map(
        ([, repository]) => repository,
      );
      expect(named, file).not.toEqual([]);
      for (const repository of named)
        expect(config.trustedRepositories, file).toContain(repository);
    }
  });

  test("checks out the Aloud source the native driver loads", () => {
    expect(setting("ALOUD_REPOSITORY")).toBe(ALOUD_REPOSITORY);
    expect(setting("ALOUD_COMMIT")).toBe(ALOUD_COMMIT);
    // Every checkout of another repository is Aloud: the screen reader jobs'
    // driver, and the report job's, which drafts the OpenACRs.
    const checkouts = steps.filter((step) => /^\s+repository: /m.test(step));
    expect(checkouts.map(stepName)).toEqual([
      "Check out pinned Aloud driver",
      "Check out pinned Aloud driver",
      "Check out pinned Aloud",
    ]);
    for (const step of checkouts)
      expect(inputs(step)).toMatchObject({
        repository: "${{ env.ALOUD_REPOSITORY }}",
        ref: "${{ env.ALOUD_COMMIT }}",
        path: ALOUD_DIRECTORY,
      });
    // Aloud's VoiceOver driver has a guard of its own, which the screen
    // reader job opts into beside the harness's.
    expect(workflow).toContain('ALOUD_ALLOW_NATIVE_DESKTOP: "1"');
    expect(workflow).toContain(`node ${ALOUD_DIRECTORY}/bin/aloud.mjs acr `);
  });

  test("unpacks the build where the design-system adapter serves it from", () => {
    const unpacked = path.resolve(root, setting("ASSETS_DIRECTORY"));
    for (const directory of Object.values(adapter.assets))
      expect(path.resolve(root, directory)).toBe(unpacked);
  });

  test("restores saved Windows contrast settings where the engine saves them", () => {
    expect(contrastStateFile("checkbox", "runner")).toBe(
      path.join("runner", "accessibility-checkbox-contrast-state.json"),
    );
    const restored = path.basename(contrastStateFile("$($env:COMPONENT)"));
    expect(workflow).toContain(`-StateFile "$env:RUNNER_TEMP\\${restored}"`);
  });

  test("runs the browser jobs in the image of the locked Playwright version", async () => {
    const lock = JSON.parse(
      await readFile(path.join(root, "package-lock.json"), "utf8"),
    );
    const images = [
      ...workflow.matchAll(
        /^\s+image: mcr\.microsoft\.com\/playwright:(.+)$/gm,
      ),
    ].map(([, tag]) => tag);
    // The tag names the locked version, and a digest pins the exact image.
    expect(
      images.map((image) => image.replace(/@sha256:[0-9a-f]{64}$/, "")),
    ).toEqual([`v${lock.packages["node_modules/playwright"].version}-noble`]);
    expect(images[0]).toMatch(/@sha256:[0-9a-f]{64}$/);
  });
});

describe("re-run workflow", () => {
  test("watches the hosted workflow by its name", () => {
    const name = workflow.match(/^name: (.+)$/m)[1];
    expect(rerunWorkflow).toContain(`\n    workflows: [${name}]\n`);
  });

  test("runs the engine's decision script with at least one re-run", async () => {
    const script = rerunWorkflow.match(
      /node (testing\/support\/setup-unavailable-rerun\.mjs) /,
    )?.[1];
    expect(script).toBeDefined();
    await expect(readFile(path.join(root, script), "utf8")).resolves.toContain(
      "rerun-failed-jobs",
    );
    expect(
      Number(rerunWorkflow.match(/^ {2}RERUN_ATTEMPTS: "(\d+)"$/m)?.[1]),
    ).toBeGreaterThanOrEqual(2);
  });
});
