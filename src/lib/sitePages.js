// Every public page as plain HTML: its title, description and real words. Used
// when the site is built (scripts/generate-sitemap.mjs and prerender.mjs), so a
// search engine or link preview gets each page without running any script.
//
// Pages list only what the page itself shows. Adding a page to PAGES, or a year
// or week to the word data, adds it here and to the sitemap.
import PAGES from "@/content/pages.json";
import { FAQS } from "@/content/siteContent";
import { clampText, infoTitle, weekSeo, yearSeo } from "@/lib/pageSeo";
import { buildWeeksForYear } from "@/lib/scope";
import { SITE_ORIGIN, weekPath } from "@/lib/weekRoutes";

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const escapeHtml = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
const e = escapeHtml;

const link = (to, text) => `<a href="${e(to)}">${e(text)}</a>`;
const list = (items) => `<ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>`;
const capitalise = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * `config` is years.config.json and `wordsByYear` maps each slug to its
 * words.json. Returns [{ path, title, description, canonical, body, content }];
 * `content` is what the page says, without markup, for telling when it changed.
 */
export function sitePages({ config, wordsByYear }) {
  const years = list(config.years.map((y) => link(`/${y.slug}`, `${y.label} spelling lists`)));
  const pages = [];
  const add = (path, { title, description }, heading, main, content) =>
    pages.push({
      path,
      title,
      description,
      canonical: SITE_ORIGIN + path,
      body: `<p>${link("/", "Startling Spelling")}</p><h1>${e(heading)}</h1>${main}`,
      content: JSON.stringify(content),
    });

  for (const [path, page] of Object.entries(PAGES)) {
    const { description, heading, intro } = page;
    const title = path === "/" ? page.title : infoTitle(page.title);
    const faqs = path === "/faq" ? FAQS.map(({ q, a }) => `<h2>${e(q)}</h2><p>${e(a)}</p>`).join("") : "";
    const more = path === "/" ? `<h2>More</h2>${list(Object.entries(PAGES).filter(([to]) => to !== "/").map(([to, p]) => link(to, p.heading)))}` : "";
    add(path, { title, description }, heading, `<p>${e(intro || description)}</p>${faqs}<h2>Pick a year</h2>${years}${more}`, [page, faqs]);
  }

  for (const year of config.years) {
    const weeks = buildWeeksForYear(wordsByYear[year.slug], year.totalWeeks);
    const nameOf = (w) => `Week ${w.week}${w.focus ? `: ${clampText(w.focus, 90)}` : ""}`;
    const seo = yearSeo(year.label);
    const terms = [...new Set(weeks.map((w) => w.term))];
    add(
      `/${year.slug}`,
      seo,
      `${year.label} spelling lists`,
      `<p>${e(seo.description)}</p>${terms
        .map((term) => `<h2>${e(capitalise(term))} term</h2>${list(weeks.filter((w) => w.term === term).map((w) => link(weekPath(year.slug, w.week), nameOf(w))))}`)
        .join("")}<h2>Other years</h2>${years}`,
      weeks.map((w) => [w.week, w.term, w.focus]),
    );

    weeks.forEach((week, i) => {
      const entries = week.words || week.letters;
      const sounds = week.kind === "letters";
      const near = [weeks[i - 1], weeks[i + 1]].filter(Boolean);
      add(
        weekPath(year.slug, week.week),
        weekSeo(year.label, week),
        `${year.label} ${sounds ? "phonics" : "spelling list"} — Week ${week.week}`,
        `<p>${e(capitalise(week.term))} term. ${e(week.focuses.join(" · "))}</p><h2>${sounds ? "Sounds" : "Words"} this week</h2>${list(
          entries.map((x) => `<strong>${e(x.word || x.prompt)}</strong>${x.definition ? `: ${e(x.definition)}` : ""}${x.exampleSentence ? ` <em>${e(x.exampleSentence)}</em>` : ""}`),
        )}<h2>More ${e(year.label)} weeks</h2>${list([...near.map((w) => link(weekPath(year.slug, w.week), nameOf(w))), link(`/${year.slug}`, `All ${year.label} weeks`)])}`,
        [week.term, week.focuses, entries.map((x) => [x.word || x.prompt, x.definition, x.exampleSentence])],
      );
    });
  }
  return pages;
}

const swap = (html, pattern, value) => {
  const found = html.match(new RegExp(pattern.source, `${pattern.flags}g`)) || [];
  if (found.length !== 1) throw new Error(`Expected one ${pattern} in index.html, found ${found.length}`);
  return html.replace(pattern, (_, before, after) => before + value + after);
};

/** The built index.html with one page's own title, tags and words in it. */
export function fillTemplate(html, page) {
  const title = e(page.title);
  const description = e(page.description);
  let out = swap(html, /(<title>)[^<]*(<\/title>)/, title);
  out = swap(out, /(<meta name="description" content=")[^"]*(")/, description);
  out = swap(out, /(<link rel="canonical" href=")[^"]*(")/, e(page.canonical));
  out = swap(out, /(<meta property="og:title" content=")[^"]*(")/, title);
  out = swap(out, /(<meta property="og:description" content=")[^"]*(")/, description);
  out = swap(out, /(<meta property="og:url" content=")[^"]*(")/, e(page.canonical));
  out = swap(out, /(<meta name="twitter:title" content=")[^"]*(")/, title);
  out = swap(out, /(<meta name="twitter:description" content=")[^"]*(")/, description);
  // Addresses with no page of their own (a lesson in this browser, say) are
  // served the home page's file, and offline the last page seen. Neither
  // should flash the wrong words, so the copy goes unless the address matches.
  const guard = `<script>if((location.pathname.replace(/\\/+$/,"")||"/")!==${JSON.stringify(page.path)})document.getElementById("static-page").remove()</script>`;
  return swap(out, /()(<div id="root"><\/div>)/, `<div id="static-page" class="static-page">${page.body}</div>${guard}`);
}
