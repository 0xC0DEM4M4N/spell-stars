import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { PlayCircle } from 'lucide-react';
import { revealOnScroll } from '@/lib/motion';

export const VIDEO_GUIDE_ID = 'make-your-own-video';

/**
 * "How to make your own lists" walkthrough. Lives on the landing page at
 * #make-your-own-video. The video is silent with burned-in captions, so it
 * needs no separate caption track.
 */
export function VideoGuide() {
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
        className="holo-card relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] p-6 sm:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <div className="font-mono text-xs text-primary">Watch how it works</div>
            <h2
              id="video-guide-heading"
              className="mt-3 max-w-xl type-section font-display text-3xl font-extrabold text-foreground sm:text-4xl"
            >
              Make your own spelling lists.
            </h2>
            <p className="mt-4 max-w-xl type-body text-base text-muted-foreground">
              A short walkthrough, about two and a half minutes: paste in this
              week&apos;s words, add meanings and sentences, print a session
              sheet, and set up the display and learners to suit your child.
              There is no sound, so it works anywhere.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                to="/make"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                data-testid="video-guide-cta"
              >
                <PlayCircle className="h-4 w-4" aria-hidden="true" />
                Make a lesson
              </Link>
            </div>
          </div>
          <video
            className="aspect-video w-full rounded-2xl border border-border bg-black shadow-sm"
            controls
            preload="none"
            playsInline
            poster="/videos/make-your-own-lists-poster.jpg"
            aria-label="Walkthrough: how to make your own spelling lists and customise the site"
            data-testid="video-guide-player"
          >
            <source src="/videos/make-your-own-lists.mp4" type="video/mp4" />
            Your browser can&apos;t play this video. You can find it at
            /videos/make-your-own-lists.mp4.
          </video>
        </div>
      </motion.div>
    </section>
  );
}
