// Word games: one dialog with a menu of seven games, played on a week's words
// (or a term's, or a lesson of your own). Each game's questions come from
// lib/wordGames.js; the games themselves are in components/games/.
//
// A word missed in a game is recorded as a miss in the learner's practice, so it
// comes back in practice sessions. Getting one right in a game does not count as
// practised: the games help with spelling, but a quiz is what proves it.
// A finished round counts towards the games badges.
import { BadgeAward } from "@/components/BadgeAward";
import { HandText } from "@/components/HandText";
import { useEffect, useMemo, useState } from "react";
import { CATEGORY_DOTS, CATEGORY_LIST, cardClass, categoryOf, chipClass } from "@/lib/activityStyle";
import { ArrowLeft, Blocks, Gamepad2, Grid2x2, Layers, Printer, Puzzle, Search, Shuffle, Sparkles, Star, TextCursorInput } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ConfettiBurst } from "@/components/ConfettiBurst";
import { useLearners } from "@/context/LearnerContext";
import { checkStatus, recordCompletion } from "@/lib/badges";
import { EMPTY_GAME_DATA, loadGameData, makeGameContext } from "@/lib/gameData";
import { buildGameSheet } from "@/lib/gameSheets";
import { openPrintWindow } from "@/lib/printSheets";
import { progressKey } from "@/lib/wordKey";
import {
  MEMORY_PAIRS, buildBuilderQuestions, buildGapQuestions, buildHangmanRounds, buildMemoryDeck, buildMissingRounds, buildOddQuestions,
  buildScrambleRounds, buildSpotQuestions,
} from "@/lib/wordGames";
import { FillTheGap } from "@/components/games/FillTheGap";
import { Hangman } from "@/components/games/Hangman";
import { MissingLetters } from "@/components/games/MissingLetters";
import { MemoryMatch } from "@/components/games/MemoryMatch";
import { OddOneOut } from "@/components/games/OddOneOut";
import { Scramble } from "@/components/games/Scramble";
import { SpotTheMistake } from "@/components/games/SpotTheMistake";
import { WordBuilder } from "@/components/games/WordBuilder";

// What each game needs, and how to build a round of it. `make` returns what the
// game component takes, or an empty list when there is not enough to play.
export const GAMES = [
  {
    id: "spot", label: "Spot the mistake", icon: Search, min: 3,
    blurb: "Find the misspelt word in a sentence, then fix it.",
    need: "Needs words with example sentences.",
    make: (c) => buildSpotQuestions(c.words, c),
    View: SpotTheMistake, prop: "questions",
  },
  {
    id: "gap", label: "Fill the gap", icon: Puzzle, min: 3,
    blurb: "Pick the right spelling to finish the sentence.",
    need: "Needs words with example sentences.",
    make: (c) => buildGapQuestions(c.words, c),
    View: FillTheGap, prop: "questions",
  },
  {
    id: "builder", label: "Word builder", icon: Blocks, min: 3,
    blurb: "Join the pieces, like un + happy + ness.",
    need: "Needs words made from parts, such as happiness or unfair.",
    make: (c) => buildBuilderQuestions(c.words, c.pool, c.morphology),
    View: WordBuilder, prop: "questions",
  },
  {
    id: "scramble", label: "Scramble and snap", icon: Shuffle, min: 3,
    blurb: "Put the jumbled letters in order.",
    need: "Needs words of 4 to 12 letters.",
    make: (c) => buildScrambleRounds(c.words),
    View: Scramble, prop: "questions",
  },
  {
    id: "missing", label: "Missing letters", icon: TextCursorInput, min: 3,
    blurb: "Fill in the letters that have gone missing.",
    need: "Needs words of 4 to 12 letters.",
    make: (c) => buildMissingRounds(c.words),
    View: MissingLetters, prop: "questions",
  },
  {
    id: "memory", label: "Memory match", icon: Layers, min: 6,
    blurb: "Match each word with its meaning.",
    need: "Needs at least 3 words with a short meaning.",
    make: (c) => buildMemoryDeck(c.words, { pairs: Math.min(MEMORY_PAIRS, Math.floor(c.words.filter((w) => w.definition).length)) }),
    View: MemoryMatch, prop: "deck", count: (items) => items.length,
  },
  {
    id: "odd", label: "Odd one out", icon: Grid2x2, min: 3,
    blurb: "Three words share a spelling rule. Which one doesn't?",
    need: "Needs a few spelling rules covered so far in a year group.",
    make: (c) => buildOddQuestions(c.words, c.pool),
    View: OddOneOut, prop: "questions",
  },
  {
    id: "hangman", label: "Star hangman", icon: Star, min: 3,
    blurb: "Guess the word letter by letter. Wrong guesses dim a star.",
    need: "Needs words of 4 to 12 letters.",
    make: (c) => buildHangmanRounds(c.words),
    View: Hangman, prop: "questions",
  },
];

