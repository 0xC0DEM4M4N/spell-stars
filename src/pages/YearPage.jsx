import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useYearData, useYearsConfig } from "@/lib/yearData";
import { resolveScopePool, buildWeeksForYear, SCOPES, SESSION_COUNT_OPTIONS, termForWeek } from "@/lib/scope";
import { formatWeekCommencing } from "@/lib/weekDates";
import { parseWeekNumber, weekPath, weekUrl } from "@/lib/weekRoutes";
import { usePageMeta } from "@/lib/pageMeta";
import { loadProgress, saveProgress, withCurrentWeek, recordAttempt, revertAttempt, selectSessionWords, todayISO, migrateProgress } from "@/lib/srs";
import { isScopeExplainerDismissed, dismissScopeExplainer } from "@/lib/scopePrefs";
import { WeekCarousel } from "@/components/WeekCarousel";
import { PracticeQuiz } from "@/components/PracticeQuiz";
import { ScopeActionCards, WordListPreview } from "@/components/ScopeViews";
import { Button } from "@/components/ui/button";
import { Info, Shuffle } from "lucide-react";
import { motion } from "framer-motion";
import { getYearAccent, rgba } from "@/lib/yearTheme";
import { SiteFooter } from "@/components/SiteFooter";
import { PrintTermListButton } from "@/components/PrintTermListButton";
import { SPRING } from "@/lib/motion";
import { SiteHeader } from "@/components/SiteHeader";
import { PageArt } from "@/components/PageArt";
import { BackupReminder } from "@/components/BackupReminder";
import { LearnerGate } from "@/components/LearnerGate";
import { useLearners } from "@/context/LearnerContext";

const SCOPE_EXPLAINERS = {
  term: "\u201cThis term\u201d pools together every word covered so far this term, not just this week's list \u2014 spaced repetition then decides which ones to ask first, so words you're shakier on come back more often.",
  all: "\u201cEverything so far\u201d pools together every word covered so far this year \u2014 good for a big review, but sessions can take longer than a single week's list.",
};

const DEFAULT_COUNT = 15;
const ALL_SCOPE_COUNT = 20;
const TERM_ORDER = ["autumn", "spring", "summer"];
const TERM_LABELS = { autumn: "Autumn", spring: "Spring", summer: "Summer" };

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

// Keeps a meta description to roughly the length search engines show
// without cutting a word in half.
function clampText(text, max) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return clean.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

/**
 * The unique title/description for a single week. Used by this page and
 * mirrored in scripts/generate-sitemap.mjs, which lists the same URLs.
 */
function weekSeo(yearLabel, weekData) {
  if (!weekData) return null;
  const number = weekData.week;
  const focus = clampText(weekData.focus, 45);
  const entries = weekData.words || weekData.letters || [];
  const words = entries.map((entry) => entry.word || entry.prompt).filter(Boolean);
  const sample = words.slice(0, 6).join(", ");
  const more = words.length > 6 ? " and more" : "";
  const term = capitalize(weekData.term);
  const isLetters = weekData.kind === "letters";

  return {
    number,
    title: isLetters
      ? `${yearLabel} phonics — Week ${number}${focus ? `: ${focus}` : ""} | SPELL// STARS`
      : `${yearLabel} spelling list — Week ${number}${focus ? `: ${focus}` : ""} | SPELL// STARS`,
    description: clampText(
      isLetters
        ? `Free ${yearLabel} phonics practice for week ${number} (${term} term): ${sample}${more}. Hear each sound, play the games and print the sheet.`
        : `Free ${yearLabel} spelling list for week ${number} (${term} term): ${sample}${more}. Listen, practise, print the sheet or play the word search and crossword.`,
      158,
    ),
  };
}

// Fisher-Yates — used to draw a fresh random sample of words for "by all
// up to now"'s word bank + Regenerate button.
function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

/**
 * The one template page for Practice + Word Search, driven entirely by
 * whichever year's config + word list is loaded via the :yearSlug route
 * param — no per-year forks, per the routing plan.
 *
 * "By week" scope renders the swipeable week-by-week carousel (one card
 * per week, full word list, Practice/Word Search launchable per card —
 * the original app's curriculum-browser UI, now driven by any year's
 * data). "By term"/"By all" scope pull a cross-week pool through the
 * SRS-lite engine instead, so a single-week card format doesn't apply —
 * those get a simpler "start a session of N words" UI.
 *
 * Known gap (flagged, not silently skipped): capabilities.inputMode
 * always renders the typed-answer flow, even for years configured for
 * "letterTile" (Reception) or "onScreenKeyboardOptional" (Year 1). Those
 * two input surfaces aren't built yet — see the implementation plan's
 * Phase 4.
 */

