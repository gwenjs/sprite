import { describe, expect, it } from "vitest";
import { isRecord, readJson, readText } from "./support/repo.js";

const PAGES = ["docs/guide/animate-a-hero.md", "docs/fr/guide/animate-a-hero.md"];
/** The names of the errors are on this page of each language. */
const errorPage = (page: string): string => page.replace("guide/animate-a-hero", "api/errors");

/** The public names of the root entry, values and types. */
function publicNames(): unknown[] {
  const entry = readJson("public-api.snap.json")["."];
  return isRecord(entry) ? Object.values(entry).flat() : [];
}

describe.each(PAGES)("%s", (page) => {
  it("shows every public name", () => {
    expect(publicNames()).toContain("defineSheet");
    const text = readText(page) + readText(errorPage(page));
    expect(publicNames().filter((name) => !text.includes(String(name)))).toEqual([]);
  });
});

it("the two languages show the same code", () => {
  // A comment is text: it is translated.
  const [en, fr] = PAGES.map((page) =>
    [...readText(page).matchAll(/^```\w+\n(.*?)^```/gms)].map((block) =>
      block[1]?.replace(/ \/\/ .*$/gm, ""),
    ),
  );
  expect(en?.length).toBeGreaterThan(2);
  expect(fr).toEqual(en);
});
