import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, Info, Signature, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WordSearch } from "./WordSearch";
import { Crossword } from "./Crossword";
import { WordGames } from "./WordGames";
import { Dictation } from "./Dictation";
import { PracticeQuiz } from "./PracticeQuiz";
import { FindTheLetter } from "./FindTheLetter";
import { PrintMenu } from "./PrintMenu";
import { formatWeekCommencing } from "@/lib/weekDates";
import { weekPath } from "@/lib/weekRoutes";
import { SPRING } from "@/lib/motion";
import { progressKey } from "@/lib/wordKey";
import { loadProgress } from "@/lib/srs";
import { useTheme } from "@/context/ThemeContext";
import { useLearners } from "@/context/LearnerContext";
import { OFFLINE_STEPS, getWeekLog, loadOfflineLog, markOfflineStep, unmarkOfflineStep } from "@/lib/offlineLog";

// Renders sentence text with the spelling word highlighted in bold cyan
function HighlightWord({ text, word }) {
  if (!text || !word) return text;
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((part, i) =>
    part.toLowerCase() === word.toLowerCase()
      ? <strong key={i} className="rounded bg-primary/15 px-1 font-extrabold text-foreground underline decoration-primary decoration-2 underline-offset-4">{part}</strong>
      : part
  );
}

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// The card at rest opens up into a wide, two-column layout, but only once
// it has been still for this long: flicking through the weeks never
// triggers (or interrupts) the animation.
const WIDE_DELAY_MS = 500;
// Card sizes in px. Every card is at most NARROW_CARD_PX wide; the open one
// may grow to the page's content column (max-w-7xl minus its px-6 = 77rem).
const NARROW_CARD_PX = 576;
const WIDE_CARD_PX = 1232;
const SLIDE_GUTTER_PX = 16; // the pl-4 between slides
const PAGE_MARGIN_PX = 48; // room left for the neighbouring cards to peek in
const CARD_PADDING_PX = 32; // sm:p-8
// Below this card width there isn't room for two columns; stay stacked.
const MIN_WIDE_CARD_PX = 880;

// A mouse click causes a native focus event immediately before its click
// event (mousedown -> focus -> mouseup -> click). If onFocus always pinned,
// that focus would pin the word and then the click's own toggle -- seeing
// it already pinned -- would immediately un-pin it again, so a click
// looked like it needed pressing twice. clickingRef flags "a click is in
// progress, let onClick handle pinning" so onFocus only pins for a focus
// that arrived some other way (tabbing onto the chip with the keyboard).
const WordChip = ({ entry, index, week, active, pinned, wide, onHover, onFocusPin, onSelect }) => {
  const clickingRef = useRef(false);
  return (
    <div
      className={`flex cursor-pointer items-center justify-between border px-4 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
        wide ? "px-5 py-4" : "py-3"
      } ${
        pinned
          ? "border-cyan-300/60 bg-cyan-300/15"
          : active
          ? "border-cyan-300/40 bg-cyan-300/8"
          : "border-foreground/10 bg-foreground/[0.04] hover:border-cyan-300/30 hover:bg-cyan-300/5"
      }`}
      tabIndex={0}
      role="button"
      aria-pressed={pinned}
      aria-label={entry.word}
      onMouseEnter={onHover}
      onMouseDown={() => { clickingRef.current = true; }}
      onFocus={() => {
        if (clickingRef.current) return;
        onFocusPin();
      }}
      onClick={(e) => { clickingRef.current = false; onSelect(e); }}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(e); } }}
      data-testid={`word-chip-week-${week}-${index + 1}`}
    >
      <span className={`font-display font-bold tracking-wide text-foreground ${wide ? "text-2xl" : "text-lg"}`}>{entry.word}</span>
      <span className="flex items-center gap-2 font-mono text-sm text-muted-foreground">
        {String(index + 1).padStart(2, "0")}
        {(entry.exampleSentence || entry.definition) && (
          <Info className={`h-3 w-3 transition-colors ${pinned ? "text-primary" : active ? "text-muted-foreground" : "text-slate-600"}`} aria-hidden="true" />
        )}
      </span>
    </div>
  );
};

