// Printable versions of the word games, one sheet each (with an answers page),
// for a week or a lesson. They build the same questions as the games on screen
// (lib/wordGames.js). Importing this file adds them to the print menu's formats
// (see SECTION_BUILDERS in printSheets.js), as "game-spot", "game-gap" and so on.
import { SECTION_BUILDERS, answersPlace, escapeHtml, printFooter, printHeader, wrapDocument } from "@/lib/printSheets";
import {
  buildBuilderQuestions, buildGapQuestions, buildHangmanRounds, buildMatchSet, buildMemoryDeck, buildMissingRounds, buildOddQuestions,
  buildScrambleRounds, buildSpotQuestions, shuffle,
} from "@/lib/wordGames";

const SIZE = 8;
const e = escapeHtml;

const STYLE = `
.g-how{margin-top:16px;font-size:12.5px;font-weight:500;line-height:1.5}
.g-list{list-style:none;margin-top:14px;counter-reset:g}
.g-list>li{counter-increment:g;position:relative;padding:9px 0 9px 34px;border-bottom:1px solid var(--line);break-inside:avoid}
.g-list>li::before{content:counter(g);position:absolute;left:0;top:9px;width:24px;height:24px;border-radius:50%;background:var(--navy);color:#fff;font-weight:700;font-size:11px;display:flex;align-items:center;justify-content:center}
.g-list.tight>li{padding-top:6px;padding-bottom:6px}
.g-list.tight>li::before{top:6px}
.g-list.tight .g-line{margin-top:2px}
.g-s{font-size:14.5px;line-height:1.5}
.g-clue{font-size:10.5px;color:var(--muted);margin-top:2px}
.g-line{display:flex;align-items:flex-end;gap:8px;margin-top:8px;font-size:10px;color:var(--muted)}
.g-line i{flex:1;border-bottom:1.3px solid var(--ink);height:18px}
.g-opts{display:flex;flex-wrap:wrap;gap:8px 26px;margin-top:8px;font-size:14px;font-weight:600}
.g-opts span{padding:2px 8px}
.g-eq{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:15px;font-weight:700}
.g-eq b{border:1.5px solid var(--ink);border-radius:8px;padding:3px 10px}
.g-eq i{flex:1;min-width:120px;border-bottom:1.3px solid var(--ink);height:22px}
.g-letters{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}
.g-letters b{width:28px;height:28px;border:1.5px solid var(--ink);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:15px}
.g-boxes{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}
.g-boxes b{width:28px;height:32px;border:1.5px solid var(--ink);display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700}
.g-boxes b.gap{background:#eef3f7}
.g-ans{columns:2;column-gap:28px;margin-top:16px;font-size:12px;line-height:1.9}
.g-ans li{break-inside:avoid}
.g-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:0;margin-top:14px}
.g-card{height:44mm;border:1.2px dashed var(--ink);padding:5mm;display:flex;align-items:center;justify-content:center;text-align:center;position:relative}
.g-card.w{font-size:19px;font-weight:800}
.g-card.m{font-size:11.5px;line-height:1.35}
.g-card small{position:absolute;right:4px;top:3px;font-size:7px;color:var(--muted)}
.g-match{margin-top:12px}
.g-match>div{display:grid;grid-template-columns:54mm 1fr 92mm;align-items:center;min-height:19mm;break-inside:avoid}
.g-match .w,.g-match .m{display:flex;align-items:center;gap:10px}
.g-match .w{justify-content:space-between;font-size:18px;font-weight:700}
.g-match .m{grid-column:3;font-size:13px;line-height:1.4}
.g-match .w span{min-width:0;overflow-wrap:anywhere}
.g-match i{flex:none;width:11px;height:11px;border:2px solid var(--ink);border-radius:50%}
.g-hang{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-top:14px}
.g-hang>div{border:1px solid var(--line);border-radius:10px;padding:10px 12px;break-inside:avoid}
.g-stars{display:flex;gap:4px;margin-top:8px;font-size:17px;line-height:1}
.g-abc{margin-top:8px;font-size:10.5px;letter-spacing:.18em;word-break:break-all;color:var(--ink)}
.g-name{display:flex;gap:30px;margin-top:14px;font-size:10px;color:var(--muted)}
.g-name span{flex:1;border-bottom:1px solid var(--ink);padding-bottom:1px}
`;

const clueOf = (entry) => e(entry.definition || "");
const nameLine = '<div class="g-name"><span>Name:</span><span>Date:</span></div>';

