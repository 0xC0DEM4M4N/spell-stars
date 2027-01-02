import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { GAMES, WordGames } from '@/components/WordGames';
import { WordSearch } from '@/components/WordSearch';
import { Crossword } from '@/components/Crossword';
import { useLearners } from '@/context/LearnerContext';
import { useTheme } from '@/context/ThemeContext';
import { getKnownWords, getMorphology, getYearPool, makeGameContext } from '@/lib/gameData';
import { recordLessonAttempt } from '@/lib/seriesPractice';
import { migrateProgress } from '@/lib/srs';
import { ANY_GAME, firstChoice, mixWords, pickGame, saveChoice, searchSetup, yearsLabel } from '@/lib/surprise';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import { useYearsConfig } from '@/lib/yearData';
import '@/styles/level.css';
import '@/styles/play.css';

const CHOICES = [
  ...GAMES.map(({ id, label, blurb, need }) => ({ id, label, blurb, need })),
  { id: 'wordsearch', label: 'Word search', blurb: 'Find the words hidden in a grid of letters.' },
  { id: 'crossword', label: 'Crossword', blurb: 'Solve the clues and fill in the words.' },
];
const ANY = { id: ANY_GAME, label: 'Any game', blurb: 'We choose the game as well as the words.' };
const IDS = CHOICES.map((c) => c.id);
const PLENTY = 60; // enough words for any game, and a good mix of years
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** What a game needs to begin, or null if these words aren't enough for it. */
function prepare(id, { pools, years, extra }) {
  if (id === 'wordsearch') {
    const { fits, count, ...grid } = searchSetup(years);
    const words = mixWords(pools, count, { fits });
    return words.length >= 3 ? { id, words, grid } : null;
  }
  if (id === 'crossword') {
    const words = mixWords(pools, 12, { fits: (e) => e.definition || e.exampleSentence });
    return words.length >= 4 ? { id, words } : null;
  }
  const game = GAMES.find((g) => g.id === id);
  for (const size of [PLENTY, Infinity]) {
    const context = makeGameContext(mixWords(pools, size), extra);
    const items = game.make(context);
    if ((game.count ? game.count(items) : items.length) >= game.min) return { id, words: context.words, game, items };
  }
  return null;
}

function Chooser({ years, formRef, onPlay, busy, problem, hop, played }) {
  const [params] = useSearchParams();
  const [choice, setChoice] = useState(() => firstChoice({ params, storage: window.localStorage, slugs: years.map((y) => y.slug), games: IDS }));
  const [empty, setEmpty] = useState(false);
  const all = choice.years.length === years.length;
  const set = (patch) => {
    setEmpty(false);
    setChoice((now) => ({ ...now, ...patch }));
  };
  const toggle = (slug) => set({ years: years.map((y) => y.slug).filter((s) => (s === slug ? !choice.years.includes(s) : choice.years.includes(s))) });
  const picked = [ANY, ...CHOICES].find((c) => c.id === choice.game);

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        if (!choice.years.length) return setEmpty(true);
        saveChoice(window.localStorage, choice);
        return onPlay(choice);
      }}
    >
      <fieldset className="min-w-0">
        <legend className="text-xl font-bold text-foreground">
          Which years? <span className="inline-block text-base font-normal text-foreground/80">Choose as many as you like</span>
        </legend>
        <div className="flex flex-wrap items-center gap-x-5">
        <div className="level-years">
          {years.map((y) => (
            <label key={y.slug} className="level-year">
              <input type="checkbox" checked={choice.years.includes(y.slug)} onChange={() => toggle(y.slug)} aria-label={y.label} data-testid={`play-${y.slug}`} />
              <span aria-hidden="true">{y.label.replace('Year ', '').replace('Reception', 'R')}</span>
              <svg aria-hidden="true" viewBox="0 0 100 100">
                <path pathLength="1" d="M30 10C-4 26 -2 88 46 95C98 98 110 26 70 8C54 0 34 4 20 18" />
              </svg>
            </label>
          ))}
        </div>
        <button type="button" className="level-quiet" onClick={() => set({ years: all ? [] : years.map((y) => y.slug) })} data-testid="play-all-years">
          {all ? 'Clear the years' : 'Choose every year'}
        </button>
        </div>
      </fieldset>

      <fieldset className="mt-5 min-w-0">
        <legend className="text-xl font-bold text-foreground">Which game?</legend>
        <div className="play-games">
          {[ANY, ...CHOICES].map((c) => (
            <label key={c.id} className="play-game" data-hop={hop === c.id || undefined}>
              <input type="radio" name="play-game" value={c.id} checked={choice.game === c.id} onChange={() => set({ game: c.id })} data-testid={`play-game-${c.id}`} />
              <span>{c.label}</span>
            </label>
          ))}
        </div>
        <p className="mt-3 min-h-[1.75rem] max-w-[34rem] text-base text-foreground/85" aria-live="polite" data-testid="play-blurb">
          {picked.blurb}
        </p>
      </fieldset>

      <button type="submit" className="level-main play-go" aria-disabled={busy} data-testid="play-go">
        {busy ? 'Choosing' : played ? 'Surprise me again' : 'Surprise me'}
      </button>
      <div role="alert">
        {(empty || problem) && (
          <p className="mt-3 max-w-[34rem] text-base font-semibold text-destructive" data-testid="play-problem">
            {empty ? 'Choose at least one year first.' : problem}
          </p>
        )}
      </div>
    </form>
  );
}

