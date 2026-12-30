import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Check, X, Star } from "lucide-react";
import { HandText } from "@/components/HandText";
import { useTheme } from "@/context/ThemeContext";
import { word } from "@/lib/handLetters";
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
          <h1 className="font-display text-[2.6rem] font-semibold leading-[1.15] text-foreground sm:text-6xl">
            <HandText write bold>Not on any of our lists.</HandText>
          </h1>

          {/* The joke belongs in the handwriting, where a mistake belongs,
              not in the typeset heading. Screen readers get the sentence
              spelt properly, and the address read out. */}
          <p className="mt-9 max-w-md">
            <span className="sr-only">
              We could not find a page at that address. You may have typed it wrongly.
            </span>
            <span aria-hidden="true" className="text-[clamp(1.25rem,6.3vw,1.75rem)] leading-snug text-foreground">
              <HandText hidden>You must</HandText> <Marked wrong="of" right="have" />{" "}
              <HandText hidden>typed it</HandText> <Marked wrong="rong" right="wrong" />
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

          <ChalkBoard />
        </div>

        {/* ---- the marked test ---- */}
        <div className="relative mx-auto w-full max-w-sm shrink-0" aria-hidden="true">
          <Star
            className="not-found-star absolute -left-6 -top-10 h-20 w-20 text-amber-400 sm:-left-16 sm:-top-14 sm:h-28 sm:w-28"
            fill="currentColor"
            strokeWidth={1}
          />
          <div className="hero-puzzle-card hero-puzzle-card--paper hero-puzzle-card--lined not-found-paper relative rounded-2xl p-6">
            <div className="flex items-baseline justify-between">
              <HandText hidden className="paper-ink text-2xl">Spelling test</HandText>
            </div>

            <ul className="hero-list mt-4">
              {words.map((text) => (
                <li key={text} className="hero-list-row">
                  <HandText hidden className="paper-ink text-xl">{text}</HandText>
                  <Check className="hero-tick" strokeWidth={3} />
                </li>
              ))}
              <li className="hero-list-row">
                <HandText hidden struck className="paper-slip text-xl">{shown}</HandText>
                <X className="h-4 w-4 flex-shrink-0 self-center text-[#c2410c]" strokeWidth={3} />
              </li>
            </ul>

            <p className="paper-fix mt-4 text-[1.35rem] leading-tight">
              <HandText hidden>{suggestion ? `did you mean ${suggestion.label}?` : "that one isn't a word!"}</HandText>
            </p>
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


/** The 404 itself, written up on the board in chalk. It sits in the gap
 *  under the text rather than on the test paper: a mark in the corner of
 *  a page is a score, and this is not one. Decorative -- the heading
 *  already says the page is missing. */
function ChalkBoard() {
  return (
    <div className="not-found-board mt-12" aria-hidden="true">
      <svg viewBox="0 0 420 200" className="h-auto w-full" role="presentation">
        <defs>
          <filter id="chalk-edge" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" seed="7" result="grain" />
            <feDisplacementMap in="SourceGraphic" in2="grain" scale="2.6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="chalk-dust" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="3" result="d" />
            <feColorMatrix in="d" type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.16" intercept="0" />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* chalk dust left on the board */}
        <rect x="0" y="0" width="420" height="200" filter="url(#chalk-dust)" />

        <Chalked text="404" y={78} size={5} width={2.2} />

        {/* the chalked rule under it, drawn as a slightly wobbly stroke */}
        <path
          d="M96 150 C 150 144, 268 156, 326 147"
          filter="url(#chalk-edge)"
          className="not-found-chalk-rule"
        />

        <Chalked text="page not found" y={166} size={1.5} width={1.7} />
      </svg>
    </div>
  );
}

/** A line of the board, centred. High contrast and dyslexia get plain type. */
function Chalked({ text, y, size, width }) {
  const { theme } = useTheme();
  if (theme === "highContrast" || theme === "dyslexia") {
    return (
      <text x="210" y={y + 10 * size} textAnchor="middle" fontSize={17 * size} className="not-found-chalk-plain">
        {text}
      </text>
    );
  }
  let x = 0;
  const words = text.split(" ").map((t) => {
    const drawn = word(t);
    const at = x;
    x += drawn.w + 6;
    return { ...drawn, at };
  });
  return (
    <g filter="url(#chalk-edge)" strokeWidth={width} className="not-found-chalk">
      <g transform={`translate(${210 - ((x - 6) * size) / 2} ${y}) scale(${size})`}>
        {words.map((w) => (
          <path key={w.at} transform={`translate(${w.at} 0)`} d={w.d.join("")} />
        ))}
      </g>
    </g>
  );
}

/** A word spelt wrong, with the right spelling written above it in the
 *  marking colour, the way a teacher corrects a line. */
function Marked({ wrong, right }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="absolute -top-[1.2em] left-1/2 w-max -translate-x-1/2 text-[0.8em] text-success">
        <HandText hidden>{right}</HandText>
      </span>
      <HandText hidden struck className="text-error">{wrong}</HandText>
    </span>
  );
}
