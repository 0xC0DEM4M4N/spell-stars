import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { PencilArt } from '@/components/home/PencilArt';
import { useDrawingSettings, useNarrow, usePencilEngine } from '@/components/home/usePencil';

const STEPS = ['Name', 'Word search', 'Crossword', 'What you can do', 'Summary'];
const PUZZLES = { 1: 'search', 2: 'crossword' };

const EXPLAIN = {
  search: {
    title: 'Word searches',
    action: { label: 'Play a word search', to: '/play?game=wordsearch' },
    long: "Children learn in different ways, and often when they're having too much fun to notice. Hunting for a word means really looking at its letters, over and over.",
    short: "Too much fun to notice they're learning. Hunting for a word means really looking at its letters.",
  },
  crossword: {
    title: 'Crosswords',
    action: { label: 'Play a crossword', to: '/play?game=crossword' },
    long: 'Each clue brings a word back to mind. Children recognise it, remember it and write it again, and that repetition helps it stick without ever feeling forced.',
    short: 'Recognise a word, remember it, write it again. Repetition helps it stick, without being forced.',
  },
};

// Same order as the pictures in lib/pencil.js (PICS).
const FEATURES = [
  {
    title: 'Hear it, then spell it',
    long: 'Words and dictation sentences are read aloud in British English.',
    short: 'Read aloud in British English',
    to: '/how-it-works',
  },
  {
    title: 'On screen or on paper',
    long: 'Print handwriting sheets, word searches, crosswords and games.',
    short: 'Print any puzzle, game or sheet',
    to: '/offline-journey',
  },
  {
    title: 'Badges and status levels',
    long: 'Every correct answer earns a point, from Letter Explorer to Galaxy.',
    short: 'A point for every right answer',
    to: '/progress',
  },
  {
    title: 'Your words, your lesson',
    long: "Paste this week's school spellings and practise exactly those.",
    short: "Paste in this week's spellings",
    to: '/make?tab=words',
  },
  {
    title: 'Practice that adapts',
    long: 'Words you get wrong come back sooner. Ones you know drop away.',
    short: 'Tricky words come back sooner',
    to: '/how-it-works',
  },
  {
    title: 'Accessible and dyslexia-friendly',
    long: 'Works by keyboard, with high contrast, bigger text and dyslexia-friendly lettering. Designed to meet WCAG\u00a02.2\u00a0AA.',
    short: 'Designed to meet WCAG 2.2 AA',
    to: '/how-it-works#features',
  },
];

const ALT =
  'A pencil builds the word startling one letter at a time, making a new word at every step (in, sin, sing, sting, string, staring, starling), then writes spelling. It finds words in a word search, answers a crossword clue by clue, then draws the main things the site does. ' +
  'It ends on the name with four points: a new group of words each week, learning that feels like play, on screen or on paper, and made for every child.';

