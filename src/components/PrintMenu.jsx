// One "Print" button for a week or a lesson, with a choice in the dialog:
//   - Compact pages (a "session"): pick activities and they are packed two
//     columns to a page under a light, low-ink header (lib/sessionSheet.js).
//   - One per page (custom): pick sheets and each gets its own page with the
//     full header, including the word games (lib/printSheets.js, gameSheets.js).
// A week card passes `weekData`; a lesson of your own passes `sheet`
// = { title, topic, meta, words }.
import { Fragment, useEffect, useState } from "react";
import { BookOpenText, Check, Gamepad2, Grid2x2, PenLine, Printer, Puzzle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatWeekCommencing } from "@/lib/weekDates";
import { buildCombinedSheet, openPrintWindow } from "@/lib/printSheets";
import { SESSION_ACTIVITIES, buildSessionSheet } from "@/lib/sessionSheet";
import { GAME_SHEETS } from "@/lib/gameSheets";
import { EMPTY_GAME_DATA, loadGameData, makeGameContext } from "@/lib/gameData";
import { loadLetterCasePref } from "@/lib/letterCasePrefs";
import { loadCrosswordClueMode } from "@/lib/crosswordPrefs";
import { loadDictationPrefs } from "@/lib/dictation";

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

const MODES = [
  { value: "session", label: "Compact pages", description: "Several activities share each page, two columns, with a light header that uses little ink." },
  { value: "custom", label: "One per page", description: "Each sheet gets its own page with the full header, and you can add the word games." },
];

const PAGE_OPTIONS = [
  { value: "words", label: "Words only", icon: BookOpenText, description: "A list of the words with their meaning and an example sentence." },
  { value: "writing", label: "Writing practice", icon: PenLine, description: "Each word, with two blank lines alongside it for handwriting practice." },
  { value: "wordsearch", label: "Wordsearch", icon: Grid2x2, description: "A wordsearch grid with the words listed at the side." },
  { value: "crossword", label: "Crossword", icon: Puzzle, description: "A crossword with clues for each word, and a second page with the answers." },
  ...GAME_SHEETS.map((g) => ({
    value: `game-${g.id}`,
    label: g.label,
    icon: Gamepad2,
    group: "Word games",
    description: g.id === "memory" ? "Cards to cut out and play with." : "A sheet to complete, with an answers page.",
  })),
];

const KEY = "spellstars.print";
const DEFAULTS = { mode: "session", activities: ["practice", "wordsearch"], answers: true, sentences: true };

const load = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (saved) {
      return {
        mode: saved.mode === "custom" ? "custom" : "session",
        activities: Array.isArray(saved.activities) ? saved.activities.filter((a) => SESSION_ACTIVITIES.some((o) => o.value === a)) : DEFAULTS.activities,
        answers: saved.answers !== false,
        sentences: saved.sentences !== false,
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

function Check5({ checked }) {
  return (
    <span
      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
        checked ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-foreground/25 bg-transparent"
      }`}
      aria-hidden="true"
    >
      {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  );
}

const optionClass = (checked) =>
  `flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors duration-200 ${
    checked ? "border-cyan-300/60 bg-cyan-300/10" : "border-foreground/10 bg-foreground/[0.04] hover:border-cyan-300/40 hover:bg-cyan-300/5"
  }`;

export const PrintMenu = ({ weekData, capabilities, sheet, gridSettings, yearSlug = null, triggerClassName, triggerLabel = "Print" }) => {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(DEFAULTS);
  const [pages, setPages] = useState([]); // the "one per page" picks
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
    }
  };
  const toggleActivity = (value) =>
    setChoice((prev) => ({
      ...prev,
      activities: prev.activities.includes(value) ? prev.activities.filter((a) => a !== value) : [...prev.activities, value],
    }));
  const togglePage = (value) => setPages((prev) => (prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]));

  const ready = session ? choice.activities.length > 0 : pages.length > 0;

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
      openPrintWindow(
        buildCombinedSheet(`${title} – SPELL STARS`, ordered, { ...common, ...makeGameContext(words, gameData, sheet ? null : weekData.week) }),
      );
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className={triggerClassName || "flex items-center gap-1.5 rounded-full border border-foreground/15 bg-foreground/5 px-3 py-1 font-mono text-sm text-muted-foreground transition-colors duration-200 hover:border-cyan-300/50 hover:bg-cyan-300/10 hover:text-primary"}
          data-testid="print-button"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" /> {triggerLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-lg overflow-hidden border-cyan-300/20 bg-popover p-0 text-foreground" data-testid="print-dialog">
        <div className="holo-card max-h-[calc(100dvh-1rem)] overflow-y-auto p-6 sm:p-7">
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

          <p className="mt-5 text-sm text-muted-foreground">Pick one or more. They print together.</p>

          {session ? (
            <>
              <div className="mt-3 flex flex-col gap-2.5" data-testid="print-session-options">
                {SESSION_ACTIVITIES.map((option) => {
                  const checked = choice.activities.includes(option.value);
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => toggleActivity(option.value)}
                      className={optionClass(checked)}
                      data-testid={`print-session-option-${option.value}`}
                    >
                      <div className="flex-1">
                        <div className="font-display text-base font-bold text-foreground">{option.label}</div>
                        <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{option.description}</p>
                      </div>
                      <Check5 checked={checked} />
                    </button>
                  );
                })}
              </div>
              {(hasCrossword || hasDictation) && (
                <div className="mt-4 space-y-2">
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
            <div className="mt-3 flex flex-col gap-2.5" data-testid="print-week-options">
              {PAGE_OPTIONS.map((option, i) => {
                const checked = pages.includes(option.value);
                return (
                  <Fragment key={option.value}>
                    {option.group && option.group !== PAGE_OPTIONS[i - 1]?.group && (
                      <p className="mt-2 font-mono text-xs text-primary" data-testid="print-games-heading">{option.group}</p>
                    )}
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => togglePage(option.value)}
                      className={optionClass(checked)}
                      data-testid={`print-option-${option.value}`}
                    >
                      <option.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                      <div className="flex-1">
                        <div className="font-display text-base font-bold text-foreground">{option.label}</div>
                        <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{option.description}</p>
                      </div>
                      <Check5 checked={checked} />
                    </button>
                  </Fragment>
                );
              })}
            </div>
          )}

          <Button
            type="button"
            onClick={handlePrint}
            disabled={!ready}
            className="mt-6 w-full rounded-full bg-emerald-400 font-semibold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-400"
            data-testid="print-continue"
          >
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
