import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  BookOpen,
  Layers,
  PencilLine,
  CalendarDays,
  ClipboardCheck,
  GraduationCap,
  MessageCircleQuestion,
  Plus,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { TeaserLink } from '@/components/InfoPage';
import { KeyFeatures } from '@/components/KeyFeatures';
import { HeroPuzzles } from '@/components/HeroPuzzles';
import { VideoGuide, VIDEO_GUIDE_ID } from '@/components/VideoGuide';
import { useYearsConfig } from '@/lib/yearData';
import { loadLists } from '@/lib/customLists';
import { CUSTOM_LESSONS_NAME, CUSTOM_LESSONS_PATH, loadSeries, orphanLessons, seriesLessons } from '@/lib/series';
import { useTheme } from '@/context/ThemeContext';
import { blend, getYearAccent, getYearInk, getYearSurface, rgba } from '@/lib/yearTheme';
import { PRESS, SPRING, revealOnScroll } from '@/lib/motion';

const HERO_BG_WORDS = [
  {
    text: 'b',
    top: '10%',
    left: '4%',
    rotate: -10,
    size: 'text-6xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'cat',
    top: '16%',
    left: '86%',
    rotate: 9,
    size: 'text-5xl',
    tone: 'text-cyan-200/[0.17]',
  },
  {
    text: 'wh_re',
    top: '62%',
    left: '3%',
    rotate: -6,
    size: 'text-4xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'fri_nd',
    top: '74%',
    left: '78%',
    rotate: 8,
    size: 'text-4xl',
    tone: 'text-amber-200/[0.16]',
  },
  {
    text: 'sh',
    top: '2%',
    left: '48%',
    rotate: 5,
    size: 'text-7xl',
    tone: 'text-white/[0.14]',
  },
  {
    text: 'necessa*y',
    top: '42%',
    left: '90%',
    rotate: -8,
    size: 'text-2xl',
    tone: 'text-cyan-200/[0.16]',
  },
  {
    text: 'qu',
    top: '82%',
    left: '52%',
    rotate: -14,
    size: 'text-6xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'beautif_l',
    top: '30%',
    left: '68%',
    rotate: 6,
    size: 'text-2xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: '//',
    top: '48%',
    left: '18%',
    rotate: 0,
    size: 'text-8xl',
    tone: 'text-cyan-200/[0.15]',
  },
  {
    text: 'ck',
    top: '6%',
    left: '72%',
    rotate: -18,
    size: 'text-5xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'a b c',
    top: '88%',
    left: '8%',
    rotate: 4,
    size: 'text-3xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'igh',
    top: '34%',
    left: '8%',
    rotate: 10,
    size: 'text-4xl',
    tone: 'text-amber-200/[0.15]',
  },
  {
    text: '-tion',
    top: '92%',
    left: '34%',
    rotate: -5,
    size: 'text-3xl',
    tone: 'text-white/[0.14]',
  },
  {
    text: 'kn_w',
    top: '20%',
    left: '58%',
    rotate: -9,
    size: 'text-5xl',
    tone: 'text-cyan-200/[0.15]',
  },
  {
    text: 'though',
    top: '56%',
    left: '38%',
    rotate: 4,
    size: 'text-3xl',
    tone: 'text-white/[0.13]',
  },
  {
    text: 'j',
    top: '70%',
    left: '94%',
    rotate: -12,
    size: 'text-6xl',
    tone: 'text-white/[0.15]',
  },
  {
    text: 'ph',
    top: '0%',
    left: '22%',
    rotate: -4,
    size: 'text-6xl',
    tone: 'text-amber-200/[0.15]',
  },
  {
    text: 'believ_',
    top: '88%',
    left: '60%',
    rotate: 7,
    size: 'text-3xl',
    tone: 'text-cyan-200/[0.15]',
  },
  {
    text: 'listen',
    top: '12%',
    left: '36%',
    rotate: -7,
    size: 'text-3xl',
    tone: 'text-white/[0.13]',
  },
  {
    text: 'y',
    top: '50%',
    left: '62%',
    rotate: 15,
    size: 'text-7xl',
    tone: 'text-white/[0.13]',
  },
  {
    text: 'ar',
    top: '78%',
    left: '20%',
    rotate: -3,
    size: 'text-4xl',
    tone: 'text-cyan-200/[0.14]',
  },
  {
    text: 'oo',
    top: '26%',
    left: '96%',
    rotate: 6,
    size: 'text-5xl',
    tone: 'text-white/[0.14]',
  },
  {
    text: 'gr_at',
    top: '6%',
    left: '60%',
    rotate: -6,
    size: 'text-3xl',
    tone: 'text-amber-200/[0.14]',
  },
  {
    text: 'ea',
    top: '96%',
    left: '88%',
    rotate: 8,
    size: 'text-4xl',
    tone: 'text-white/[0.14]',
  },
];

