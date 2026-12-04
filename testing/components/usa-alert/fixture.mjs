import path from "node:path";
import { readFile } from "node:fs/promises";
import Twig from "twig";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

/**
 * Render the component's actual Twig files with each story's own content
 * file. Do not repair their behavior here.
 */
const source = "packages/usa-alert/src";
const template = "usa-alert.twig";
const testPattern = "test/test-patterns/test-usa-alert-lists.twig";

/** The content file of the Twig default story and of each shipped story. */
const stories = {
  default: "usa-alert.json",
  emergency: "usa-alert~emergency.json",
  error: "usa-alert~error.json",
  info: "usa-alert~info.json",
  "no-header": "usa-alert~no-header.json",
  "no-icon": "usa-alert~no-icon.json",
  slim: "usa-alert~slim.json",
  success: "usa-alert~success.json",
  warning: "usa-alert~warning.json",
};

/**
 * The shipped stories and the Test story, a hand-written page of an alert
 * holding a nested list.
 */
export const variants = [...Object.keys(stories), "test"];
export const integrations = ["form"];

const render = (file, parameters = {}) =>
  Twig.twig({
    path: path.join(source, file),
    async: false,
    rethrow: true,
  }).render(parameters);

/** The markup of a variant as rendered, before DOM parsing. */
export async function rawMarkupFor(variant) {
  if (variant === "test") return render(testPattern);
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown alert variant: ${variant}`);
  return render(
    template,
    JSON.parse(
      await readFile(path.join(source, "content", stories[variant]), "utf8"),
    ),
  );
}

/**
 * The alerts the consumer form example shows, rendered through the
 * documented Twig parameters: an error alert with the alert role, as the
 * error story renders it, and a success alert without a role.
 */
export const formAlerts = {
  error: {
    modifier: "usa-alert--error",
    role: "alert",
    title: "Check your information",
    text: "Full name is missing. Enter your full name, then select Submit again.",
  },
  success: {
    modifier: "usa-alert--success",
    title: "Information saved",
    text: "Your full name was saved.",
  },
};

/**
 * The `form` integration is a consumer example: a form with one field that
 * shows an error alert after a failed submit and a success alert after a
 * successful one. The consumer renders both alerts from the Twig file into
 * templates. The error alert carries the alert role, so inserting it is an
 * announcement. The success alert goes into a status region that is on the
 * page before it, since a region added with its text is not announced.
 */
function formMarkup() {
  return `<form id="alert-form" class="usa-form" novalidate><div id="alert-form-error"></div><div id="alert-form-status" role="status"></div><label class="usa-label" for="full-name">Full name</label><input class="usa-input" id="full-name" name="full-name" type="text" autocomplete="name"><button class="usa-button" type="submit">Submit</button></form><template id="alert-form-error-template">${render(template, formAlerts.error)}</template><template id="alert-form-success-template">${render(template, formAlerts.success)}</template>`;
}

/**
 * The stories' links have placeholder hrefs that go nowhere, so a consumer
 * script records each activation by the link's text instead. The form
 * example validates on submit: it clears both alerts, then shows the error
 * alert when the field is empty and the success alert otherwise, without
 * moving focus. It also records each click on the Submit button, with
 * whether the browser sent it and what had focus, so a submit that shows
 * nothing can tell a click that never arrived from a submit that did not
 * follow it.
 */
const consumerScript = `
  window.alertClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-alert a');
    if (link) window.alertClicks.push(link.textContent.trim());
  }, true);
  window.alertSubmissions = [];
  window.alertSubmitClicks = [];
  const form = document.querySelector('#alert-form');
  form?.querySelector('button[type="submit"]').addEventListener('click', event => {
    window.alertSubmitClicks.push({ trusted: event.isTrusted, active: document.activeElement?.id || document.activeElement?.tagName || null });
  }, true);
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const valid = form.elements['full-name'].value.trim() !== '';
    const error = document.querySelector('#alert-form-error');
    const status = document.querySelector('#alert-form-status');
    error.replaceChildren();
    status.replaceChildren();
    const shown = document.querySelector(valid ? '#alert-form-success-template' : '#alert-form-error-template');
    (valid ? status : error).append(shown.content.cloneNode(true));
    window.alertSubmissions.push(valid ? 'success' : 'error');
  });`;

/**
 * The probe's alert with a heading: a plain element with the alert role
 * holding a level 4 heading and a paragraph, as the form's error alert
 * holds its title and text, without USWDS classes or styles.
 */
export const probeHeadingAlert = {
  title: "Probe alert heading",
  text: "Probe alert body",
};

/**
 * A bare page without USWDS assets: a level 4 heading, a paragraph with a
 * link, and three buttons. "Show probe alert" inserts an element with the
 * alert role and "Show probe status" writes into an empty status region.
 * "Show probe heading alert" appends `probeHeadingAlert` from a template,
 * as the form example appends its error alert. None moves focus. It shows
 * how the screen reader in this runner announces an ordinary heading, link,
 * alert, status update and alert with a heading before any USWDS markup or
 * styling is involved.
 */
const probeMarkup = `<h4>Probe heading</h4><p>Probe text with a <a href="#probe-target">probe link</a> inside.</p><button id="probe-alert-button" type="button">Show probe alert</button><button id="probe-status-button" type="button">Show probe status</button><button id="probe-heading-alert-button" type="button">Show probe heading alert</button><div id="probe-alert-container"></div><div id="probe-status" role="status"></div><div id="probe-heading-alert-container"></div><template id="probe-heading-alert-template"><div role="alert"><h4>${probeHeadingAlert.title}</h4><p>${probeHeadingAlert.text}</p></div></template><span id="probe-target"></span><script>
  document.querySelector('#probe-alert-button').addEventListener('click', () => {
    const alert = document.createElement('div');
    alert.setAttribute('role', 'alert');
    alert.textContent = 'Probe alert text';
    document.querySelector('#probe-alert-container').replaceChildren(alert);
  });
  document.querySelector('#probe-status-button').addEventListener('click', () => {
    document.querySelector('#probe-status').textContent = 'Probe status text';
  });
  document.querySelector('#probe-heading-alert-button').addEventListener('click', () => {
    const container = document.querySelector('#probe-heading-alert-container');
    container.replaceChildren();
    container.append(document.querySelector('#probe-heading-alert-template').content.cloneNode(true));
  });
</script>`;

/**
 * The stories, the Test story and the form example sit in the shared shell.
 * Its sentinels read "Before alerts" and "After alerts", and `layout=sticky`
 * puts a "Page alerts" header above the example.
 */
export function startFixtureServer() {
  return startServer({
    name: "alert",
    title: "Alert accessibility test",
    heading: "Alert test",
    plural: "alerts",
    stickyHeading: "Page alerts",
    consumerScript,
    render: async (pathname, searchParams) => {
      const variant = searchParams.get("variant") || "default";
      if (pathname === "/")
        return {
          markup:
            variant === "form" ? formMarkup() : await rawMarkupFor(variant),
        };
      if (pathname === "/native-prerequisite")
        return { markup: probeMarkup, bare: true };
      return undefined;
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
