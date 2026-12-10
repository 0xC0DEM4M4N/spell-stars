// A "session" print: several activities for one lesson on shared pages, in
// two columns, with a plain light header that uses very little ink.
//
// Every piece of an activity has a known height in millimetres (rows have a
// fixed height; long lists are cut into rows), so the pieces can be packed
// into columns and pages here, without measuring anything in the browser.
// Heights are a little generous, so a page never runs onto the next one.
//
// Separate from the full-page sheets in printSheets.js, which are unchanged.

import { buildDirections, buildGrid, listedWords } from "@/lib/wordSearchGrid";
import { buildCrossword } from "@/lib/crossword";
import { buildDictation } from "@/lib/dictation";
import { escapeHtml, wrapDocument } from "@/lib/printSheets";

export const SESSION_ACTIVITIES = [
  { value: "words", label: "Spelling list", description: "Each word with its meaning." },
  { value: "practice", label: "Look, cover, write, check", description: "Each word with two spaces to write it from memory." },
  { value: "handwriting", label: "Handwriting practice", description: "Trace each word in grey, then write it on the line below." },
  { value: "wordsearch", label: "Word search", description: "A grid to find the words in." },
  { value: "crossword", label: "Crossword", description: "A crossword with clues." },
  { value: "dictation", label: "Dictation", description: "Numbered lines to write the sentences on. The sentences can go on a separate page." },
];

// ── Page geometry (mm). A4 with 12mm margins: 186 wide, 273 high. ───────
const PAGE_H = 271;
const COL_W = 89;
const GAP = 8;
const FIRST_HEADER_H = 32;
const NEXT_HEADER_H = 10;
const FOOTER_H = 8;
export const FIRST_CAP = PAGE_H - FIRST_HEADER_H - FOOTER_H;
export const NEXT_CAP = PAGE_H - NEXT_HEADER_H - FOOTER_H;

const lines = (text, perLine) => Math.max(1, Math.ceil(String(text || "").length / perLine));
const piece = (html, h, extra = {}) => ({ html, h, ...extra });
const title = (label, note = "") =>
  piece(`<p class="sl">${escapeHtml(label)}</p>${note ? `<p class="sn2">${escapeHtml(note)}</p>` : ""}`, note ? 12 : 7, { keepNext: true });

const spellable = (words) => (words || []).filter((w) => w && w.word && w.contentType !== "letter");

// ── Activities: each returns pieces (and optionally answer pieces) ──────

function wordsPieces(words) {
  const out = [title("Spelling list")];
  for (const w of spellable(words)) {
    const n = w.definition ? lines(w.definition, 46) : 0;
    const h = 1.2 + 5 + n * 3.6 + 1.2;
    out.push(
      piece(
        `<div class="row" style="height:${h}mm"><b class="wd">${escapeHtml(w.word)}</b>${w.definition ? `<span class="df">${escapeHtml(w.definition)}</span>` : ""}</div>`,
        h,
      ),
    );
  }
  return out;
}

function practicePieces(words) {
  const out = [title("Look, cover, write, check", "Look at the word, say it, cover it, write it, then check.")];
  for (const w of spellable(words)) {
    out.push(
      piece(`<div class="row prac" style="height:11mm"><b class="wd">${escapeHtml(w.word)}</b><i></i><i></i></div>`, 11),
    );
  }
  return out;
}

function handwritingPieces(words) {
  const out = [title("Handwriting practice", "Trace the grey word, then write it yourself.")];
  for (const w of spellable(words)) {
    const word = escapeHtml(w.word);
    // Two copies fit on the line unless the word is long.
    const traced = w.word.length <= 9 ? `${word} ${word}` : word;
    out.push(piece(`<div class="hw" style="height:16mm"><div class="tr">${traced}</div><div class="bl"></div></div>`, 16));
  }
  return out;
}

