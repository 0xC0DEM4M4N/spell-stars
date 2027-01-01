import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { VideoGuide, VIDEO_GUIDE_ID } from '@/components/VideoGuide';
import { FeatureBook } from '@/components/home/FeatureBook';
import { HandTitle } from '@/components/home/HandTitle';
import { PencilStory } from '@/components/home/PencilStory';
import { useYearsConfig } from '@/lib/yearData';
import { loadLists } from '@/lib/customLists';
import { CUSTOM_LESSONS_NAME, CUSTOM_LESSONS_PATH, loadSeries, orphanLessons, seriesLessons } from '@/lib/series';
import { useTheme } from '@/context/ThemeContext';
import '@/styles/home.css';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import PAGES from '@/content/pages.json';

// The lists this browser has saved; none if storage isn't available.
function readCustomLists() {
  try {
    return loadLists(window.localStorage);
  } catch (err) {
    return [];
  }
}

// The series this browser has saved; none if storage isn't available.
function readSeries() {
  try {
    return loadSeries(window.localStorage);
  } catch (err) {
    return [];
  }
}

const GUIDES = [
  { to: '/how-it-works', title: 'How it works', body: 'What a practice session looks like, step by step.' },
  { to: '/for-educators', title: 'For educators & parents', body: 'How each week’s words are chosen, and how to use them at home or in class.' },
  { to: '/faq', title: 'FAQs', body: 'Year groups, how much to practise, and where progress is saved.' },
];

const YOUR_LESSONS_ID = 'your-lessons';

const RULE_EXAMPLES = ['/ee/', '-le ending', 'kn-', '-ous', 'wr at the start', 'suffix'];

// How many cards show before "Show all": with the add card, two full rows of three.
const CARDS_SHOWN = 5;

/** When a group or any lesson in it was last changed. */
const lastChanged = (lessons, series) =>
  [series, ...lessons].reduce((latest, item) => (item?.updatedAt > latest ? item.updatedAt : latest), '');

/** The first few words of a group's first lesson: how you tell them apart. */
const peek = (lessons) => (lessons[0]?.words || []).slice(0, 6).map((w) => w.word).join(', ');


/**
 * A box drawn round a card by hand, twice: once in pencil, and once in orange
 * that draws itself on when you point at the card. The strokes run past the
 * corners, so the box still looks right at any shape.
 */
function DrawnBox({ dashed = false }) {
  const box = 'M-.6 1.4C30 .2 66 1.8 100.8 .6M99.2 -1.6C100 34 98.8 68 99.6 102M101 98.8C70 100.2 32 98.2 -.9 99.6M.7 101.6C-.2 66 1.2 32 .4 -1.8';
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100" preserveAspectRatio="none" className="home-drawn">
      <path d={box} className={dashed ? 'home-drawn-dash' : undefined} />
      <path d={box} className="home-drawn-hot" />
    </svg>
  );
}

/** Crayon scribbled behind a button's words. */
function Scribble() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 120 40" preserveAspectRatio="none" className="home-scribble">
      <path d="M3 9C40 5 82 7 117 6L4 15C44 12 80 14 116 13L3 21C42 19 84 20 117 20L4 28C40 26 82 28 116 26L5 34C44 33 80 35 115 33" />
    </svg>
  );
}

/** The same pencil as the header, small. */
function LittlePencil() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 230 44" className="home-add-pencil">
      <path d="M0 22L22 15.5V28.5Z" fill="var(--h-ink)" />
      <path d="M20 16L70 2V42L20 28Z" fill="#eec48f" />
      <path d="M68 2H170V15H66Z" fill="#ffd35c" />
      <path d="M66 15H170V29H70Z" fill="#fbbf24" />
      <path d="M70 29H170V42H69Z" fill="#d99a08" />
      <path d="M170 1H198V43H170Z" fill="#b8c4d0" />
      <path d="M198 3H214Q228 3 228 22Q228 41 214 41H198Z" fill="#f4a3a0" />
    </svg>
  );
}

