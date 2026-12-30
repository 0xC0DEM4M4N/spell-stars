import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Layers, PencilLine } from 'lucide-react';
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

const RULE_EXAMPLES = ['/ee/', '-le ending', 'kn-', '-ous', 'wr at the start', 'suffix'];

export default function YearIndex() {
  const { status, yearsConfig, error } = useYearsConfig();
  const { myListsOnly, setMyListsOnly } = useTheme();
  const [customLists] = useState(readCustomLists);
  const [seriesList] = useState(readSeries);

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

  const totalWords = yearsConfig.years.reduce(
    (sum, y) => sum + (y.wordCount || 0),
    0,
  );
  // The longest year's count: Reception has a week fewer than the others.
  const teachingWeeks = Math.max(...yearsConfig.years.map((y) => y.totalWeeks));

  // Series are the top level. Lessons that are in no series go in one card.
  const homeGroups = [
    ...seriesList.map((series) => ({
      key: series.id,
      to: `/series/${series.id}`,
      name: series.name,
      label: 'Series',
      Icon: Layers,
      count: seriesLessons(series, customLists).length,
      testId: `series-card-${series.id}`,
    })),
    ...(orphanLessons(seriesList, customLists).length > 0
      ? [
          {
            key: 'custom-lessons',
            to: CUSTOM_LESSONS_PATH,
            name: CUSTOM_LESSONS_NAME,
            label: 'Your lessons',
            Icon: PencilLine,
            count: orphanLessons(seriesList, customLists).length,
            testId: 'custom-lessons-card',
          },
        ]
      : []),
  ];

  // With the toggle on, the ready-made years step aside and the grid shows
  // only what this device has made. Never leaves an empty grid: with
  // nothing of their own, the years stay.
  const showYearCards = !myListsOnly || homeGroups.length === 0;

  return (
    <div className="home min-h-screen">
      {/* React 19 hoists title/meta/link tags rendered anywhere in the
          tree into <head> automatically, and restores index.html's
          defaults on unmount -- no react-helmet needed. */}
      <title>
        Startling Spelling — Free UK Primary Spelling Practice, Reception to Year 6
      </title>
      <meta
        name="description"
        content="Free weekly spelling practice for UK primary schools. Interactive word lists, spelling quizzes, word searches, crosswords, dictation and phonics games matched to the National Curriculum, for Reception through to Year 6."
      />
      <link rel="canonical" href="https://spell-stars.thebuddinglearner.com/" />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">

      <PencilStory years={yearsConfig.years} showYears={showYearCards} />

      {/* What this browser has made: each series, then one link for lessons
          in no series. Only here once there is something to show. */}
      {homeGroups.length > 0 && (
        <section className="home-inner pb-14" aria-labelledby="your-lessons-heading" data-testid="home-series">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="your-lessons-heading" className="text-2xl font-bold tracking-tight">
              Your lessons
            </h2>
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
                className="home-rule-b home-rule-t flex h-6 w-11 shrink-0 items-center rounded-full px-0.5"
                style={{ background: myListsOnly ? 'var(--h-cta)' : 'transparent', border: '1.5px solid var(--h-ink)' }}
              >
                <span
                  className={`h-4 w-4 rounded-full transition-transform duration-200 ${myListsOnly ? 'translate-x-5' : 'translate-x-0'}`}
                  style={{ background: myListsOnly ? 'var(--h-cta-ink)' : 'var(--h-ink)' }}
                />
              </span>
              Only my lessons
            </button>
          </div>
          {!showYearCards && (
            <p className="home-sub mt-2">
              The year groups are hidden. Turn off &quot;Only my lessons&quot; to see them again.
            </p>
          )}
          <ul className="home-rule-t mt-4 grid gap-x-12 md:grid-cols-2">
            {homeGroups.map(({ key, to, name, label, Icon, count, testId }) => (
              <li key={key} className="home-rule-b">
                <Link to={to} className="home-card flex min-h-16 items-center gap-4 py-3" data-testid={testId}>
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <h3 className="min-w-0 flex-1 break-words text-lg font-bold">{name}</h3>
                  <span className="home-sub shrink-0">
                    {label} · {count} {count === 1 ? 'lesson' : 'lessons'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Reachable at /#make-your-own-video. Straight after the year picker:
          it answers "what is this?" for anyone who did not pick a year. */}
      <VideoGuide />

      <FeatureBook totalWords={totalWords} />

      {/* Search by spelling rule. */}
      <section
        id="spelling-rules"
        className="home-section home-gold"
        aria-labelledby="spelling-rules-heading"
        data-testid="spelling-rules-section"
      >
        <div className="home-inner">
          <HandTitle id="spelling-rules-heading" ink="#1f2430" dot="#a87400" pencilOnly className="mb-4 md:mb-6">
            Practise one spelling rule at a time
          </HandTitle>
          <div className="grid gap-9 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
            <div>
              <p className="text-lg leading-relaxed">
                Choose the rules a child finds hard, such as /ee/ or -le endings,
                and make a lesson from just those words. Each lesson comes with
                practice, a word search, a crossword, a dictation and print sheets.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link to="/make" className="home-cta home-cta--dark" data-testid="spelling-rules-cta">
                  Make a lesson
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
              <h3 className="mb-3.5 text-lg font-semibold">Try a search</h3>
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
