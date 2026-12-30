import fs from "fs";
import path from "path";

// The handwriting only has the letters it needs. A clue or heading using any
// other letter stops the home page's drawing, so check them all here.
const read = (f) => fs.readFileSync(path.join(__dirname, "../..", f), "utf8");
const src = read("lib/pencil.js");
const lower = new Set([...src.matchAll(/[{,]'?([a-z.,])'?:\[\d/g)].map((m) => m[1]));
const upper = new Set([...src.matchAll(/[{,]([A-Z1-6]):\['M/g)].map((m) => m[1]));
const missing = (text) => [...text].filter((c) => c !== " " && !lower.has(c) && !upper.has(c));

describe("handwritten text on the home page", () => {
  test("every crossword clue can be written", () => {
    const block = src.match(/const CLUES=\{(.*?)\};/)[1];
    const clues = [...block.matchAll(/:'([^']+)'/g)].map((m) => m[1]);
    expect(clues.length).toBeGreaterThan(10);
    clues.forEach((c) => expect([c, missing(c)]).toEqual([c, []]));
  });

  test("every crossword answer has a clue", () => {
    const puz = JSON.parse(src.match(/const PUZ=(\{.*?\});/)[1]);
    const clued = [...src.match(/const CLUES=\{(.*?)\};/)[1].matchAll(/([a-z]+):'/g)].map((m) => m[1]);
    [...puz.cd[0], ...puz.cp[0]].forEach(([word]) => expect(clued).toContain(word));
  });
});