function wordSearchPieces({ words, gridSize, gridDirections, gridLetterCase }) {
  const size = gridSize || 10;
  const dirs = buildDirections(gridDirections);
  const { grid, placed } = buildGrid(spellable(words).map((w) => w.word), size, dirs, gridLetterCase);
  const cell = Math.floor(Math.min(8.2, (COL_W - 3) / size) * 10) / 10;
  const font = Math.round(cell * 1.5 * 10) / 10;
  const cells = grid.flat().map((c) => `<div class="wc">${escapeHtml(c.letter)}</div>`).join("");
  const gridH = cell * size;
  const bank = listedWords(placed).map((p) => `<span>${escapeHtml(p.word)}</span>`);
  const bankH = Math.ceil(bank.length / 3) * 5.2;
  return [
    title("Word search", "Find all of these words in the grid."),
    piece(
      `<div class="wgrid" style="grid-template-columns:repeat(${size},${cell}mm);grid-auto-rows:${cell}mm;font-size:${font}pt">${cells}</div>`,
      gridH + 3,
    ),
    piece(`<div class="bank">${bank.join("")}</div>`, bankH + 5),
  ];
}

function crosswordPieces({ words, clueMode }) {
  const puzzle = buildCrossword(spellable(words), { clueMode });
  if (!puzzle) {
    return { pieces: [title("Crossword"), piece('<p class="note">There are not enough words here for a crossword.</p>', 10)], answers: [] };
  }
  const size = Math.max(puzzle.width, puzzle.height);
  const cell = Math.floor(Math.max(4.2, Math.min(7.5, (COL_W - 2) / size)) * 10) / 10;
  const squares = (showLetters) => {
    const out = [];
    for (let r = 0; r < puzzle.height; r++) {
      for (let c = 0; c < puzzle.width; c++) {
        const letter = puzzle.grid[r][c];
        if (!letter) {
          out.push('<div class="xb"></div>');
          continue;
        }
        const n = puzzle.numbers[r][c];
        out.push(`<div class="xc">${n ? `<span class="xn">${n}</span>` : ""}${showLetters ? `<span class="xl">${escapeHtml(letter)}</span>` : ""}</div>`);
      }
    }
    return out.join("");
  };
  const gridHtml = (cellMm, showLetters) =>
    `<div class="xgrid" style="grid-template-columns:repeat(${puzzle.width},${cellMm}mm);grid-auto-rows:${cellMm}mm;font-size:${Math.round(cellMm * 1.6 * 10) / 10}pt">${squares(showLetters)}</div>`;

  const pieces = [title("Crossword", "Use the clues to fill in the grid."), piece(gridHtml(cell, false), puzzle.height * cell + 4)];
  const clues = (label, list) => {
    pieces.push(piece(`<p class="sl sub">${label}</p>`, 6, { keepNext: true }));
    for (const c of list) {
      const text = `${c.clue} ${c.enumeration}`;
      const h = lines(text, 44) * 3.5 + 1.8;
      pieces.push(piece(`<div class="clue" style="height:${h}mm"><b>${c.number}</b><span>${escapeHtml(c.clue)} <em>${escapeHtml(c.enumeration)}</em></span></div>`, h));
    }
  };
  clues("Across", puzzle.across);
  clues("Down", puzzle.down);

  const answerCell = Math.floor(Math.min(5.4, (COL_W - 2) / size) * 10) / 10;
  const all = [...puzzle.across.map((c) => ({ ...c, label: "Across" })), ...puzzle.down.map((c) => ({ ...c, label: "Down" }))];
  const answers = [
    piece(`<p class="sl">Crossword answers</p>`, 7, { keepNext: true }),
    piece(gridHtml(answerCell, true), puzzle.height * answerCell + 3),
    piece(`<div class="alist">${all.map((c) => `<span><b>${c.number} ${c.label}</b> ${escapeHtml(c.word)}</span>`).join("")}</div>`, Math.ceil(all.length / 2) * 4.4 + 5),
  ];
  return { pieces, answers };
}