// The nearest year to what was typed, for the 404. Plain Levenshtein, and
// only offered when it is close enough to be worth offering: more than half
// the letters have to match, so "ldkfjds" suggests nothing while "yeer2"
// suggests Year 2.
function editDistance(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  let prev = Array.from({ length: cols }, (_, i) => i);
  for (let i = 1; i < rows; i += 1) {
    const row = [i];
    for (let j = 1; j < cols; j += 1) {
      row[j] = Math.min(
        prev[j] + 1,
        row[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = row;
  }
  return prev[cols - 1];
}


/** A word spelt wrong, with the right spelling written in above it, the way
 *  a teacher marks a page. Decorative: the 404's real sentence is read by
 *  screen readers from an sr-only line. */
function Misspelt({ wrong, right }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="absolute -top-5 left-1/2 w-max -translate-x-1/2 font-handwritten text-xl font-bold text-[#0f766e]">
        {right}
      </span>
      <span className="text-[#c2410c] line-through decoration-[#c2410c]/70 decoration-2">{wrong}</span>
    </span>
  );
}

export function closestYear(typed, yearsConfig) {
  const slug = String(typed || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const years = (yearsConfig && yearsConfig.years) || [];
  if (!slug || !years.length) return null;
  let best = null;
  for (const year of years) {
    const candidate = year.slug.replace(/[^a-z0-9]/g, "");
    const distance = editDistance(slug, candidate);
    if (!best || distance < best.distance) best = { year, distance };
  }
  if (!best) return null;
  const limit = Math.floor(Math.max(slug.length, best.year.slug.length) / 2);
  return best.distance <= limit ? best.year : null;
}

export default function YearPage() {
  const { yearSlug, weekNumber } = useParams();
  const navigate = useNavigate();
  const configState = useYearsConfig();
  const yearState = useYearData(yearSlug);
  const { activeLearnerId } = useLearners();

  const [progress, setProgress] = useState(() => loadProgress(yearSlug, activeLearnerId));
  // Which (year, learner) pair's saved progress has been through
  // migrateProgress() (word ids -> word keys). The page waits for this
  // before showing anything that picks words from progress, so a returning
  // child's first session is chosen from their real history, not from an
  // empty one -- and switching who's practising re-waits the same way.
  const [progressReadyFor, setProgressReadyFor] = useState(null);
  const progressReadyKey = yearSlug + ":" + activeLearnerId;
  // Scope (day/term/all) is mirrored in the ?scope= query param so
  // refreshing the page — or sharing the link — comes back to the same
  // tab. Read it once on first mount; the sync effect below keeps it
  // up to date.
  const [scope, setScope] = useState(() => {
    const fromQuery = new URLSearchParams(window.location.search).get("scope");
    return SCOPES.some((s) => s.value === fromQuery) ? fromQuery : "day";
  });
  const [count, setCount] = useState(() => {
    const fromQuery = Number(new URLSearchParams(window.location.search).get("count"));
    return SESSION_COUNT_OPTIONS.includes(fromQuery) ? fromQuery : DEFAULT_COUNT;
  });
  // Which term is selected in the "by term" carousel — mirrored in the
  // ?term= query param (alongside ?scope=term) so a shared/refreshed
  // link keeps the same term selected instead of falling back to
  // whichever term is current.
  const [term, setTerm] = useState(() => {
    const fromQuery = new URLSearchParams(window.location.search).get("term");
    return TERM_ORDER.includes(fromQuery) ? fromQuery : null;
  });
  const [quizOpen, setQuizOpen] = useState(false);
  const [explainerDismissed, setExplainerDismissed] = useState(() => isScopeExplainerDismissed());
  // Tracks the yearSlug the reset effect below last saw — comparing
  // values (rather than a fire-once boolean) so the effect stays a
  // no-op if React double-invokes it, which React.StrictMode does for
  // every effect in development. A boolean "already ran once" flag
  // breaks under that double-invoke: the second call sees the flag
  // already flipped and wrongly resets scope/term straight back to
  // their defaults, undoing whatever was just restored from the URL.
  const prevYearSlugRef = useRef(yearSlug);

  // Which week the page is presenting. It starts from the URL (so a
  // shared /week/3 link renders the right title before the effect below
  // syncs progress) and follows the carousel from then on.
  const [weekInView, setWeekInView] = useState(() => parseWeekNumber(weekNumber));
  useEffect(() => {
    setWeekInView(parseWeekNumber(weekNumber));
  }, [weekNumber]);

  // Built once per loaded year: the carousel and the per-week SEO tags
  // both read from the same list.
  const weeks = useMemo(
    () => (yearState.status === "ready" ? buildWeeksForYear(yearState.words, yearState.yearMeta.totalWeeks) : []),
    [yearState],
  );

  // The week in the URL, validated against the year's real weeks (some
  // year groups have gaps, so totalWeeks alone isn't enough).
  const routeWeek = useMemo(() => {
    if (yearState.status !== "ready") return null;
    const week = parseWeekNumber(weekNumber, yearState.yearMeta.totalWeeks);
    return week && weeks.some((entry) => entry.week === week) ? week : null;
  }, [weekNumber, yearState, weeks]);

  // Opening /year2/week/3 selects that week. A bad number falls back to
  // the year page rather than leaving an indexable dead URL.
  useEffect(() => {
    if (yearState.status !== "ready" || !weekNumber) return;
    if (routeWeek == null) {
      navigate(`/${yearSlug}`, { replace: true });
      return;
    }
    setProgress((prev) => {
      if (prev.currentWeek === routeWeek) return prev;
      const next = withCurrentWeek(prev, routeWeek);
      saveProgress(yearSlug, next, activeLearnerId);
      return next;
    });
  }, [weekNumber, routeWeek, yearSlug, yearState.status, activeLearnerId, navigate]);

  // Selecting a week keeps a week URL pointing at what's on screen. A
  // plain year URL stays a year URL -- the carousel's first settle must
  // not silently rewrite it to /week/1.
  const handleSelectWeek = (week) => {
    setWeekInView(week);
    setCurrentWeek(week);
    if (scope === "day" && routeWeek != null) {
      window.history.replaceState(
        null,
        "",
        weekPath(yearSlug, week) + window.location.search + window.location.hash,
      );
    }
  };

  const handleDismissExplainer = () => {
    dismissScopeExplainer();
    setExplainerDismissed(true);
  };

  // Progress is namespaced per year (spellstars.<slug>.progress) — reload
  // it whenever the route's year changes. The scope choice only resets
  // to "day" on an actual year switch, not on first mount — otherwise
  // it would stomp the scope just restored from the URL hash above.
  useEffect(() => {
    setProgress(loadProgress(yearSlug, activeLearnerId));
    setQuizOpen(false);
    if (prevYearSlugRef.current !== yearSlug) {
      setScope("day");
      setTerm(null);
    }
    prevYearSlugRef.current = yearSlug;
  }, [yearSlug, activeLearnerId]);

  // Keep ?scope=, ?term= and ?count= in sync with the current tab so a
  // refresh or shared link comes back to the same place: which term is
  // selected and which word count is chosen only matter (and are only
  // kept in the URL) while scope=term.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let changed = false;

    if (params.get("scope") !== scope) {
      params.set("scope", scope);
      changed = true;
    }

    if (scope === "term") {
      if (term) {
        if (params.get("term") !== term) {
          params.set("term", term);
          changed = true;
        }
      } else if (params.has("term")) {
        params.delete("term");
        changed = true;
      }
      if (params.get("count") !== String(count)) {
        params.set("count", String(count));
        changed = true;
      }
    } else {
      if (params.has("term")) {
        params.delete("term");
        changed = true;
      }
      if (params.has("count")) {
        params.delete("count");
        changed = true;
      }
    }

    if (changed) {
      window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}${window.location.hash}`);
    }
  }, [scope, term, count]);

  const currentWeek = progress.currentWeek || 1;
  const setCurrentWeek = (week) => {
    setProgress((prev) => {
      const next = withCurrentWeek(prev, week);
      saveProgress(yearSlug, next, activeLearnerId);
      return next;
    });
  };

  // `wordId` is the entry's progress key (its wordKey, or its id for
  // letters) — see progressKey() in lib/wordKey.js.
  const handleAttempt = (wordId, correct) => {
    setProgress((prev) => {
      const next = recordAttempt(prev, wordId, correct, todayISO());
      saveProgress(yearSlug, next, activeLearnerId);
      return next;
    });
  };

  // Undoes the attempts a ticked offline step recorded. `prev` maps each
  // word's progress key to its state from before the tick.
  const handleRevert = (prev) => {
    setProgress((current) => {
      let next = current;
      for (const [wordId, state] of Object.entries(prev || {})) next = revertAttempt(next, wordId, state);
      saveProgress(yearSlug, next, activeLearnerId);
      return next;
    });
  };

  // One-time conversion of saved progress from slot ids to word keys, run
  // as soon as this year's word data is available. A no-op after the first
  // time (and for anyone with no saved progress).
  useEffect(() => {
    // Right after a route change yearState can still hold the previous
    // year's words for one render, so check they are this year's.
    if (yearState.status !== "ready" || yearState.yearMeta?.slug !== yearSlug) return;
    const migrated = migrateProgress(yearSlug, yearState.words, activeLearnerId);
    if (migrated) setProgress(migrated);
    setProgressReadyFor(progressReadyKey);
  }, [yearSlug, activeLearnerId, yearState.status, yearState.words, progressReadyKey]);

  if (configState.status === "loading" || yearState.status === "loading") {
    return <Centered>Loading…</Centered>;
  }
  if (configState.status === "error" || yearState.status === "error") {
    return <Centered>Couldn't load this year's content. Please refresh.</Centered>;
  }
  if (yearState.status === "not-found") {
    // A spelling site's 404 should be a spelling mistake: the address that
    // was typed is shown the way a word is shown in practice, letter by
    // letter, marked wrong, with the word it was probably meant to be
    // written in beside it. Everything is real -- the suggestion is the
    // closest year slug by edit distance, or nothing when none is close.
    const typed = (yearSlug || "").slice(0, 22);
    const suggestion = closestYear(yearSlug, configState.yearsConfig);
    return (
      <div className="sheet min-h-screen bg-background text-foreground" data-testid="not-found-page">
        <title>Page not found | SPELL// STARS</title>
        <meta name="robots" content="noindex" />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          <div className="sheet-band px-5 pb-12 pt-28 sm:px-8 lg:pt-32">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-10 gap-y-4">
              <span
                aria-hidden="true"
                className="font-handwritten text-[7rem] leading-none text-[#09c4dc] sm:text-[9rem]"
              >
                404
              </span>
              <div className="min-w-0">
                {/* The joke is spelt out on purpose, so it is hidden from
                    screen readers and the real sentence is read instead. */}
                <h1 className="font-display text-3xl font-semibold text-foreground sm:text-4xl">
                  <span className="sr-only">We could not find that page.</span>
                  <span aria-hidden="true">
                    We <Misspelt wrong="cudent" right="couldn&rsquo;t" /> find that{" "}
                    <Misspelt wrong="paje" right="page" />.
                  </span>
                </h1>
                <p className="mt-4 max-w-xl type-body text-base text-muted-foreground">
                  Two mistakes in one sentence, and one of them was yours. Check
                  the address, or start again from a year.
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 pb-24 pt-12 sm:px-8">
            <div className="mx-auto max-w-3xl">
              {/* The attempt, letter by letter, crossed through. */}
              <div className="sheet-solid rounded-2xl border border-border p-6 sm:p-8">
                <div className="text-sm font-medium text-muted-foreground">You typed</div>
                <div className="relative mt-4 inline-flex max-w-full flex-wrap gap-1.5" data-testid="not-found-word">
                  {typed.split("").map((ch, i) => (
                    <span
                      key={`${ch}-${i}`}
                      className="flex h-11 w-9 items-center justify-center rounded-lg border border-border bg-background font-display text-xl font-semibold text-muted-foreground"
                    >
                      {ch}
                    </span>
                  ))}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 h-[3px] -rotate-2 rounded-full bg-[#c2410c]/70"
                  />
                </div>
                <p className="mt-5 font-handwritten text-3xl text-[#c2410c]">
                  {suggestion ? "did you mean " + suggestion.label + "?" : "not a word we know (yet)"}
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {suggestion && (
                  <Button
                    onClick={() => navigate("/" + suggestion.slug)}
                    className="rounded-full bg-cyan-400 px-6 font-semibold text-slate-950 hover:bg-cyan-300"
                    data-testid="not-found-suggestion"
                  >
                    Go to {suggestion.label}
                  </Button>
                )}
                <Button
                  variant={suggestion ? "outline" : "default"}
                  onClick={() => navigate("/")}
                  className={
                    suggestion
                      ? "rounded-full px-6 font-semibold"
                      : "rounded-full bg-cyan-400 px-6 font-semibold text-slate-950 hover:bg-cyan-300"
                  }
                >
                  Choose a year
                </Button>
                <Button variant="outline" onClick={() => navigate("/make")} className="rounded-full px-6 font-semibold">
                  Make a lesson
                </Button>
              </div>
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (progressReadyFor !== progressReadyKey) {
    return <Centered>Loading…</Centered>;
  }

  const { yearMeta, words } = yearState;
  const termStructure = yearMeta.termStructure || configState.yearsConfig.termStructure;
  const capabilities = yearMeta.capabilities || {};
  const accent = getYearAccent(yearSlug);

  // Only the "this week" view is a week page; the pooled "this term" and
  // "everything so far" views canonicalise back to the year page so they
  // don't compete with the week URLs in search.
  const displayWeek = routeWeek != null
    ? weeks.find((entry) => entry.week === weekInView) || weeks.find((entry) => entry.week === routeWeek)
    : null;
  const seoWeek = scope === "day" ? displayWeek : null;
  const seo = seoWeek ? weekSeo(yearMeta.label, seoWeek) : null;

  const pageTitle = seo ? seo.title : `${yearMeta.label} Spelling Practice | SPELL// STARS`;
  const pageDescription = seo
    ? seo.description
    : `Weekly ${yearMeta.label} spelling lists, quizzes, word searches and crosswords matched to the UK National Curriculum — listen, practise and test yourself for free.`;
  const canonicalUrl = seo
    ? weekUrl(yearSlug, seo.number)
    : `https://spell-stars.thebuddinglearner.com/${yearSlug}`;

  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      {/* Updates the existing <title>/description/canonical tags rather
          than appending duplicates -- see src/lib/pageMeta.js. */}
      <YearPageMeta title={pageTitle} description={pageDescription} canonical={canonicalUrl} />
      <SiteHeader />

      <div className="sheet-band px-6 pb-6 pt-24" style={{ borderColor: rgba(accent, 0.35) }}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="hidden sm:block" aria-hidden="true">
              <PageArt name="year" size={92} />
            </span>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: accent, boxShadow: `0 0 12px ${rgba(accent, 0.8)}` }} aria-hidden="true" />
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="mb-1 font-mono text-xs text-muted-foreground">
                <Link to="/" className="transition-colors hover:text-primary">All years</Link>
                <span aria-hidden="true"> / </span>
                <Link to={`/${yearSlug}`} className="transition-colors hover:text-primary">{yearMeta.label}</Link>
                {seo && (
                  <>
                    <span aria-hidden="true"> / </span>
                    <span className="text-foreground">Week {seo.number}</span>
                  </>
                )}
              </nav>
              <h1 className="on-rule-display font-display font-semibold text-foreground" data-testid="year-page-title">
                {seo
                  ? `${yearMeta.label} ${seoWeek.kind === "letters" ? "phonics" : "spelling list"} — Week ${seo.number}`
                  : `${yearMeta.label} spelling practice`}
              </h1>
              {seoWeek && (
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {capitalize(seoWeek.term)} term · {formatWeekCommencing(seoWeek.week)}
                </p>
              )}
              {seoWeek?.focus && (
                <p className="mt-1 type-body max-w-2xl text-sm text-muted-foreground">{seoWeek.focus}</p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2" data-testid="scope-options">
            {SCOPES.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                onClick={() => setScope(option.value)}
                className={
                  "rounded-full border-foreground/15 px-4 text-sm " +
                  (scope === option.value ? "" : "bg-foreground/5 text-muted-foreground hover:bg-foreground/10 hover:text-foreground")
                }
                style={
                  scope === option.value
                    ? { borderColor: accent, backgroundColor: rgba(accent, 0.15), color: accent }
                    : undefined
                }
                data-testid={"scope-option-" + option.value}
              >
                {option.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* A clear gap between the header band and the page's content. */}
      <div aria-hidden="true" className="h-6" />

      {scope !== "day" && !explainerDismissed && (
        <div className="sheet-solid border-b border-foreground/10 px-6 py-4" data-testid="scope-explainer">
          <div className="mx-auto flex max-w-7xl flex-wrap items-start gap-3 sm:items-center">
            <Info className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" style={{ color: accent }} aria-hidden="true" />
            <p className="type-body flex-1 text-sm text-muted-foreground">{SCOPE_EXPLAINERS[scope]}</p>
            <Button
              type="button"
              size="sm"
              onClick={handleDismissExplainer}
              className="shrink-0 rounded-full bg-foreground/10 px-4 text-xs font-semibold text-foreground hover:bg-foreground/20"
              data-testid="scope-explainer-dismiss"
            >
              Got it
            </Button>
          </div>
        </div>
      )}

      <main id="main" tabIndex={-1} className="outline-none space-y-6 py-8 pt-0">
        {scope === "day" ? (
          <DayScopeView
            weeks={weeks}
            currentWeek={currentWeek}
            onSelectWeek={handleSelectWeek}
            onAttempt={handleAttempt}
            onRevert={handleRevert}
            capabilities={capabilities}
            yearSlug={yearSlug}
          />
        ) : (
          <div className="mx-auto max-w-7xl px-6">
            <PooledScopeView
              words={words}
              scope={scope}
              currentWeek={currentWeek}
              count={count}
              setCount={setCount}
              selectedTerm={term}
              setSelectedTerm={setTerm}
              termStructure={termStructure}
              capabilities={capabilities}
              progress={progress}
              yearLabel={yearMeta.label}
              yearSlug={yearSlug}
              quizOpen={quizOpen}
              setQuizOpen={setQuizOpen}
              onAttempt={handleAttempt}
              accent={accent}
            />
          </div>
        )}
      </main>

      <BackupReminder />


      <SiteFooter />
      <LearnerGate />
    </div>
  );
}

function DayScopeView({ weeks, currentWeek, onSelectWeek, onAttempt, onRevert, capabilities, yearSlug }) {
  if (!weeks.length) {
    return (
      <div className="mx-auto max-w-7xl px-6">
        <div className="border border-amber-300/20 bg-amber-400/5 p-5 text-sm text-warning" data-testid="letter-only-empty-state">
          This year is about letter sounds, not full words yet — word practice and word search unlock
          once this year's words begin. (Letter-tile practice mode isn't built yet.)
        </div>
      </div>
    );
  }
  return (
    <WeekCarousel
      weeks={weeks}
      currentWeek={currentWeek}
      selectedWeek={currentWeek}
      onSelectWeek={onSelectWeek}
      onAttempt={onAttempt}
      onRevert={onRevert}
      capabilities={capabilities}
      yearSlug={yearSlug}
    />
  );
}

function PooledScopeView({
  words,
  scope,
  currentWeek,
  count,
  setCount,
  selectedTerm,
  setSelectedTerm,
  termStructure,
  capabilities,
  progress,
  yearLabel,
  yearSlug,
  quizOpen,
  setQuizOpen,
  onAttempt,
  accent,
}) {
  const currentTerm = termForWeek(currentWeek, termStructure);
  const activeTerm = selectedTerm ?? currentTerm;

  // Regenerate choreography, shared by both pooled scopes: fade the
  // current words out, hold on a scrambling-letters "graphic" for a
  // beat, then swap in the new words and let them fade in staggered
  // across the grid. "idle" | "out" | "scramble" | "in".
  const [regenPhase, setRegenPhase] = useState("idle");
  const runRegenerate = async (applyNewWords) => {
    if (regenPhase !== "idle") return;
    setRegenPhase("out");
    await wait(260);
    setRegenPhase("scramble");
    await wait(650);
    applyNewWords();
    setRegenPhase("in");
    await wait(750);
    setRegenPhase("idle");
  };

  // "All up to now"'s pool is resolved regardless of which scope is
  // actually active, so its random 20-word sample is ready the moment
  // the user flips to that tab.
  const allPoolRaw = useMemo(
    () => resolveScopePool(words, { scope: "all", currentWeek, termStructure }),
    [words, currentWeek, termStructure],
  );
  const allPool = useMemo(() => allPoolRaw.filter((w) => w.contentType !== "letter"), [allPoolRaw]);
  const [allWords, setAllWords] = useState(() => shuffle(allPool).slice(0, ALL_SCOPE_COUNT));

  // Reset both the term picker and the random word bank when the year
  // changes (not on every currentWeek tick — the word bank should stay
  // put until the user asks to Regenerate).
  useEffect(() => {
    setSelectedTerm(null);
    setAllWords(shuffle(allPool).slice(0, ALL_SCOPE_COUNT));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words]);

  const regenerateAll = () => runRegenerate(() => setAllWords(shuffle(allPool).slice(0, ALL_SCOPE_COUNT)));

  // Term pool, resolved unconditionally (same reasoning as allPool above)
  // so its hooks stay unconditional too.
  const termPoolRaw = useMemo(
    () => resolveScopePool(words, { scope: "term", currentWeek, termStructure, term: activeTerm }),
    [words, currentWeek, termStructure, activeTerm],
  );
  const termPool = useMemo(() => termPoolRaw.filter((w) => w.contentType !== "letter"), [termPoolRaw]);
  const [termWords, setTermWords] = useState(() =>
    selectSessionWords(termPool, { progress, sessionCaps: capabilities.sessionCaps, requestedCount: count, todayISOStr: todayISO() }),
  );

  // Re-pick (via the SRS engine, so due reviews still surface first)
  // whenever the term, word count, or underlying pool changes.
  useEffect(() => {
    setTermWords(
      selectSessionWords(termPool, { progress, sessionCaps: capabilities.sessionCaps, requestedCount: count, todayISOStr: todayISO() }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termPool, count]);

  // Regenerate button: a plain random resample of the same size, so
  // clicking it reliably swaps in a different set of words rather than
  // the SRS engine handing back the same top-ranked ones again.
  const regenerateTerm = () => runRegenerate(() => setTermWords(shuffle(termPool).slice(0, count)));

  if (scope === "term") {
    const isLetterOnly = termPoolRaw.length > 0 && termPool.length === 0;

    return (
      <div className="space-y-6 mt-8">
        <TermCarousel
          termStructure={termStructure}
          currentTerm={currentTerm}
          selectedTerm={activeTerm}
          onSelectTerm={setSelectedTerm}
          accent={accent}
        />

        {isLetterOnly ? (
          <LetterOnlyNotice />
        ) : termWords.length === 0 ? (
          <EmptyScopeNotice />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-mono text-xs text-muted-foreground" data-testid="term-scope-summary">
                {termWords.length} words selected for this session
              </div>
              <div className="flex items-center gap-2" data-testid="term-count-picker">
                <span className="font-mono text-sm text-muted-foreground">Words</span>
                {SESSION_COUNT_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCount(option)}
                    className={`hit-slop h-8 w-11 rounded-md border font-mono text-sm transition-colors duration-200 ${
                      count === option
                        ? "border-emerald-300 bg-emerald-300/15 text-success"
                        : "border-foreground/15 bg-foreground/5 text-muted-foreground hover:bg-foreground/10"
                    }`}
                    data-testid={`term-count-${option}`}
                  >
                    {option}
                  </button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={regenerateTerm}
                  disabled={regenPhase !== "idle"}
                  className="ml-1 h-8 rounded-full border-foreground/15 bg-foreground/5 px-3 text-xs text-muted-foreground hover:bg-foreground/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  data-testid="regenerate-term-words-button"
                >
                  <Shuffle className="h-3.5 w-3.5" /> Regenerate
                </Button>
                <PrintTermListButton words={termPool} term={activeTerm} yearLabel={yearLabel} />
              </div>
            </div>

            <WordListPreview words={termWords} testIdPrefix="term-word-list" accent={accent} phase={regenPhase} />
            <ScopeActionCards
              currentWeek={currentWeek}
              words={termWords}
              capabilities={capabilities}
              yearLabel={yearLabel}
              yearSlug={yearSlug}
              accent={accent}
              onStartPractice={() => setQuizOpen(true)}
            />
            <PracticeQuiz words={termWords} onAttempt={onAttempt} ttsRate={capabilities.ttsRate} open={quizOpen} onOpenChange={setQuizOpen} />
          </>
        )}
      </div>
    );
  }

  // scope === "all"
  const isLetterOnly = allPoolRaw.length > 0 && allPool.length === 0;

  return (
    <div className="space-y-6 mt-8">
      {isLetterOnly ? (
        <LetterOnlyNotice />
      ) : allWords.length === 0 ? (
        <EmptyScopeNotice />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono text-xs text-muted-foreground" data-testid="all-scope-summary">
              {allWords.length} of {allPool.length} words covered so far
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={regenerateAll}
              disabled={regenPhase !== "idle"}
              className="rounded-full border-foreground/15 bg-foreground/5 text-muted-foreground hover:bg-foreground/10 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
              data-testid="regenerate-words-button"
            >
              <Shuffle className="h-4 w-4" /> Regenerate
            </Button>
          </div>

          <WordListPreview words={allWords} testIdPrefix="all-word-list" accent={accent} phase={regenPhase} />
          <ScopeActionCards
              currentWeek={currentWeek}
            words={allWords}
            capabilities={capabilities}
            yearLabel={yearLabel}
            yearSlug={yearSlug}
            accent={accent}
            onStartPractice={() => setQuizOpen(true)}
          />
          <PracticeQuiz words={allWords} onAttempt={onAttempt} ttsRate={capabilities.ttsRate} open={quizOpen} onOpenChange={setQuizOpen} />
        </>
      )}
    </div>
  );
}

// Term picker — a row of three selectable cards (Autumn/Spring/Summer),
// the actual current term marked, defaulting selection to it. Scrolls
// horizontally on narrow screens rather than an Embla carousel — three
// fixed items don't need swipe physics, just a place to land on mobile.
function TermCarousel({ termStructure, currentTerm, selectedTerm, onSelectTerm, accent }) {
  return (
    <div className="flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible" data-testid="term-carousel">
      {TERM_ORDER.map((term) => {
        const range = termStructure?.[term]?.teachingWeeks;
        const active = selectedTerm === term;
        const isCurrent = term === currentTerm;
        return (
          <button
            key={term}
            type="button"
            onClick={() => onSelectTerm(term)}
            className={`press-soft min-w-[200px] flex-1 rounded-2xl border p-4 text-left transition-colors duration-200 ${active ? "" : "border-foreground/10 bg-foreground/[0.03] hover:border-foreground/20"}`}
            style={active ? { borderColor: rgba(accent, 0.6), backgroundColor: rgba(accent, 0.34) } : undefined}
            data-testid={`term-option-${term}`}
            aria-pressed={active}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-card font-display text-lg font-bold text-foreground">{TERM_LABELS[term]} term</span>
              {isCurrent && (
                <span className="shrink-0 rounded-full border border-emerald-300/40 bg-emerald-400/10 px-2 py-0.5 font-mono text-sm text-success" data-testid={`term-current-pill-${term}`}>
                  Current
                </span>
              )}
            </div>
            {range && (
              <div className="mt-1.5 font-mono text-sm text-muted-foreground">
                Weeks {range[0]}–{range[1]}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function LetterOnlyNotice() {
  return (
    <div className="border border-amber-300/20 bg-amber-400/5 p-5 text-sm text-warning" data-testid="letter-only-empty-state">
      This year is about letter sounds, not full words yet — word practice and word search unlock
      once this year's words begin. (Letter-tile practice mode isn't built yet.)
    </div>
  );
}

function EmptyScopeNotice() {
  return (
    <div className="border border-foreground/10 bg-foreground/[0.03] p-5 text-sm text-muted-foreground" data-testid="empty-scope-state">
      No words to show for this scope yet — try an earlier week.
    </div>
  );
}

// A component (rather than a hook call in YearPage) so it can live in the
// loaded-page branch with the other rendered content.
function YearPageMeta({ title, description, canonical }) {
  usePageMeta({ title, description, canonical });
  return null;
}

function Centered({ children }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-center text-muted-foreground">
      <div>{children}</div>
    </div>
  );
}
