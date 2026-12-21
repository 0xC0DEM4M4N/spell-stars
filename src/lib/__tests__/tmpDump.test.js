import fs from "fs";
import path from "path";
import { GAME_SHEETS, buildGameSheet } from "../gameSheets";
const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(DATA, p), "utf8"));
test("dump", () => {
  const year3 = read("year3/words.json").filter((e) => e.contentType === "word");
  const opts = { title: "Week 12", topic: "NC Appendix 1 statutory word list (Years 3/4)", meta: "Autumn term · W/C 16 Nov 2026", words: year3.filter((e) => e.weekOfYear === 12), pool: year3.filter((e) => e.weekOfYear <= 12), morphology: read("morphology.json"), known: new Set(Object.keys(read("vocab.json").words)) };
  for (const g of GAME_SHEETS) fs.writeFileSync("/private/tmp/claude-501/s/833184728836/scratchpad/sheets/" + g.id + ".html", buildGameSheet(g.id, opts).replace(/<\/title>/, "</title><base href='http://127.0.0.1:4179/'>"));
});