function dictationPieces({ words, yearSlug, language }) {
  const sentences = buildDictation(spellable(words), { yearSlug, language }).lines;
  const pieces = [title("Dictation", "Listen to each sentence and write it on the lines.")];
  sentences.forEach((s, i) => {
    const rules = String(s.text).split(/\s+/).length > 14 ? 3 : 2;
    const h = rules * 9 + 3;
    pieces.push(
      piece(`<div class="dict" style="height:${h}mm"><span class="dn">${i + 1}</span><div>${'<span class="dl"></span>'.repeat(rules)}</div></div>`, h),
    );
  });
  const mark = (text, ws) =>
    (ws || []).reduce(
      (html, w) => html.replace(new RegExp(`\\b(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i"), '<u class="hl">$1</u>'),
      escapeHtml(text),
    );
  const answers = [
    piece(`<p class="sl">Dictation: sentences to read aloud</p><p class="sn2">Read each one slowly, in chunks if needed, then once more at the end. The lesson words are underlined.</p>`, 14, { keepNext: true }),
    ...sentences.map((s, i) => {
      const h = lines(s.text, 34) * 5 + 2.5;
      return piece(`<div class="dsent" style="height:${h}mm"><span class="dn">${i + 1}</span><p>${mark(s.text, s.words)}</p></div>`, h);
    }),
  ];
  return { pieces, answers: sentences.length ? answers : [] };
}

// ── Packing ──────────────────────────────────────────────────────────────

/**
 * Fills columns top to bottom, left then right, then the next page. A heading
 * (`keepNext`) moves on if it and the piece after it don't fit together.
 * Returns pages, each `[leftPieces, rightPieces]`.
 */
export function paginate(pieces, { firstCap = FIRST_CAP, nextCap = NEXT_CAP } = {}) {
  const pages = [[[], []]];
  let page = 0;
  let col = 0;
  let used = 0;
  const cap = () => (page === 0 ? firstCap : nextCap);
  const advance = () => {
    if (col === 0) col = 1;
    else {
      col = 0;
      page += 1;
      if (pages.length <= page) pages.push([[], []]);
    }
    used = 0;
  };
  for (let i = 0; i < pieces.length; i++) {
    const p = pieces[i];
    let need = p.h;
    for (let j = i; pieces[j] && pieces[j].keepNext && pieces[j + 1]; j++) need += pieces[j + 1].h;
    if (used > 0 && used + need > cap()) advance();
    pages[page][col].push(p);
    used += p.h;
  }
  return pages;
}

// ── The document ────────────────────────────────────────────────────────

const STAR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="star"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>`;

const STYLE = `
@page{size:A4;margin:12mm}
.spage{position:relative;height:${PAGE_H}mm;break-after:page;page-break-after:always;overflow:hidden}
.spage:last-child{break-after:auto;page-break-after:auto}
.sheader{display:flex;align-items:baseline;justify-content:space-between;gap:10mm;border-bottom:.5mm solid var(--ink);padding-bottom:1.6mm}
.sbrand{font-weight:800;font-size:11pt;letter-spacing:-.01em;text-transform:uppercase;display:inline-flex;align-items:center;gap:.5mm}
.sbrand .star{width:.8em;height:.8em;margin:0 -.1mm}
.stitle{font-weight:800;font-size:13pt;letter-spacing:-.015em;text-align:right}
.sfocus{margin-top:2.2mm;font-size:10pt;font-weight:600}
.smeta{margin-top:.6mm;font-size:7pt;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:500}
.sname{display:flex;gap:10mm;margin-top:3.2mm;font-size:8.5pt;font-weight:600}
.sname span{flex:1;border-bottom:.3mm dotted var(--dot);padding-bottom:.5mm}
.running{display:flex;justify-content:space-between;font-size:7pt;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:500;border-bottom:.3mm solid var(--line);padding-bottom:1.2mm}
.scols{display:grid;grid-template-columns:${COL_W}mm ${COL_W}mm;column-gap:${GAP}mm;margin-top:var(--cols-top)}
.scol{min-width:0}
.sfoot{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;font-size:6.5pt;color:var(--muted);border-top:.3mm solid var(--line);padding-top:1.2mm}
.sl{font-weight:700;font-size:7.5pt;letter-spacing:.12em;text-transform:uppercase;border-bottom:.35mm solid var(--ink);padding-bottom:.8mm;margin-bottom:1.2mm}
.sl.sub{border-bottom:0;color:var(--muted);margin:1.5mm 0 0;padding:0}
.sn2{font-size:7.5pt;color:var(--muted);line-height:1.35;margin-bottom:1.4mm}
.note{font-size:8pt;color:var(--muted)}
.row{border-bottom:.25mm solid var(--line);padding-top:1.2mm;overflow:hidden;break-inside:avoid}
.wd{display:block;font-weight:700;font-size:11pt;line-height:5mm}
.df{display:block;font-size:8pt;line-height:3.6mm;color:#475569}
.prac{display:grid;grid-template-columns:32mm 1fr 1fr;gap:3mm;align-items:end}
.prac .wd{padding-bottom:1.2mm;white-space:nowrap}
.prac i{display:block;height:7mm;border-bottom:.3mm dotted var(--dot)}
.hw{border-bottom:.25mm solid var(--line);overflow:hidden}
.hw .tr{height:9mm;display:flex;align-items:flex-end;gap:6mm;font-weight:600;font-size:19pt;line-height:1;color:#b6c0cc;letter-spacing:.04em;border-bottom:.3mm solid #cbd5e1;white-space:nowrap}
.hw .bl{height:7mm;border-bottom:.3mm dotted var(--dot)}
.wgrid{display:grid;width:fit-content;margin-top:1mm}
.wc{display:flex;align-items:center;justify-content:center;font-weight:600;border:.2mm solid var(--line);font-variant-numeric:tabular-nums}
.bank{display:grid;grid-template-columns:repeat(3,1fr);gap:0 3mm;margin-top:2mm;font-size:8.5pt;font-weight:600}
.bank span{line-height:5.2mm;border-bottom:.25mm solid var(--line)}
.xgrid{display:grid;width:fit-content;margin-top:1mm}
.xb{background:transparent}
.xc{position:relative;outline:.25mm solid var(--ink);outline-offset:-.12mm}
.xn{position:absolute;top:.2mm;left:.4mm;font-size:4.8pt;line-height:1;font-weight:600;color:var(--muted)}
.xl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700}
.clue{display:flex;gap:1.6mm;font-size:8pt;line-height:3.5mm;padding-top:.7mm;border-bottom:.25mm solid var(--line);overflow:hidden;break-inside:avoid}
.clue b{flex:0 0 5mm;font-variant-numeric:tabular-nums}
.clue em{font-style:normal;color:var(--muted);white-space:nowrap}
.alist{display:grid;grid-template-columns:1fr 1fr;gap:0 3mm;margin-top:1.5mm;font-size:8pt;line-height:4.4mm}
.dict,.dsent{display:flex;gap:3mm;align-items:flex-start;border-bottom:.25mm solid var(--line);padding-top:2mm;overflow:hidden}
.dict>div{flex:1}
.dl{display:block;height:9mm;border-bottom:.3mm dotted var(--dot)}
.dn{flex:0 0 5.6mm;width:5.6mm;height:5.6mm;border:.35mm solid var(--ink);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:7.5pt;font-weight:700}
.dsent p{flex:1;font-size:10pt;line-height:5mm;margin:0}
.hl{font-weight:800;text-decoration:underline;text-underline-offset:.6mm}
`;

/**
 * @param {object} o
 * @param {string} o.title        e.g. "Week 08"
 * @param {string} [o.topic]      the focus line
 * @param {string} [o.meta]       e.g. "Autumn term · w/c 3 Nov"
 * @param {object[]} o.words      the lesson's word entries
 * @param {string[]} o.activities values from SESSION_ACTIVITIES, in any order
 * @param {boolean} [o.includeAnswers=true]  crossword answers, on an answers page
 * @param {boolean} [o.showSentences=true]  the dictation sentences, on a separate page
 * @returns {{ html: string, pages: number }}
 */
export function buildSessionSheet(o) {
  const { title: sheetTitle, topic = "", meta = "", words, activities = [], includeAnswers = true, showSentences = true, yearSlug, language, gridSize, gridDirections, gridLetterCase, clueMode } = o;
  const chosen = SESSION_ACTIVITIES.map((a) => a.value).filter((v) => activities.includes(v));

  const pieces = [];
  const answers = [];
  for (const type of chosen) {
    if (type === "words") pieces.push(...wordsPieces(words));
    if (type === "practice") pieces.push(...practicePieces(words));
    if (type === "handwriting") pieces.push(...handwritingPieces(words));
    if (type === "wordsearch") pieces.push(...wordSearchPieces({ words, gridSize, gridDirections, gridLetterCase }));
    if (type === "crossword") {
      const r = crosswordPieces({ words, clueMode });
      pieces.push(...r.pieces);
      if (includeAnswers && r.answers.length) {
        answers.push(...r.answers);
        answers[answers.length - 1] = { ...answers[answers.length - 1], h: answers[answers.length - 1].h + 5, gapAfter: true };
      }
    }
    if (type === "dictation") {
      const r = dictationPieces({ words, yearSlug, language });
      pieces.push(...r.pieces);
      if (showSentences) answers.push(...r.answers);
    }
    // Space between one activity and the next.
    if (pieces.length) pieces[pieces.length - 1] = { ...pieces[pieces.length - 1], h: pieces[pieces.length - 1].h + 5, gapAfter: true };
  }

  const main = paginate(pieces);
  const answerPages = answers.length ? paginate(answers, { firstCap: NEXT_CAP, nextCap: NEXT_CAP }) : [];
  const total = main.length + answerPages.length;

  const column = (list) =>
    `<div class="scol">${list.map((p) => (p.gapAfter ? `<div style="padding-bottom:5mm">${p.html}</div>` : p.html)).join("")}</div>`;
  const footer = (n) =>
    `<div class="sfoot"><span>spell-stars.thebuddinglearner.com &middot; free to print and share</span><span>Page ${n} of ${total}</span></div>`;

  const htmlPages = main.map(([left, right], i) => {
    const head =
      i === 0
        ? `<div class="sheader"><span class="sbrand">SPELL//ST${STAR}RS</span><span class="stitle">${escapeHtml(sheetTitle)}</span></div>
${topic ? `<p class="sfocus">${escapeHtml(topic)}</p>` : ""}${meta ? `<p class="smeta">${escapeHtml(meta)}</p>` : ""}
<div class="sname"><span>Name:</span><span>Date:</span></div>`
        : `<div class="running"><span>SPELL//STARS</span><span>${escapeHtml(sheetTitle)}</span></div>`;
    const top = i === 0 ? 4 : 3;
    return `<section class="spage">${head}<div class="scols" style="--cols-top:${top}mm">${column(left)}${column(right)}</div>${footer(i + 1)}</section>`;
  });
  answerPages.forEach(([left, right], i) => {
    const head = `<div class="running"><span>Answers${i ? " (continued)" : ""}</span><span>${escapeHtml(sheetTitle)}</span></div>`;
    htmlPages.push(`<section class="spage">${head}<div class="scols" style="--cols-top:3mm">${column(left)}${column(right)}</div>${footer(main.length + i + 1)}</section>`);
  });

  return { html: wrapDocument(`Session – ${sheetTitle} – SPELL// ST★RS`, STYLE, htmlPages.join("")), pages: total };
}