// Shared card chrome for both card kinds: the glow, hover lift and fade for
// inactive cards. `overflow-hidden` + a fixed-width inner wrapper let the
// card's frame widen and narrow like a window opening on content that has
// already been laid out at its final size, so nothing reflows mid-animation.
const cardShadow = (active, hover, light) => {
  if (light) {
    // Tight, soft shadows so nothing is clipped by the carousel viewport.
    if (hover) return active
      ? "0 0 0 2px rgba(8,145,178,0.9), 0 0 0 6px rgba(8,145,178,0.18), 0 8px 26px rgba(8,145,178,0.22), 0 8px 24px rgba(15,23,42,0.12)"
      : "0 0 0 1px rgba(100,116,139,0.3), 0 8px 26px rgba(15,23,42,0.14)";
    return active
      ? "0 0 0 2px rgba(8,145,178,0.85), 0 0 0 6px rgba(8,145,178,0.14), 0 6px 24px rgba(8,145,178,0.16), 0 6px 20px rgba(15,23,42,0.10)"
      : "0 0 0 1px rgba(100,116,139,0.22), 0 6px 20px rgba(15,23,42,0.08)";
  }
  if (hover) {
    return active
      ? "0 0 0 2px rgba(34,211,238,0.95), 0 0 0 8px rgba(34,211,238,0.25), 0 14px 60px rgba(34,211,238,0.32), 0 24px 80px rgba(0,0,0,0.5)"
      : "0 0 0 1px rgba(148,163,184,0.14), 0 0 0 1px rgba(148,163,184,0.08), 0 12px 40px rgba(148,163,184,0.13), 0 24px 80px rgba(0,0,0,0.45)";
  }
  return active
    ? "0 0 0 2px rgba(34,211,238,0.85), 0 0 0 8px rgba(34,211,238,0.18), 0 10px 50px rgba(34,211,238,0.22), 0 24px 80px rgba(0,0,0,0.4)"
    : "0 0 0 1px rgba(148,163,184,0.1), 0 0 0 1px rgba(148,163,184,0.05), 0 12px 40px rgba(148,163,184,0.08), 0 24px 80px rgba(0,0,0,0.35)";
};

// Reports a card's natural content height (what it needs at its current
// layout, padding included) up to the carousel, which sizes the track to fit
// the resting card. Measured on an un-stretched wrapper so it is the height
// the content wants, not the height it has been given.
function useReportHeight(ref, onMeasure, week, wide) {
  const wideRef = useRef(wide);
  wideRef.current = wide;
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !onMeasure) return undefined;
    const report = () => onMeasure(week, node.offsetHeight + CARD_PADDING_PX * 2, wideRef.current);
    report();
    const observer = new ResizeObserver(report);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, onMeasure, week, wide]);
}