export default function YearIndex() {
  usePageMeta({ ...PAGES['/'], canonical: SITE_ORIGIN + '/' });
  const { status, yearsConfig, error } = useYearsConfig();
  const { myListsOnly, setMyListsOnly } = useTheme();
  const [customLists] = useState(readCustomLists);
  const [seriesList] = useState(readSeries);
  const [showAll, setShowAll] = useState(false);

  if (status === 'loading') {
    return <Centered>Loading…</Centered>;
  }
  if (status === 'error') {
    return (
      <Centered>
        Couldn't load years.config.json: {String(error?.message || error)}
      </Centered>
    );
  }

  // Different words, not weekly slots: words come round again for revision.
  const totalWords = yearsConfig.differentWords;
  // The longest year's count: Reception has a week fewer than the others.
  const teachingWeeks = Math.max(...yearsConfig.years.map((y) => y.totalWeeks));

  // Series are the top level. Lessons that are in no series go in one card.
  const homeGroups = [
    ...seriesList.map((series) => ({
      key: series.id,
      to: `/series/${series.id}`,
      name: series.name,
      words: peek(seriesLessons(series, customLists)),
      count: seriesLessons(series, customLists).length,
      changed: lastChanged(seriesLessons(series, customLists), series),
      testId: `series-card-${series.id}`,
    })),
    ...(orphanLessons(seriesList, customLists).length > 0
      ? [
          {
            key: 'custom-lessons',
            to: CUSTOM_LESSONS_PATH,
            name: CUSTOM_LESSONS_NAME,
            words: peek(orphanLessons(seriesList, customLists)),
            count: orphanLessons(seriesList, customLists).length,
            changed: lastChanged(orphanLessons(seriesList, customLists)),
            testId: 'custom-lessons-card',
          },
        ]
      : []),
  ].sort((a, b) => b.changed.localeCompare(a.changed));
  // One over the limit is simply shown, rather than hidden behind a button.
  const canShowAll = homeGroups.length > CARDS_SHOWN + 1;
  const shownGroups = canShowAll && !showAll ? homeGroups.slice(0, CARDS_SHOWN) : homeGroups;

  // With the toggle on, the ready-made years step aside and the grid shows
  // only what this device has made. Never leaves an empty grid: with
  // nothing of their own, the years stay.
  const showYearCards = !myListsOnly || homeGroups.length === 0;

  return (
    <div className="home min-h-screen">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">

      <PencilStory
        years={yearsConfig.years}
        showYears={showYearCards}
        lessonsHref={homeGroups.length > 0 ? `#${YOUR_LESSONS_ID}` : undefined}
      />

      {/* What this browser has made: each series, then one card for lessons in
          no series. Only here once there is something to show. Same pink as
          the lesson pages themselves (PageTint.jsx). */}
      {homeGroups.length > 0 && (
        <section
          id={YOUR_LESSONS_ID}
          className="home-lessons"
          aria-labelledby="your-lessons-heading"
          data-testid="home-series"
        >
          <div className="home-inner home-contents">
            <HandTitle id="your-lessons-heading" fit={115}>
              Your lessons
            </HandTitle>
            {/* Roughens the drawn lines, so they look like pencil. */}
            <svg aria-hidden="true" focusable="false" width="0" height="0" className="absolute">
              <filter id="home-rough" x="-5%" y="-10%" width="110%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="grain" />
                <feDisplacementMap in="SourceGraphic" in2="grain" scale="3.2" />
              </filter>
            </svg>
            <ul id="home-lesson-cards" className="home-lesson-cards">
              {shownGroups.map(({ key, to, name, words, count, testId }) => (
                <li key={key}>
                  <Link to={to} className="home-lesson" data-testid={testId}>
                    <DrawnBox />
                    <h3 className="home-lesson-name">{name}</h3>
                    <p className="home-lesson-words home-sub">
                      {count} {count === 1 ? 'lesson' : 'lessons'}
                      {words && ` · ${words}`}
                    </p>
                    <span className="home-lesson-open">
                      <Scribble />
                      <span>Open</span>
                      <svg aria-hidden="true" focusable="false" viewBox="0 0 34 20" className="home-lesson-arrow">
                        <path d="M2 11C11 8 20 12 31 10M22 3C25 6 28 8 32 10C28 12 25 14 23 18" />
                      </svg>
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/make" className="home-lesson home-lesson--add" data-testid="home-add-lesson">
                  <DrawnBox dashed />
                  <LittlePencil />
                  <span className="home-lesson-name">Make another lesson</span>
                </Link>
              </li>
            </ul>
            <div className="home-contents-only">
              {canShowAll && (
                <button
                  type="button"
                  aria-expanded={showAll}
                  aria-controls="home-lesson-cards"
                  onClick={() => setShowAll(!showAll)}
                  className="home-link min-h-11 text-base font-semibold"
                  data-testid="home-show-all"
                >
                  {showAll ? 'Show fewer' : `Show all ${homeGroups.length}`}
                </button>
              )}
              <button
                type="button"
                role="switch"
                aria-checked={myListsOnly}
                onClick={() => setMyListsOnly(!myListsOnly)}
                className="inline-flex min-h-11 items-center gap-2.5 text-base font-medium"
                data-testid="my-lists-only-toggle"
              >
                <span
                  aria-hidden="true"
                  className="flex h-6 w-11 shrink-0 items-center rounded-full px-0.5"
                  style={{ background: myListsOnly ? 'var(--h-cta)' : 'transparent', border: '1.5px solid var(--h-ink)' }}
                >
                  <span
                    className={`h-4 w-4 rounded-full transition-transform duration-200 ${myListsOnly ? 'translate-x-5' : 'translate-x-0'}`}
                    style={{ background: myListsOnly ? 'var(--h-cta-ink)' : 'var(--h-ink)' }}
                  />
                </span>
                Only show my lessons
              </button>
              {!showYearCards && <p className="home-sub">The year groups are hidden until you turn this off.</p>}
            </div>
          </div>
        </section>
      )}

      {/* Reachable at /#make-your-own-video. Straight after the year picker:
          it answers "what is this?" for anyone who did not pick a year. */}
      <VideoGuide />

      <FeatureBook totalWords={totalWords} />

      {/* Make sheets from a spelling rule or your own words. */}
      <section
        id="spelling-rules"
        className="home-section home-gold"
        aria-labelledby="spelling-rules-heading"
        data-testid="spelling-rules-section"
      >
        <div className="home-inner">
          <HandTitle id="spelling-rules-heading" ink="#1f2430" dot="#a87400" pencilOnly className="mb-4 md:mb-6">
            Make your own spelling sheets
          </HandTitle>
          <div className="grid gap-9 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
            <div>
              <p className="text-lg leading-relaxed">
                Pick a spelling rule, such as /ee/ or -le endings, or paste your
                own words. Print word searches, crosswords and games, with up to
                six different versions and the answers included. The same words
                work on screen too, for practice, games and dictation.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/make" className="home-cta home-cta--dark" data-testid="spelling-rules-cta">
                  Make sheets
                </Link>
                <Link to="/series" className="home-cta home-cta--line" data-testid="series-cta">
                  Your series
                </Link>
                <a
                  href={`#${VIDEO_GUIDE_ID}`}
                  className="px-1.5 py-3 text-lg font-semibold underline underline-offset-4"
                  data-testid="video-guide-link"
                >
                  Watch how it works
                </a>
              </div>
            </div>
            <div>
              <h3 className="mb-3.5 text-lg font-semibold">Start with a spelling rule</h3>
              <ul className="flex flex-wrap gap-2.5">
                {RULE_EXAMPLES.map((example) => (
                  <li key={example}>
                    <Link to={`/make?tab=rules&q=${encodeURIComponent(example)}`} className="home-chip">
                      {example}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="learn-more" className="home-section" aria-labelledby="learn-more-heading" data-testid="learn-more-section">
        <div className="home-inner">
          <HandTitle id="learn-more-heading" className="mb-5 md:mb-8">
            Using it at home or in class
          </HandTitle>
          <div className="grid gap-7 md:grid-cols-3 md:gap-14">
            {GUIDES.map(({ to, title, body }) => (
              <Link key={to} to={to} className="home-card block">
                <h3 className="mb-2 text-[1.375rem] font-bold leading-tight tracking-tight md:text-[1.5625rem]">{title}</h3>
                <p className="home-sub text-lg leading-relaxed">{body}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      </main>

      <SiteFooter totalWords={totalWords} teachingWeeks={teachingWeeks} />
    </div>
  );
}

function Centered({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-muted-foreground">
      <div>{children}</div>
    </div>
  );
}