// The sheet and its answers page, or a note if there is nothing to make it from.
function make(eyebrow, o, items, { how, footer, answers, extra = "", used = items.map((q) => q.entry) }) {
  const head = printHeader({ eyebrow, title: o.title, topic: o.topic, meta: o.meta, version: o.version });
  if (!items.length) {
    return {
      style: STYLE,
      body: `${head}<p class="g-how">There are not enough suitable words here for this game.</p>${printFooter(eyebrow)}`,
    };
  }
  return {
    style: STYLE,
    body: `${head}${nameLine}<p class="g-how">${how}</p>${extra}${printFooter(footer)}`,
    answersHtml: answers,
    used,
    extraPages: answers ? [`${printHeader({ eyebrow: `${eyebrow} answers`, title: o.title, topic: o.topic, meta: o.meta })}${answers}${printFooter("Answers")}`] : [],
  };
}

const list = (html, tight) => `<ol class="g-list${tight ? " tight" : ""}">${html.join("")}</ol>`;
const answerList = (html) => `<ol class="g-ans">${html.map((h) => `<li>${h}</li>`).join("")}</ol>`;
const sentence = (tokens) => e(tokens.map((t) => t.text).join(" "));

const SHEETS = {
  spot(o) {
    const qs = buildSpotQuestions(o.words, { count: SIZE, known: o.known });
    const items = qs.map((q) => `<li><p class="g-s">${sentence(q.tokens)}</p><div class="g-line"><span>Write the word correctly:</span><i></i></div></li>`);
    return make("Spot the mistake", o, qs, {
      how: "One word in each sentence is spelt wrong. <b>Circle</b> it, then write it correctly on the line.",
      footer: `Spot the mistake. The answers are ${answersPlace(o)}.`,
      extra: list(items),
      answers: answerList(qs.map((q) => `<b>${e(q.answer)}</b> (not ${e(q.wrong)})`)),
    });
  },

  gap(o) {
    const qs = buildGapQuestions(o.words, { count: SIZE, known: o.known });
    const items = qs.map(
      (q) =>
        `<li><p class="g-s">${e(q.before)}<b>&nbsp;______________&nbsp;</b>${e(q.after)}</p><div class="g-opts">${q.options.map((opt, i) => `<span>${"abc"[i]}) ${e(opt)}</span>`).join("")}</div></li>`,
    );
    return make("Fill the gap", o, qs, {
      how: "Circle the spelling that finishes each sentence.",
      footer: `Fill the gap. The answers are ${answersPlace(o)}.`,
      extra: list(items),
      answers: answerList(qs.map((q) => `<b>${"abc"[q.options.indexOf(q.answer)]}) ${e(q.answer)}</b>`)),
    });
  },

  builder(o) {
    const qs = buildBuilderQuestions(o.words, o.pool, o.morphology, { count: SIZE });
    const items = qs.map(
      (q) =>
        `<li><div class="g-eq">${q.parts.map((p, i) => `${i ? "<span>+</span>" : ""}<b>${e(p)}</b>`).join("")}<span>=</span><i></i></div>${q.entry.definition ? `<p class="g-clue">Clue: ${clueOf(q.entry)}</p>` : ""}</li>`,
    );
    return make("Word builder", o, qs, {
      how: "Put the pieces together and write the new word. Watch the spelling!",
      footer: `Word builder. The answers are ${answersPlace(o)}.`,
      extra: list(items),
      answers: answerList(qs.map((q) => `<b>${e(q.answer)}</b>${q.rule ? ` (${e(q.rule)})` : ""}`)),
    });
  },

  scramble(o) {
    const qs = buildScrambleRounds(o.words, { count: SIZE });
    const items = qs.map(
      (q) =>
        `<li><div class="g-letters">${q.letters.map((l) => `<b>${e(l.ch)}</b>`).join("")}</div>${q.entry.definition ? `<p class="g-clue">Clue: ${clueOf(q.entry)}</p>` : ""}<div class="g-line"><span>The word is:</span><i></i></div></li>`,
    );
    return make("Scramble and snap", o, qs, {
      how: "The letters in each word have been jumbled up. Put them in order and write the word.",
      footer: `Scramble and snap. The answers are ${answersPlace(o)}.`,
      extra: list(items, true),
      answers: answerList(qs.map((q) => `<b>${e(q.answer)}</b>`)),
    });
  },

  missing(o) {
    const qs = buildMissingRounds(o.words, { count: SIZE });
    const items = qs.map(
      (q) =>
        `<li><div class="g-boxes">${[...q.answer].map((ch, i) => (q.blanks.includes(i) ? '<b class="gap"></b>' : `<b>${e(ch)}</b>`)).join("")}</div>${q.entry.definition ? `<p class="g-clue">Clue: ${clueOf(q.entry)}</p>` : ""}</li>`,
    );
    return make("Missing letters", o, qs, {
      how: "Some letters have gone missing. Write them in the empty boxes.",
      footer: `Missing letters. The answers are ${answersPlace(o)}.`,
      extra: list(items),
      answers: answerList(qs.map((q) => `<b>${e(q.answer)}</b>`)),
    });
  },

  memory(o) {
    const deck = buildMemoryDeck(o.words, { pairs: 6 });
    const cards = deck.map((c) => `<div class="g-card ${c.kind === "word" ? "w" : "m"}"><small>${c.pair + 1}</small>${e(c.text)}</div>`);
    return make("Memory match", o, deck, {
      how: "Cut out the cards. Turn them face down and mix them up. Take turns to turn over two: can you match each word with its meaning? The small numbers on the corners show which cards go together.",
      footer: "Memory match. Cut along the dashed lines.",
      used: deck.filter((c) => c.kind === "word").map((c) => c.entry),
      extra: `<div class="g-cards">${cards.join("")}</div>`,
    });
  },

  match(o) {
    const { words, meanings } = buildMatchSet(o.words, { count: SIZE });
    const rows = words.map((w, i) => `<div><p class="w"><span>${e(w.text)}</span><i></i></p><p class="m"><i></i><span>${e(meanings[i])}</span></p></div>`);
    return make("Match the meaning", o, words, {
      how: "Draw a line from the dot next to each word to the dot next to its meaning. Use a ruler if you have one.",
      footer: `Match the meaning. The answers are ${answersPlace(o)}.`,
      extra: `<div class="g-match">${rows.join("")}</div>`,
      answers: `<ol class="g-ans" style="columns:1">${words.map((w) => `<li><b>${e(w.text)}</b>: ${e(meanings[w.answer])}</li>`).join("")}</ol>`,
    });
  },

  odd(o) {
    // Another version of the same rows: shuffle what is already chosen.
    const qs = o.oddRows
      ? shuffle(o.oddRows).map((q) => ({ ...q, options: shuffle(q.options) }))
      : buildOddQuestions(o.words, o.pool, { count: SIZE });
    const items = qs.map(
      (q) =>
        `<li><div class="g-opts" style="margin-top:0">${q.options.map((w) => `<span>${e(w)}</span>`).join("")}</div><div class="g-line"><span>Why?</span><i></i></div></li>`,
    );
    return make("Odd one out", o, qs, {
      used: qs,
      how: "Three of the words in each row follow the same spelling rule. <b>Circle</b> the odd one out, then say why.",
      footer: `Odd one out. The answers are ${answersPlace(o)}.`,
      extra: list(items),
      answers: answerList(qs.map((q) => `<b>${e(q.answer)}</b>: ${e(q.oddRule)}. The others: ${e(q.rule)}.`)),
    });
  },

  hangman(o) {
    const rounds = buildHangmanRounds(o.words, { count: 6 });
    const star = "&#9734;";
    const cells = rounds.map(
      (r, i) =>
        `<div><b>${i + 1}</b>${r.entry.definition ? `<p class="g-clue">Clue: ${clueOf(r.entry)}</p>` : ""}<div class="g-boxes" style="margin-top:8px">${[...r.answer].map(() => "<b></b>").join("")}</div><div class="g-stars" aria-hidden="true">${star.repeat(6)}</div><p class="g-abc">a b c d e f g h i j k l m n o p q r s t u v w x y z</p></div>`,
    );
    return make("Star hangman", o, rounds, {
      how: `Play with a partner. Your partner reads out the clue and the number of letters. Guess a letter: if it is in the word, your partner writes it in the boxes. If not, cross out a star. Cross off each letter you have guessed. Save the stars to win! Your partner finds the words ${answersPlace(o)}.`,
      footer: `Star hangman. The words are ${answersPlace(o)}.`,
      extra: `<div class="g-hang">${cells.join("")}</div>`,
      answers: answerList(rounds.map((r) => `<b>${e(r.answer)}</b>`)),
    });
  },
};

export const GAME_SHEETS = [
  { id: "spot", label: "Spot the mistake" },
  { id: "gap", label: "Fill the gap" },
  { id: "builder", label: "Word builder" },
  { id: "missing", label: "Missing letters" },
  { id: "scramble", label: "Scramble and snap" },
  { id: "memory", label: "Memory match (cut-out cards)" },
  { id: "match", label: "Match the meaning (draw a line)" },
  { id: "odd", label: "Odd one out" },
  { id: "hangman", label: "Star hangman" },
];

// Add each to the formats the print menu can combine.
for (const { id } of GAME_SHEETS) {
  SECTION_BUILDERS[`game-${id}`] = (opts) => SHEETS[id]({ known: new Set(), morphology: {}, pool: [], ...opts });
}

/** One game's sheet as a complete document, ready for openPrintWindow. */
export function buildGameSheet(id, opts) {
  const { style, body, extraPages = [] } = SECTION_BUILDERS[`game-${id}`](opts);
  const pages = [body, ...extraPages].map((html) => `<div class="sheet-page">${html}</div>`).join("");
  return wrapDocument(`${GAME_SHEETS.find((g) => g.id === id).label} – ${opts.title}`, style, pages);
}