// The lists this browser has saved; none if storage isn't available.
function readCustomLists() {
  try {
    return loadLists(window.localStorage);
  } catch (err) {
    return [];
  }
}

// Accent for anything the visitor made themselves (series and lessons).
const MADE_BY_YOU_ACCENT = '#8b5cf6';

// The page colour behind the cards in each theme, so the violet "made by
// you" cards can be flattened to an opaque fill like the year cards.
const THEME_PAGE = {
  dark: '#0d1424',
  light: '#f1f5f9',
  dyslexia: '#faf7ef',
  highContrast: '#000000',
};

// The series this browser has saved; none if storage isn't available.
function readSeries() {
  try {
    return loadSeries(window.localStorage);
  } catch (err) {
    return [];
  }
}

const RULE_EXAMPLES = ['/ee/', '-le ending', 'kn-', '-ous', 'wr at the start', 'suffix'];

export default function YearIndex() {
  const { status, yearsConfig, error } = useYearsConfig();
  const { theme, myListsOnly, setMyListsOnly } = useTheme();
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
    <div className="sheet min-h-screen bg-background text-foreground">
      {/* React 19 hoists title/meta/link tags rendered anywhere in the
          tree into <head> automatically, and restores index.html's
          defaults on unmount -- no react-helmet needed. */}
      <title>
        SPELL STARS — Free UK Primary Spelling Practice, Reception to Year 6
      </title>
      <meta
        name="description"
        content="Free weekly spelling practice for UK primary schools. Interactive word lists, spelling quizzes, word searches, crosswords, dictation and phonics games matched to the National Curriculum, for Reception through to Year 6."
      />
      <link rel="canonical" href="https://spell-stars.thebuddinglearner.com/" />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">

      {/* Hero */}
      {/* The hero stays dark whatever the theme: the brand cyan only reads
          at ~2:1 against a light background, so it needs a dark surface.
          Everything below follows the selected theme. */}
      <section
        id="top"
        className="sheet sheet--dark relative overflow-hidden px-5 pb-16 pt-28 sm:px-8 sm:pb-20 lg:pt-32"
        data-testid="hero-section"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 select-none overflow-hidden"
          data-testid="hero-bg-words"
        >
          {HERO_BG_WORDS.map((item, index) => (
            <span
              key={`${item.text}-${index}`}
              className={`absolute font-handwritten ${item.size} ${item.tone}`}
              style={{
                top: item.top,
                left: item.left,
                transform: `rotate(${item.rotate}deg)`,
              }}
            >
              {item.text}
            </span>
          ))}
        </div>
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-8">
          <div>
            <h1 className="on-rule-display max-w-3xl font-display font-semibold text-[hsl(var(--ink-strong))]">
              {['Weekly spelling lists,'].map((line, i) => (
                <span key={line} className="block overflow-hidden">
                  <motion.span
                    className="block"
                    initial={{ y: '112%' }}
                    animate={{ y: 0 }}
                    transition={{ ...SPRING.reveal, duration: 0.8, delay: i * 0.1 }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
              <span className="block overflow-hidden">
                <motion.span
                  className="block text-[#5fd8e8]"
                  initial={{ y: '112%' }}
                  animate={{ y: 0 }}
                  transition={{ ...SPRING.reveal, duration: 0.8, delay: 0.2 }}
                >
                  Reception to Year 6
                </motion.span>
              </span>
            </h1>
            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING.reveal, delay: 0.35 }}
              className="on-rule-body max-w-xl font-light text-[hsl(var(--ink))]"
              data-testid="hero-summary"
            >
              Choose a year and practise this week's words.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...SPRING.reveal, delay: 0.45 }}
              className="mt-10 flex flex-wrap items-center gap-5"
            >
              <motion.a
                href="#years"
                whileHover={{ y: -3, transition: SPRING.settle }}
                whileTap={{ ...PRESS, transition: SPRING.snappy }}
                className="group inline-flex items-center gap-3 rounded-full bg-cyan-400 px-8 py-4 text-base font-semibold text-slate-950 transition-colors duration-300 hover:bg-cyan-300"
                data-testid="hero-start-button"
              >
                Choose your year{' '}
                <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-1" />
              </motion.a>
              <motion.div
                whileHover={{ y: -3, transition: SPRING.settle }}
                whileTap={{ ...PRESS, transition: SPRING.snappy }}
              >
                <Link
                  to="/how-it-works"
                  className="sheet-control inline-flex items-center rounded-full px-8 py-4 text-base font-medium text-cyan-200"
                  data-testid="hero-features-link"
                >
                  How it works
                </Link>
              </motion.div>
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ ...SPRING.reveal, delay: 0.55 }}
              className="on-rule-small mt-6 font-light text-[hsl(var(--ink-soft))]"
              data-testid="hero-stats"
            >
              {totalWords.toLocaleString('en-GB')} words across up to {teachingWeeks} teaching
              weeks, free and with no login.
            </motion.p>
          </div>
          {/* The week's own crossword and word search, with the star in
              front of both. Decorative: HeroPuzzles is aria-hidden. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...SPRING.reveal, delay: 0.5 }}
            className="justify-self-center"
          >
            <HeroPuzzles />
          </motion.div>
        </div>
      </section>

      {/* Year grid */}
      <section
        id="years"
        className="px-5 py-16 sm:px-8"
        data-testid="year-grid-section"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 className="on-rule-section font-display font-semibold text-foreground">
              {showYearCards ? 'Choose your year group' : 'Your lessons'}
            </h2>
            {/* Only worth offering once there is something of their own to
                show: a first visit has nothing to filter down to. */}
            {homeGroups.length > 0 && (
              <button
                type="button"
                role="switch"
                aria-checked={myListsOnly}
                onClick={() => setMyListsOnly(!myListsOnly)}
                className="sheet-solid inline-flex items-center gap-2.5 rounded-full border border-border px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                data-testid="my-lists-only-toggle"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                    myListsOnly ? 'bg-primary' : 'bg-foreground/20'
                  }`}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-background transition-transform duration-200 ${
                      myListsOnly ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
                Only my lessons
              </button>
            )}
          </div>
          <p className="on-rule-small max-w-2xl text-muted-foreground">
            {showYearCards ? (
              <>
                Each year has a word list for every teaching week, from{' '}
                {Math.min(...yearsConfig.years.map((y) => y.wordsPerWeek))} to{' '}
                {Math.max(...yearsConfig.years.map((y) => y.wordsPerWeek))} words a week.
              </>
            ) : (
              'The year groups are hidden. Turn off "Only my lessons" to see them again.'
            )}
          </p>
          <div className="mt-8 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {(showYearCards ? yearsConfig.years : []).map((year, index) => {
              const accent = getYearAccent(year.slug);
              const ink = getYearInk(year.slug, theme);
              // Opaque fills: a writing line must not run through a card.
              const surface = getYearSurface(year.slug, theme);
              return (
                <motion.div
                  key={year.slug}
                  {...revealOnScroll(index)}
                  whileHover={{ y: -4, transition: SPRING.settle }}
                  whileTap={{ ...PRESS, transition: SPRING.snappy }}
                >
                  <Link
                    to={`/${year.slug}`}
                    className="group relative flex h-full flex-col items-center justify-center overflow-hidden rounded-2xl border p-5 text-center transition-[filter] duration-300 hover:brightness-110"
                    style={{
                      backgroundColor: surface.background,
                      borderColor: surface.border,
                    }}
                    data-testid={`year-link-${year.slug}`}
                  >
                    <div className="type-card font-display text-xl font-bold text-foreground">
                      {year.label}
                    </div>
                    <div
                      className="mt-2 font-mono text-sm"
                      style={{ color: ink }}
                    >
                      {year.wordsPerWeek}/week · {year.wordCount} words
                    </div>
                  </Link>
                </motion.div>
              );
            })}

            {/* The visitor's series sit with the years, then one card holding any
                lessons that are in no series, then a way to add more. */}
            {homeGroups.map((group, index) => {
              // Violet marks things the visitor made, so they stand apart from
              // the built-in year cards.
              const accent = MADE_BY_YOU_ACCENT;
              const madeByYou = {
                background: blend(accent, theme === 'light' || theme === 'dyslexia' ? 0.16 : 0.12, THEME_PAGE[theme] || THEME_PAGE.dark),
                border: blend(accent, 0.45, THEME_PAGE[theme] || THEME_PAGE.dark),
              };
              const GroupIcon = group.Icon;
              return (
                <motion.div
                  key={group.key}
                  {...revealOnScroll(yearsConfig.years.length + index)}
                  whileHover={{ y: -4, transition: SPRING.settle }}
                  whileTap={{ ...PRESS, transition: SPRING.snappy }}
                >
                  <Link
                    to={group.to}
                    className="group relative flex h-full flex-col items-center justify-center overflow-hidden rounded-2xl border p-5 text-center transition-[filter] duration-300 hover:brightness-110"
                    style={{
                      backgroundColor: madeByYou.background,
                      borderColor: madeByYou.border,
                    }}
                    data-testid={group.testId}
                  >
                    <span
                      className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: rgba(accent, 0.18), color: accent }}
                      aria-hidden="true"
                    >
                      <GroupIcon className="h-4 w-4" />
                    </span>
                    <div className="type-card break-words font-display text-xl font-bold text-foreground">
                      {group.name}
                    </div>
                    <div className="mt-2 font-mono text-sm text-muted-foreground">
                      {group.label} · {group.count}{' '}
                      {group.count === 1 ? 'lesson' : 'lessons'}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
            <motion.div
              {...revealOnScroll(yearsConfig.years.length + homeGroups.length)}
              whileHover={{ y: -4, transition: SPRING.settle }}
              whileTap={{ ...PRESS, transition: SPRING.snappy }}
            >
              <Link
                to="/make"
                className="sheet-solid group flex h-full flex-col items-center justify-center rounded-2xl border border-dashed border-foreground/50 p-5 text-center transition-colors duration-300 hover:border-primary/60"
                data-testid="add-custom-list-card"
              >
                <Plus className="h-9 w-9 text-primary" aria-hidden="true" />

                <div className="mt-2 font-mono text-sm text-muted-foreground">
                  Add your own lesson
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Walkthrough video, reachable at /#make-your-own-video. Straight
          after the year picker: it answers "what is this?" for anyone who
          did not pick a year. */}
      <VideoGuide />

      {/* Everything it does, as the rotating strip. */}
      <KeyFeatures totalWords={totalWords} show="carousel" />

      {/* Search by spelling rule: its own section, after the features. */}
      <section
        id="spelling-rules"
        className="px-5 pb-16 py-12 sm:px-8"
        aria-labelledby="spelling-rules-heading"
        data-testid="spelling-rules-section"
      >
        <motion.div
          {...revealOnScroll(0)}
          className="holo-card relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] p-6 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <h2
                id="spelling-rules-heading"
                className="on-rule-section max-w-xl font-display font-semibold text-foreground"
              >
                Practise one spelling rule at a time.
              </h2>
              <p className="mt-4 max-w-xl type-body text-base text-muted-foreground">
                Choose the rules a child finds hard, such as /ee/ or -le endings,
                and make a lesson from just those words. Each lesson comes with
                practice, a word search, a crossword, a dictation and print sheets.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link
                  to="/make"
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  data-testid="spelling-rules-cta"
                >
                  <Search className="h-4 w-4" aria-hidden="true" />
                  Make a lesson
                </Link>
                <Link
                  to="/series"
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
                  data-testid="series-cta"
                >
                  Your series
                </Link>
                <a
                  href={`#${VIDEO_GUIDE_ID}`}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                  data-testid="video-guide-link"
                >
                  Watch how it works
                </a>
              </div>
            </div>

            <div>
              <div className="text-sm font-medium text-muted-foreground">
                Try a search
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {RULE_EXAMPLES.map((example) => (
                  <li key={example}>
                    <Link
                      to={`/make?tab=rules&q=${encodeURIComponent(example)}`}
                      className="inline-block rounded-full border border-primary/40 bg-primary/10 px-3.5 py-1.5 font-mono text-sm font-semibold text-foreground transition-colors hover:border-primary hover:bg-primary/20"
                    >
                      {example}
                    </Link>
                  </li>
                ))}
              </ul>
              {seriesList.length > 0 && (
                <div className="mt-6" data-testid="home-series">
                  <div className="text-sm font-medium text-muted-foreground">
                    Your series
                  </div>
                  <ul className="mt-3 space-y-2">
                    {seriesList.slice(0, 4).map((series) => (
                      <li key={series.id}>
                        <Link
                          to={`/series/${series.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/50"
                        >
                          <span className="truncate">{series.name}</span>
                          <span className="shrink-0 font-mono text-sm text-muted-foreground">
                            {series.listIds.length}{' '}
                            {series.listIds.length === 1 ? 'lesson' : 'lessons'}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* Where the long-form content went: one row of links, not seven sections. */}
      <section
        id="learn-more"
        className="px-5 pb-16 sm:px-8"
        data-testid="learn-more-section"
      >
        <div className="mx-auto max-w-7xl">
          <h2 className="on-rule-section max-w-2xl font-display font-semibold text-foreground">
            Using it at home or in class
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TeaserLink
              index={0}
              to="/how-it-works"
              icon={Sparkles}
              label="How it works"
              blurb="What a practice session looks like, step by step."
            />
            <TeaserLink
              index={1}
              to="/for-educators"
              icon={ClipboardCheck}
              label="For educators & parents"
              blurb="How the weekly lists are planned, and how to use them at home or in class."
            />
            <TeaserLink
              index={2}
              to="/faq"
              icon={MessageCircleQuestion}
              label="FAQs"
              blurb="Year groups, how much to practise, and where progress is saved."
            />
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
