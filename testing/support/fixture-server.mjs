import http from "node:http";
import path from "node:path";
import { readFile, realpath } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll } from "vitest";
import { compileAsync } from "sass-embedded";
import { adapter } from "./adapter.mjs";
import { root } from "./harness-config.mjs";

const types = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

// The page shell shared by every component fixture: the design system's
// stylesheets and scripts, an optional inverse theme, plain/card/sticky
// layouts, and focusable buttons before and after the example. The adapter
// supplies the assets, the card's classes and the component's selector. The
// shell never repairs component behavior.
export function sharedShell({
  name,
  title,
  heading,
  plural,
  stickyHeading,
  hasTheme,
  exampleClass,
  consumerScript,
}) {
  return ({ markup, bare = false }, searchParams) => {
    const theme = searchParams.get("theme") || "default";
    const layout = searchParams.get("layout") || "plain";
    if (
      !["default", "inverse"].includes(theme) ||
      !["plain", "card", "sticky"].includes(layout)
    )
      throw new Error(`Unknown ${name} theme or layout`);
    if (theme === "inverse" && !hasTheme)
      throw new Error(`The ${name} fixture has no inverse theme`);
    if (layout === "sticky" && stickyHeading === undefined)
      throw new Error(`The ${name} fixture has no sticky heading`);
    const card = layout === "card";
    const { container, body, containerStyle = "" } = adapter.card;
    const stylesheets = bare
      ? ""
      : adapter.stylesheets
          .map((href) => `<link rel="stylesheet" href="${href}">`)
          .join("");
    const scripts = bare
      ? ""
      : adapter.scripts.map((src) => `<script src="${src}"></script>`).join("");
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title}</title>${stylesheets}${theme === "inverse" ? '<link rel="stylesheet" href="/theme.css">' : ""}<style>body{margin:0}main{max-width:40rem;padding:1rem}#before-${name},#after-${name}{margin-block:1rem}[data-layout=card] .${container}{${containerStyle}}[data-layout=card] .${body}{padding:1rem;overflow:auto;max-height:30rem}[data-layout=sticky] #sticky-heading{position:sticky;top:0;z-index:1;background:white;color:black;padding:1rem;border-bottom:2px solid black}[data-layout=sticky] main{padding-top:80vh;padding-bottom:100vh}[data-layout=sticky] ${adapter.componentSelector(name)}{scroll-margin-top:6rem}</style></head><body data-theme="${theme}" data-layout="${layout}">${layout === "sticky" ? `<header id="sticky-heading">${stickyHeading}</header>` : ""}<main><h1>${heading}</h1><button id="before-${name}" type="button">Before ${plural}</button>${card ? `<div class="${container}"><div class="${body}">` : ""}<div id="${name}-example" class="${exampleClass(theme)}">${markup}</div>${card ? "</div></div>" : ""}<button id="after-${name}" type="button">After ${plural}</button></main>${scripts}<script>${bare ? "" : consumerScript}</script></body></html>`;
  };
}

const compileStylesheet = async (entry) =>
  (
    await compileAsync(path.resolve(root, entry), {
      loadPaths: adapter.sassLoadPaths.map((directory) =>
        path.resolve(root, directory),
      ),
      quietDeps: true,
      logger: { warn() {} },
    })
  ).css;

