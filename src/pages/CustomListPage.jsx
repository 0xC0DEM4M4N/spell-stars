// /custom/:listId — one custom list: practise it, play a word search, print it.
//
// A custom list is turned into entries shaped like a year's words.json (see
// lib/customLists.listToEntries), so this page reuses the same practice quiz,
// word search and print sheets as the year pages. Practice is recorded exactly
// as it is for a year, under the list's own id, so it travels in a backup.
import { CATEGORIES, cardClass, chipClass } from "@/lib/activityStyle";
import { BackupBar } from '@/components/BackupBar';
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, AudioLines, Gamepad2, Grid2x2, Pencil, Puzzle, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { motion } from "framer-motion";
import { SiteHeader } from "@/components/SiteHeader";
import { PageArt } from "@/components/PageArt";
import { SiteFooter } from "@/components/SiteFooter";
import { PracticeQuiz } from "@/components/PracticeQuiz";
import { WordGames } from "@/components/WordGames";
import { WordSearch } from "@/components/WordSearch";
import { Dictation } from "@/components/Dictation";
import { Crossword } from "@/components/Crossword";
import { MAX_CROSSWORD_WORDS } from "@/lib/crossword";
import { PrintMenu } from "@/components/PrintMenu";
import { BackupReminder } from "@/components/BackupReminder";
import { ShareListDialog } from "@/components/ShareListDialog";
import { LearnerGate } from "@/components/LearnerGate";
import { useLearners } from "@/context/LearnerContext";
import { useYearsConfig } from "@/lib/yearData";
import { loadSeries, seriesForList } from "@/lib/series";
import { CUSTOM_ID_RE, deleteList, getList, gridSettingsFor, listToEntries, upsertList } from "@/lib/customLists";
import { aiConfigured, getAccessToken } from "@/lib/aiAccess";
import { fillMissingMeanings, wordsMissingMeanings } from "@/lib/meanings";
import { toast } from "@/components/ui/sonner";
import { WordMeaningsPanel } from "@/components/WordMeaningsPanel";
import { PROGRESS_VERSION, loadProgress, recordAttempt, saveProgress, todayISO } from "@/lib/srs";
import { progressKey } from "@/lib/wordKey";
import { getYearAccent, rgba } from "@/lib/yearTheme";
import { SPRING } from "@/lib/motion";

const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
const DEFAULT_ACCENT = "#22d3ee";

const readList = (id) => {
  if (!CUSTOM_ID_RE.test(id || "")) return null;
  try {
    return getList(window.localStorage, id);
  } catch (err) {
    return null;
  }
};

function Shell({ title, children }) {
  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      <title>{title + " | Startling Spelling"}</title>
      {/* A list belongs to one person's browser, so keep it out of search. */}
      <meta name="robots" content="noindex" />
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}