// "We did this" checklist for the week's offline routine (see the
// "offline" entry in content/journeys.js: word search, crossword,
// look-cover-write-check, verbal test). A tick calls onAttempt — the
// exact same recordAttempt() path a digital answer takes — for every
// word in the week, so it moves real words through real Leitner boxes
// rather than a side counter; status points come along for free since
// they're just summed correct answers. For the two puzzle steps it also
// calls markOfflineStep(), which feeds badges.js's recordCompletion()/
// checkStatus() exactly like a digital crossword/word search completion
// does. offlineLog.js's own per-learner, per-week log guarantees a step
// is only ever applied once; after that, clicking a row only changes how
// it looks, never re-applies anything (same "it only goes up" principle
// as badges.js).
// `logWeek` is the week the ticks are filed under. A lesson card passes its
// list id as `yearSlug` and a fixed logWeek, so reordering keeps the ticks.
function OfflineRoutine({ yearSlug, week, logWeek = week, words, onAttempt, onRevert }) {
  const { activeLearnerId } = useLearners();

  const readLog = () => getWeekLog(loadOfflineLog(window.localStorage, activeLearnerId), yearSlug, logWeek);
  const [applied, setApplied] = useState(() => {
    const log = readLog();
    const next = {};
    for (const step of OFFLINE_STEPS) next[step.id] = !!log[step.id]?.done;
    return next;
  });
  const [checked, setChecked] = useState(applied);
  const [cleanRun, setCleanRun] = useState({});
  const [justUnlocked, setJustUnlocked] = useState([]);
  const [justReached, setJustReached] = useState(null);
  const [open, setOpen] = useState(false);

  // A different learner (or, in principle, a different week landing on
  // the same mounted card) has its own log — re-read rather than keep
  // showing whoever was active a moment ago.
  useEffect(() => {
    const log = readLog();
    const next = {};
    for (const step of OFFLINE_STEPS) next[step.id] = !!log[step.id]?.done;
    setApplied(next);
    setChecked(next);
    setCleanRun({});
    setJustUnlocked([]);
    setJustReached(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLearnerId, yearSlug, logWeek]);

  const handleTick = (step) => {
    if (applied[step.id]) {
      // Unticking takes the whole tick back: the words' progress, the
      // badge counters, and any badge or status it unlocked.
      const { undone, prev } = unmarkOfflineStep(window.localStorage, activeLearnerId, { yearSlug, week: logWeek, stepId: step.id });
      if (undone) {
        if (onRevert) onRevert(prev);
        setApplied((p) => ({ ...p, [step.id]: false }));
        setChecked((p) => ({ ...p, [step.id]: false }));
        setCleanRun((p) => ({ ...p, [step.id]: false }));
        setJustUnlocked([]);
        setJustReached(null);
      }
      return;
    }
    // Remember each word's state from before this tick so it can be undone.
    const before = loadProgress(yearSlug, activeLearnerId).words;
    const prev = {};
    for (const entry of words) {
      const k = progressKey(entry);
      prev[k] = before[k] || null;
    }
    for (const entry of words) onAttempt(progressKey(entry), true);
    const result = markOfflineStep(window.localStorage, activeLearnerId, {
      yearSlug,
      week: logWeek,
      stepId: step.id,
      cleanRun: !!cleanRun[step.id],
      prev,
    });
    setApplied((prev) => ({ ...prev, [step.id]: true }));
    setChecked((prev) => ({ ...prev, [step.id]: true }));
    if (result.unlocked.length > 0) setJustUnlocked((prev) => [...prev, ...result.unlocked]);
    if (result.status?.justReached) setJustReached(result.status.status);
  };

  return (
    <div className="mt-8" onClick={(e) => e.stopPropagation()} data-testid={`offline-routine-week-${week}`}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`offline-panel-week-${week}`}
        className="flex w-full items-center gap-3 rounded-xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3 text-left transition-colors duration-200 hover:bg-foreground/[0.06]"
        data-testid={`offline-routine-toggle-week-${week}`}
      >
        <ClipboardCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground">Working offline?</span>
          <span className="block text-sm text-muted-foreground">Track your progress here</span>
        </span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div id={`offline-panel-week-${week}`} hidden={!open} className="mt-3 space-y-2">
        {OFFLINE_STEPS.map((step) => {
          const isDone = checked[step.id];
          return (
            <div
              key={step.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 transition-colors duration-200 ${
                isDone ? "border-emerald-300/30 bg-emerald-400/10" : "border-foreground/10 bg-foreground/[0.03]"
              }`}
              data-testid={`offline-step-${step.id}-week-${week}`}
            >
              <button
                type="button"
                onClick={() => handleTick(step)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                aria-pressed={isDone}
                data-testid={`offline-step-${step.id}-week-${week}-tap`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-200 ${
                    isDone ? "border-emerald-400 bg-emerald-400 text-white" : "border-foreground/25 bg-foreground/5 text-transparent"
                  }`}
                  aria-hidden="true"
                >
                  <Check className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className={`block text-sm font-semibold ${isDone ? "text-success" : "text-foreground"}`}>{step.label}</span>
                  <span className="block text-xs text-muted-foreground">{step.hint}</span>
                </span>
              </button>
              {step.activity && !applied[step.id] && (
                <label className="flex shrink-0 items-center gap-1.5 font-mono text-sm text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={!!cleanRun[step.id]}
                    onChange={(e) => setCleanRun((prev) => ({ ...prev, [step.id]: e.target.checked }))}
                    className="h-3.5 w-3.5"
                    data-testid={`offline-step-${step.id}-week-${week}-cleanrun`}
                  />
                  No mistakes
                </label>
              )}
            </div>
          );
        })}
      </div>
      {(justUnlocked.length > 0 || justReached) && (
        <div
          className="mt-3 rounded-xl border border-emerald-300/30 bg-emerald-400/10 p-3 text-center"
          role="status"
          data-testid={`offline-routine-unlocked-week-${week}`}
        >
          {justReached && (
            <p className="font-display text-sm font-bold text-success">You've become a {justReached.label}!</p>
          )}
          {justUnlocked.length > 0 && (
            <p className="mt-1 text-sm font-semibold text-primary">
              New badge{justUnlocked.length > 1 ? "s" : ""}: {justUnlocked.map((b) => b.label).join(", ")}!
            </p>
          )}
        </div>
      )}
    </div>
  );
}

