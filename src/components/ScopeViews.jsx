// The pooled-words view: the word grid and the four things to do with it.
// Used by a year's "This term" / "Everything so far" and by a series'
// "Everything so far".
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { AudioLines, Gamepad2, Grid2x2, Puzzle, Sparkles } from "lucide-react";
import { WordGames } from "@/components/WordGames";
import { Dictation } from "@/components/Dictation";
import { WordSearch } from "@/components/WordSearch";
import { Crossword } from "@/components/Crossword";
import { MAX_CROSSWORD_WORDS } from "@/lib/crossword";
import { rgba } from "@/lib/yearTheme";
import { SPRING } from "@/lib/motion";

// Random uppercase string of a given length, used by ScrambleChip to
// cycle through nonsense letters while new words are being chosen.
function randomLetters(length) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  let out = "";
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

// A single tile that continuously re-rolls its letters — the "funky
// randomising" graphic shown mid-regenerate, standing in for the word
// grid while the new words are picked.
function ScrambleChip({ length }) {
  const [text, setText] = useState(() => randomLetters(length));
  useEffect(() => {
    const id = window.setInterval(() => setText(randomLetters(length)), 70);
    return () => window.clearInterval(id);
  }, [length]);
  return (
    <div
      className="truncate rounded-xl border border-foreground/15 bg-foreground/[0.06] px-3 py-2.5 text-center font-display text-sm font-semibold tracking-wide text-foreground/50 shadow-sm"
      aria-hidden="true"
    >
      {text}
    </div>
  );
}

// Grid of ScrambleChips shown for the "scramble" beat of a regenerate,
// same cell count as the word grid it's standing in for.
function ScramblePlaceholder({ count, testIdPrefix }) {
  const lengths = useMemo(
    () => Array.from({ length: Math.max(count, 1) }, () => 4 + Math.floor(Math.random() * 5)),
    [count],
  );
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" data-testid={`${testIdPrefix}-scramble`}>
      {lengths.map((len, i) => (
        <ScrambleChip key={i} length={len} />
      ))}
    </div>
  );
}

// Plain grid of word chips — gives "by term"/"by all" a visible word
// bank instead of just a "start practice" button floating in empty
// space. `phase` drives the regenerate choreography: "out" fades the
// current words away, "scramble" swaps in a letter-randomising
// placeholder graphic, and "in" fades the new words back in one at a
// time at staggered points across the grid.
export function WordListPreview({ words, testIdPrefix, accent, phase = "idle" }) {
  const delays = useMemo(() => words.map(() => Math.random() * 0.5), [words]);

  if (phase === "scramble") {
    return <ScramblePlaceholder count={words.length} testIdPrefix={testIdPrefix} />;
  }

  return (
    <motion.div
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      data-testid={testIdPrefix}
      animate={{ opacity: phase === "out" ? 0 : 1 }}
      transition={{ duration: phase === "out" ? 0.26 : 0.2 }}
    >
      {words.map((entry, i) => (
        <motion.div
          key={entry.id}
          className="truncate rounded-xl border px-3 py-2.5 text-center font-display text-sm font-semibold text-foreground shadow-sm"
          style={{ backgroundColor: rgba(accent, 0.34), borderColor: rgba(accent, 0.55) }}
          title={entry.word}
          initial={phase === "in" ? { opacity: 0, y: 10, scale: 0.9 } : false}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={phase === "in" ? { ...SPRING.settle, delay: delays[i] ?? 0 } : { duration: 0 }}
        >
          {entry.word}
        </motion.div>
      ))}
    </motion.div>
  );
}

// Card-style choice between the two things you can do with a resolved
// word list: search for them in a grid, or get tested on spelling them.
export // `title` names the printouts and dialogs (the year by default), and
// `searchWords` can leave out words too long for the word search grid.
function ScopeActionCards({ words, capabilities, yearLabel, yearSlug, accent, onStartPractice, onAttempt, currentWeek, title = yearLabel, searchWords = words }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5" data-testid="scope-action-cards">
      <WordSearch
        words={searchWords}
        gridSize={capabilities.wordSearchGrid?.size}
        gridDirections={capabilities.wordSearchGrid?.directions}
        gridLetterCase={capabilities.wordSearchGrid?.letterCase}
        title={title}
        focus={words[0]?.focus || ""}
        trigger={
          <button
            type="button"
            className="press-soft w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
            style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
            data-testid="scope-card-word-search"
          >
            <Grid2x2 className="h-6 w-6" style={{ color: accent }} />
            <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Word search</div>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
              Find all {searchWords.length} words hidden in a grid.
            </p>
          </button>
        }
      />
      <Crossword
        words={words}
        title={title}
        focus={words[0]?.focus || ""}
        trigger={
          <button
            type="button"
            className="press-soft w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
            style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
            data-testid="scope-card-crossword"
          >
            <Puzzle className="h-6 w-6" style={{ color: accent }} />
            <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Crossword</div>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
              Solve clues to fill in {Math.min(words.length, MAX_CROSSWORD_WORDS)} of the words.
            </p>
          </button>
        }
      />
      <Dictation
        words={words}
        title={title}
        focus={words[0]?.focus || ""}
        yearSlug={yearSlug}
        yearLabel={yearLabel}
        coveredWeek={currentWeek}
        trigger={
          <button
            type="button"
            className="press-soft w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
            style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
            data-testid="scope-card-dictation"
          >
            <AudioLines className="h-6 w-6" style={{ color: accent }} />
            <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Dictation</div>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
              Hear sentences read aloud, write them, then check.
            </p>
          </button>
        }
      />
<WordGames
        words={words}
        title={title}
        yearSlug={yearSlug}
        coveredWeek={currentWeek}
        onAttempt={onAttempt}
        ttsRate={capabilities.ttsRate}
        trigger={
          <button
            type="button"
            className="press-soft w-full rounded-3xl border p-6 text-left transition duration-200 hover:brightness-125"
            style={{ borderColor: rgba(accent, 0.3), backgroundColor: rgba(accent, 0.07) }}
            data-testid="scope-card-games"
          >
            <Gamepad2 className="h-6 w-6" style={{ color: accent }} />
            <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Word games</div>
            <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
              Spot the mistake, hangman, memory match and more.
            </p>
          </button>
        }
      />
      <button
        type="button"
        onClick={onStartPractice}
        className="press-soft rounded-3xl border border-emerald-300/25 bg-emerald-400/5 p-6 text-left transition-colors duration-200 hover:border-emerald-300/50 hover:bg-emerald-400/10"
        data-testid="scope-card-spelling-test"
      >
        <Sparkles className="h-6 w-6 text-success" />
        <div className="mt-3 type-card font-display text-lg font-bold text-foreground">Spelling test</div>
        <p className="mt-1.5 text-sm leading-snug text-muted-foreground">
          Type all {words.length} words — listen aloud, or guess from the meaning.
        </p>
      </button>
    </div>
  );
}
