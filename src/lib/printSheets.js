// Printable worksheet HTML, generated for a new browser tab and sent
// straight to window.print() — same approach as WordSearch.jsx's
// original print button, generalised to the other sheet types a
// weekly/term print menu can produce. Each sheet type is built as a
// {style, body} "section" internally so several can be combined into
// one print job (one page per section) when more than one format is
// picked at once.
//
// Visual language follows the Startling Spelling print style guide: the
// handwritten logo in black on white, with the sheet's identifier on the
// right, set entirely in Lexend: heavy weights for headings, regular for
// body copy, small tracked uppercase for labels. Type is size-specific (tighter tracking
// and leading as text grows), and every emphasis survives black-and-white
// printing: bold + underline, never colour alone.

import { buildDirections, buildGrid } from "@/lib/wordSearchGrid";
import { buildCrossword } from "@/lib/crossword";
import { PRINT_LOGO_SVG } from "@/lib/logoSvg";

// The print tab is a blank document, so the font files need absolute web
// addresses. They come from this site's own /fonts folder, never a third party.
function fontFaces() {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return [400, 500, 600, 700, 800]
    .map(
      (w) =>
        `@font-face{font-family:"Lexend";src:url("${origin}/fonts/lexend-${w}.woff2") format("woff2");font-weight:${w};font-style:normal;font-display:swap}`,
    )
    .join("");
}

// Lucide outline icons for the Look-Say-Cover-Write-Check strip, inlined
// so the print tab needs no icon library.
const iconSvg = (paths) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const LSCWC_STEPS = [
  { step: "Look", hint: "at the word", icon: iconSvg('<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></path><circle cx="12" cy="12" r="3"></circle>') },
  { step: "Say", hint: "it out loud", icon: iconSvg('<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"></path>') },
  { step: "Cover", hint: "it up", icon: iconSvg('<path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"></path><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"></path><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"></path><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"></path>') },
  { step: "Write", hint: "it from memory", icon: iconSvg('<path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></path><path d="m15 5 4 4"></path>') },
  { step: "Check", hint: "it's right", icon: iconSvg('<circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path>') },
];

const BASE_STYLES = `
:root{--ink:#0b1220;--navy:#070a13;--primary:#09c4dc;--primary-deep:#067a8a;--amber:#fbbf24;--muted:#64748b;--line:#d8dee8;--dot:#9aa5b1}
*{box-sizing:border-box;margin:0;padding:0}
@page{size:A4;margin:12mm 14mm 14mm}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font-family:'Lexend',system-ui,-apple-system,'Segoe UI',sans-serif;background:#fff;color:var(--ink);-webkit-font-smoothing:antialiased;line-height:1.5}
.sheet-page + .sheet-page{break-before:page;page-break-before:always}

/* Header: black line art on white, to use as little ink as possible */
.site-header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;border-bottom:2px solid var(--ink);padding-bottom:10px}
.logo svg{display:block;width:240px;height:auto}
.tagline{margin-top:6px;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:500;font-size:9px;color:#475569}
.sheet-badge{text-align:right;flex-shrink:0}
.badge-title{font-family:'Lexend',system-ui,sans-serif;font-weight:800;font-size:22px;line-height:1.1;letter-spacing:-.015em;color:var(--ink);white-space:nowrap}
.badge-kind{margin-top:4px;font-family:'Lexend',system-ui,sans-serif;font-weight:500;font-size:11px;color:#475569}

.badge-version{display:inline-block;margin-top:5px;padding:1px 10px;border:1.5px solid var(--ink);border-radius:999px;font-weight:700;font-size:11px;line-height:1.5;color:var(--ink)}

/* Title block: focus reads first, then the small facts */
.focus{margin-top:20px;font-family:'Lexend',system-ui,sans-serif;font-weight:800;font-size:21px;line-height:1.15;letter-spacing:-.02em;text-wrap:balance;border-left:3px solid var(--primary);padding-left:12px}
.meta{margin-top:8px;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:500;font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font-variant-numeric:tabular-nums}
.label{font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:600;font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;margin-top:24px}

/* Footer */
footer{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:22px;padding-top:10px;border-top:1px solid var(--line);font-size:9px;font-weight:500;color:var(--muted)}
footer .credit{font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.04em}
`;

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function highlightWord(sentence, word) {
  if (!sentence) return "";
  const escapedSentence = escapeHtml(sentence);
  const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${escapedWord})`, "gi");
  return escapedSentence.replace(re, '<strong class="hl">$1</strong>');
}

// The sheet's identifier ("Week 04", "Autumn term") sits at the right of
// the header, with the sheet type as a small caption
// beneath it; the week's focus/topic becomes the heading under it.
// `version` ("Version A") is only given when a sheet is printed in several versions.
export function printHeader({ eyebrow, title, topic, meta, version }) {
  return `
