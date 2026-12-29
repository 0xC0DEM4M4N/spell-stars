import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus } from 'lucide-react';
import { HandTitle } from '@/components/home/HandTitle';
import { useNarrow } from '@/components/home/usePencil';
import { KEY_FEATURES } from '@/content/siteContent';

const bodyOf = (feature, totalWords) =>
  typeof feature.body === 'function' ? feature.body({ totalWords }) : feature.body;

const MoreLink = ({ feature }) =>
  feature.to ? (
    <Link to={feature.to} className="home-link inline-block text-[1.1875rem] font-semibold">
      {feature.cta}
    </Link>
  ) : null;

/**
 * Everything the site does. Wide screens get a list beside an open exercise
 * book; on a phone each item opens underneath its own heading.
 */
export function FeatureBook({ totalWords }) {
  const narrow = useNarrow();
  const [open, setOpen] = useState(null);
  const active = KEY_FEATURES.find((f) => f.id === open) || KEY_FEATURES[0];

  return (
    <section id="whats-included" aria-labelledby="whats-included-heading" className="home-section" data-testid="key-features-section">
      <div className="home-inner">
        <HandTitle id="whats-included-heading" className="mb-5 md:mb-8">
          What you get
        </HandTitle>
        {narrow ? (
          <div className="home-rule-t">
            {KEY_FEATURES.map((f) => {
              const isOpen = f.id === open;
              return (
                <div key={f.id} className="home-rule-b">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`feature-${f.id}`}
                      onClick={() => setOpen(isOpen ? null : f.id)}
                      className="home-feature-row flex min-h-[3.375rem] w-full items-center justify-between gap-3 text-left text-lg"
                      data-on={isOpen}
                    >
                      {f.title}
                      {isOpen ? <Minus className="h-5 w-5 shrink-0" aria-hidden="true" /> : <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />}
                    </button>
                  </h3>
                  <div id={`feature-${f.id}`} hidden={!isOpen} className="pb-5">
                    <p className="home-sub mb-3 text-[1.0625rem] leading-relaxed">{bodyOf(f, totalWords)}</p>
                    <MoreLink feature={f} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-start gap-[4.25rem]">
            <div className="home-rule-t min-w-0 flex-1" role="group" aria-label="Choose a feature">
              {KEY_FEATURES.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={f.id === active.id}
                  onClick={() => setOpen(f.id)}
                  className="home-feature-row home-rule-b flex min-h-[2.875rem] w-full items-center text-left text-[1.1875rem]"
                  data-on={f.id === active.id}
                >
                  {f.title}
                </button>
              ))}
            </div>
            <div className="home-page min-w-0 flex-[1.2]" aria-live="polite" data-testid="feature-page">
              <h3 className="home-page-title font-bold">{active.title}</h3>
              <p className="home-sub text-[1.1875rem]">{bodyOf(active, totalWords)}</p>
              <MoreLink feature={active} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
