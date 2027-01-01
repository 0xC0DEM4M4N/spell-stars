// The word games, word search and crossword fall into three kinds, each with its
// own colour, icon and name wherever they appear (the Games menu, the Print
// dialog, the buttons on a week card and the cards on term and lesson pages).
// Colour is never the only cue: every group is also named in words, and every
// button carries its kind's icon. The colours are borders and accents only, so
// text stays the normal colour and the contrast is the same in light and dark.
//
//   Spot it    find the right spelling among others (recognising)
//   Build it   make the word yourself from pieces (writing it)
//   Puzzle it  puzzles and memory games
import { Blocks, Puzzle, Search } from "lucide-react";

export const CATEGORIES = {
  spot: {
    id: "spot",
    label: "Spot it",
    blurb: "Find the right spelling",
    icon: Search,
    games: ["spot", "gap", "odd"],
    chip: "border-violet-600/80 bg-violet-400/10 hover:border-violet-500 hover:bg-violet-400/20",
    card: "border-violet-600 bg-violet-400/5 hover:bg-violet-400/10",
    panel: "border-violet-600",
    option: "border-violet-500 bg-violet-400/10",
    tick: "border-violet-400 bg-violet-400 text-slate-950",
    text: "text-violet-600",
    dot: "bg-violet-500",
  },
  build: {
    id: "build",
    label: "Build it",
    blurb: "Make the word yourself",
    icon: Blocks,
    games: ["builder", "missing", "scramble"],
    chip: "border-emerald-600/80 bg-emerald-400/10 hover:border-emerald-500 hover:bg-emerald-400/20",
    card: "border-emerald-600 bg-emerald-400/5 hover:bg-emerald-400/10",
    panel: "border-emerald-600",
    option: "border-emerald-500 bg-emerald-400/10",
    tick: "border-emerald-400 bg-emerald-400 text-slate-950",
    text: "text-emerald-600",
    dot: "bg-emerald-500",
  },
  puzzle: {
    id: "puzzle",
    label: "Puzzle it",
    blurb: "Puzzles and memory",
    icon: Puzzle,
    games: ["memory", "match", "hangman", "wordsearch", "crossword"],
    chip: "border-amber-600/80 bg-amber-400/10 hover:border-amber-500 hover:bg-amber-400/20",
    card: "border-amber-600 bg-amber-400/5 hover:bg-amber-400/10",
    panel: "border-amber-600",
    option: "border-amber-500 bg-amber-400/10",
    tick: "border-amber-400 bg-amber-400 text-slate-950",
    text: "text-amber-600",
    dot: "bg-amber-500",
  },
};

export const CATEGORY_LIST = [CATEGORIES.spot, CATEGORIES.build, CATEGORIES.puzzle];

/** The category of a game id ("spot", "hangman"...), "wordsearch", "crossword", or a print option ("game-spot"). */
export function categoryOf(id) {
  const key = String(id).replace(/^game-/, "");
  return CATEGORY_LIST.find((c) => c.games.includes(key)) || null;
}

// Buttons and cards share one shape; a category (or nothing) supplies the colour.
export const CHIP_BASE =
  "flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground";
export const CHIP_PLAIN = "border-foreground/15 bg-foreground/5 hover:border-cyan-300/50 hover:bg-cyan-300/10 hover:text-primary";
export const chipClass = (category) => `${CHIP_BASE} ${category ? category.chip : CHIP_PLAIN}`;
export const cardClass = (category) => `border-2 border-solid transition duration-200 ${category.card}`;

/** Three small dots, one per category, for a button that covers all of them. */
export const CATEGORY_DOTS = CATEGORY_LIST.map((c) => c.dot);