export default function PlayPage() {
  const { status, yearsConfig } = useYearsConfig();
  const { activeLearnerId } = useLearners();
  const { reducedMotion } = useTheme();
  const [round, setRound] = useState(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [hop, setHop] = useState(null);
  const [played, setPlayed] = useState(null); // the last game, so it isn't picked twice running
  const form = useRef(null);
  const asked = useRef(null);
  const turn = useRef(0);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);

  usePageMeta({
    title: 'Play a random spelling game',
    description: 'Choose one year or several, pick a game or let us choose, and play with a random mix of spelling words from Reception to Year 6.',
    canonical: `${SITE_ORIGIN}/play`,
  });

  const play = async (choice) => {
    if (busy) return;
    asked.current = choice;
    setBusy(true);
    setProblem('');
    const years = yearsConfig.years.filter((y) => choice.years.includes(y.slug));
    const [known, morphology, ...pools] = await Promise.all([getKnownWords(), getMorphology(), ...years.map((y) => getYearPool(y.slug))]);
    if (!live.current) return;
    const from = { pools, years, extra: { known, morphology, pool: pools.flat() } };
    const any = choice.game === ANY_GAME;
    let left = any ? IDS : [choice.game];
    let next = null;
    while (!next && left.length) {
      const id = pickGame(left, played);
      next = prepare(id, from);
      left = left.filter((other) => other !== id); // eslint-disable-line no-loop-func
    }
    if (next && any && !reducedMotion) {
      // The choice hops round the list and slows down on the one it lands on.
      const at = IDS.indexOf(next.id);
      for (let step = 6; step >= 0; step--) {
        setHop(IDS[(at - step + IDS.length * 2) % IDS.length]);
        await wait(step ? 60 + (6 - step) * 14 : 320); // eslint-disable-line no-await-in-loop
        if (!live.current) return;
      }
    }
    setHop(null);
    setBusy(false);
    if (!next) {
      const failed = pools.some((p) => !p.length);
      const game = CHOICES.find((c) => c.id === choice.game);
      setProblem(
        failed
          ? "The words didn't load. Check your connection, then try again."
          : `There aren't enough words for ${game?.label || 'a game'} in ${yearsLabel(years, yearsConfig.years)}. Add another year, or choose a different game.`,
      );
      setRound(null);
      return;
    }
    turn.current += 1;
    setPlayed(next.id);
    setRound({ ...next, turn: turn.current, title: `Words from ${yearsLabel(years, yearsConfig.years).replace('Every', 'every')}`, ttsRate: years[0].capabilities.ttsRate });
  };

  const close = () => {
    setRound(null);
    // The game had no button of its own to go back to.
    setTimeout(() => form.current?.querySelector('[data-testid=play-go]')?.focus(), 0);
  };

  // A word missed here comes back in that year's own practice.
  const missed = async (key, correct) => {
    const slug = key.split(':')[0];
    const year = yearsConfig.years.find((y) => y.slug === slug);
    if (!year) return;
    migrateProgress(slug, await getYearPool(slug), activeLearnerId);
    recordLessonAttempt(slug, key, correct, activeLearnerId);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="level flex-1 outline-none">
        <div className="level-inner level-intro play">
          <div>
            <h1 className="on-rule-display font-display font-semibold text-foreground">Play something</h1>
            <p className="level-lede mt-5 text-foreground/85">Choose your years and a game, then see what you get. Every go is a new mix of words.</p>
            <p className="level-lede mt-3 text-foreground/85">Words you miss in the word games come back when you practise.</p>
          </div>
          {status === 'ready' && <Chooser years={yearsConfig.years} formRef={form} onPlay={play} busy={busy} problem={problem} hop={hop} played={Boolean(played)} />}
          {status === 'error' && (
            <p role="alert" className="text-base font-semibold text-destructive">
              The years didn&apos;t load. Check your connection and refresh the page.
            </p>
          )}
        </div>
        {round?.game && (
          <WordGames
            words={round.words}
            title={round.title}
            round={round}
            onClose={close}
            onAnother={(game) => play({ ...asked.current, game: game || ANY_GAME })}
            onAttempt={missed}
            ttsRate={round.ttsRate}
          />
        )}
        {round?.id === 'wordsearch' && (
          <WordSearch
            key={round.turn}
            startOpen
            onClose={close}
            words={round.words}
            title={round.title}
            gridSize={round.grid.size}
            gridDirections={round.grid.directions}
            gridLetterCase={round.grid.letterCase}
          />
        )}
        {round?.id === 'crossword' && <Crossword key={round.turn} startOpen onClose={close} words={round.words} title={round.title} />}
      </main>
      <SiteFooter />
    </div>
  );
}
