import fs from "fs";
import path from "path";
import { SUBPROCESSORS, activeSubprocessors } from "@/legal/subprocessors";

const root = path.resolve(__dirname, "../../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

function sourceFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      if (name !== "__tests__") sourceFiles(full, out);
    } else if (/\.(js|jsx|css)$/.test(name)) out.push(full);
  }
  return out;
}

describe("third-party list", () => {
  it("describes every entry fully", () => {
    for (const s of SUBPROCESSORS) {
      expect(s.id && s.name && s.purpose && s.data && s.when).toBeTruthy();
    }
  });

  it("only includes AI and accounts services in builds that have them", () => {
    const ids = (opts) => activeSubprocessors(opts).map((s) => s.id);
    expect(ids({})).not.toContain("cloudflare-ai");
    expect(ids({})).not.toContain("supabase");
    expect(ids({ aiOn: true, accountsOn: true })).toEqual(expect.arrayContaining(["cloudflare-ai", "supabase"]));
  });
});

describe("nothing reaches a third party before consent", () => {
  const html = read("public/index.html");

  it("loads no outside script or stylesheet from the page itself", () => {
    expect(html).not.toMatch(/<script[^>]+\bsrc=["']https?:/i);
    expect(html).not.toMatch(/<link[^>]+href=["']https?:\/\/(?!spell-stars)/i);
  });

  it("only adds Google and Cloudflare analytics inside the consent loader", () => {
    const loader = html.slice(html.indexOf("spellStarsLoadAnalytics = function"));
    expect(loader).toContain("googletagmanager.com");
    expect(loader).toContain("cloudflareinsights.com");
    const beforeLoader = html.slice(0, html.indexOf("spellStarsLoadAnalytics = function"));
    expect(beforeLoader).not.toMatch(/googletagmanager|cloudflareinsights/);
  });

  it("serves fonts from this site, not Google or a CDN", () => {
    const hits = sourceFiles(path.join(root, "src")).filter((f) =>
      /fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr/.test(fs.readFileSync(f, "utf8")),
    );
    expect(hits).toEqual([]);
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });
});
