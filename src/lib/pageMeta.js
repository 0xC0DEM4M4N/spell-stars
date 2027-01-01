// Keeps the document's title, description and canonical link in step with
// the current route.
//
// React 19 can render <title> and <meta> into the page, but it appends them
// rather than replacing the tags that public/index.html already contains --
// which leaves two descriptions and two canonicals in <head>, and crawlers
// read the first (the generic default). Updating the existing tags keeps
// exactly one of each, and restores the build's defaults when the page
// unmounts or changes week.

import { useLayoutEffect } from "react";
import PAGES from "@/content/pages.json";
import { SITE_ORIGIN } from "@/lib/weekRoutes";

// What to go back to on a page that sets nothing. Not read from the document:
// each address is served with its own title (see sitePages.js).
const DEFAULTS = { ...PAGES["/"], canonical: SITE_ORIGIN + "/" };

function upsert(selector, create) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  return element;
}

export function usePageMeta({ title, description, canonical }) {
  // A layout effect, so the last page is tidied up before the next one sets its title.
  useLayoutEffect(() => {
    document.title = title;

    const descriptionTag = upsert('meta[name="description"]', () => {
      const meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      return meta;
    });
    descriptionTag.setAttribute("content", description);

    const canonicalTag = upsert('link[rel="canonical"]', () => {
      const link = document.createElement("link");
      link.setAttribute("rel", "canonical");
      return link;
    });
    canonicalTag.setAttribute("href", canonical);

    return () => {
      document.title = DEFAULTS.title;
      descriptionTag.setAttribute("content", DEFAULTS.description);
      canonicalTag.setAttribute("href", DEFAULTS.canonical);
    };
  }, [title, description, canonical]);
}