<header class="site-header">
  <div class="brand-block">
    <div class="logo">${PRINT_LOGO_SVG}</div>
    <div class="tagline">Free UK primary spelling practice &middot; spell-stars.thebuddinglearner.com</div>
  </div>
  <div class="sheet-badge">
    <h1 class="badge-title">${escapeHtml(title)}</h1>
    <div class="badge-kind">${escapeHtml(eyebrow)}</div>
    ${version ? `<div class="badge-version">${escapeHtml(version)}</div>` : ""}
  </div>
</header>
${topic ? `<p class="focus">${escapeHtml(topic)}</p>` : ""}
${meta ? `<p class="meta">${escapeHtml(meta)}</p>` : ""}`;
}

// The Look-Say-Cover-Write-Check reminder strip: one icon per step, so a
// child can follow it without needing to read fluently yet.
export function lscwcReminder() {
  const items = LSCWC_STEPS.map(
    ({ step, hint, icon }) => `
    <div class="lscwc-step">
      <span class="lscwc-icon">${icon}</span>
      <span class="lscwc-text"><b>${step}</b> ${hint}</span>
    </div>`,
  ).join("");
  return `<div class="lscwc"><p class="label" style="margin-top:0">Look, cover, write, check</p><div class="lscwc-row">${items}</div></div>`;
}

const LSCWC_STYLES = `
.lscwc{margin-top:16px}
.lscwc-row{display:flex;flex-wrap:wrap;gap:10px 18px}
.lscwc-step{display:flex;align-items:center;gap:7px;flex:1 1 150px}
.lscwc-icon{flex-shrink:0;width:26px;height:26px;border-radius:999px;border:1.5px solid var(--primary-deep);color:var(--primary-deep);display:flex;align-items:center;justify-content:center}
.lscwc-icon svg{width:15px;height:15px}
.lscwc-text{font-size:10.5px;line-height:1.3;color:var(--muted)}
.lscwc-text b{color:var(--ink);font-weight:700}
`;

export function printFooter(text) {
  return `<footer><span>${escapeHtml(text)}</span><span class="credit">&copy; Startling Spelling &mdash; free to print and share</span></footer>`;
}

export function wrapDocument(docTitle, style, body) {
  return `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>${escapeHtml(docTitle)}</title><style>${fontFaces()}${BASE_STYLES}${style}</style></head><body>${body}</body></html>`;
}

/** Where a sheet says its answers are: straight after it, or together at the end. */
export const answersPlace = (o) => (o.version ? "at the end" : "on the next page");

// Opens a new tab, writes the given HTML into it and triggers the print
// dialog once it's rendered. Waits for the page's web fonts so the sheet
// never prints in a fallback face; gives up after 1.5s so a slow or
// offline connection still prints (with the system-font fallbacks).
// `html` can also be a function that makes it, for sheets that take a while:
// the tab opens straight away (a later one would be blocked as a pop-up) and
// says so while they are made.
export function openPrintWindow(html) {
  const win = window.open("", "_blank");
  if (!win) return;
  if (typeof html === "function") {
    win.document.write('<!DOCTYPE html><html lang="en-GB"><title>Making your sheets</title><body style="font:600 20px system-ui,sans-serif;padding:40px"><p role="status">Making your sheets…</p></body></html>');
    win.document.close();
    window.setTimeout(() => {
      if (win.closed) return;
      let made;
      try {
        made = html();
      } catch (err) {
        made = null;
      }
      if (made) printInto(win, made);
      else win.document.querySelector("p").textContent = "Sorry, the sheets could not be made. Close this tab and try again.";
    }, 50);
    return;
  }
  printInto(win, html);
}

function printInto(win, html) {
  win.document.open();
  win.document.write(html);
  win.document.close();

  const start = () => {
    const fontsReady = win.document.fonts?.ready ?? Promise.resolve();
    const timeout = new Promise((resolve) => window.setTimeout(resolve, 1500));
    Promise.race([fontsReady, timeout]).then(() => {
      win.focus();
      win.print();
    });
  };

  if (win.document.readyState === "complete") start();
  else win.addEventListener("load", start, { once: true });
}

// ── Section builders ────────────────────────────────────────────────────
// Each returns { style, body } for one sheet's content (no <html>
// wrapper), so buildCombinedSheet can stack several into one document.

// A simple list: each word with its meaning and example sentence
// (either can be switched off — used by the term's "full list" print,
// which offers both as options; the weekly print always includes both).
function wordsOnlySection({ eyebrow = "Spelling list", title, topic, meta, words, includeMeanings = true, includeSentences = true }) {
  const items = words
    .map((w) => `
    <li>
      <div class="w">${escapeHtml(w.word)}</div>
      ${includeMeanings && w.definition ? `<div class="meaning">${escapeHtml(w.definition)}</div>` : ""}
      ${includeSentences && w.exampleSentence ? `<div class="sentence">${highlightWord(w.exampleSentence, w.word)}</div>` : ""}
    </li>`)
    .join("");

  const style = `
