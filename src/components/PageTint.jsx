import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

// Which colour sits behind each part of the site (the colours are in
// styles/tokens.css). Anything not listed is a year page.
const TINTS = {
  lessons: ["make", "rules", "build", "custom", "series", "shared"],
  progress: ["progress", "classes", "school", "join"],
  guides: ["how-it-works", "for-educators", "faq", "about", "pricing", "digital-journey", "offline-journey", "word-origins"],
  more: ["whats-new", "feedback", "sync", "account", "privacy", "terms", "admin"],
};

export function tintFor(pathname) {
  const first = pathname.split("/")[1] || "";
  return Object.keys(TINTS).find((tint) => TINTS[tint].includes(first)) || "years";
}

export function PageTint() {
  const { pathname } = useLocation();
  // Before paint, so a page never flashes the last page's colour.
  useLayoutEffect(() => {
    document.documentElement.dataset.tint = tintFor(pathname);
  }, [pathname]);
  return null;
}
