import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Check, X, Star } from "lucide-react";
import programme from "@/data/programme.json";
import { YEAR_ORDER, YEAR_ACCENTS, getYearDepth } from "@/lib/yearTheme";

// The 404. A spelling site should lose a page the way a spelling test
// loses a mark: the address that was typed is written out as the last
// answer on a marked test, crossed through, with the mark in the corner
// reading 404 instead of a score.
//
// The three words above it are real -- this week's list from the
// programme -- so the page shows the product even while apologising.
//
// The paper is decorative: everything it says is said in words in the
// column beside it, and that column is what a screen reader reads.

const weekWords = () => {
  const weeks = programme.weeks || [];
  const current = weeks.find((w) => w.week === programme.currentWeek) || weeks[0] || {};
  return (current.words || [])
    .map((w) => (typeof w === "string" ? w : w.text))
    .filter((w) => w && w.length <= 9)
    .slice(0, 3);
};

export default function NotFoundSheet({ typed, suggestion, years }) {
  const words = useMemo(weekWords, []);
  const shown = (typed || "").slice(0, 16) || "?";
  const yearLinks = useMemo(() => {
    const bySlug = new Map((years || []).map((y) => [y.slug, y]));
    return YEAR_ORDER.map((slug) => bySlug.get(slug)).filter(Boolean);
  }, [years]);

  return (
    <div className="not-found-wash">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_auto] lg:gap-16 lg:py-20">
        <div className="min-w-0">
          <h1 className="on-rule-display font-display font-semibold text-foreground">
            Not on any of our lists.
          </h1>

          {/* The joke belongs in the handwriting, where a mistake belongs,
              not in the typeset heading. Screen readers get the sentence
              spelt properly, and the address read out. */}
          <p className="mt-9 max-w-md">
            <span className="sr-only">
              We could not find a page at that address. You may have typed it wrongly.
            </span>
            <span aria-hidden="true" className="hero-hand text-[1.9rem] leading-snug text-[#1f3a4d]">
              You must <Marked wrong="of" right="have" /> typed it{" "}
              <Marked wrong="rong" right="wrong" />.
            </span>
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            {suggestion && (
              <Link
                to={`/${suggestion.slug}`}
                className="rounded-full bg-cyan-400 px-6 py-2.5 font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
                data-testid="not-found-suggestion"
              >
                Go to {suggestion.label}
              </Link>
            )}
            <Link
              to="/make"
              className={
                suggestion
                  ? "rounded-full border border-border bg-background px-6 py-2.5 font-semibold text-foreground transition-colors hover:bg-muted"
                  : "rounded-full bg-cyan-400 px-6 py-2.5 font-semibold text-slate-950 transition-colors hover:bg-cyan-300"
              }
            >
              Make a lesson
            </Link>
          </div>
        </div>

        {/* ---- the marked test ---- */}
        <div className="relative mx-auto w-full max-w-sm shrink-0" aria-hidden="true">
          <Star
            className="not-found-star absolute -left-6 -top-10 h-20 w-20 text-amber-400 sm:-left-16 sm:-top-14 sm:h-28 sm:w-28"
            fill="currentColor"
            strokeWidth={1}
          />
          <div className="hero-puzzle-card hero-puzzle-card--paper hero-puzzle-card--lined not-found-paper relative rounded-2xl p-6">
            <div className="flex items-baseline justify-between pr-16">
              <span className="hero-hand text-2xl">Spelling test</span>
            </div>

            <ul className="hero-list mt-4">
              {words.map((word) => (
                <li key={word} className="hero-list-row">
                  <span className="hero-hand">{word}</span>
                  <Check className="hero-tick" strokeWidth={3} />
                </li>
              ))}
              <li className="hero-list-row">
                <span className="hero-hand hero-slip line-through decoration-[#c2410c] decoration-2">
                  {shown}
                </span>
                <X className="h-4 w-4 flex-shrink-0 self-center text-[#c2410c]" strokeWidth={3} />
              </li>
            </ul>

            <p className="hero-hand hero-fix mt-4 text-[1.35rem] leading-tight">
              {suggestion ? `did you mean ${suggestion.label}?` : "that one isn't a word!"}
            </p>

            <span className="not-found-mark" aria-hidden="true">
              404
            </span>
          </div>
        </div>
      </div>

      {/* ---- the way out, in the years' own colours ---- */}
      {yearLinks.length > 0 && (
        <div className="mx-auto max-w-6xl px-5 pb-16 sm:px-8 lg:pb-20">
          <p className="text-sm font-medium text-muted-foreground">Or start from a year</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {yearLinks.map((year) => (
              <Link
                key={year.slug}
                to={`/${year.slug}`}
                className={`not-found-chip rounded-full px-5 py-2.5 font-semibold ${
                  getYearDepth(year.slug) >= 4 ? "text-white" : "text-slate-900"
                }`}
                style={{ backgroundColor: YEAR_ACCENTS[year.slug] }}
              >
                {year.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** A word spelt wrong, with the right spelling written above it in the
 *  marking colour, the way a teacher corrects a line. */
function Marked({ wrong, right }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="absolute -top-[1.15em] left-1/2 w-max -translate-x-1/2 text-[0.7em] font-bold text-[#0f766e]">
        {right}
      </span>
      <span className="text-[#c2410c] line-through decoration-[#c2410c]/60 decoration-2">{wrong}</span>
    </span>
  );
}