.word-list{list-style:none;margin-top:14px;counter-reset:word}
.word-list li{counter-increment:word;position:relative;padding:11px 0 11px 34px;border-bottom:1px solid var(--line);break-inside:avoid}
.word-list li::before{content:counter(word,decimal-leading-zero);position:absolute;left:0;top:16px;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:500;font-size:8.5px;letter-spacing:.1em;color:var(--muted)}
.w{font-weight:800;font-size:18px;line-height:1.2;letter-spacing:.005em}
.meaning{font-size:12.5px;color:#334155;margin-top:4px;line-height:1.5;letter-spacing:.005em}
.sentence{font-size:12.5px;color:var(--muted);margin-top:3px;line-height:1.5;letter-spacing:.005em}
.hl{font-weight:800;color:var(--primary-deep);text-decoration:underline;text-underline-offset:2px}
`;
  const body = `${printHeader({ eyebrow, title, topic, meta })}
<ol class="word-list">${items}</ol>
${printFooter(`${words.length} word${words.length === 1 ? "" : "s"}`)}`;
  return { style, body };
}

// Word in column one, two blank ruled columns for handwriting practice.
function writingPracticeSection({ title, topic, meta, words }) {
  const rows = words
    .map((w) => `
    <tr>
      <td class="word-cell">${escapeHtml(w.word)}</td>
      <td class="blank-cell"></td>
      <td class="blank-cell"></td>
    </tr>`)
    .join("");

  const style = `
${LSCWC_STYLES}
table{width:100%;border-collapse:collapse;margin-top:16px;table-layout:fixed}
thead th{text-align:left;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:600;font-size:8.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);padding:0 8px 7px 0;border-bottom:2px solid var(--ink)}
thead th:first-child{width:28%}
tr{break-inside:avoid}
.word-cell{font-weight:800;font-size:17px;line-height:1.2;letter-spacing:.005em;padding:14px 14px 10px 0;border-bottom:1px solid var(--line);vertical-align:bottom}
.blank-cell{height:54px;border-bottom:1px dotted var(--dot)}
.blank-cell + .blank-cell{border-left:1px dashed var(--line)}
`;
  const body = `${printHeader({ eyebrow: "Writing practice", title, topic, meta })}
${lscwcReminder()}
<table>
  <thead><tr><th>Word</th><th>Write it</th><th>Write it again</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