export default function CustomListPage() {
  const { listId } = useParams();
  const navigate = useNavigate();
  const { yearsConfig } = useYearsConfig();
  const { activeLearnerId, hasMultipleLearners, chosenThisSession } = useLearners();
  // Came from "Make sheets": open the Print box, once "Who's practising?" is
  // answered. Taken off the history entry so Back or a refresh doesn't reopen it.
  const location = useLocation();
  const [makeSheets] = useState(() => !!(location.state && location.state.makeSheets));
  useEffect(() => {
    if (location.state && location.state.makeSheets) navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location, navigate]);

  const [list, setList] = useState(() => readList(listId));
  const [progress, setProgress] = useState(() => loadProgress(listId, activeLearnerId));
  const [quizOpen, setQuizOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [addingMeanings, setAddingMeanings] = useState(false);

  useEffect(() => {
    setList(readList(listId));
    setProgress(loadProgress(listId, activeLearnerId));
    setQuizOpen(false);
    setConfirmingDelete(false);
  }, [listId, activeLearnerId]);

  const entries = useMemo(() => (list ? listToEntries(list) : []), [list]);
  const year = list && yearsConfig ? yearsConfig.years.find((y) => y.slug === list.yearHint) : null;
  const capabilities = year && year.capabilities ? year.capabilities : undefined;
  const grid = useMemo(() => (list ? gridSettingsFor(list, capabilities) : null), [list, capabilities]);
  const searchable = useMemo(
    () => (list && grid ? entries.filter((e) => !grid.tooLong.includes(e.word)) : []),
    [list, grid, entries],
  );

  if (!list) {
    return (
      <Shell title="Lesson not found">
        <main id="main" tabIndex={-1} className="outline-none px-5 pb-16 pt-32 sm:px-8">
          <div className="mx-auto max-w-2xl text-center" data-testid="custom-list-missing">
            <h1 className="on-rule-section font-display font-semibold text-foreground">We can't find that lesson</h1>
            <p className="mt-4 type-body text-sm text-muted-foreground">
              Lessons are kept in the browser they were made in. If you made it on another device, open the save page there and bring it over,
              or make it again here.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link to="/make?tab=words" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90">
                Make a lesson
              </Link>
              <Link to="/sync" className="sheet-solid rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:border-primary/50">
                Restore a backup
              </Link>
            </div>
          </div>
        </main>
      </Shell>
    );
  }

  const inSeries = (() => {
    try {
      return seriesForList(loadSeries(window.localStorage), list.id);
    } catch (err) {
      return [];
    }
  })();
  const accent = list.yearHint ? getYearAccent(list.yearHint) : DEFAULT_ACCENT;
  const practised = entries.filter((e) => {
    const state = progress.words[progressKey(e)];
    return state && state.attempts > 0;
  }).length;

  // Same recording as a year page: progress under the list's own id, and
  // under whoever is practising (see lib/learners.js).
  const handleAttempt = (wordKey, correct) => {
    setProgress((prev) => {
      const next = { ...recordAttempt(prev, wordKey, correct, todayISO()), v: PROGRESS_VERSION };
      saveProgress(listId, next, activeLearnerId);
      return next;
    });
  };

  const handleDelete = () => {
    deleteList(window.localStorage, list.id);
    navigate("/make?tab=words", { replace: true });
  };

  const missingMeanings = aiConfigured() ? wordsMissingMeanings(list.words).length : 0;
  const uncheckedMeanings = list.words.filter((w) => w.aiGenerated && w.definition).length;
  const addMeanings = async () => {
    if (addingMeanings) return;
    setAddingMeanings(true);
    const token = await getAccessToken();
    const result = await fillMissingMeanings(list.words, { token });
    setAddingMeanings(false);
    if (result.filled > 0) {
      const saved = upsertList(window.localStorage, { ...list, words: result.words, updatedAt: new Date().toISOString() });
      if (saved.ok) setList(readList(listId));
      else toast.error("Couldn't save the meanings. " + (saved.error || ""));
    }
    if (result.error === "signin") toast.error("Sign in to add meanings with AI.");
    else if (result.error === "limit") toast.error("That's enough AI requests for today. Try again tomorrow.");
    else if (result.error) toast.error(result.filled > 0 ? "Added some meanings, but couldn't get the rest just now." : "Couldn't get meanings just now. Please try again.");
    else toast.success(`Added meanings for ${result.filled} word${result.filled === 1 ? "" : "s"}.${result.filled < missingMeanings ? " The AI wasn't sure about the others." : ""}`);
  };

  const saveWords = (words) => {
    const saved = upsertList(window.localStorage, { ...list, words, updatedAt: new Date().toISOString() });
    if (saved.ok) setList(readList(listId));
    else toast.error("Couldn't save that. " + (saved.error || ""));
  };

  const sheet = {
    title: list.name,
    topic: "",
    meta: plural(list.words.length, "word", "words"),
    words: entries,
  };

  return (
    <Shell title={list.name}>
      <div className="sheet-band px-6 pb-6 pt-24" style={{ borderColor: rgba(accent, 0.35) }}>
        <div className="mx-auto max-w-7xl">
          <Link to="/make?tab=words" className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors duration-300 hover:text-primary">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Your lessons
          </Link>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="hidden sm:block" aria-hidden="true">
                <PageArt name="list" size={92} />
              </span>
              <div>
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent, boxShadow: `0 0 12px ${rgba(accent, 0.8)}` }} aria-hidden="true" />
                <h1 className="on-rule-section font-display font-semibold text-foreground" data-testid="custom-list-title">
                  {list.name}
                </h1>
              </div>
              {inSeries.length === 0 && (
                <p className="mt-2 text-sm text-muted-foreground" data-testid="custom-list-series">
                  In: <Link to="/series/custom" className="underline underline-offset-2 hover:text-primary">Custom lessons</Link>
                </p>
              )}
              {inSeries.length > 0 && (
                <p className="mt-2 text-sm text-muted-foreground" data-testid="custom-list-series">
                  In series:{" "}
                  {inSeries.map((x, i) => (
                    <span key={x.id}>
                      {i > 0 && ", "}
                      <Link to={"/series/" + x.id} className="underline underline-offset-2 hover:text-primary">{x.name}</Link>
                    </span>
                  ))}
                </p>
              )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PrintMenu
                sheet={sheet}
                gridSettings={grid}
                yearSlug={list.yearHint}
                triggerLabel="Print"
                startOnSheets={makeSheets && !(hasMultipleLearners && !chosenThisSession)}
                triggerClassName="inline-flex items-center gap-1.5 sheet-solid rounded-xl border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
              />
              <WordMeaningsPanel list={list} onChange={saveWords} />
              <ShareListDialog
                list={list}
                triggerClassName="inline-flex items-center gap-1.5 sheet-solid rounded-xl border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
              />
              <Link
                to={"/make?tab=words&edit=" + list.id}
                className="inline-flex items-center gap-1.5 sheet-solid rounded-xl border border-border px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
                data-testid="custom-edit-link"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Edit
              </Link>
            </div>
          </div>
          <p className="mt-3 font-mono text-xs text-muted-foreground" data-testid="custom-list-summary">
            {plural(list.words.length, "word", "words")}
            {practised > 0 && " · " + practised + " practised"}
          </p>
        </div>
      </div>

      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-7xl space-y-6 px-6 pb-8 pt-10">
        <BackupBar />
        {missingMeanings > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 sheet-solid rounded-2xl border border-foreground/10 px-4 py-3" data-testid="custom-meanings-banner">
            <p className="text-sm text-muted-foreground">
              {missingMeanings} word{missingMeanings === 1 ? " has" : "s have"} no meaning yet. Meanings are used by the crossword, the printed sheets and "guess from the meaning".
            </p>
            <button
              type="button"
              onClick={addMeanings}
              disabled={addingMeanings}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3.5 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10 disabled:opacity-60"
              data-testid="custom-add-meanings"
            >
              <WandSparkles className="h-4 w-4" aria-hidden="true" /> {addingMeanings ? "Adding…" : "Add meanings with AI"}
            </button>
          </div>
        )}
        {uncheckedMeanings > 0 && (
          <p className="rounded-2xl border border-amber-400/40 bg-amber-300/10 px-4 py-3 text-sm text-foreground" data-testid="custom-unchecked-note">
            {uncheckedMeanings} meaning{uncheckedMeanings === 1 ? " was" : "s were"} written by AI and {uncheckedMeanings === 1 ? "hasn't" : "haven't"} been checked yet. Open <strong>Words &amp; meanings</strong> to check {uncheckedMeanings === 1 ? "it" : "them"}.
          </p>
        )}
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" data-testid="custom-word-grid">
          {entries.map((entry, i) => (
            <motion.li
              key={entry.id}
              className="truncate rounded-xl border px-3 py-2.5 text-center font-display text-sm font-semibold text-foreground shadow-sm"
              style={{ backgroundColor: rgba(accent, 0.34), borderColor: rgba(accent, 0.55) }}
              title={entry.word}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING.settle, delay: Math.min(i, 20) * 0.02 }}
            >
              {entry.word}
            </motion.li>
          ))}
        </ul>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5" data-testid="custom-action-cards">
          {searchable.length > 0 ? (
            <WordSearch
              words={searchable}
              gridSize={grid.size}
              gridDirections={grid.directions}
              gridLetterCase={grid.letterCase}
              title={list.name}
              focus=""
              trigger={
                <button
                  type="button"
                  className={`press-soft h-full w-full rounded-3xl p-6 text-left ${cardClass(CATEGORIES.puzzle)}`}
                  data-testid="custom-card-word-search"
                >
                  <Grid2x2 className={`h-6 w-6 ${CATEGORIES.puzzle.text}`} aria-hidden="true" />
                  <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Word search</div>
                  <p className="mt-1.5 text-sm leading-snug text-muted-foreground">Find all {searchable.length} words hidden in a grid.</p>
                </button>
              }
            />
          ) : (
            <div className="rounded-3xl border border-foreground/10 p-6 text-sm text-muted-foreground">No words fit in a word search grid.</div>
          )}
          <Crossword
            words={entries}
            title={list.name}
            focus=""
            trigger={
              <button
                type="button"
                className={`press-soft h-full w-full rounded-3xl p-6 text-left ${cardClass(CATEGORIES.puzzle)}`}
                data-testid="custom-card-crossword"
              >
                <Puzzle className={`h-6 w-6 ${CATEGORIES.puzzle.text}`} aria-hidden="true" />
                <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Crossword</div>
                <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
                  Solve clues to fill in {Math.min(list.words.length, MAX_CROSSWORD_WORDS)} of the words.
                </p>
              </button>
            }
          />
          <Dictation
            words={entries}
            title={list.name}
            focus=""
            yearSlug={list.yearHint}
            yearLabel={year ? year.label : ""}
            trigger={
              <button
                type="button"
                className="press-soft h-full w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
                style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
                data-testid="custom-card-dictation"
              >
                <AudioLines className="h-6 w-6" style={{ color: accent }} aria-hidden="true" />
                <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Dictation</div>
                <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
                  Hear sentences read aloud, write them, then check.
                </p>
              </button>
            }
          />
          <WordGames
            words={entries}
            title={list.name}
            yearSlug={list.yearHint}
            onAttempt={handleAttempt}
            ttsRate={capabilities ? capabilities.ttsRate : undefined}
            trigger={
              <button
                type="button"
                className="press-soft h-full w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
                style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
                data-testid="custom-card-games"
              >
                <Gamepad2 className="h-6 w-6" style={{ color: accent }} aria-hidden="true" />
                <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Word games</div>
                <p className="mt-1.5 text-sm leading-snug text-muted-foreground">Spot the mistake, hangman, memory match and more.</p>
              </button>
            }
          />
          <button
            type="button"
            onClick={() => setQuizOpen(true)}
            className="press-soft rounded-3xl border border-emerald-300/25 bg-emerald-400/5 p-6 text-left transition-colors duration-200 hover:border-emerald-300/50 hover:bg-emerald-400/10"
            data-testid="custom-card-spelling-test"
          >
            <Sparkles className="h-6 w-6 text-success" aria-hidden="true" />
            <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Spelling test</div>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
              Type all {list.words.length} words — listen aloud
              {entries.some((e) => e.definition || e.exampleSentence) ? ", or guess from the meaning." : "."}
            </p>
          </button>
        </div>

        {grid.tooLong.length > 0 && (
          <p className="text-xs text-warning" role="status" data-testid="custom-too-long">
            Left out of the word search because they are too long for the grid: {grid.tooLong.join(", ")}.
          </p>
        )}

        <PracticeQuiz
          words={entries}
          onAttempt={handleAttempt}
          ttsRate={capabilities ? capabilities.ttsRate : undefined}
          open={quizOpen}
          onOpenChange={setQuizOpen}
        />

        <div className="border-t border-foreground/10 pt-6">
          {confirmingDelete ? (
            <span className="flex flex-wrap items-center gap-3 text-sm" role="alertdialog" aria-label={"Delete " + list.name}>
              <span className="text-muted-foreground">Delete this lesson and its progress? This can't be undone.</span>
              <button type="button" onClick={handleDelete} className="rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-destructive-foreground hover:opacity-90" data-testid="custom-confirm-delete">
                Delete lesson
              </button>
              <button type="button" onClick={() => setConfirmingDelete(false)} className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:border-primary/50">
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirmingDelete(true)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-destructive" data-testid="custom-delete">
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> Delete this lesson
            </button>
          )}
        </div>
      </main>

      <BackupReminder />
      <LearnerGate />
    </Shell>
  );
}
