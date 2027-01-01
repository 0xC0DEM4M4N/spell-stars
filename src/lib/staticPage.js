// Every address is served with a plain copy of its own words already in the
// HTML (see sitePages.js). It stays on screen until the app has drawn the real
// page, so there is something to read while it loads, then it goes.
export function handOverStaticPage(doc = document) {
  const copy = doc.getElementById("static-page");
  const root = doc.getElementById("root");
  if (!copy || !root) return;
  const ready = () => {
    if (!root.querySelector("main")) return false;
    copy.remove();
    return true;
  };
  if (ready()) return;
  const observer = new MutationObserver(() => ready() && observer.disconnect());
  observer.observe(root, { childList: true, subtree: true });
}