${printFooter("Look, cover, write, check — then compare.")}`;
  return { style, body };
}

// Dictation: a page for the child (numbered lines to write on, no sentences)
// and (unless `showSentences` is false) a page for the adult to read from,
// with the lesson's words picked out.
// `lines` is what the Dictation dialog shows: [{ text, words }].
function dictationSection({ title, topic, meta, lines = [], showSentences = true }) {
  const rulesFor = (text) => (String(text).split(/\s+/).length > 14 ? 3 : 2);
  const rows = lines
    .map((line, i) => `
    <li>
      <span class="dn">${i + 1}</span>
      <div class="dlines">${'<span class="dline"></span>'.repeat(rulesFor(line.text))}</div>
    </li>`)
    .join("");
  const teacher = lines
    .map((line, i) => {
      const marked = (line.words || []).reduce((html, w) => {
        const re = new RegExp(`\\b(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
        return html.replace(re, '<strong class="hl">$1</strong>');
      }, escapeHtml(line.text));
      return `<li><span class="dn">${i + 1}</span><p class="dtext">${marked}</p></li>`;
    })
    .join("");

  const style = `
.dict-list{list-style:none;margin-top:18px}
.dict-list li{display:flex;gap:14px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--line);break-inside:avoid}
.dn{flex-shrink:0;width:28px;height:28px;border-radius:999px;border:1.5px solid var(--primary-deep);color:var(--primary-deep);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;font-variant-numeric:tabular-nums}
.dlines{flex:1}
.dline{display:block;height:34px;border-bottom:1px dotted var(--dot)}
.dtext{flex:1;font-size:16px;line-height:1.5;letter-spacing:.005em;margin-top:2px}
.dict-name{display:flex;gap:32px;margin-top:16px;font-size:11px;font-weight:600}
.dict-name span{flex:1;border-bottom:1px dotted var(--dot);padding-bottom:2px}
.dict-note{margin-top:14px;font-size:11px;color:var(--muted);line-height:1.5}
.hl{font-weight:800;color:var(--primary-deep);text-decoration:underline;text-underline-offset:2px}
`;
  const body = `${printHeader({ eyebrow: "Dictation", title, topic, meta })}
<div class="dict-name"><span>Name:</span><span>Date:</span></div>
<p class="dict-note">Listen to each sentence, then write it on the lines. Check your spelling when you have finished.</p>
<ol class="dict-list">${rows}</ol>
${printFooter(`${lines.length} sentence${lines.length === 1 ? "" : "s"}`)}`;
  const answers = `${printHeader({ eyebrow: "Dictation: teacher's copy", title, topic, meta })}
<p class="dict-note">Read each sentence aloud slowly and clearly, in chunks if needed, and read it once more at the end. The lesson words are underlined.</p>
<ol class="dict-list">${teacher}</ol>
${printFooter("Teacher's copy")}`;
  return { style, body, extraPages: showSentences ? [answers] : [] };
}

// Wordsearch grid with the word bank listed alongside it, rather than
// underneath — easier to scan while hunting on paper.
// `withAnswers` adds a second page with the hidden words marked.
function wordSearchSection({ title, topic, meta, version, words, gridSize, gridDirections, gridLetterCase, withAnswers = false }) {
  const size = gridSize || 10;
  const dirs = buildDirections(gridDirections);
  const wordStrings = words.map((w) => w.word);
  const { grid, placed } = buildGrid(wordStrings, size, dirs, gridLetterCase);
  const letters = grid.map((row) => row.map((cell) => cell.letter));
  // Default (no explicit choice) prints lowercase; "uppercase" is the opt-in.
  const isUpperCase = gridLetterCase === "uppercase";
  const cellPx = isUpperCase ? 26 : 32;
  const cellFont = isUpperCase ? 12 : 17;
  const wordFont = isUpperCase ? 12 : 15;

  const style = `
.layout{display:flex;gap:40px;margin-top:20px;align-items:flex-start}
.grid{display:grid;grid-template-columns:repeat(${size},1fr);gap:2px;width:fit-content;flex-shrink:0}
.cell{width:${cellPx}px;height:${cellPx}px;display:flex;align-items:center;justify-content:center;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:600;font-size:${cellFont}px;border:1px solid var(--line);border-radius:4px}
.words-col{flex:1;min-width:120px}
.words-col .label{margin-top:0}
.words{list-style:none}
.wa{display:grid;width:fit-content;margin-top:18px}
.wa b,.wa i{display:flex;align-items:center;justify-content:center;font-style:normal;color:#8b98a8}
.wa b{font-weight:800;color:var(--ink);background:#dbe4ec;outline:1px solid var(--ink);outline-offset:-1px}
.words li{font-weight:600;font-size:${wordFont}px;${isUpperCase ? "text-transform:uppercase;" : ""}letter-spacing:${isUpperCase ? ".1em" : ".02em"};padding:6px 0;border-bottom:1px solid var(--line)}
`;
  const body = `${printHeader({ eyebrow: "Word search", title, topic, meta, version })}
<div class="layout">
  <div class="grid">${letters.flat().map((l) => `<div class="cell">${l}</div>`).join("")}</div>
  <div class="words-col">
    <p class="label">Find these words</p>
    <ul class="words">${placed.filter((p) => !p.failed).map(({ word }) => `<li>${escapeHtml(word)}</li>`).join("")}</ul>
  </div>
</div>
${printFooter(`Find all the words hidden in the grid.${withAnswers ? ` The answers are ${answersPlace({ version })}.` : ""}`)}`;
  if (!withAnswers) return { style, body };

  const px = Math.floor(320 / size);
  const answersHtml = `<div class="wa" style="grid-template-columns:repeat(${size},${px}px);grid-auto-rows:${px}px;font-size:${Math.round(px * 0.58)}px">${grid
    .flat()
    .map((cell, i) => (cell.wis.length ? `<b>${letters.flat()[i]}</b>` : `<i>${letters.flat()[i]}</i>`))
    .join("")}</div>`;
  return {
    style,
    body,
    answersHtml,
    used: placed.filter((p) => !p.failed).map((p) => words[p.wi]),
    extraPages: [`${printHeader({ eyebrow: "Word search answers", title, topic, meta })}${answersHtml}${printFooter("Answers")}`],
  };
}

