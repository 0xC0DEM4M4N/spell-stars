import { useState } from "react";
import { Check, LayoutPanelLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatWeekCommencing } from "@/lib/weekDates";
import { openPrintWindow } from "@/lib/printSheets";
import { SESSION_ACTIVITIES, buildSessionSheet } from "@/lib/sessionSheet";
import { loadLetterCasePref } from "@/lib/letterCasePrefs";
import { loadCrosswordClueMode } from "@/lib/crosswordPrefs";
import { loadDictationPrefs } from "@/lib/dictation";

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const KEY = "spellstars.printSession";
const DEFAULTS = { activities: ["practice", "wordsearch"], answers: true, sentences: true };

const load = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.activities)) {
      return { activities: saved.activities.filter((a) => SESSION_ACTIVITIES.some((o) => o.value === a)), answers: saved.answers !== false, sentences: saved.sentences !== false };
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
    // not saving the choice is fine
  }
};

/**
 * "Print session": pick the activities for a lesson and print them together,
 * two columns to a page, under a plain light header. Takes the same props as
 * PrintWeekMenu (a week card passes `weekData`; a custom list passes `sheet`),
 * plus `yearSlug` for the length of the dictation sentences.
 */
export const PrintSessionMenu = ({ weekData, capabilities, sheet, gridSettings, yearSlug, triggerClassName, triggerLabel = "Print session" }) => {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(DEFAULTS);
  const caps = capabilities || {};

  const title = sheet ? sheet.title : `Week ${String(weekData.week).padStart(2, "0")}`;
  const topic = sheet ? sheet.topic : weekData.focus;
  const meta = sheet ? sheet.meta : `${capitalize(weekData.term)} term · ${formatWeekCommencing(weekData.week)}`;
  const words = sheet ? sheet.words : weekData.words;
  const grid = gridSettings || caps.wordSearchGrid || {};
  const hasCrossword = choice.activities.includes("crossword");
  const hasDictation = choice.activities.includes("dictation");

  const handleOpenChange = (v) => {
    setOpen(v);
    if (v) setChoice(load());
  };
  const toggle = (value) =>
    setChoice((prev) => ({
      ...prev,
      activities: prev.activities.includes(value) ? prev.activities.filter((a) => a !== value) : [...prev.activities, value],
    }));

  const handlePrint = () => {
    if (!choice.activities.length) return;
    save(choice);
    const { html } = buildSessionSheet({
      title,
      topic,
      meta,
      words,
      activities: choice.activities,
      includeAnswers: choice.answers,
      showSentences: choice.sentences,
      yearSlug,
      language: loadDictationPrefs().language,
      gridSize: grid.size,
      gridDirections: grid.directions,
      gridLetterCase: loadLetterCasePref() || grid.letterCase,
      clueMode: loadCrosswordClueMode(),
    });
    openPrintWindow(html);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button
          onClick={(e) => e.stopPropagation()}
          className={triggerClassName || "flex items-center gap-1.5 rounded-full border border-foreground/15 bg-foreground/5 px-3 py-1 font-mono text-sm text-muted-foreground transition-colors duration-200 hover:border-cyan-300/50 hover:bg-cyan-300/10 hover:text-primary"}
          data-testid="print-session-button"
        >
          <LayoutPanelLeft className="h-3.5 w-3.5" aria-hidden="true" /> {triggerLabel}
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-lg overflow-hidden border-cyan-300/20 bg-popover p-0 text-foreground" data-testid="print-session-dialog">
        <div className="holo-card max-h-[85vh] overflow-y-auto p-6 sm:p-7">
          <DialogHeader>
            <div className="font-mono text-sm text-primary">Print session: {title}</div>
            <DialogTitle className="font-display text-2xl font-extrabold text-foreground">Choose the activities</DialogTitle>
            <p className="text-sm text-muted-foreground">
              They print together, two columns to a page, with a plain header that doesn't use much ink.
            </p>
          </DialogHeader>

          <div className="mt-5 flex flex-col gap-2.5" data-testid="print-session-options">
            {SESSION_ACTIVITIES.map((option) => {
              const checked = choice.activities.includes(option.value);
              return (
                <button
                  key={option.value}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggle(option.value)}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors duration-200 ${
                    checked ? "border-cyan-300/60 bg-cyan-300/10" : "border-foreground/10 bg-foreground/[0.04] hover:border-cyan-300/40 hover:bg-cyan-300/5"
                  }`}
                  data-testid={`print-session-option-${option.value}`}
                >
                  <div className="flex-1">
                    <div className="font-display text-base font-bold text-foreground">{option.label}</div>
                    <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{option.description}</p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
                      checked ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-foreground/25 bg-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>

          {(hasCrossword || hasDictation) && (
            <div className="mt-4 space-y-2">
              {hasCrossword && (
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={choice.answers}
                    onChange={(e) => setChoice((prev) => ({ ...prev, answers: e.target.checked }))}
                    className="h-4 w-4 accent-cyan-400"
                    data-testid="print-session-answers"
                  />
                  Add the crossword answers on a separate page
                </label>
              )}
              {hasDictation && (
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={choice.sentences}
                    onChange={(e) => setChoice((prev) => ({ ...prev, sentences: e.target.checked }))}
                    className="h-4 w-4 accent-cyan-400"
                    data-testid="print-session-sentences"
                  />
                  Show the dictation sentences on a separate page
                </label>
              )}
            </div>
          )}

          <Button
            type="button"
            onClick={handlePrint}
            disabled={!choice.activities.length}
            className="mt-6 w-full rounded-full bg-emerald-400 font-semibold text-slate-950 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-emerald-400"
            data-testid="print-session-continue"
          >
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
