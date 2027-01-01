// One "Print" button for a week or a lesson, with a choice in the dialog:
//   - Compact pages (a "session"): pick activities and they are packed two
//     columns to a page under a light, low-ink header (lib/sessionSheet.js).
//   - One per page (custom): pick sheets and each gets its own page with the
//     full header, including the word games (lib/printSheets.js, gameSheets.js).
// A week card passes `weekData`; a lesson of your own passes `sheet`
// = { title, topic, meta, words }. `startOnSheets` opens it at "One per page".
import { useEffect, useState } from "react";
import { BookOpenText, Check, Gamepad2, Grid2x2, PenLine, Printer, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatWeekCommencing } from "@/lib/weekDates";
import { buildCombinedSheet, openPrintWindow } from "@/lib/printSheets";
import { VERSION_CHOICES, buildVersionedSheet, canVary, countPages } from "@/lib/printVersions";
import { SESSION_ACTIVITIES, buildSessionSheet } from "@/lib/sessionSheet";
import { GAME_SHEETS } from "@/lib/gameSheets";
import { EMPTY_GAME_DATA, loadGameData, makeGameContext } from "@/lib/gameData";
import { loadLetterCasePref } from "@/lib/letterCasePrefs";
import { loadCrosswordClueMode } from "@/lib/crosswordPrefs";
import { loadDictationPrefs } from "@/lib/dictation";
import { CATEGORY_LIST, categoryOf, chipClass } from "@/lib/activityStyle";

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const MODES = [
  { value: "session", label: "Compact pages", description: "Several activities share each page, two columns, with a light header that uses little ink." },
  { value: "custom", label: "One per page", description: "Each sheet gets its own page with the full header. You can add the word games, and print several different versions." },
];

const PAGE_OPTIONS = [
  { value: "words", label: "Words only", icon: BookOpenText, description: "A list of the words with their meaning and an example sentence." },
  { value: "writing", label: "Writing practice", icon: PenLine, description: "Each word, with two blank lines alongside it for handwriting practice." },
  { value: "wordsearch", label: "Wordsearch", icon: Grid2x2, description: "A wordsearch grid with the words listed at the side, and a second page with the answers." },
  { value: "crossword", label: "Crossword", icon: Puzzle, description: "A crossword with clues for each word, and a second page with the answers." },
  ...GAME_SHEETS.map((g) => ({
    value: `game-${g.id}`,
    label: g.label,
    icon: Gamepad2,
    description: g.id === "memory" ? "Cards to cut out and play with." : "A sheet to complete, with an answers page.",
  })),
];

const KEY = "spellstars.print";
const DEFAULTS = { mode: "session", activities: ["practice", "wordsearch"], answers: true, sentences: true, sameWords: true };

const load = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (saved) {
      return {
        mode: saved.mode === "custom" ? "custom" : "session",
        activities: Array.isArray(saved.activities) ? saved.activities.filter((a) => SESSION_ACTIVITIES.some((o) => o.value === a)) : DEFAULTS.activities,
        answers: saved.answers !== false,
        sentences: saved.sentences !== false,
        sameWords: saved.sameWords !== false,
      };
    }
  } catch (err) {
    // fall through to the defaults
  }
  return DEFAULTS;
};
const save = (value) => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch (err) {
    // not remembering the choice is fine
  }
};

