import fs from "fs";
import path from "path";
import PAGES from "../../content/pages.json";
import { escapeHtml, fillTemplate, sitePages } from "../sitePages";

const PUBLIC = path.join(__dirname, "..", "..", "..", "public");
const read = (p) => JSON.parse(fs.readFileSync(path.join(PUBLIC, p), "utf8"));
const config = read("data/years.config.json");
const wordsByYear = Object.fromEntries(config.years.map((y) => [y.slug, read(y.wordListPath.slice(1))]));
const pages = sitePages({ config, wordsByYear });
const index = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");

describe("ready-made pages", () => {
  test("every page has its own address, title and description", () => {
    for (const key of ["path", "title", "canonical", "description"]) {
      expect(new Set(pages.map((p) => p[key])).size).toBe(pages.length);
    }
  });

  test("every word is on the page for its week", () => {
    for (const { slug } of config.years) {
      for (const entry of wordsByYear[slug]) {
        const page = pages.find((p) => p.path === `/${slug}/week/${entry.weekOfYear}`);
        expect(page.body).toContain(`<strong>${escapeHtml(entry.word || entry.prompt)}</strong>`);
      }
    }
  });

  test("links only go to pages that exist", () => {
    const known = new Set(pages.map((p) => p.path));
    for (const page of pages) {
      for (const [, to] of page.body.matchAll(/href="([^"]*)"/g)) expect(known.has(to)).toBe(true);
    }
  });

  test("the template takes each page's own tags, once", () => {
    const page = pages.find((p) => p.path === "/year3/week/6");
    const html = fillTemplate(index, page);
    expect(html).toContain(`<title>${escapeHtml(page.title)}</title>`);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('href="https://spell-stars.thebuddinglearner.com/year3/week/6"');
    expect(html.match(/<h1>/g)).toHaveLength(1);
  });

  test("index.html and the home page say the same thing", () => {
    expect(index).toContain(`<title>${PAGES["/"].title}</title>`);
    expect(index).toContain(`<meta name="description" content="${PAGES["/"].description}" />`);
  });

  test("the sitemap lists exactly these pages, each with a date", () => {
    const xml = fs.readFileSync(path.join(PUBLIC, "sitemap.xml"), "utf8");
    expect([...xml.matchAll(/<loc>([^<]*)/g)].map((m) => m[1])).toEqual(pages.map((p) => p.canonical));
    expect(xml.match(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)).toHaveLength(pages.length);
  });
});