const WeekCard = memo(function WeekCard({ weekData, active, current, wide, innerWidth, isDragging, onSelectWeek, onAttempt, onRevert, onMeasure, capabilities, yearSlug }) {
  const measureRef = useRef(null);
  useReportHeight(measureRef, onMeasure, weekData.week, wide);
  // pinnedWord is the sticky choice (click, or tabbing onto a chip -- a
  // keyboard user has no hover, so focus counts as pinning). hoveredWord
  // is mouse-only and never touched by focus/blur, so a stray focus ring
  // can't block a later mouse hover (or vice versa). It's set per word but
  // only cleared for the word list as a whole (see its onMouseLeave below),
  // so moving between chips keeps showing the last one hovered instead of
  // flickering back to the pinned word/"Learning point" between them.
  const [pinnedWord, setPinnedWord] = useState(null);
  const [hoveredWord, setHoveredWord] = useState(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const activeWordInfo = hoveredWord ?? pinnedWord;
  // A card in a series is a lesson of the visitor's own rather than a week:
  // it has its own words settings and saves progress under its own list.
  const lesson = weekData.lesson;
  const caps = (lesson ? lesson.capabilities : capabilities) || {};
  const attempt = lesson ? lesson.onAttempt : onAttempt;
  const revert = lesson ? lesson.onRevert : onRevert;
  const title = lesson ? lesson.name : `Week ${String(weekData.week).padStart(2, "0")}`;
  const focus = lesson ? "" : weekData.focus;

  const handleSelect = (entry, e) => {
    e.stopPropagation();
    setPinnedWord((prev) => (prev?.id === entry.id ? null : entry));
  };

  const handleCardClick = () => {
    setPinnedWord(null);
    onSelectWeek && onSelectWeek(weekData.week);
  };

  const { theme } = useTheme();
  const light = theme !== "dark" && theme !== "highContrast";
  return (
    <motion.article
      onClick={handleCardClick}
      whileHover={isDragging ? {} : { y: -6, boxShadow: cardShadow(active, true, light) }}
      style={{ boxShadow: cardShadow(active, false, light) }}
      transition={SPRING.settle}
      className={`holo-card h-full overflow-hidden rounded-[1.75rem] p-6 transition-opacity duration-300 ease-fluid sm:p-8 ${active ? "opacity-100" : "opacity-55 cursor-pointer"}`}
      data-testid={`week-card-${weekData.week}`}
      data-wide={wide ? "true" : "false"}
    >
      <div style={innerWidth ? { width: innerWidth } : undefined}>
        <div ref={measureRef} className={wide ? "grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10" : ""}>
          <div className="flex min-w-0 flex-col">
            <div className={wide ? "flex flex-col items-start gap-5" : "flex flex-wrap items-start justify-between gap-4"}>
              <div>
                <div className="font-mono text-xs text-primary">{lesson ? lesson.seriesName : `${capitalize(weekData.term)} term`}</div>
                <h3 className="type-section mt-3 font-display text-4xl font-extrabold text-foreground">{lesson ? "Lesson" : "Week"} {String(weekData.week).padStart(2, "0")}</h3>
                {lesson && <p className="mt-1 type-card font-display text-lg font-bold text-foreground" data-testid={`lesson-name-${weekData.week}`}>{lesson.name}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {current && (
                  <div className="rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1 font-mono text-sm text-success" data-testid="current-week-pill">
                    Current
                  </div>
                )}
                {(!lesson || lesson.searchWords.length > 0) && (
                  <WordSearch
                    words={lesson ? lesson.searchWords : weekData.words}
                    gridSize={caps.wordSearchGrid?.size}
                    gridDirections={caps.wordSearchGrid?.directions}
                    gridLetterCase={caps.wordSearchGrid?.letterCase}
                    title={title}
                    focus={focus}
                  />
                )}
                <Crossword
                  words={weekData.words}
                  title={title}
                  focus={focus}
                />
                <Dictation
                  words={weekData.words}
                  title={title}
                  focus={focus}
                  yearSlug={lesson ? lesson.yearHint : yearSlug}
                  yearLabel={lesson ? lesson.yearLabel : undefined}
                  shared={lesson ? null : { yearSlug, week: weekData.week }}
                />
                <WordGames
                  words={weekData.words}
                  title={title}
                  focus={focus}
                  yearSlug={lesson ? lesson.yearHint : yearSlug}
                  coveredWeek={lesson ? null : weekData.week}
                  onAttempt={attempt}
                  ttsRate={caps.ttsRate}
                />
                {lesson ? (
                  <PrintMenu sheet={lesson.sheet} gridSettings={caps.wordSearchGrid} yearSlug={lesson.yearHint} />
                ) : (
                  <PrintMenu weekData={weekData} capabilities={capabilities} yearSlug={yearSlug} />
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={e => { e.stopPropagation(); setQuizOpen(true); }}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-md transition-[filter,transform] duration-200 hover:brightness-110 sm:w-auto"
              data-testid="practice-button"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Practise these words
            </button>

            <div className="mt-6 flex items-center gap-2 font-mono text-xs text-muted-foreground">
              {lesson ? (
                <>
                  {weekData.words.length} {weekData.words.length === 1 ? "word" : "words"}
                  <span aria-hidden="true">·</span>
                  <Link to={"/custom/" + lesson.listId} onClick={(e) => e.stopPropagation()} className="underline underline-offset-2 hover:text-primary">
                    Open lesson page
                  </Link>
                </>
              ) : (
                <>Week {weekData.weekOfTerm} of term</>
              )}
            </div>

            {/* Fixed-height info panel — prevents card from jumping */}
            <div className={`mt-7 overflow-y-auto border-l-2 border-cyan-300 pl-5 ${wide ? "h-[12rem]" : "h-[9rem]"}`}>
              <div className="mb-2 flex items-center gap-2 font-mono text-sm text-primary">
                {activeWordInfo ? <Signature className="h-4 w-4" /> : <Target className="h-4 w-4" />}
                {/* The word itself moves to its own line below, at the same
                    size as the idle "Learning point" text -- keeping this
                    label row a fixed height (instead of swapping in a much
                    bigger word here) is what stops it jumping about. */}
                {activeWordInfo
                  ? `Word #${weekData.words.findIndex((w) => w.id === activeWordInfo.id) + 1}`
                  : lesson ? "Words" : "Learning point"}
                {pinnedWord && !hoveredWord && <span className="ml-1 rounded-full bg-cyan-300/20 px-2 py-0.5 text-sm text-primary">pinned</span>}
              </div>
              {activeWordInfo && (
                <p className={`mb-2 font-semibold leading-snug text-foreground ${wide ? "text-lg" : "text-base"}`}>
                  {activeWordInfo.word}
                </p>
              )}
              <AnimatePresence mode="wait">
                {activeWordInfo ? (
                  <motion.div
                    key={activeWordInfo.id}
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.12 }}
                  >
                    {activeWordInfo.exampleSentence && (
                      <p className="text-base leading-snug text-foreground">
                        <span className="mr-2 font-mono text-sm text-primary">eg</span>
                        <HighlightWord text={activeWordInfo.exampleSentence} word={activeWordInfo.word} />
                      </p>
                    )}
                    {activeWordInfo.definition && (
                      <p className="mt-1.5 text-base leading-snug text-muted-foreground">
                        <span className="mr-2 font-mono text-sm text-muted-foreground">means</span>
                        {activeWordInfo.definition}
                      </p>
                    )}
                    {!lesson && activeWordInfo.focus && (
                      <p className="mt-1.5 text-sm leading-snug text-muted-foreground" data-testid="word-rule">
                        <span className="mr-2 font-mono text-sm text-primary">rule</span>
                        {activeWordInfo.focus}
                      </p>
                    )}
                    {!activeWordInfo.exampleSentence && !activeWordInfo.definition && (
                      <p className="text-sm italic text-muted-foreground">{lesson ? "No meaning added yet." : "Definition coming soon."}</p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="lp"
                    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.12 }}
                    className={`font-semibold leading-snug text-foreground ${wide ? "text-lg" : "text-base"}`}
                    data-testid={`learning-point-week-${weekData.week}`}
                  >
                    {lesson ? (
                      "Choose a word to see its meaning."
                    ) : weekData.focuses && weekData.focuses.length > 1 ? (
                      <>
                        <p>This week has {weekData.focuses.length} rules:</p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[0.85em] font-medium" data-testid={`learning-points-week-${weekData.week}`}>
                          {weekData.focuses.map((f) => (
                            <li key={f}>{f}</li>
                          ))}
                        </ul>
                        <p className="mt-1 text-xs font-normal text-muted-foreground">Point at a word to see which rule it follows.</p>
                      </>
                    ) : (
                      weekData.focus
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {wide && <OfflineRoutine yearSlug={lesson ? lesson.listId : yearSlug} week={weekData.week} logWeek={lesson ? 1 : weekData.week} words={weekData.words} onAttempt={attempt} onRevert={revert} />}
          </div>

          <div
            className={`grid min-w-0 grid-cols-1 content-start gap-3 sm:grid-cols-2 ${wide ? "" : "mt-8"}`}
            data-testid={`word-list-week-${weekData.week}`}
            onMouseLeave={() => setHoveredWord(null)}
          >
            {weekData.words.map((entry, index) => (
              <WordChip
                key={entry.id}
                entry={entry}
                index={index}
                week={weekData.week}
                wide={wide}
                active={activeWordInfo?.id === entry.id}
                pinned={pinnedWord?.id === entry.id}
                onHover={() => setHoveredWord(entry)}
                onFocusPin={() => setPinnedWord(entry)}
                onSelect={(e) => handleSelect(entry, e)}
              />
            ))}
          </div>
          {!wide && (
            <div className="min-w-0">
              <OfflineRoutine yearSlug={lesson ? lesson.listId : yearSlug} week={weekData.week} logWeek={lesson ? 1 : weekData.week} words={weekData.words} onAttempt={attempt} onRevert={revert} />
            </div>
          )}
        </div>
      </div>
      <PracticeQuiz words={weekData.words} onAttempt={attempt} ttsRate={caps.ttsRate} open={quizOpen} onOpenChange={setQuizOpen} />
    </motion.article>
  );
});

const LetterWeekCard = memo(function LetterWeekCard({ weekData, active, current, wide, innerWidth, isDragging, onSelectWeek, onAttempt, onMeasure, capabilities }) {
  const measureRef = useRef(null);
  useReportHeight(measureRef, onMeasure, weekData.week, wide);
  const [activeDay, setActiveDay] = useState(0);
  const dayEntry = weekData.letters[Math.min(activeDay, weekData.letters.length - 1)];

  const handleCardClick = () => {
    onSelectWeek && onSelectWeek(weekData.week);
  };

  const { theme } = useTheme();
  const light = theme !== "dark" && theme !== "highContrast";
  return (
    <motion.article
      onClick={handleCardClick}
      whileHover={isDragging ? {} : { y: -6, boxShadow: cardShadow(active, true, light) }}
      style={{ boxShadow: cardShadow(active, false, light) }}
      transition={SPRING.settle}
      className={`holo-card h-full overflow-hidden rounded-[1.75rem] p-6 transition-opacity duration-300 ease-fluid sm:p-8 ${active ? "opacity-100" : "opacity-55 cursor-pointer"}`}
      data-testid={`week-card-${weekData.week}`}
      data-wide={wide ? "true" : "false"}
    >
      <div style={innerWidth ? { width: innerWidth } : undefined}>
        <div ref={measureRef} className={wide ? "grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10" : ""}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="font-mono text-xs text-primary">{capitalize(weekData.term)} term</div>
                <h3 className="type-section mt-3 font-display text-4xl font-extrabold text-foreground">Week {String(weekData.week).padStart(2, "0")}</h3>
              </div>
              {current && (
                <div className="rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1 font-mono text-sm text-success" data-testid="current-week-pill">
                  Current
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2 font-mono text-xs text-muted-foreground">
              Letter of the day — one new sound each school day
            </div>

            <div className="mt-7 flex flex-wrap gap-2" data-testid="letter-day-pills">
              {weekData.letters.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setActiveDay(index); }}
                  className={`rounded-full border px-3 py-2 font-mono text-xs tracking-[0.14em] transition-colors duration-200 ${
                    index === activeDay
                      ? "border-cyan-300 bg-cyan-300/15 text-primary"
                      : "border-foreground/10 bg-foreground/5 text-muted-foreground hover:border-cyan-300/40 hover:text-primary"
                  }`}
                  data-testid={`letter-day-${index}`}
                >
                  <span className="uppercase">Day {index + 1}</span> · {entry.prompt}
                </button>
              ))}
            </div>
          </div>

          <div className={`flex min-w-0 flex-col items-center justify-center gap-4 rounded-3xl border border-foreground/10 bg-foreground/[0.04] p-8 text-center ${wide ? "" : "mt-6"}`}>
            <div className="font-mono text-xs text-muted-foreground">{dayEntry.focus}</div>
            <div className="font-display text-7xl font-extrabold text-primary" data-testid="letter-of-the-day">
              {dayEntry.prompt}
            </div>
            <FindTheLetter prompt={dayEntry.prompt} entryId={progressKey(dayEntry)} onAttempt={onAttempt} ttsRate={capabilities?.ttsRate} />
          </div>
        </div>
      </div>
    </motion.article>
  );
});

/**
 * Swipeable, week-by-week curriculum browser — one card per week (from
 * scope.buildWeeksForYear), each showing that week's focus and full word
 * list, with Practice/Word Search launchable right from the card.
 *
 * `currentWeek` is the card marked "Current" (on year pages, this week by the
 * school calendar, see lib/weekDates.js). `selectedWeek` is the card being
 * looked at; swiping changes it.
 */
export const WeekCarousel = ({ weeks, currentWeek, selectedWeek, onSelectWeek, onAttempt, onRevert, capabilities, yearSlug }) => {
  // The card track runs the full width of the page, while the week strip,
  // summary banner and arrows stay in the centred content column. The
  // column wrapper is measured so the active card always rests exactly on
  // the column's left edge (aligned with the rest of the page), with the
  // neighbouring cards bleeding off toward the screen edges.
  const columnRef = useRef(null);
  const viewportRef = useRef(null);

  const emblaOptions = useMemo(
    () => ({
      // Distance from the viewport's left edge to where the active card
      // (its content, past the slide's own gutter) should rest.
      align: () => {
        const column = columnRef.current;
        const viewport = viewportRef.current;
        if (!column || !viewport) return 0;
        const gutter = parseFloat(getComputedStyle(column).paddingLeft) || 0;
        return column.getBoundingClientRect().left + gutter - viewport.getBoundingClientRect().left;
      },
      containScroll: false, // the first/last card can rest on the column edge too
      dragFree: false, // always settle exactly on a card...
      skipSnaps: false, // ...and never fly past more than one per drag
      duration: 20, // a decisive settle rather than a long glide
      watchDrag: true,
    }),
    [],
  );
  const [emblaRef, emblaApi] = useEmblaCarousel(emblaOptions);
  const setViewport = useCallback(
    (node) => {
      viewportRef.current = node;
      emblaRef(node);
    },
    [emblaRef],
  );
  const [isDragging, setIsDragging] = useState(false);

  // Snap-to-card on release. Embla settles on the nearest card, which
  // makes a short, deliberate drag fall back to where it started. A drag
  // of more than DRAG_COMMIT_PX in either direction commits to the next
  // (or previous) card instead, so swiping always lands on a card and
  // never rests between two.
  useEffect(() => {
    if (!emblaApi) return;
    const DRAG_COMMIT_PX = 70;
    let startLocation = 0;
    let startIndex = 0;
    // Embla doesn't hand its pointer events to listeners, so read how far
    // the track has actually travelled from its own position instead.
    const trackPosition = () => emblaApi.internalEngine().location.get();
    const onDown = () => {
      setIsDragging(true);
      startLocation = trackPosition();
      startIndex = emblaApi.selectedScrollSnap();
    };
    const onUp = () => {
      setIsDragging(false);
      const dx = trackPosition() - startLocation;
      if (Math.abs(dx) < DRAG_COMMIT_PX) return;
      const target = Math.max(0, Math.min(emblaApi.scrollSnapList().length - 1, startIndex + (dx < 0 ? 1 : -1)));
      emblaApi.scrollTo(target);
    };
    emblaApi.on("pointerDown", onDown);
    emblaApi.on("pointerUp", onUp);
    return () => { emblaApi.off("pointerDown", onDown); emblaApi.off("pointerUp", onUp); };
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      const snap = emblaApi.selectedScrollSnap();
      const weekData = weeks[snap];
      if (weekData) onSelectWeek(weekData.week);
    };
    emblaApi.on("select", onSelect);
    return () => emblaApi.off("select", onSelect);
  }, [emblaApi, onSelectWeek, weeks]);

  useEffect(() => {
    if (!emblaApi) return;
    const targetIndex = weeks.findIndex((w) => w.week === selectedWeek);
    if (targetIndex >= 0 && emblaApi.selectedScrollSnap() !== targetIndex) emblaApi.scrollTo(targetIndex);
  }, [emblaApi, selectedWeek, weeks]);

  // ── Wide "open" card ────────────────────────────────────────────────────
  const [viewportWidth, setViewportWidth] = useState(0);
  const hasWeeks = weeks.length > 0;
  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return undefined;
    const update = () => setViewportWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasWeeks]);

  const narrowCardPx = viewportWidth ? Math.min(viewportWidth - PAGE_MARGIN_PX, NARROW_CARD_PX) : 0;
  const wideCardPx = viewportWidth ? Math.min(viewportWidth - PAGE_MARGIN_PX, WIDE_CARD_PX) : 0;
  const canWide = wideCardPx >= MIN_WIDE_CARD_PX;

  // Natural content heights reported by the cards, per layout. The track is
  // sized to the tallest narrow card normally, and to the open card's own
  // (shorter) height while one is open, so no dead space is left beneath it.
  const measuresRef = useRef(new Map());
  const [, setMeasureVersion] = useState(0);
  const handleMeasure = useCallback((week, height, isWide) => {
    const entry = measuresRef.current.get(week) || {};
    const key = isWide ? "wide" : "narrow";
    if (entry[key] === height) return;
    measuresRef.current.set(week, { ...entry, [key]: height });
    setMeasureVersion((v) => v + 1);
  }, []);

  // Which week's card is currently open. It only ever changes once the
  // carousel has been still for WIDE_DELAY_MS: any drag or scroll cancels
  // the pending change, so paging through the weeks just moves the (narrow)
  // cards and the open card catches up when you stop.
  const [wideWeek, setWideWeek] = useState(null);
  const weeksRef = useRef(weeks);
  weeksRef.current = weeks;
  useEffect(() => {
    if (!emblaApi) return undefined;
    if (!canWide) {
      setWideWeek(null);
      return undefined;
    }
    let timer = null;
    const cancel = () => window.clearTimeout(timer);
    const arm = () => {
      cancel();
      timer = window.setTimeout(() => {
        const week = weeksRef.current[emblaApi.selectedScrollSnap()]?.week;
        if (week != null) setWideWeek(week);
      }, WIDE_DELAY_MS);
    };
    emblaApi.on("pointerDown", cancel).on("scroll", cancel).on("pointerUp", arm).on("settle", arm);
    arm();
    return () => {
      cancel();
      emblaApi.off("pointerDown", cancel).off("scroll", cancel).off("pointerUp", arm).off("settle", arm);
    };
  }, [emblaApi, canWide]);

  let narrowMax = 0;
  measuresRef.current.forEach((entry) => { if (entry.narrow > narrowMax) narrowMax = entry.narrow; });
  // Follow the *selected* card, not the open one: while paging through the
  // weeks the open card may be several cards back, and the cards in view
  // must not be cut short by its (shorter) height.
  const selectedIsOpen = canWide && selectedWeek === wideWeek;
  const openHeight = selectedIsOpen ? measuresRef.current.get(wideWeek)?.wide : undefined;
  const fitHeight = canWide ? openHeight || narrowMax || 0 : 0;

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);
  const activeWeek = weeks.find((w) => w.week === selectedWeek) || weeks[0];

  if (!weeks.length) return null;
  const unit = weeks[0].lesson ? "lesson" : "week";

  return (
    <section id="weekly-carousel" className="relative pb-6" data-testid="weekly-carousel-section">
      <div ref={columnRef} className="mx-auto max-w-7xl px-6">
        <div className="slim-scrollbar mt-5 flex gap-2 overflow-x-auto overflow-y-visible pb-3 pt-8" data-testid="week-jump-strip" aria-label={"Jump to " + unit}>
          {weeks.map((weekData) => (
            // Real links, not buttons: each week has its own indexable URL
            // (/year2/week/3), and this strip is how crawlers (and people)
            // discover every week from the year page.
            <Link
              key={weekData.week}
              to={weekPath(yearSlug, weekData.week)}
              replace={weekData.week === selectedWeek}
              onClick={() => onSelectWeek(weekData.week)}
              aria-label={`Week ${weekData.week} spelling list`}
              className={`hit-slop group relative min-w-11 rounded-full border px-3 py-2 font-mono text-xs transition-colors duration-300 ${weekData.week === selectedWeek ? "border-cyan-300 bg-cyan-300 text-slate-950" : "border-foreground/10 bg-foreground/5 text-muted-foreground hover:border-cyan-300/50 hover:text-primary"}`}
              data-testid={`week-jump-${weekData.week}`}
            >
              <span aria-hidden="true">{String(weekData.week).padStart(2, "0")}</span>
              <span className="sr-only">Week {weekData.week} spelling list</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-foreground/10 bg-popover px-2 py-1 text-sm font-normal normal-case tracking-normal text-muted-foreground opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100">
                {formatWeekCommencing(weekData)}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Full-bleed track: spans the whole page width, edge to edge. */}
      <div
        className={`week-viewport -mb-10 overflow-hidden pb-10 pt-6 select-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={fitHeight ? { height: fitHeight + 64 } : undefined}
        ref={setViewport}
        data-testid="week-carousel-viewport"
      >
        <div className="-ml-4 flex h-full">
          {weeks.map((weekData) => {
            const wide = canWide && weekData.week === wideWeek;
            const cardPx = wide ? wideCardPx : narrowCardPx;
            const cardProps = {
              weekData,
              active: weekData.week === selectedWeek,
              current: weekData.week === currentWeek,
              wide,
              // Content is laid out at the size the card is heading for, so
              // the frame reveals it instead of squeezing it mid-animation.
              innerWidth: canWide ? cardPx - CARD_PADDING_PX * 2 : undefined,
              isDragging,
              onSelectWeek,
              onAttempt,
              onRevert,
              onMeasure: handleMeasure,
              capabilities,
              yearSlug,
            };
            return (
              <div
                className={`min-w-0 flex-[0_0_min(calc(100%_-_3rem),37rem)] pl-4 ${viewportWidth ? "week-slot" : ""}`}
                style={viewportWidth ? { flexBasis: cardPx + SLIDE_GUTTER_PX } : undefined}
                key={weekData.key || weekData.week}
              >
                {weekData.kind === "letters" ? <LetterWeekCard {...cardProps} /> : <WeekCard {...cardProps} />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6">
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" size="icon" onClick={scrollPrev} className="rounded-full border-foreground/15 bg-foreground/5 text-foreground hover:bg-cyan-300 hover:text-slate-950" data-testid="carousel-prev-button" aria-label={"Previous " + unit}>
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button variant="outline" size="icon" onClick={scrollNext} className="rounded-full border-foreground/15 bg-foreground/5 text-foreground hover:bg-cyan-300 hover:text-slate-950" data-testid="carousel-next-button" aria-label={"Next " + unit}>
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </section>
  );
};
