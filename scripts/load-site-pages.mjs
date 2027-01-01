// Loads src/lib/sitePages.js, which uses the app's own "@/..." imports, by
// bundling it with the webpack the build already has. Returns every page plus
// the functions that go with them.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const webpack = require("webpack");

export const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

export async function loadSitePages() {
  const out = path.join(ROOT, "node_modules", ".cache", "site-pages");
  await new Promise((resolve, reject) => {
    webpack(
      {
        mode: "development",
        devtool: false,
        target: "node",
        entry: path.join(ROOT, "src", "lib", "sitePages.js"),
        output: { path: out, filename: "site-pages.cjs", library: { type: "commonjs2" } },
        resolve: { alias: { "@": path.join(ROOT, "src") } },
      },
      (error, stats) => {
        if (error) reject(error);
        else if (stats.hasErrors()) reject(new Error(stats.toString("errors-only")));
        else resolve();
      },
    );
  });
  const { sitePages, fillTemplate } = require(path.join(out, "site-pages.cjs"));
  const config = readJson(path.join(PUBLIC, "data", "years.config.json"));
  const wordsByYear = Object.fromEntries(config.years.map((y) => [y.slug, readJson(path.join(PUBLIC, y.wordListPath))]));
  return { pages: sitePages({ config, wordsByYear }), fillTemplate };
}
