import fs from "fs";
import path from "path";
import { buildWeeksForYear } from "../scope";

// Each word in the lists is tagged with the spelling rule it practises. This
// checks the rules that can be checked from the spelling alone, so a word put
// under the wrong rule is caught. (Rules about sounds can't be checked this way.)
const DATA = path.join(__dirname, "..", "..", "..", "public", "data");
const years = JSON.parse(fs.readFileSync(path.join(DATA, "years.config.json"), "utf8")).years;
const read = (slug) => JSON.parse(fs.readFileSync(path.join(DATA, slug, "words.json"), "utf8"));

const has = (re) => (w) => re.test(w);
const RULES = {
  "tch spelling": has(/tch/),
  "adding -ing, -ed, -er to verbs": has(/(ing|ed|er)$/),
  "adding -er and -est to adjectives": has(/(er|est)$/),
  "ai, oi digraphs": has(/ai|oi/),
  "ay, oy digraphs": has(/ay|oy/),
  "ar digraph": has(/ar/),
  "ee digraph": has(/ee/),
  "ir digraph": has(/ir/),
  "ur digraph": has(/ur/),
  "oa digraph": has(/oa/),
  "oe digraph": has(/oe/),
  "ou digraph": has(/ou/),
  "ew digraph": has(/ew/),
  "ue digraph": has(/ue/),
  "igh digraph": has(/igh/),
  "aw digraph": has(/aw/),
  "au digraph": has(/au/),
  "air digraph": has(/air/),
  "prefix un-": has(/^un/),
  "kn/gn at the start of words": has(/^(kn|gn)/),
  "wr at the start of words": has(/^wr/),
  "-le ending": has(/le$/),
  "-el ending": has(/el$/),
  "-al ending": has(/al$/),
  "-il ending": has(/il$/),
  "-ey for /i:/": has(/ey$/),
  "-tion ending": has(/tion(al)?$/),
  "prefix dis-": has(/^dis/),
  "prefix mis-": has(/^mis/),
  "prefix in- meaning 'not'": has(/^in/),
  "prefix in- becomes il- before l": has(/^il/),
  "prefix in- becomes im- before m/p": has(/^im/),
  "prefix in- becomes ir- before r": has(/^ir/),
  "prefix re- meaning again/back": has(/^re/),
  "prefix sub- meaning under": has(/^sub/),
  "prefix inter- meaning between/among": has(/^inter/),
  "prefix super- meaning above": has(/^super/),
  "prefix anti- meaning against": has(/^anti/),
  "prefix auto- meaning self/own": has(/^auto/),
  "suffix -ation added to verbs to form nouns": has(/ation$|ion$/),
  "suffix -ly added to adjectives to form adverbs": has(/ly$/),
  "suffix -ly: y changes to i for multi-syllable words": has(/ily$/),
  "suffix -ly: -le changes to -ly": has(/ly$/),
  "suffix -ly: -ic takes -ally instead": has(/ally$/),
  "suffix -ly exception words": has(/ly$/),
  "-sure ending for /ʒə/": has(/sure$/),
  "-ture ending for /tʃə/": has(/ture$/),
  "-sion ending for /ʒən/": has(/sion$/),
  "-tion ending after t/te": has(/tion$/),
  "-ssion ending after ss/mit": has(/ssion$/),
  "-sion ending after d/se": has(/sion$/),
  "-cian ending after c/cs": has(/cian$/),
  "the /g/ sound spelt -gue (French origin)": has(/gue$/),
  "the /k/ sound spelt -que (French origin)": has(/que$/),
  "the /s/ sound spelt sc (Latin origin)": has(/sc/),
  "endings that sound like /ʃəs/: -cious": has(/cious$/),
  "endings that sound like /ʃəs/: -tious": has(/tious$/),
  "endings that sound like /ʃəl/: -cial after a vowel": has(/cial$/),
  "endings that sound like /ʃəl/: -tial after a consonant": has(/tial$/),
  "-ant/-ance words (related to /æ/ or /eɪ/ sound)": has(/an(t|ce|cy)$/),
  "-ent/-ence words (after soft c, soft g, or qu)": has(/en(t|ce|cy)$/),
  "-ant/-ent words that must simply be learnt": has(/(an|en)(t|ce)$/),
  "-able ending (related word ends in -ation)": has(/able$/),
  "-able ending, keeping the soft c/g": has(/able$/),
  "-able ending, complete root word can be heard": has(/able$/),
  "-ible ending, no complete root word heard": has(/ible$/),
  "-ible ending, sometimes a complete word is heard": has(/ible$/),
  "the letter-string ough": has(/ough/),
  "suffix -ous": has(/ous$/),
  "suffix -ous (no obvious root word)": has(/ous$/),
  "suffix -ous (-our changes to -or)": has(/orous$/),
  "suffix -ous (keeping the soft g)": has(/geous$/),
  "suffix -ous spelt i for /iː/": has(/ious$/),
  "suffix -ous spelt e for /iː/": has(/eous$/),
  "doubling r before a vowel suffix on -fer words (still stressed)": has(/ferr/),
  "no doubling on -fer words when the -fer is no longer stressed": has(/fer(ence|ee|able|ed|ing)/),
  "hyphens joining a prefix to a root word": has(/-/),
  "words ending -y": has(/y$/),
  "adding -es to words ending in -y": has(/ies$/),
  "adding -ed/-er/-est to words ending -y": has(/(ied|ier|iest)$/),
  "adding -ing to words ending -y (no change)": has(/ying$/),
  "-y for /aɪ/ at the end of words": has(/y$/),
  "suffixes -ment, -ness, -ful, -less, -ly": has(/(ment|ness|ful|less|ly)$/),
  "possessive apostrophe (singular nouns)": has(/'s$/),
  "possessive apostrophe with plural words": has(/s'$/),
  "possessive apostrophe with an irregular plural": has(/'s$/),
  "contractions": has(/'/),
};

describe("every word follows the rule it is tagged with", () => {
  test.each(years.map((y) => [y.slug]))("%s", (slug) => {
    const wrong = [];
    for (const e of read(slug)) {
      const check = RULES[e.focus];
      if (check && !check(e.word.toLowerCase())) wrong.push(`${e.word} (${e.focus}, week ${e.weekOfYear})`);
    }
    expect(wrong).toEqual([]);
  });
});

describe("a week lists every rule its words follow", () => {
  test.each(years.map((y) => [y.slug, y.totalWeeks]))("%s", (slug, totalWeeks) => {
    const entries = read(slug);
    for (const week of buildWeeksForYear(entries, totalWeeks)) {
      const items = week.words || week.letters;
      expect(new Set(week.focuses)).toEqual(new Set(items.map((e) => e.focus).filter(Boolean)));
      // The rule most of the week's words follow comes first.
      const count = (f) => items.filter((e) => e.focus === f).length;
      expect(count(week.focuses[0])).toBe(Math.max(...week.focuses.map(count)));
    }
  });
});