function Check5({ checked, tick = "border-cyan-300 bg-cyan-300 text-slate-950" }) {
  return (
    <span
      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
        checked ? tick : "border-foreground/40 bg-transparent"
      }`}
      aria-hidden="true"
    >
      {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );
}

const optionClass = (checked, selected = "border-cyan-300/60 bg-cyan-300/10", idle = "border-foreground/15 bg-foreground/[0.04] hover:border-foreground/40") =>
  `flex h-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors duration-200 ${checked ? selected : idle}`;

// A compact-page activity: puzzles carry their colour, the rest stay plain.
const activityClass = (value, checked) => {
  const cat = categoryOf(value);
  return cat
    ? optionClass(checked, `border-2 border-solid ${cat.option}`, `border-2 border-solid ${cat.panel} bg-foreground/[0.04] hover:bg-foreground/10`)
    : optionClass(checked);
};

// Learning sheets sit in one panel; word search, crossword and the word games sit
// in a panel for each kind (lib/activityStyle.js), as in the Games menu.
const GROUPS = [
  { id: "learn", label: "Learning", note: "lists and writing practice", icon: BookOpenText, panel: "border-cyan-300/50", text: "text-primary", option: "border-cyan-300/60 bg-cyan-300/10", tick: "border-cyan-300 bg-cyan-300 text-slate-950" },
  ...CATEGORY_LIST.map((c) => ({ id: c.id, label: c.label, note: c.blurb, icon: c.icon, panel: c.panel, text: c.text, option: c.option, tick: c.tick })),
];
const groupOf = (value) => (categoryOf(value) || { id: "learn" }).id;

export const PrintMenu = ({ weekData, capabilities, sheet, gridSettings, yearSlug = null, triggerClassName, triggerLabel = "Print", startOnSheets = false }) => {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(DEFAULTS);
  const [pages, setPages] = useState([]); // the "one per page" picks
  const [versions, setVersions] = useState(1); // back to one each time the menu opens
  const [gameData, setGameData] = useState(EMPTY_GAME_DATA);
  const caps = capabilities || {};

  const title = sheet ? sheet.title : `Week ${String(weekData.week).padStart(2, "0")}`;
  const topic = sheet ? sheet.topic : weekData.focus;
  const meta = sheet ? sheet.meta : `${capitalize(weekData.term)} term · ${formatWeekCommencing(weekData)}`;
  const words = sheet ? sheet.words : weekData.words;
  const grid = gridSettings || caps.wordSearchGrid || {};
  const session = choice.mode === "session";
  const hasCrossword = choice.activities.includes("crossword");
  const hasDictation = choice.activities.includes("dictation");

  // The games' sheets need the same extra data as the games; fetched when the
  // menu opens so printing itself needs no waiting.
  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    loadGameData(yearSlug).then((data) => live && setGameData(data));
    return () => {
      live = false;
    };
  }, [open, yearSlug]);

  const handleOpenChange = (v) => {
    setOpen(v);
    if (v) {
      setChoice(load());
      setPages([]);
      setVersions(1);
    }
  };
  // "Make sheets" on the lesson maker lands here with the sheets ready to pick.
  useEffect(() => {
    if (!startOnSheets) return;
    setChoice({ ...load(), mode: "custom" });
    setPages([]);
    setVersions(1);
    setOpen(true);
  }, [startOnSheets]);
  const toggleActivity = (value) =>
    setChoice((prev) => ({
      ...prev,
      activities: prev.activities.includes(value) ? prev.activities.filter((a) => a !== value) : [...prev.activities, value],
    }));
  const togglePage = (value) => setPages((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

  const ready = session ? choice.activities.length > 0 : pages.length > 0;

  const varies = pages.some(canVary);
  const count = countPages(pages, versions);

  const handlePrint = () => {
    if (!ready) return;
    save(choice);
    const common = {
      title,
      topic,
      meta,
      words,
      gridSize: grid.size,
      gridDirections: grid.directions,
      gridLetterCase: loadLetterCasePref() || grid.letterCase,
      clueMode: loadCrosswordClueMode(),
    };
    if (session) {
      const { html } = buildSessionSheet({
        ...common,
        activities: choice.activities,
        includeAnswers: choice.answers,
        showSentences: choice.sentences,
        yearSlug,
        language: loadDictationPrefs().language,
      });
      openPrintWindow(html);
    } else {
      // A steady page order, whatever order they were picked in.
      const ordered = PAGE_OPTIONS.map((o) => o.value).filter((v) => pages.includes(v));
      const docTitle = `${title} – Startling Spelling`;
      const opts = { ...common, ...makeGameContext(words, gameData, sheet ? null : weekData.week), withAnswers: true };
      if (versions > 1 && varies) {
        const names = Object.fromEntries(PAGE_OPTIONS.map((o) => [o.value, o.label.replace(/ \(.*\)$/, "")]));
        openPrintWindow(() => buildVersionedSheet(docTitle, ordered, opts, { versions, sameWords: choice.sameWords, names }));
      } else {
        openPrintWindow(buildCombinedSheet(docTitle, ordered, opts));
      }
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className={triggerClassName || chipClass(null)}
          data-testid="print-button"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {triggerLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-3xl overflow-hidden border-cyan-300/20 bg-popover p-0 text-foreground" data-testid="print-dialog">
        <div className="holo-card max-h-[calc(100dvh-1rem)] overflow-y-auto p-5 sm:p-6">
          <DialogHeader>
            <div className="font-mono text-sm text-primary">Print: {title}</div>
            <DialogTitle className="font-display text-2xl font-extrabold text-foreground">What would you like to print?</DialogTitle>
          </DialogHeader>

          <div className="mt-5 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="How to lay out the pages" data-testid="print-modes">
            {MODES.map((m) => {
              const on = choice.mode === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setChoice((prev) => ({ ...prev, mode: m.value }))}
                  className={`rounded-2xl border-2 p-3.5 text-left transition-colors duration-200 ${
                    on ? "border-cyan-300 bg-cyan-300/10" : "border-foreground/15 bg-foreground/[0.04] hover:border-cyan-300/40"
                  }`}
                  data-testid={`print-mode-${m.value}`}
                >
                  <div className="font-display text-base font-bold text-foreground">{m.label}</div>
                  <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{m.description}</p>
                </button>
              );
            })}
          </div>

          <p className="mt-4 text-sm text-muted-foreground">Pick one or more. They print together.</p>

          {session ? (
            <>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2" data-testid="print-session-options">
                {SESSION_ACTIVITIES.map((option) => {
                  const checked = choice.activities.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleActivity(option.value)}
                      className={activityClass(option.value, checked)}
                      data-testid={`print-session-option-${option.value}`}
                    >
                      {categoryOf(option.value) && (
                        <Puzzle className={`mt-0.5 h-5 w-5 shrink-0 ${categoryOf(option.value).text}`} aria-hidden="true" />
                      )}
                      <div className="flex-1">
                        <div className="font-display text-base font-bold text-foreground">{option.label}</div>
                        <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{option.description}</p>
                      </div>
                      <Check5 checked={checked} tick={(categoryOf(option.value) || { tick: undefined }).tick} />
                    </button>
                  );
                })}
              </div>
              {(hasCrossword || hasDictation) && (
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {hasCrossword && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <input type="checkbox" checked={choice.answers} onChange={(e) => setChoice((prev) => ({ ...prev, answers: e.target.checked }))} className="h-4 w-4 accent-cyan-400" data-testid="print-session-answers" />
                      Add the crossword answers on a separate page
                    </label>
                  )}
                  {hasDictation && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <input type="checkbox" checked={choice.sentences} onChange={(e) => setChoice((prev) => ({ ...prev, sentences: e.target.checked }))} className="h-4 w-4 accent-cyan-400" data-testid="print-session-sentences" />
                      Show the dictation sentences on a separate page
                    </label>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="mt-3 space-y-4" data-testid="print-week-options">
              <section className="rounded-2xl border-2 border-solid border-foreground/15 p-3" data-testid="print-versions">
                <h3 id="print-versions-label" className="font-display text-sm font-bold text-foreground">How many versions?</h3>
                <p className="mt-0.5 text-sm leading-snug text-muted-foreground">Different puzzles from the same list, labelled Version A, B and so on, with the answers at the end.</p>
                <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="print-versions-label">
                  {VERSION_CHOICES.map((n) => (
                    <label
                      key={n}
                      className={`flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-solid px-3 font-display text-base font-bold text-foreground transition-colors duration-200 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cyan-400 ${
                        versions === n ? "border-cyan-300 bg-cyan-300/10" : "border-foreground/15 hover:border-cyan-300/40"
                      }`}
                    >
                      <input type="radio" name="print-versions" value={n} checked={versions === n} onChange={() => setVersions(n)} className="sr-only" data-testid={`print-versions-${n}`} />
                      {n}
                    </label>
                  ))}
                </div>
                {versions > 1 && (
                  <>
                    <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                      <input type="checkbox" checked={choice.sameWords} onChange={(e) => setChoice((prev) => ({ ...prev, sameWords: e.target.checked }))} className="h-4 w-4 accent-cyan-400" data-testid="print-same-words" />
                      Use the same words in every version
                    </label>
                    <p className="mt-2 text-sm text-muted-foreground" role="status" data-testid="print-versions-count">
                      {!varies ? "Now tick a puzzle or game below." : <>
                      {count.sheets} sheets{count.answers > 0 ? `, then ${count.answers} ${count.answers === 1 ? "page" : "pages"} of answers` : ""}.</>}
                    </p>
                  </>
                )}
              </section>
              {GROUPS.map((group) => (
                <section
                  key={group.id}
                  aria-labelledby={`print-group-${group.id}`}
                  className={`rounded-2xl border-2 border-solid p-3 ${group.panel}`}
                  data-testid={`print-group-${group.id}`}
                >
                  <h3 id={`print-group-${group.id}`} className="mb-2.5 flex items-center gap-2 font-display text-sm font-bold text-foreground" data-testid={`print-heading-${group.id}`}>
                    <group.icon className={`h-4 w-4 ${group.text}`} aria-hidden="true" />
                    {group.label}
                    <span className="font-sans text-xs font-normal text-muted-foreground">{group.note}</span>
                  </h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {PAGE_OPTIONS.filter((o) => groupOf(o.value) === group.id).map((option) => {
                      const checked = pages.includes(option.value);
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => togglePage(option.value)}
                          className={optionClass(checked, group.option)}
                          data-testid={`print-option-${option.value}`}
                        >
                          <option.icon className={`mt-0.5 h-5 w-5 shrink-0 ${group.text}`} aria-hidden="true" />
                          <div className="flex-1">
                            <div className="font-display text-base font-bold text-foreground">{option.label}</div>
                            <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{option.description}</p>
                          </div>
                          <Check5 checked={checked} tick={group.tick} />
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}

          <Button
            type="button"
            onClick={handlePrint}
            disabled={!ready}
            className="mt-5 w-full rounded-full bg-emerald-400 font-semibold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-400"
            data-testid="print-continue"
          >
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
