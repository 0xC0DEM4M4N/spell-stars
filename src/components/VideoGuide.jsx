import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { HandTitle } from '@/components/home/HandTitle';

export const VIDEO_GUIDE_ID = 'make-your-own-video';

// Two walkthroughs in the one space: the tour of the site first, the
// make-your-own-lists guide second. Both are silent with burned-in
// captions, so neither needs a caption track.
const VIDEOS = [
  {
    id: 'overview',
    tab: 'A tour of the site',
    title: 'A one-minute tour',
    body:
      "Pick a year, open this week's words, then practice, " +
      'a word search, a crossword, dictation, and the print sheets. No sound, ' +
      'so it plays anywhere.',
    src: '/videos/site-overview.mp4',
    poster: '/videos/site-overview-poster.jpg',
    label: 'A tour of Startling Spelling: choosing a year, practice, word search, crossword, dictation, printing and progress',
    cta: { to: '/#years', text: 'Choose your year' },
  },
  {
    id: 'make',
    tab: 'Make a lesson',
    title: 'Make lessons, and share a term of them',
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
      className="home-section home-band scroll-mt-20"
      aria-labelledby="video-guide-heading"
      data-testid="video-guide-section"
    >
      <div className="home-inner">
        <HandTitle id="video-guide-heading" className="mb-6 md:mb-8">
          See what a week looks like
        </HandTitle>
        <div className="grid gap-7 lg:grid-cols-[1fr_1.25fr] lg:items-center lg:gap-14">
          <div>
            <div
              className="mb-6 flex flex-wrap gap-2"
              role="tablist"
              aria-label="Choose a walkthrough"
              data-testid="video-guide-tabs"
            >
              {VIDEOS.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  role="tab"
                  id={`video-tab-${video.id}`}
                  aria-selected={video.id === activeId}
                  aria-controls={`video-panel-${video.id}`}
                  onClick={() => setActiveId(video.id)}
                  className="home-tab"
                  data-testid={`video-tab-${video.id}`}
                >
                  {video.tab}
                </button>
              ))}
            </div>
            <h3 className="text-2xl font-bold leading-tight tracking-tight md:text-[1.75rem]">{active.title}</h3>
            <p className="home-sub mb-6 mt-3 text-lg leading-relaxed">{active.body}</p>
            <Link to={active.cta.to} className="home-cta" data-testid="video-guide-cta">
              {active.cta.text}
            </Link>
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
              className="aspect-video w-full rounded-xl bg-[#101b31] lg:col-start-2 lg:row-start-1"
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
      </div>
    </section>
  );
}
