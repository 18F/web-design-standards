import { readFile } from "node:fs/promises";
import Twig from "twig";
import { JSDOM } from "jsdom";
import {
  runFixtureServerCli,
  startFixtureServer as startServer,
} from "#support/fixture-server.mjs";

// Render the component's actual Twig files with the data of each shipped
// story. Do not repair their behavior here.
const source = "packages/usa-footer/src";
const stories = {
  default: { template: "usa-footer.twig", content: "usa-footer.json" },
  big: {
    template: "usa-footer--big/usa-footer--big.twig",
    content: "usa-footer--big/usa-footer--big.json",
  },
  slim: {
    template: "usa-footer--slim/usa-footer--slim.twig",
    content: "usa-footer--slim/usa-footer--slim.json",
  },
};
export const variants = Object.keys(stories);
export const integrations = ["signup"];

export async function rawMarkupFor(variant) {
  if (!Object.hasOwn(stories, variant))
    throw new Error(`Unknown footer variant: ${variant}`);
  const { template, content } = stories[variant];
  return Twig.twig({
    path: `${source}/${template}`,
    namespaces: { components: "packages/" },
    async: false,
    rethrow: true,
  }).render(JSON.parse(await readFile(`${source}/${content}`, "utf8")));
}

// A documented consumer integration, separate from the unchanged stories: the
// big footer's sign-up form with the validation, error message and status
// message USWDS leaves to the site. The form keeps its own markup; novalidate
// hands checking to the consumer script, as a site that writes its own
// messages does.
async function signupMarkup() {
  const dom = new JSDOM(await rawMarkupFor("big"));
  const { document } = dom.window;
  const form = document.querySelector(".usa-sign-up form");
  form.id = "signup-form";
  form.noValidate = true;
  // USWDS styles .usa-error-message display: block, which overrides the
  // hidden attribute, so the consumer hides a plain wrapper around it.
  const region = document.createElement("div");
  region.id = "signup-error-region";
  region.hidden = true;
  const error = document.createElement("span");
  error.id = "signup-error";
  error.className = "usa-error-message";
  region.append(error);
  form.querySelector("label").after(region);
  const status = document.createElement("p");
  status.id = "signup-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-atomic", "true");
  form.after(status);
  const rendered = document.body.innerHTML;
  dom.window.close();
  return rendered;
}

const markupFor = (variant) =>
  variant === "signup" ? signupMarkup() : rawMarkupFor(variant);

export const signupMessages = {
  empty: "Enter your email address to sign up.",
  malformed: "Enter an email address in the format name@example.com.",
  thanks: (email) => `Thanks for signing up. Updates will go to ${email}.`,
};

// The consumer's sign-up handler: an empty or malformed address shows its
// error, marks the field invalid and returns focus to it; a valid one clears
// the error, sends the address and shows the reply in the status message
// without moving focus.
const signupScript = `
  const signup = document.querySelector('#signup-form');
  if (signup) {
    const input = signup.querySelector('#email');
    const region = document.querySelector('#signup-error-region');
    const error = document.querySelector('#signup-error');
    const status = document.querySelector('#signup-status');
    let version = 0;
    signup.addEventListener('submit', async event => {
      event.preventDefault();
      const value = input.value.trim();
      const problem = !value
        ? ${JSON.stringify(signupMessages.empty)}
        : input.validity.typeMismatch
          ? ${JSON.stringify(signupMessages.malformed)}
          : '';
      const current = ++version;
      status.textContent = '';
      error.textContent = problem;
      region.hidden = !problem;
      input.classList.toggle('usa-input--error', Boolean(problem));
      if (problem) {
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'signup-error');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      const response = await fetch('/signup?email=' + encodeURIComponent(value));
      const message = await response.text();
      if (current === version) status.textContent = message;
    });
  }
`;

// The bare page for the native prerequisites: a plain footer landmark with a
// link, a "Reader probe" navigation list of four links and a form wired to
// the consumer sign-up handler, with no USWDS markup.
const probeLinks = [
  "Probe first link",
  "Probe second link",
  "Probe third link",
  "Probe last link",
];
export const probe = {
  topLink: "Probe top link",
  landmark: "Reader probe",
  links: probeLinks,
  field: "Probe address",
  submit: "Probe submit",
};
const probeMarkup = `<footer><a href="#probe-end">${probe.topLink}</a><nav aria-label="${probe.landmark}"><ul>${probeLinks.map((label) => `<li><a href="javascript:void(0);">${label}</a></li>`).join("")}</ul></nav><form id="signup-form" novalidate><label for="email">${probe.field}</label><div id="signup-error-region" hidden><span id="signup-error"></span></div><input id="email" name="email" type="email"><button type="submit">${probe.submit}</button></form><p id="signup-status" role="status" aria-atomic="true"></p><span id="probe-end"></span></footer>`;

// The links are integration targets with placeholder hrefs, so a consumer
// records each activation by the link's position among the footer's links.
// Labels repeat, so the position identifies it. The phone and email links
// would hand off to another app, so they stay on the page.
const clickScript = `
  window.footerClicks = [];
  document.addEventListener('click', event => {
    const link = event.target.closest('.usa-footer a');
    if (!link) return;
    if (/^(tel|mailto):/.test(link.getAttribute('href'))) event.preventDefault();
    window.footerClicks.push([...document.querySelectorAll('.usa-footer a')].indexOf(link));
  }, true);`;

// Counts form submissions in the capture phase, before the consumer sign-up
// handler runs, so a test can tell when the Sign up button submitted.
const submitScript = `
  window.footerSubmissions = 0;
  document.addEventListener('submit', () => {
    window.footerSubmissions += 1;
  }, true);`;

// The footer is page-level: it sits directly in <body>, after <main>, as the
// USWDS guidance shows. The shared shell nests examples inside <main>, where
// <footer> is not a contentinfo landmark. The focusable buttons before and
// after give Tab a place to start and to land outside the footer.
const page = ({ markup }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Footer accessibility test</title><link rel="stylesheet" href="/assets/css/uswds.css"></head><body><main id="main-content"><h1>Footer test</h1><p>Page content comes before the footer.</p><button id="before-footer" type="button">Before footer</button></main>${markup}<button id="after-footer" type="button">After footer</button><script src="/assets/js/uswds.min.js"></script><script>${clickScript}${submitScript}${signupScript}</script></body></html>`;

// Same contract as the shared fixture server with a page-level shell. The
// Twig files reference the logo and social icons at ./img/, which a site
// serves beside its pages; /img/ maps to the same built images.
export function startFixtureServer() {
  return startServer({
    name: "footer",
    shell: page,
    assets: { "/img/": "dist/img" },
    render: async (pathname, searchParams) => {
      if (pathname === "/")
        return {
          markup: await markupFor(searchParams.get("variant") || "default"),
        };
      if (pathname === "/native-prerequisite") return { markup: probeMarkup };
      return undefined;
    },
    routes: {
      "/signup": (searchParams) =>
        signupMessages.thanks(searchParams.get("email")),
    },
  });
}

await runFixtureServerCli(import.meta.url, startFixtureServer);
