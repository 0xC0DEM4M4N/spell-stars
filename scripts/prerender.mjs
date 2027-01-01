// Runs after the site is built: writes an HTML file for every page in the
// sitemap (build/year3/week/6.html is served at /year3/week/6), each with its
// own title, description, main address and words. See src/lib/sitePages.js.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, loadSitePages } from "./load-site-pages.mjs";

const BUILD = path.join(ROOT, "build");
const { pages, fillTemplate } = await loadSitePages();
const template = readFileSync(path.join(BUILD, "index.html"), "utf8");

for (const page of pages) {
  const file = path.join(BUILD, page.path === "/" ? "index.html" : `${page.path.slice(1)}.html`);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, fillTemplate(template, page), "utf8");
}
console.log(`prerender: ${pages.length} pages`);
