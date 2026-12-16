import { useMemo } from 'react';
import { Check, Star } from 'lucide-react';
import programme from '@/data/programme.json';
import { buildCrossword } from '@/lib/crossword';
import { buildDirections, buildGrid, listedWords } from '@/lib/wordSearchGrid';

// The hero's picture: a crossword and a word search overlapping, with the
// star in front of both. Both grids are built from a real week of the
// programme by the same two functions the games and the print sheets use,
// so this is the product rather than a drawing of it.
//
// Decorative: the whole stack is aria-hidden. Everything it shows is said
// in words elsewhere in the hero, and a visitor reaches the real puzzles
// through "Choose your year".

const WS_SIZE = 8;
const XW_SEED = 2026;

const firstWeek = () => {
  const weeks = programme.weeks || [];
  const current = weeks.find((w) => w.week === programme.currentWeek);
  return current || weeks[0] || { words: [] };
};

// A child's slip: the first vowel after the opening letter is dropped, the
// way a word gets written as it sounds. Used for the crossed-out line on the
// spelling list, which is handwriting, not a claim about the word.
const slip = (word) => {
  for (let i = 1; i < word.length - 1; i += 1) {
    if ('aeiou'.includes(word[i])) return word.slice(0, i) + word.slice(i + 1);
  }
  return word.slice(0, -1);
};

// Short words only: a long one in an 8x8 grid leaves no room for the rest.
const shortest = (words, count, maxLength) =>
  words
    .map((w) => (typeof w === 'string' ? w : w.text))
    .filter((w) => w && w.length <= maxLength)
    .sort((a, b) => a.length - b.length)
    .slice(0, count);

export const HeroPuzzles = () => {
  const { search, puzzle, list } = useMemo(() => {
    const week = firstWeek();
    const words = week.words || [];

    const searchWords = shortest(words, 4, 6);
    const built = buildGrid(searchWords, WS_SIZE, buildDirections(['horizontal', 'vertical', 'diagonal']), 'lowercase');
    const placed = built ? listedWords(built.placed) : [];
    // One word is shown as found, the way the grid looks mid-game. Each cell
    // carries the indexes of the words running through it (`wis`), which is
    // how WordSearch.jsx marks found words too.
    const highlight = new Set();
    if (built && placed.length) {
      const wi = placed[0].wi;
      built.grid.forEach((row, r) =>
        row.forEach((cell, c) => {
          if (cell.wis.includes(wi)) highlight.add(`${r},${c}`);
        })
      );
    }

    const entries = words.slice(0, 6).map((w) => ({ word: w.text, sentence: w.sentence, meaning: w.meaning }));
    // The written list: four of the week's words, one of them corrected.
    const listWords = words.slice(0, 4).map((w) => (typeof w === 'string' ? w : w.text));
    return {
      search: built ? { grid: built.grid, highlight } : null,
      puzzle: buildCrossword(entries, { maxWords: 5, tries: 120, seed: XW_SEED }),
      list: listWords.map((word, i) => ({ word, corrected: i === 2 })),
    };
  }, []);

  if (!search && !puzzle) return null;

  return (
    <div className="hero-puzzles relative mx-auto w-full max-w-[21rem] pl-14 sm:h-[25rem] sm:w-[28rem] sm:max-w-[28rem] sm:pl-0" aria-hidden="true">
      {puzzle && (
        <div className="hero-puzzle-card hero-puzzle-card--paper absolute left-1 top-0 hidden -rotate-6 rounded-2xl p-3.5 sm:block">
          <div className="mb-2 text-[11px] font-semibold text-slate-500">Crossword</div>
          <div
            className="grid gap-px"
            style={{ gridTemplateColumns: `repeat(${puzzle.width}, 1.625rem)` }}
          >
            {puzzle.grid.map((row, r) =>
              row.map((letter, c) => {
                if (!letter) return <div key={`${r}-${c}`} className="h-[1.625rem] w-[1.625rem]" />;
                const number = puzzle.numbers[r][c];
                // A few letters filled in, as a child would leave it.
                const shown = (r + c) % 5 === 0 ? letter : '';
                return (
                  <div
                    key={`${r}-${c}`}
                    className="relative flex h-[1.625rem] w-[1.625rem] items-center justify-center border border-slate-400 bg-slate-50 text-sm font-semibold uppercase text-slate-900"
                  >
                    {number && (
                      <span className="absolute left-[3px] top-px text-[9px] font-medium leading-none text-slate-500">
                        {number}
                      </span>
                    )}
                    {shown}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {search && (
        <div className="hero-puzzle-card hero-puzzle-card--ink absolute right-0 top-[4rem] hidden rotate-[4deg] rounded-2xl p-3.5 sm:block">
          <div className="mb-2 text-[11px] font-semibold text-slate-400">Word search</div>
          <div className="grid overflow-hidden rounded-lg" style={{ gridTemplateColumns: `repeat(${WS_SIZE}, 1.875rem)` }}>
            {search.grid.map((row, r) =>
              row.map((cell, c) => {
                const found = search.highlight.has(`${r},${c}`);
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`flex h-[1.875rem] w-[1.875rem] items-center justify-center border border-slate-800 text-[0.9375rem] font-medium uppercase tabular-nums ${
                      found ? 'bg-primary/20 text-slate-100' : 'text-slate-400'
                    }`}
                  >
                    {cell.letter}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <Star className="hero-puzzle-star absolute -left-1 bottom-4 h-[5.5rem] w-[5.5rem] fill-amber-400 text-amber-400 sm:-left-4 sm:bottom-2 sm:h-[8rem] sm:w-[8rem]" />

      {/* The written list: the week's words copied out on lined paper, with
          one of them crossed out and put right. */}
      <div className="hero-puzzle-card hero-puzzle-card--lined relative rotate-[2deg] rounded-2xl p-4 sm:absolute sm:bottom-0 sm:left-[5.5rem]">
        <div className="mb-1 text-[11px] font-semibold text-slate-500">My spellings</div>
        <ul className="hero-list">
          {list.map((item) => (
            <li key={item.word} className="hero-list-row">
              {item.corrected ? (
                <span className="hero-hand">
                  <s className="hero-slip">{slip(item.word)}</s>{' '}
                  <span className="hero-fix">{item.word}</span>
                </span>
              ) : (
                <span className="hero-hand">{item.word}</span>
              )}
              <Check className="hero-tick" strokeWidth={3} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default HeroPuzzles;
