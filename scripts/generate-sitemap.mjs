// Regenerates public/sitemap.xml from the site's real pages and word lists
// (src/lib/sitePages.js), so it cannot fall out of step with them. Runs before
// `yarn build`, or on its own with `yarn generate:sitemap`.
//
// "Last updated" dates are kept in scripts/sitemap-dates.json beside a
// fingerprint of what each page says. A date only moves when those words do,
// because search engines stop trusting dates that change on every build.
// Commit that file along with a content change.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, loadSitePages } from "./load-site-pages.mjs";

const DATES = path.join(ROOT, "scripts", "sitemap-dates.json");
const today = new Date().toISOString().slice(0, 10);
const before = existsSync(DATES) ? JSON.parse(readFileSync(DATES, "utf8")) : {};
const { pages } = await loadSitePages();

const dates = {};
for (const { path: url, content } of pages) {
  const print = createHash("sha256").update(content).digest("hex").slice(0, 12);
  const old = before[url];
  dates[url] = old && old.print === print ? old : { print, date: today };
}
writeFileSync(DATES, `{\n${Object.entries(dates).map(([url, d]) => `  ${JSON.stringify(url)}: ${JSON.stringify(d)}`).join(",\n")}\n}\n`, "utf8");

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map((page) => `  <url>\n    <loc>${page.canonical}</loc>\n    <lastmod>${dates[page.path].date}</lastmod>\n  </url>`),
  "</urlset>",
  "",
].join("\n");
writeFileSync(path.join(ROOT, "public", "sitemap.xml"), xml, "utf8");

const changed = Object.keys(dates).filter((url) => dates[url] !== before[url]).length;
console.log(`sitemap.xml: ${pages.length} URLs, ${changed} changed`);
