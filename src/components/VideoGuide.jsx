import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { revealOnScroll } from '@/lib/motion';

export const VIDEO_GUIDE_ID = 'make-your-own-video';

// Two walkthroughs in the one space: the tour of the site first, the
// make-your-own-lists guide second. Both are silent with burned-in
// captions, so neither needs a caption track.
const VIDEOS = [
  {
    id: 'overview',
    tab: 'A tour of the site',
    title: 'See what a week looks like.',
    body:
      "A minute long: pick a year, open this week's words, then practice, " +
      'a word search, a crossword, dictation, and the print sheets. No sound, ' +
      'so it plays anywhere.',
    src: '/videos/site-overview.mp4',
    poster: '/videos/site-overview-poster.jpg',
    label: 'A tour of SPELL// STARS: choosing a year, practice, word search, crossword, dictation, printing and progress',
    cta: { to: '/#years', text: 'Choose your year' },
  },
  {
    id: 'make',
    tab: 'Make a lesson',
    title: 'Make lessons, and share a term of them.',
    body:
      "A minute and a half: paste in any list of words, let the AI write a meaning " +
      'and an example sentence for each, check what it wrote, then gather the ' +
      "lessons into a series and share the whole term with one link. No sound either.",
    src: '/videos/make-your-own-lists.mp4',
    poster: '/videos/make-your-own-lists-poster.jpg',
    label: 'Walkthrough: making lessons from your own words, AI meanings and checking them, gathering lessons into a series, sharing it, and showing only your own lists',
    cta: { to: '/make', text: 'Make a lesson' },
  },
];

export function VideoGuide() {
  const [activeId, setActiveId] = useState(VIDEOS[0].id);
  const active = VIDEOS.find((v) => v.id === activeId) || VIDEOS[0];

  // Arriving on /#make-your-own-video from another page: the section only
  // exists after the page has rendered, so the browser's own jump misses it.
  useEffect(() => {
    if (window.location.hash !== `#${VIDEO_GUIDE_ID}`) return undefined;
    const t = setTimeout(() => {
      document.getElementById(VIDEO_GUIDE_ID)?.scrollIntoView({ block: 'start' });
    }, 400);
    return () => clearTimeout(t);
  }, []);

  return (
    <section
      id={VIDEO_GUIDE_ID}
      className="scroll-mt-24 px-5 pb-16 sm:px-8"
      aria-labelledby="video-guide-heading"
      data-testid="video-guide-section"
    >
      <motion.div
        {...revealOnScroll(0)}
        className="sheet-solid relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-border p-6 sm:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Choose a walkthrough"
              data-testid="video-guide-tabs"
            >
              {VIDEOS.map((video) => {
                const current = video.id === activeId;
                return (
                  <button
                    key={video.id}
                    type="button"
                    role="tab"
                    id={`video-tab-${video.id}`}
                    aria-selected={current}
                    aria-controls={`video-panel-${video.id}`}
                    onClick={() => setActiveId(video.id)}
                    className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
                      current
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border text-foreground hover:border-primary/60'
                    }`}
                    data-testid={`video-tab-${video.id}`}
                  >
                    {video.tab}
                  </button>
                );
              })}
            </div>
            <h2
              id="video-guide-heading"
              className="on-rule-section mt-6 max-w-xl font-display font-semibold text-foreground"
            >
              {active.title}
            </h2>
            <p className="mt-4 max-w-xl type-body text-base text-muted-foreground min-h-[8rem]">
              {active.body}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to={active.cta.to}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                data-testid="video-guide-cta"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                {active.cta.text}
              </Link>
            </div>
          </div>
          {/* One player per video rather than a swapped source: a browser
              keeps the old frame when only the <source> changes. */}
          {VIDEOS.map((video) => (
            <video
              key={video.id}
              id={`video-panel-${video.id}`}
              role="tabpanel"
              aria-labelledby={`video-tab-${video.id}`}
              hidden={video.id !== activeId}
              className="aspect-video w-full rounded-2xl border border-border bg-black shadow-sm lg:col-start-2 lg:row-start-1"
              controls
              preload="none"
              playsInline
              poster={video.poster}
              aria-label={video.label}
              data-testid={video.id === 'make' ? 'video-guide-player' : `video-player-${video.id}`}
            >
              <source src={video.src} type="video/mp4" />
              Your browser can&apos;t play this video. You can find it at {video.src}.
            </video>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