/**
 * @param words entries to play on
 * @param yearSlug the year group (for Odd one out and Word builder to draw on)
 * @param coveredWeek only draw extra words from up to this week
 * @param onAttempt (wordId, correct) records a miss in practice
 * @param round { game, items } opens straight into that round, with no button and
 *   no menu (the Surprise me page). onClose() when it's shut, and
 *   onAnother(gameId or undefined) for the same game again or a new surprise.
 */
export function WordGames({ words, title = "", focus = "", yearSlug = null, coveredWeek = null, onAttempt, ttsRate = "standard", trigger, round = null, onClose, onAnother }) {
  const [open, setOpen] = useState(false);
  const [extra, setExtra] = useState(EMPTY_GAME_DATA);
  const [playing, setPlaying] = useState(null); // { game, props }
  const [result, setResult] = useState(null);
  const { activeLearnerId } = useLearners();

  useEffect(() => {
    if (!round) return;
    setOpen(true);
    setResult(null);
    setPlaying(round);
  }, [round]);

  useEffect(() => {
    if (!open || round) return undefined;
    let live = true;
    loadGameData(yearSlug).then((data) => {
      if (live) setExtra(data);
    });
    return () => {
      live = false;
    };
  }, [open, yearSlug, round]);

  const context = useMemo(() => makeGameContext(words, extra, coveredWeek), [words, extra, coveredWeek]);

  // Which games have enough to play, worked out when the menu is showing.
  const ready = useMemo(() => {
    if (!open || round) return {};
    const out = {};
    for (const g of GAMES) {
      const made = g.make({ ...context, count: 99 });
      out[g.id] = (g.count ? g.count(made) : made.length) >= g.min;
    }
    return out;
  }, [open, context, round]);

  const handleOpenChange = (v) => {
    setOpen(v);
    if (!v) {
      setPlaying(null);
      setResult(null);
      onClose?.();
    }
  };

  const start = (game) => {
    const made = game.make(context);
    setResult(null);
    setPlaying({ game, items: made });
  };

  // Prints this game as a sheet, for the same words.
  const print = (game) => openPrintWindow(buildGameSheet(game.id, { ...context, title: title || "Word games", topic: focus }));

  const onMiss = (entry) => {
    const key = progressKey(entry);
    if (key && onAttempt) onAttempt(key, false);
  };

  const finish = ({ errors, total }) => {
    const { unlocked } = recordCompletion(window.localStorage, activeLearnerId, {
      activity: "games",
      errors,
      wordCount: total,
    });
    checkStatus(window.localStorage, activeLearnerId);
    setResult({ game: playing.game, errors, total, unlocked });
    setPlaying(null);
  };

  const heading = playing ? playing.game.label : result ? "Round complete" : "Word games";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!round && <DialogTrigger asChild>
        {trigger || (
          <button
            onClick={(e) => e.stopPropagation()}
            className={chipClass(null)}
            data-testid="games-button"
          >
            <Gamepad2 className="h-3.5 w-3.5 text-primary" aria-hidden="true" /> Games
            <span className="ml-0.5 flex gap-0.5" aria-hidden="true">
              {CATEGORY_DOTS.map((d) => (
                <span key={d} className={`h-1.5 w-1.5 rounded-full ${d}`} />
              ))}
            </span>
          </button>
        )}
      </DialogTrigger>}
      <DialogContent className="max-h-[calc(100dvh-1rem)] max-w-4xl overflow-y-auto border-cyan-300/20 bg-popover p-5 text-foreground sm:p-8" data-testid="games-dialog">
        <DialogHeader>
          <p className="font-mono text-xs text-primary">{title || "Your words"}</p>
          <DialogTitle className="font-display text-2xl font-extrabold text-foreground">{heading}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {playing || result
              ? "Words you miss come back in practice."
              : "Pick a game. They use the same words as practice, and none of them are timed. The printer icon makes a sheet to print."}
          </DialogDescription>
        </DialogHeader>

        {!round && !playing && !result && (
          <div className="mt-2 grid gap-4 md:grid-cols-3" data-testid="games-menu">
            {CATEGORY_LIST.map((cat) => {
              const CatIcon = cat.icon;
              const games = GAMES.filter((g) => categoryOf(g.id) === cat);
              if (games.length === 0) return null;
              return (
                <section key={cat.id} aria-labelledby={`games-cat-${cat.id}`} className={`rounded-2xl border-2 border-solid p-3 ${cat.panel}`} data-testid={`games-category-${cat.id}`}>
                  <h3 id={`games-cat-${cat.id}`} className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                    <CatIcon className={`h-5 w-5 ${cat.text}`} aria-hidden="true" />
                    {cat.label}
                  </h3>
                  <p className="mb-3 mt-0.5 text-xs text-muted-foreground">{cat.blurb}</p>
                  <ul className="space-y-3">
                    {games.map((g) => {
                      const Icon = g.icon;
                      const ok = ready[g.id];
                      return (
                        <li key={g.id} className="relative">
                          <button
                            type="button"
                            disabled={!ok}
                            onClick={() => start(g)}
                            className={`press-soft flex h-full w-full items-start gap-3 rounded-2xl p-3 pr-11 text-left ${cardClass(cat)} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50`}
                            data-testid={`game-card-${g.id}`}
                          >
                            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${cat.text}`} aria-hidden="true" />
                            <span>
                              <span className="block font-display text-base font-bold">{g.label}</span>
                              <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{ok ? g.blurb : open && extra && ready[g.id] === false ? g.need : g.blurb}</span>
                            </span>
                          </button>
                          {ok && (
                            <button
                              type="button"
                              onClick={() => print(g)}
                              aria-label={`Print ${g.label} as a sheet`}
                              title="Print as a sheet"
                              className="absolute right-2.5 top-2.5 rounded-full border border-foreground/20 bg-background/80 p-1.5 text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              data-testid={`game-print-${g.id}`}
                            >
                              <Printer className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        )}

        {playing && (
          <div className="mt-2" data-testid="game-play">
            <playing.game.View
              {...{ [playing.game.prop]: playing.items }}
              onMiss={onMiss}
              onFinish={finish}
              ttsRate={ttsRate}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => (round ? handleOpenChange(false) : setPlaying(null))}
              className="mt-6 rounded-full border-2 border-foreground/30 bg-foreground/5 px-5 font-semibold text-foreground hover:border-primary/60 hover:bg-primary/10"
              data-testid="game-quit"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {round ? "Stop playing" : "Back to the games"}
            </Button>
          </div>
        )}

        {result && (
          <div className="relative mt-2 rounded-2xl border border-emerald-300/30 bg-emerald-400/10 p-6 text-center" role="status" data-testid="game-result">
            {result.errors === 0 && <ConfettiBurst burstKey={result.game.id} />}
            <p className="text-4xl text-success">
              <HandText write bold>{result.errors === 0 ? "Perfect round!" : "Well played!"}</HandText>
            </p>
            <p className="mt-2 text-base">
              {result.game.id === "memory"
                ? `You found all ${result.total} pairs.`
                : `${result.total - result.errors} of ${result.total} right first time.`}
            </p>
            <BadgeAward badges={result.unlocked} className="mt-4" data-testid="game-badge-unlocked" />
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button onClick={() => (round ? onAnother(result.game.id) : start(result.game))} className="rounded-full px-6" data-testid="game-again">
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Play again
              </Button>
              <Button variant="outline" onClick={() => (round ? onAnother() : setResult(null))} className="rounded-full px-6" data-testid="game-all">
                {round ? "Another surprise" : "All the games"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