// Starts a localhost fixture server for one component and resolves to
// `{ url, close }`. The adapter's assets are served at its path prefixes
// (USWDS serves the built package under /assets/).
//
// `name` is the component's short name, used in element IDs
// (`#before-checkbox`, `#checkbox-example`), the adapter's component selector
// (`.usa-<name>`) and error messages. `render(pathname, searchParams)` returns
// a page object, or undefined when the path is not a page.
// `shell(page, searchParams)` turns that object into HTML; the default is the
// shared shell, which reads `{ markup, bare }` (a bare page loads none of the
// adapter's stylesheets or scripts) and needs
// `title`, `heading`, `plural`, `exampleClass` and `consumerScript`.
// `stickyHeading` is the text of the `?layout=sticky` page's header, and
// `themeStylesheet` the Sass entry point `?theme=inverse` loads.
// A suite shell that wraps it for some pages imports `sharedShell`.
//
// `stylesheets` maps paths to extra Sass entry points and `assets` maps path
// prefixes to static directories (`{ "/img/": "dist/img" }`), both relative
// to the project root. `routes` maps other paths to
// `(searchParams) => text/plain body`.
export async function startFixtureServer({
  name,
  title,
  heading,
  plural,
  stickyHeading,
  themeStylesheet,
  exampleClass = () => "",
  consumerScript,
  render,
  shell,
  stylesheets = {},
  assets = {},
  routes = {},
}) {
  const mounts = await Promise.all(
    Object.entries({ ...adapter.assets, ...assets }).map(
      async ([prefix, directory]) => [
        prefix,
        await realpath(path.resolve(root, directory)),
      ],
    ),
  );
  // Fail early when the configured build has not run: every mounted
  // stylesheet and script the shell loads must exist.
  await Promise.all(
    [...adapter.stylesheets, ...adapter.scripts].map((pathname) => {
      const mount = mounts.find(([prefix]) => pathname.startsWith(prefix));
      return (
        mount && readFile(path.join(mount[1], pathname.slice(mount[0].length)))
      );
    }),
  );
  // Compiled before the server starts: a first-request compile ran inside the
  // page's load timeout and made the first themed test slow or time out on CI.
  const entries = {
    ...(themeStylesheet ? { "/theme.css": themeStylesheet } : {}),
    ...stylesheets,
  };
  const compiled = Object.fromEntries(
    await Promise.all(
      Object.entries(entries).map(async ([pathname, entry]) => [
        pathname,
        await compileStylesheet(entry),
      ]),
    ),
  );
  const pageShell =
    shell ??
    sharedShell({
      name,
      title,
      heading,
      plural,
      stickyHeading,
      hasTheme: Boolean(themeStylesheet),
      exampleClass,
      consumerScript,
    });
  const server = http.createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://localhost");
      const page = await render(url.pathname, url.searchParams);
      const mount = mounts.find(([prefix]) => url.pathname.startsWith(prefix));
      if (page) {
        const html = pageShell(page, url.searchParams);
        response
          .writeHead(200, {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
          })
          .end(html);
      } else if (Object.hasOwn(compiled, url.pathname)) {
        response
          .writeHead(200, {
            "Content-Type": "text/css",
            "Cache-Control": "no-store",
          })
          .end(compiled[url.pathname]);
      } else if (Object.hasOwn(routes, url.pathname)) {
        const body = routes[url.pathname](url.searchParams);
        response
          .writeHead(200, {
            "Content-Type": "text/plain",
            "Cache-Control": "no-store",
          })
          .end(body);
      } else if (mount) {
        const [prefix, directory] = mount;
        const file = await realpath(
          path.join(
            directory,
            decodeURIComponent(url.pathname.slice(prefix.length)),
          ),
        );
        if (!file.startsWith(`${directory}${path.sep}`))
          throw new Error(`Outside ${prefix}`);
        response
          .writeHead(200, {
            "Content-Type":
              types[path.extname(file)] || "application/octet-stream",
            "Cache-Control": "no-store",
          })
          .end(await readFile(file));
      } else {
        response.writeHead(404).end();
      }
    } catch (error) {
      response
        .writeHead(500, { "Content-Type": "text/plain" })
        .end(error.message);
    }
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () =>
      new Promise((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

// Starts the fixture server before a test file's tests and closes it after
// them. `start` is the suite's `startFixtureServer`, or a function that calls
// it with options. The returned object's `url` is the running server's origin;
// read it inside a test or hook, since it fails before the server starts.
// `hooks` replaces Vitest's hooks in unit tests.
export function useFixtureServer(start, hooks = { beforeAll, afterAll }) {
  let server;
  hooks.beforeAll(async () => {
    server = await start();
  });
  hooks.afterAll(async () => {
    await server?.close();
  });
  return {
    get url() {
      if (!server)
        throw new Error(
          "The fixture server has not started: read its url inside a test or hook",
        );
      return server.url;
    },
  };
}

// Lets a suite's fixture.mjs run as a script: when `moduleUrl` is the module
// Node was started with, starts the server with `start`, closes it on SIGINT
// or SIGTERM and prints its URL. Imported, it does nothing.
export async function runFixtureServerCli(moduleUrl, start) {
  if (
    !process.argv[1] ||
    moduleUrl !== pathToFileURL(path.resolve(process.argv[1])).href
  )
    return;
  const server = await start();
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, async () => {
      await server.close();
      process.exit(0);
    });
  // Printed only once the signals are handled: a caller may stop the server
  // as soon as it reads the URL, and a signal before the handlers killed the
  // process without closing the server.
  console.log(server.url);
}
