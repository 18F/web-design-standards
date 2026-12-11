// Known issues in the file input suite.
// Fields and rules: testing/support/known-issues.mjs.
export const knownIssues = [
  {
    name: "FI-LABEL-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers and voice control get the drop instructions as the file input's name, not its visible label.",
    description:
      'packages/usa-file-input/src/index.js sets aria-label on the input in updateVisibleInstructions ("Drag file here or choose from folder"), addPreviewHeading ("Change file"), preventInvalidFiles and the reset in handleChange when no file is selected, which overrides the <label for> text, so the name never contains the visible label.',
  },
  {
    name: "FI-ERROR-RELATION-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "Screen readers do not read the error message shown above a file input in the error state.",
    description:
      'packages/usa-file-input/src/usa-file-input.twig renders the error text in the "{id}-alert" .usa-error-message span, but the input\'s aria-describedby lists only "{id}-hint", so the message is not tied to the input.',
  },
  {
    name: "FI-REJECTION-STATUS-MISSING",
    kind: "core-bug",
    environments: "all",
    summary:
      "A rejected file's error joins the file input's name, but nothing is announced at that moment and the status can still name the old file.",
    description:
      "packages/usa-file-input/src/index.js, preventInvalidFiles: the error text reaches the input's aria-label and an aria-hidden .usa-file-input__accepted-files-message outside any live region, and handleUpload skips handleChange because TYPE_IS_VALID is false, the gate behind FI-REJECTION-BLOCKS-OTHER-INPUT, so the polite .usa-sr-only status keeps its last text while the input holds no file.",
  },
  {
    name: "FI-REJECTION-BLOCKS-OTHER-INPUT",
    kind: "core-bug",
    environments: "all",
    summary:
      "After one file input on a page rejects a file, a valid choice in another file input shows and announces nothing.",
    description:
      "packages/usa-file-input/src/index.js keeps TYPE_IS_VALID in module scope. preventInvalidFiles sets it false on a rejection and resets it only for an input with accept, so handleUpload skips handleChange for every input without accept on the page.",
  },
  {
    name: "FI-ARIA-DISABLED",
    kind: "core-bug",
    environments: "all",
    summary:
      "File inputs marked as unavailable still open the file chooser and accept files.",
    description:
      'packages/usa-file-input/src/index.js, enhanceFileInput: aria-disabled="true" only adds .usa-file-input--disabled and skips the status element. Nothing blocks the chooser or the change event, and handleChange, reaching updateStatusMessage with no status element, throws in its setTimeout callback setting textContent on null.',
  },
  {
    name: "FI-DISABLED-COLOR-ONLY",
    kind: "core-bug",
    environments: "all",
    summary:
      "Unavailable file inputs look only slightly grayer than available ones.",
    description:
      "packages/usa-file-input/src/styles/_usa-file-input.scss, .usa-file-input--disabled: the box turns disabled-lighter, white (#ffffff) against #c9c9c9: 1.66:1, and the instructions and the link-colored choose from folder text turn disabled-dark, ink (#1b1b1b) against #454545: 1.80:1 and primary (#005ea2) against #454545: 1.43:1. Each needs 3:1, and the dashed border stays base-light (#a9aeb1).",
  },
];
