import http from "node:http";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { createMarkupChecks, expectValidResponse } from "#support/markup.mjs";

const validPage = (body) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Page</title></head><body>${body}</body></html>`;

// Pages keyed by their query string, so a test proves which URL was fetched.
const pages = {
  "variant=default": validPage("<p>Default</p>"),
  "variant=tile&layout=card": validPage("<p>Tile card</p>"),
  "variant=broken": validPage('<p id="same"></p><p id="same"></p>'),
  "variant=unlabeled": validPage(
    '<a href="#missing" aria-controls="none">A</a>',
  ),
};

let server;
let origin;
beforeAll(async () => {
  server = http.createServer((request, response) => {
    const query = new URL(request.url, "http://localhost").search.slice(1);
    if (Object.hasOwn(pages, query))
      response
        .writeHead(200, { "Content-Type": "text/html" })
        .end(pages[query]);
    else response.writeHead(404).end();
  });
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = `http://127.0.0.1:${server.address().port}`;
});
afterAll(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

describe("fixture response validation", () => {
  test("accepts a valid page for the variant", async () => {
    await expectValidResponse(origin, "default");
  });

  test("adds the query options after the variant", async () => {
    await expectValidResponse(origin, "tile", {
      query: { layout: "card" },
    });
  });

  test("rejects invalid markup and names the variant", async () => {
    await expect(expectValidResponse(origin, "broken")).rejects.toThrow(
      /^broken: .*no-dup-id/,
    );
  });

  test("names the page with the label when one is given", async () => {
    await expect(
      expectValidResponse(origin, "broken", { label: "Broken page" }),
    ).rejects.toThrow(/^Broken page: /);
  });

  test("rejects a response that is not successful", async () => {
    await expect(expectValidResponse(origin, "missing")).rejects.toThrow(
      /^missing: expected 404 to be 200/,
    );
  });

  test("uses the suite's extra rules", async () => {
    await expectValidResponse(origin, "unlabeled");
    const { expectValidResponse: expectValidWithReferences } =
      createMarkupChecks({ "no-missing-references": "error" });
    await expect(
      expectValidWithReferences(origin, "unlabeled"),
    ).rejects.toThrow(/^unlabeled: /);
  });
});
