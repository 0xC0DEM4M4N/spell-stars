// A series browsed like a year: a carousel with a card per lesson, and
// "Everything so far", which pools the words up to the current lesson.
import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import { WeekCarousel } from "@/components/WeekCarousel";
import { ScopeActionCards, WordListPreview } from "@/components/ScopeViews";
import { PracticeQuiz } from "@/components/PracticeQuiz";
import { Button } from "@/components/ui/button";
import { useLearners } from "@/context/LearnerContext";
import { gridSettingsFor, listToEntries } from "@/lib/customLists";
import { listIdForKey, recordLessonAttempt, revertLessonAttempts, reviewPool, reviewProgress } from "@/lib/seriesPractice";
import { SESSION_COUNT_OPTIONS } from "@/lib/scope";
import { selectSessionWords, todayISO } from "@/lib/srs";
import { useYearsConfig } from "@/lib/yearData";
import { getYearAccent } from "@/lib/yearTheme";

const DEFAULT_ACCENT = "#22d3ee";
const DEFAULT_COUNT = 15;

// A lesson borrows its word-search and listening settings from its year group.
function lessonSettings(list, yearsConfig) {
  const year = yearsConfig ? yearsConfig.years.find((y) => y.slug === list.yearHint) : null;
  const capabilities = (year && year.capabilities) || {};
  const grid = gridSettingsFor(list, capabilities);
  return { year, grid, capabilities: { ...capabilities, wordSearchGrid: grid } };
}

export function SeriesLessons({ series, lessons, position, onSelect }) {
  const { yearsConfig } = useYearsConfig();
  const { activeLearnerId } = useLearners();

  const cards = useMemo(
    () =>
      lessons.map((list, i) => {
        const entries = listToEntries(list);
        const { year, grid, capabilities } = lessonSettings(list, yearsConfig);
        return {
          key: list.id,
          week: i + 1,
          kind: "words",
          words: entries,
          lesson: {
            listId: list.id,
            name: list.name,
            seriesName: series.name,
            yearHint: list.yearHint,
            yearLabel: year ? year.label : "",
            capabilities,
            searchWords: entries.filter((e) => !grid.tooLong.includes(e.word)),
            sheet: { title: list.name, topic: "", meta: entries.length + (entries.length === 1 ? " word" : " words"), words: entries },
            onAttempt: (key, correct) => recordLessonAttempt(list.id, key, correct, activeLearnerId),
            onRevert: (prev) => revertLessonAttempts(list.id, prev, activeLearnerId),
          },
        };
      }),
    [lessons, series.name, yearsConfig, activeLearnerId],
  );

  return <WeekCarousel weeks={cards} currentWeek={position} selectedWeek={position} onSelectWeek={onSelect} />;
}

const shuffle = (list) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export function SeriesReview({ series, lessons, position }) {
  const { yearsConfig } = useYearsConfig();
  const { activeLearnerId } = useLearners();
  const current = lessons[position - 1];
  const { year, capabilities } = lessonSettings(current, yearsConfig);
  const accent = current.yearHint ? getYearAccent(current.yearHint) : DEFAULT_ACCENT;

  const pool = useMemo(() => reviewPool(lessons, position), [lessons, position]);
  const [count, setCount] = useState(DEFAULT_COUNT);
  // Words due for review come first, as on a year page.
  const pick = (n) =>
    selectSessionWords(pool, {
      progress: reviewProgress(pool, activeLearnerId),
      sessionCaps: capabilities.sessionCaps,
      requestedCount: n,
      todayISOStr: todayISO(),
    });
  const [words, setWords] = useState(() => pick(DEFAULT_COUNT));
  const [quizOpen, setQuizOpen] = useState(false);

  // The grid has to fit the longest word picked, whichever lesson it's from.
  const grid = gridSettingsFor({ words }, capabilities);
  const onAttempt = (key, correct) => recordLessonAttempt(listIdForKey(key), key, correct, activeLearnerId);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-5 pb-6 sm:px-8" data-testid="series-review">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-xs text-muted-foreground">
          {words.length} of {pool.length} words from lessons 1 to {position}
        </p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="How many words">
          <span className="font-mono text-sm text-muted-foreground" aria-hidden="true">Words</span>
          {SESSION_COUNT_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={count === option}
              onClick={() => {
                setCount(option);
                setWords(pick(option));
              }}
              className={`hit-slop h-8 w-11 rounded-md border font-mono text-sm transition-colors duration-200 ${
                count === option ? "border-emerald-300 bg-emerald-300/15 text-success" : "border-foreground/15 bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
              }`}
              data-testid={`series-count-${option}`}
            >
              {option}
            </button>
          ))}
          <Button type="button" variant="outline" onClick={() => setWords(shuffle(pool).slice(0, count))} className="h-8 rounded-full border-foreground/15 bg-foreground/5 px-3 text-xs text-muted-foreground hover:bg-foreground/10 hover:text-foreground">
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" /> Regenerate
          </Button>
        </div>
      </div>

      <WordListPreview words={words} testIdPrefix="series-review-words" accent={accent} />
      <ScopeActionCards
        words={words}
        searchWords={words.filter((w) => !grid.tooLong.includes(w.word))}
        capabilities={{ ...capabilities, wordSearchGrid: grid }}
        title={series.name}
        yearLabel={year ? year.label : ""}
        yearSlug={current.yearHint}
        accent={accent}
        onStartPractice={() => setQuizOpen(true)}
        onAttempt={onAttempt}
      />
      <PracticeQuiz words={words} onAttempt={onAttempt} ttsRate={capabilities.ttsRate} open={quizOpen} onOpenChange={setQuizOpen} />
    </div>
  );
}