// Crossword: the numbered grid with the clues underneath, then a second
// page with the answers filled in. Pass `puzzle` to print one that is
// already on screen; otherwise a new one is made from `words`. `clueMode`
// is "sentence" (default) or "meaning".
// Sizes sit on the grid itself, so puzzles of different sizes can share a document.
function crosswordGridHtml(puzzle, cell, showLetters) {
  const squares = [];
  for (let r = 0; r < puzzle.height; r++) {
    for (let c = 0; c < puzzle.width; c++) {
      const letter = puzzle.grid[r][c];
      if (!letter) {
        squares.push('<div class="xb"></div>');
        continue;
      }
      const n = puzzle.numbers[r][c];
      squares.push(
        `<div class="xc">${n ? `<span class="xn">${n}</span>` : ""}${showLetters ? `<span class="xl">${escapeHtml(letter)}</span>` : ""}</div>`,
      );
    }
  }
  return `<div class="xgrid" style="--xn:${Math.max(7, Math.round(cell * 0.3))}px;--xl:${Math.round(cell * 0.58)}px;grid-template-columns:repeat(${puzzle.width},${cell}px);grid-auto-rows:${cell}px">${squares.join("")}</div>`;
}

function crosswordSection({ title, topic, meta, version, words, puzzle: given, clueMode = "sentence" }) {
  const puzzle = given || buildCrossword(words || [], { clueMode });
  if (!puzzle) {
    return {
      style: "",
      body: `${printHeader({ eyebrow: "Crossword", title, topic, meta })}<p class="meta" style="margin-top:24px">There are not enough words here to make a crossword.</p>${printFooter("Crossword")}`,
    };
  }
  const size = Math.max(puzzle.width, puzzle.height);
  // One of several versions must fit a page, so a tall grid shrinks to the
  // height its clues leave.
  const clueRows = Math.max(puzzle.across.length, puzzle.down.length);
  const fitHeight = version ? Math.floor((660 - clueRows * 27) / puzzle.height) : Infinity;
  const cell = Math.max(version ? 16 : 20, Math.min(34, Math.floor(600 / size), fitHeight));
  const answerCell = Math.max(16, Math.min(26, Math.floor(480 / size)));

  const style = `
.xgrid{display:grid;gap:0;width:fit-content;margin-top:18px}
.xb{background:transparent}
.xc{position:relative;outline:1px solid var(--ink);outline-offset:-1px;background:#fff}
.xn{position:absolute;top:1px;left:2px;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:600;font-size:var(--xn);line-height:1;color:var(--muted)}
.xl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Lexend',system-ui,sans-serif;font-weight:700;font-size:var(--xl);color:var(--ink)}
.xclues{display:grid;grid-template-columns:1fr 1fr;gap:26px;margin-top:20px}
.xclues .label{margin-top:0}
.xclues ol{list-style:none}
.xclues li{display:flex;align-items:flex-start;gap:8px;font-size:var(--xc);line-height:1.4;padding:4px 0;border-bottom:1px solid var(--line);break-inside:avoid}
.xclues .cb{flex:0 0 auto;width:10px;height:10px;margin-top:3px;border:1.3px solid var(--ink);border-radius:2px}
.xclues .cn{flex:0 0 auto;min-width:16px;font-family:'Lexend',system-ui,sans-serif;font-variant-numeric:tabular-nums;font-weight:700;color:var(--primary-deep)}
.xclues .len{color:var(--muted);white-space:nowrap}
.xanswers{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:20px;font-size:11px}
.xanswers b{font-variant-numeric:tabular-nums;color:var(--primary-deep)}
.xwriteout{margin-top:22px}
.xwriteout .note{font-size:10.5px;line-height:1.4;color:var(--muted);margin-top:8px}
.writeout-lines{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:0 28px;margin-top:12px}
.writeout-lines li{height:22px;border-bottom:1px dotted var(--dot);break-inside:avoid}
`;
  const clueList = (label, clues) => `<div>
  <p class="label">${label}</p>
  <ol>${clues
    .map(
      (c) =>
        `<li><span class="cb"></span><span class="cn">${c.number}</span><span>${escapeHtml(c.clue)} <span class="len">${escapeHtml(c.enumeration)}</span></span></li>`,
    )
    .join("")}</ol>
</div>`;
  const wordCount = puzzle.across.length + puzzle.down.length;
  // Left out when printing several versions, so each one stays on a single page.
  const writeout = version ? "" : `<div class="xwriteout">
  <p class="label" style="margin-top:0">Write them out first</p>
  <p class="note">To help, you could write out all of the words for this week and then cross them off as you use them in the crossword.</p>
  <ol class="writeout-lines">${Array.from({ length: wordCount }, () => "<li></li>").join("")}</ol>
</div>`;
  const body = `${printHeader({ eyebrow: "Crossword", title, topic, meta, version })}
${crosswordGridHtml(puzzle, cell, false)}
<div class="xclues" style="--xc:${size > 16 ? 10 : 11.5}px">${clueList("Across", puzzle.across)}${clueList("Down", puzzle.down)}</div>
${writeout}
${printFooter(`Fill in the grid using the clues. The answers are ${answersPlace({ version })}.`)}`;

  const answers = [...puzzle.across.map((c) => ({ ...c, label: "Across" })), ...puzzle.down.map((c) => ({ ...c, label: "Down" }))];
  const answerWords = `<div class="xanswers">${answers.map((c) => `<span><b>${c.number} ${c.label}</b> ${escapeHtml(c.word)}</span>`).join("")}</div>`;
  const answersPage = `${printHeader({ eyebrow: "Crossword answers", title, topic, meta })}
${crosswordGridHtml(puzzle, answerCell, true)}
${answerWords}
${printFooter("Answers")}`;

  return {
    style,
    body,
    extraPages: [answersPage],
    answersHtml: crosswordGridHtml(puzzle, Math.min(22, Math.floor(320 / size)), true) + answerWords,
    used: answers.map((c) => c.entry),
  };
}

