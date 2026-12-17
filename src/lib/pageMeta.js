// Keeps the document's title, description and canonical link in step with
// the current route.
//
// React 19 can render <title> and <meta> into the page, but it appends them
// rather than replacing the tags that public/index.html already contains --
// which leaves two descriptions and two canonicals in <head>, and crawlers
// read the first (the generic default). Updating the existing tags keeps
// exactly one of each, and restores the build's defaults when the page
// unmounts or changes week.

import { useEffect } from "react";

function readDefaults() {
  if (typeof document === "undefined") {
    return { title: "", description: "", canonical: "" };
  }
  return {
    title: document.title,
    description:
      document.head.querySelector('meta[name="description"]')?.getAttribute("content") || "",
    canonical:
      document.head.querySelector('link[rel="canonical"]')?.getAttribute("href") || "",
  };
}

// Captured when the bundle first runs, before any route changes it, so a
// later unmount can put index.html's values back.
const DEFAULTS = readDefaults();

function upsert(selector, create) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = create();
    document.head.appendChild(element);
  }
  return element;
}

export function usePageMeta({ title, description, canonical }) {
  useEffect(() => {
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
      if (DEFAULTS.description) descriptionTag.setAttribute("content", DEFAULTS.description);
      else descriptionTag.remove();
      if (DEFAULTS.canonical) canonicalTag.setAttribute("href", DEFAULTS.canonical);
      else canonicalTag.remove();
    };
  }, [title, description, canonical]);
}
