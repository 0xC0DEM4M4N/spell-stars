import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { KEY_FEATURES, KEY_FEATURES_HEADING, KEY_FEATURES_LEDE } from "@/content/siteContent";
import { PRESS, SPRING, revealOnScroll } from "@/lib/motion";

const resolveBody = (feature, context) => (typeof feature.body === "function" ? feature.body(context) : feature.body);

function FeatureTile({ feature, index, context, span }) {
  const Icon = feature.icon;
  const big = Boolean(feature.big);

  const inner = (
    <>
      <span
        className={`flex shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ${big ? "h-14 w-14" : "h-11 w-11"}`}
        aria-hidden="true"
      >
        <Icon className={big ? "h-7 w-7" : "h-5 w-5"} />
      </span>
      <h3 className={`mt-5 type-card font-display font-extrabold text-foreground ${big ? "text-2xl" : "text-lg"}`}>{feature.title}</h3>
      <p className={`mt-2 type-body text-foreground/80 ${big ? "text-base" : "text-sm"}`}>{resolveBody(feature, context)}</p>
      {feature.to && (
        <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-primary">
          {feature.cta}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true" />
        </span>
      )}
    </>
  );

  const shape = big
    ? "border-primary/40 bg-card p-6 shadow-sm sm:p-7"
    : "border-border bg-card p-5 shadow-sm";
  const base = `group relative flex h-full flex-col rounded-3xl border ${shape}`;

  return (
    <motion.li
      {...revealOnScroll(index)}
      whileHover={feature.to ? { y: -4, transition: SPRING.settle } : undefined}
      whileTap={feature.to ? { ...PRESS, transition: SPRING.snappy } : undefined}
      className={span !== undefined ? span : big ? "sm:col-span-2 lg:col-span-4" : "lg:col-span-3"}
      data-testid={`key-feature-${feature.id}`}
    >
      {feature.to ? (
        <Link
          to={feature.to}
          className={`${base} transition-colors duration-300 hover:border-primary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
        >
          {inner}
        </Link>
      ) : (
        <div className={base}>{inner}</div>
      )}
    </motion.li>
  );
}

const ROTATE_MS = 5000;

/** A card in the rotating strip: same look as the grid tiles, without the scroll-reveal. */
function CarouselCard({ feature, context, focused }) {
  const Icon = feature.icon;
  const inner = (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground" aria-hidden="true">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-5 type-card font-display text-lg font-extrabold text-foreground">{feature.title}</h3>
      <p className="mt-2 type-body text-sm text-foreground/80">{resolveBody(feature, context)}</p>
      {feature.to && (
        <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold text-primary">
          {feature.cta}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </>
  );
  const base =
    "relative flex h-full flex-col rounded-3xl border bg-card p-5 transition-[border-color,box-shadow] duration-700 " +
    (focused
      ? "border-primary shadow-[0_0_0_1px_hsl(var(--primary)/0.6),0_0_0_6px_hsl(var(--primary)/0.14),0_12px_38px_hsl(var(--primary)/0.4)]"
      : "border-foreground/10 shadow-sm");
  return feature.to ? (
    <Link
      to={feature.to}
      tabIndex={focused ? 0 : -1}
      className={`${base} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background`}
    >
      {inner}
    </Link>
  ) : (
    <div className={base}>{inner}</div>
  );
}

/**
 * The smaller feature cards as a slow, looping strip: the focused card grows a
 * little, and one and a half cards on each side sit behind it, faded. It moves on by
 * itself, pauses when hovered or focused (or with the pause button), and
 * doesn't move at all if the person prefers reduced motion.
 */
function FeatureCarousel({ features, context }) {
  const { reducedMotion } = useTheme();
  const osReduced = typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const still = Boolean(reducedMotion || osReduced);
  const n = features.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false); // hovered or keyboard focus inside

  useEffect(() => {
    if (still || paused || hold || n < 2) return undefined;
    const id = setInterval(() => setActive((a) => (a + 1) % n), ROTATE_MS);
    return () => clearInterval(id);
  }, [still, paused, hold, n, active]);

  const go = (delta) => setActive((a) => (a + delta + n) % n);
  // Shortest way round the loop, so the strip wraps smoothly.
  const offsetOf = (i) => {
    let d = (i - active) % n;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  };

  return (
    <div
      className="relative left-1/2 mt-6 w-screen -translate-x-1/2"
      role="region"
      aria-roledescription="carousel"
      aria-label="More features"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      data-testid="key-features-carousel"
    >
      <div className="carousel-fade relative overflow-hidden py-6">
        <ul className="grid" aria-live={still || paused || hold ? "polite" : "off"}>
          {features.map((feature, i) => {
            const off = offsetOf(i);
            const isActive = off === 0;
            const near = Math.abs(off) <= 2;
            return (
              <li
                key={feature.id}
                aria-hidden={!isActive}
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${n}`}
                onClick={!isActive && near ? () => setActive(i) : undefined}
                className={`col-start-1 row-start-1 w-[70%] justify-self-center sm:w-[40%] lg:w-[23%] ${isActive ? "z-10" : near ? "cursor-pointer" : "pointer-events-none"}`}
                style={{
                  transform: `translateX(calc(${off} * (100% + 1.25rem))) scale(${isActive ? 1.06 : Math.abs(off) === 1 ? 0.94 : 0.9})`,
                  opacity: isActive ? 1 : Math.abs(off) === 1 ? 0.5 : near ? 0.28 : 0,
                  transition: still ? "none" : "transform 700ms cubic-bezier(0.22, 1, 0.36, 1), opacity 700ms ease",
                }}
                data-testid={`key-feature-${feature.id}`}
              >
                <div className={isActive || !near ? "" : "pointer-events-none"} inert={!isActive}>
                  <CarouselCard feature={feature} context={context} focused={isActive} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-2 flex items-center justify-center gap-3">
        <button type="button" onClick={() => go(-1)} aria-label="Previous feature" className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <div className="flex items-center" role="group" aria-label="Choose a feature">
          {features.map((feature, i) => (
            <button
              key={feature.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show ${feature.title}`}
              aria-current={i === active}
              className="group flex h-6 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              style={{ minWidth: "1.5rem" }}
            >
              <span
                aria-hidden="true"
                className={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${i === active ? "w-6 bg-primary" : "w-2.5 bg-foreground/25 group-hover:bg-foreground/40"}`}
              />
            </button>
          ))}
        </div>
        <button type="button" onClick={() => go(1)} aria-label="Next feature" className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
        {!still && (
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play automatic rotation" : "Pause automatic rotation"} className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground hover:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * "Why use it": the reasons to choose Startling Spelling, right under the hero.
 * The three things people ask about most (progress, moving between devices,
 * their own words) get the big tiles; the rest follow in a tighter grid.
 * The copy lives in content/siteContent.js.
 */
// The four the home page carries: the questions people ask before they
// start. Everything else is on How it works, which the section links to.
const SUMMARY_IDS = ["progress", "sync", "custom", "free"];

export function KeyFeatures({ totalWords, show = "tiles" }) {
  const context = { totalWords };
  const big = KEY_FEATURES.filter((f) => f.big);
  const rest = KEY_FEATURES.filter((f) => !f.big);
  const summary = SUMMARY_IDS.map((id) => KEY_FEATURES.find((f) => f.id === id)).filter(Boolean);

  // Four reasons on the home page, in one row, each one a plain tile. The
  // other eight are on How it works, where they were already written out.
  if (show === "summary") {
    return (
      <section
        id="whats-included"
        aria-labelledby="key-features-summary-heading"
        className="px-5 py-16 sm:px-8"
        data-testid="key-features-summary-section"
      >
        <div className="mx-auto max-w-7xl">
          <h2
            id="key-features-summary-heading"
            className="on-rule-section font-display font-semibold text-foreground"
          >
            {KEY_FEATURES_HEADING[0]}
          </h2>
          <ul
            className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            data-testid="key-features-list"
          >
            {summary.map((feature, i) => (
              <FeatureTile
                key={feature.id}
                feature={{ ...feature, big: false }}
                index={i}
                context={context}
                span=""
              />
            ))}
          </ul>
          <Link
            to="/how-it-works#features"
            className="mt-8 inline-flex items-center gap-2 text-base font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            data-testid="key-features-more-link"
          >
            Everything else it does
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    );
  }

  // The home page shows just the rotating strip of smaller cards; the big
  // tiles and the longer pitch live on How it works.
  if (show === "carousel") {
    return (
      <section
        id="whats-included"
        aria-labelledby="key-features-carousel-heading"
        className="sheet-band py-12"
        data-testid="key-features-carousel-section"
      >
        {/* Full width, so the writing lines stop at the band's edges. The
            margin rule is drawn back over it by .sheet-band. */}
        <div className="mx-auto max-w-7xl overflow-hidden px-5 sm:px-8">
          <h2
            id="key-features-carousel-heading"
            className="on-rule-section font-display font-semibold text-foreground"
          >
            {KEY_FEATURES_HEADING[0]}
          </h2>
          <FeatureCarousel features={KEY_FEATURES} context={context} />
        </div>
      </section>
    );
  }

  return (
    <section
      id="features"
      aria-labelledby="key-features-heading"
      className="relative overflow-hidden border-b border-foreground/10 px-5 py-16 sm:px-8 sm:py-20"
      data-testid="key-features-section"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl">
        <div className="font-mono text-xs text-primary">What's included</div>
        <h2 id="key-features-heading" className="mt-3 max-w-5xl type-display font-display text-4xl font-extrabold text-foreground sm:text-5xl lg:text-6xl">
          {KEY_FEATURES_HEADING.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </h2>
        <p className="mt-5 max-w-2xl type-body text-base text-muted-foreground sm:text-lg">{KEY_FEATURES_LEDE}</p>

        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12" data-testid="key-features-list">
          {big.map((feature, i) => (
            <FeatureTile key={feature.id} feature={feature} index={i} context={context} />
          ))}
        </ul>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/#years"
            className="group inline-flex items-center gap-3 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            data-testid="key-features-years-link"
          >
            Choose your year <ArrowDown className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-1" aria-hidden="true" />
          </Link>
          <Link
            to="/make?tab=words"
            className="inline-flex items-center gap-2 rounded-full border border-foreground/20 px-6 py-3 font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            data-testid="key-features-custom-link"
          >
            Make your own lesson
          </Link>
        </div>
      </div>
    </section>
  );
}