// ── Single-sheet documents ──────────────────────────────────────────────
// Each wraps one section as a standalone print job — used where only
// one format is ever printed at a time (the term's "full list" button).

export function buildWordsOnlySheet(opts) {
  const { style, body } = wordsOnlySection(opts);
  return wrapDocument(`Spelling list – ${opts.title}`, style, `<div class="sheet-page">${body}</div>`);
}

export function buildWritingPracticeSheet(opts) {
  const { style, body } = writingPracticeSection(opts);
  return wrapDocument(`Writing practice – ${opts.title}`, style, `<div class="sheet-page">${body}</div>`);
}

export function buildWordSearchSheet(opts) {
  const { style, body } = wordSearchSection(opts);
  return wrapDocument(`Word search – ${opts.title}`, style, `<div class="sheet-page">${body}</div>`);
}

export function buildDictationSheet(opts) {
  const { style, body, extraPages = [] } = dictationSection(opts);
  const pages = [body, ...extraPages].map((html) => `<div class="sheet-page">${html}</div>`).join("");
  return wrapDocument(`Dictation – ${opts.title}`, style, pages);
}

export function buildCrosswordSheet(opts) {
  const { style, body, extraPages = [] } = crosswordSection(opts);
  const pages = [body, ...extraPages].map((html) => `<div class="sheet-page">${html}</div>`).join("");
  return wrapDocument(`Crossword – ${opts.title}`, style, pages);
}

// ── Combined multi-format document ──────────────────────────────────────
// `types` is an ordered array drawn from "words" | "writing" |
// "wordsearch"; each becomes its own page in one print job, so picking
// several formats produces a single print dialog rather than one per
// format.
export const SECTION_BUILDERS = {
  words: wordsOnlySection,
  writing: writingPracticeSection,
  wordsearch: wordSearchSection,
  crossword: crosswordSection,
};

export function buildCombinedSheet(docTitle, types, opts) {
  const sections = types.map((type) => SECTION_BUILDERS[type](opts));
  const style = sections.map((s) => s.style).join("\n");
  // A section can add pages of its own after its first (a crossword's answers).
  const body = sections
    .map((s) => [s.body, ...(s.extraPages || [])].map((html) => `<div class="sheet-page">${html}</div>`).join(""))
    .join("");
  return wrapDocument(docTitle, style, body);
}
