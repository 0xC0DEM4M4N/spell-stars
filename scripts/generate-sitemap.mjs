// Regenerates public/sitemap.xml from the real word data.
//
// Every week is its own indexable page (/year2/week/3), so the sitemap is
// built from years.config.json plus each year's words.json rather than
// being hand-maintained. Run automatically before `yarn build` (see
// package.json) or on its own with `yarn generate:sitemap`.

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const ORIGIN = "https://spell-stars.thebuddinglearner.com";
const DATA_DIR = path.join(ROOT, "public", "data");

const config = JSON.parse(readFileSync(path.join(DATA_DIR, "years.config.json"), "utf8"));

const STATIC_PAGES = [
  { loc: "/", changefreq: "weekly", priority: "1.0" },
  { loc: "/find-your-level", changefreq: "monthly", priority: "0.7" },
  { loc: "/play", changefreq: "monthly", priority: "0.7" },
  { loc: "/make", changefreq: "monthly", priority: "0.6" },
  { loc: "/how-it-works", changefreq: "monthly", priority: "0.6" },
  { loc: "/pricing", changefreq: "monthly", priority: "0.6" },
  { loc: "/digital-journey", changefreq: "monthly", priority: "0.6" },
  { loc: "/offline-journey", changefreq: "monthly", priority: "0.6" },
  { loc: "/for-educators", changefreq: "monthly", priority: "0.6" },
  { loc: "/faq", changefreq: "monthly", priority: "0.6" },
  { loc: "/about", changefreq: "monthly", priority: "0.6" },
  { loc: "/privacy", changefreq: "yearly", priority: "0.3" },
  { loc: "/terms", changefreq: "yearly", priority: "0.3" },
];

function weeksForYear(year) {
  const file = path.join(ROOT, "public", year.wordListPath);
  const entries = JSON.parse(readFileSync(file, "utf8"));
  return [...new Set(entries.map((entry) => entry.weekOfYear).filter(Number.isInteger))].sort(
    (a, b) => a - b,
  );
}

const urls = [...STATIC_PAGES];

for (const year of config.years) {
  urls.push({ loc: `/${year.slug}`, changefreq: "weekly", priority: "0.8" });
  for (const week of weeksForYear(year)) {
    urls.push({ loc: `/${year.slug}/week/${week}`, changefreq: "monthly", priority: "0.6" });
  }
}

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(
    ({ loc, changefreq, priority }) =>
      `  <url>\n    <loc>${ORIGIN}${loc}</loc>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`,
  ),
  "</urlset>",
  "",
].join("\n");

writeFileSync(path.join(ROOT, "public", "sitemap.xml"), xml, "utf8");

const weekCount = urls.filter((url) => url.loc.includes("/week/")).length;
console.log(`sitemap.xml: ${urls.length} URLs (${weekCount} week pages)`);