function Explanation({ kind, shown, narrow, listRef, onHold }) {
  const { title, long, short, action } = EXPLAIN[kind];
  return (
    <div
      aria-hidden={!shown}
      className={`home-explain pointer-events-none absolute flex flex-col ${
        narrow
          ? 'inset-x-[1.125rem] bottom-0 h-[5.5rem] justify-start max-[350px]:h-[7.25rem] text-center'
          : 'home-explain--side inset-y-0 justify-center gap-3'
      }`}
      style={{ opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(14px)' }}
    >
      <h2 className={narrow ? 'mb-0.5 text-lg font-bold leading-tight' : 'text-[clamp(1.5rem,2.4vw,2.125rem)] font-bold leading-[1.1]'}>
        {title}
      </h2>
      <p className={`home-sub ${narrow ? 'text-base leading-snug' : 'text-[clamp(1rem,1.3vw,1.125rem)] leading-relaxed'}`}>
        {narrow ? short : long}
      </p>
      {!narrow && listRef && <div ref={listRef} aria-hidden="true" className="mt-2 h-[78px]" />}
      {/* Waits while you're pointing at it, so it can't slip away. On a phone
          there's no room, and Play a game is just above. */}
      {!narrow && shown && (
        <Link
          to={action.to}
          className={`home-link pointer-events-auto ${listRef ? 'mt-6' : 'mt-1'} relative z-[4] self-start py-1.5 text-lg font-semibold`}
          onMouseEnter={() => onHold(true)}
          onMouseLeave={() => onHold(false)}
          onFocus={() => onHold(true)}
          onBlur={() => onHold(false)}
          data-testid={`hero-play-${kind}`}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

/**
 * The home page's header. A pencil writes the name, which then becomes the
 * logo; it finds words in a word search, fills in a crossword, draws the main
 * features one at a time, and finishes on the name with four selling points.
 * The canvas is decoration over real headings, text and links.
 */
export function PencilStory({ years, showYears = true , lessonsHref}) {
  const { reducedMotion, scale, chalk, theme } = useDrawingSettings();
  const { pencil, failed } = usePencilEngine();
  const narrow = useNarrow();
  const [step, setStep] = useState(0);
  const [drawn, setDrawn] = useState(0);
  const [paused, setPaused] = useState(false);
  const [picked, setPicked] = useState(() => (years.find((y) => y.slug === 'year2') || years[0]).slug);
  const [touched, setTouched] = useState(false); // chose a year, rather than left it as it was
  const scene = useRef(null);
  const canvas = useRef(null);
  const stick = useRef(null);
  const shade = useRef(null);
  const stage = useRef(null);
  const list = useRef(null);
  const grid = useRef(null);

  // While the name is being written, the header's own logo waits its turn.
  useEffect(() => {
    const root = document.documentElement;
    if (!reducedMotion && !failed) root.dataset.logoWaiting = 'true';
    return () => {
      delete root.dataset.logoWaiting;
    };
  }, [reducedMotion, failed]);

  useEffect(() => {
    if (!pencil || !canvas.current) return undefined;
    const root = document.documentElement;
    const story = pencil.story({
      canvas: canvas.current,
      pencil: stick.current,
      shade: shade.current,
      dark: chalk,
      flatLogo: theme === 'highContrast',
      els: () => ({
        logo: document.querySelector('[data-site-logo] img') || stage.current,
        stage: stage.current,
        list: list.current || stage.current,
        grid: grid.current,
      }),
      onStep: setStep,
      onItem: setDrawn,
      onLogo: (landed) => {
        if (landed) delete root.dataset.logoWaiting;
        else root.dataset.logoWaiting = 'true';
      },
    });
    scene.current = story;
    setPaused(false);
    return () => {
      story.dispose();
      scene.current = null;
    };
  }, [pencil, narrow, chalk, scale, reducedMotion, theme]);

  const goTo = (n) => {
    setPaused(false);
    scene.current?.pause(false);
    scene.current?.go(n);
  };
  // Pointing at a link holds the movement; the pause button still decides.
  const hold = (on) => {
    if (!paused) scene.current?.pause(on);
  };
  const togglePause = () => {
    scene.current?.pause(!paused);
    setPaused(!paused);
  };
  const year = years.find((y) => y.slug === picked) || years[0];
  // Without the drawings, show the features as ordinary text.
  const features = step === 3 || failed;

  return (
    <section className="home-hero relative" data-testid="hero-section" id="top">
      {/* The canvas covers only this part, so a change to the year picker
          below never resizes it and restarts the drawing. */}
      <div className="home-drawing relative">
        {!failed && (
          <div key={`${narrow}-${chalk}-${scale}`} className="pointer-events-none absolute inset-0">
            <canvas
              ref={canvas}
              role="img"
              aria-label={ALT}
              className="pointer-events-none absolute inset-0 block h-full w-full"
            />
            <PencilArt pencilRef={stick} shadeRef={shade} chalk={chalk} />
          </div>
        )}

        <div className="relative z-[3] px-5 text-center">
          <h1 className="home-h1 font-bold">
            Weekly spelling challenges, <span className="inline-block">Reception to Year 6</span>
          </h1>
          <p className="home-sub mt-2 text-balance text-[1.0625rem] leading-snug md:text-xl">
            Word exercises and games that help children learn to spell.
          </p>
        </div>
        {/* Above the pencil, so a button is never scribbled over. */}
        <div className="relative z-[10] px-5">
          <div className="home-actions" data-testid="hero-actions">
            <Link to={touched ? `/play?years=${picked}` : '/play'} className="home-cta home-cta--action home-cta--play" data-testid="hero-play">
              Play a game
            </Link>
            <Link to="/find-your-level" className="home-cta home-cta--action" data-testid="find-your-level-link">
              Find your level
            </Link>
            <Link to="/make" className="home-cta home-cta--action" data-testid="add-custom-list-card">
              Make a lesson
            </Link>
          </div>
        </div>

        <div ref={stage} className={`relative ${narrow ? 'mt-3.5 h-[25rem] max-[350px]:h-[27rem]' : 'mt-4 h-[26.25rem]'}`}>
          {!failed &&
            Object.entries(PUZZLES).map(([n, kind]) => (
              <Explanation
                key={`${kind}-${narrow}`}
                kind={kind}
                shown={step === Number(n)}
                narrow={narrow}
                listRef={kind === 'search' ? list : null}
                onHold={hold}
              />
            ))}
          <ul
            ref={grid}
            className={`absolute inset-0 mx-auto grid max-w-[83.5rem] ${
              narrow ? 'grid-cols-1 grid-rows-6 gap-1 px-5' : 'grid-cols-3 grid-rows-2 gap-x-11 gap-y-2.5 px-12'
            }`}
            style={{ visibility: features ? 'visible' : 'hidden' }}
          >
            {FEATURES.map((f, i) => {
              const shown = features && (failed || drawn > i);
              return (
                <li
                  key={f.title}
                  className="flex min-w-0 items-center transition-opacity duration-300"
                  style={{ opacity: shown ? 1 : 0, visibility: shown ? 'visible' : 'hidden' }}
                >
                  <Link to={f.to} className={`home-feature relative z-[4] flex w-full items-center rounded-lg ${narrow ? 'gap-3.5' : 'gap-5'}`}>
                    <span className="ic home-feature-pic shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="home-feature-title block text-balance font-bold leading-tight">{f.title}</span>
                      <span className={`home-sub block ${narrow ? 'home-feature-short mt-0.5 text-[0.9375rem] leading-snug' : 'mt-1.5 text-base leading-normal'}`}>
                        {narrow ? f.short : f.long}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {!failed && (
        <div role="group" aria-label="Parts of the animation" className="relative z-[4] -mt-3 mb-1.5 flex justify-center">
          {STEPS.map((label, n) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              aria-pressed={n === step}
              onClick={() => goTo(n)}
              className="flex h-11 w-11 items-center justify-center"
            >
              <span className="home-dot block h-2.5 rounded-full" data-on={n === step} />
            </button>
          ))}
        </div>
      )}

      <div id="years" className="relative z-[4] scroll-mt-28 px-4 sm:px-10" data-testid="year-grid-section">
        <div className={`flex items-center justify-center ${narrow ? 'flex-col items-stretch gap-3.5' : 'flex-wrap gap-x-5 gap-y-2 xl:gap-x-9'}`}>
          {showYears && (
            <>
              <p id="year-label" className="whitespace-nowrap text-center text-[1.1875rem] font-semibold max-[1099px]:basis-full">
                Choose your year
              </p>
              <div
                role="group"
                aria-labelledby="year-label"
                className={narrow ? 'grid grid-cols-7 gap-1' : 'grid grid-cols-[repeat(7,3.875rem)] gap-2'}
              >
                {years.map((y) => (
                  <button
                    key={y.slug}
                    type="button"
                    aria-label={y.label}
                    aria-pressed={y.slug === picked}
                    onClick={() => {
                      setPicked(y.slug);
                      setTouched(true);
                    }}
                    className={`home-year relative font-bold ${narrow ? 'h-[3.25rem] text-[1.625rem]' : 'h-[3.875rem] text-[2rem]'}`}
                    data-testid={`year-pick-${y.slug}`}
                  >
                    {y.label.replace('Year ', '').replace('Reception', 'R')}
                    <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                      <path
                        className="home-ring"
                        pathLength="1"
                        d="M30 10C-4 26 -2 88 46 95C98 98 110 26 70 8C54 0 34 4 20 18"
                        fill="none"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="flex items-center gap-2.5">
            {showYears && (
              <Link to={`/${year.slug}`} className="home-cta home-cta--main flex-1 whitespace-nowrap" data-testid="hero-start-button">
                Start {year.label}
              </Link>
            )}
            {!reducedMotion && !failed && (
              <button
                type="button"
                onClick={togglePause}
                aria-label={paused ? 'Play the movement' : 'Pause the movement'}
                className="home-round flex h-[2.875rem] w-[2.875rem] shrink-0 items-center justify-center rounded-full"
                data-testid="hero-pause"
              >
                {paused ? <Play className="h-4 w-4 fill-current" aria-hidden="true" /> : <Pause className="h-4 w-4 fill-current" aria-hidden="true" />}
              </button>
            )}
          </div>
        </div>
        {showYears && (
          <p className="home-sub mt-7 text-center text-[1.0625rem]" aria-live="polite">
            <strong className="home-ink">{year.label}</strong>: {year.wordsPerWeek} words a week,{' '}
            {year.differentWords.toLocaleString('en-GB')} different words in the year.{' '}
            {lessonsHref && (
              <a href={lessonsHref} className="home-link inline-block whitespace-nowrap py-1 font-semibold" data-testid="go-to-your-lessons">
                Go to your lessons
              </a>
            )}
          </p>
        )}
      </div>
    </section>
  );
}
