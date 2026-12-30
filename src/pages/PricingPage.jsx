// /pricing: the spring sign-up offer, with the planned prices crossed out. The
// dates, words and numbers live in content/pricing.js.
import { useLayoutEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HandText } from '@/components/HandText';
import { InfoPage } from '@/components/InfoPage';
import { BILLING, OFFER_ENDS_SHORT, OFFER_ENDS_TEXT, PLANS, PRICE_FAQS, SCHOOL_SIZES, compareLine, offerIsOpen, yearlySaving } from '@/content/pricing';
import '@/styles/pricing.css';

const OPEN = offerIsOpen();

/** A torn paper edge: an uneven line, the same every time. `lift` raises it, for the paler
 *  layer of paper that shows where a tear has pulled the coloured surface away. */
function tear(seed, lift) {
  let n = seed;
  const random = () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
  let y = 16;
  let d = 'M0 40V16';
  for (let x = 0; x < 2400; ) {
    x += 5 + random() * 15;
    y = Math.min(27, Math.max(7, y + (random() - 0.5) * 9));
    d += `L${x.toFixed(1)} ${(y - lift - random() * lift * 0.9).toFixed(1)}`;
  }
  return `${d}V40Z`;
}

function TornEdge({ seed, bottom = false }) {
  return (
    <svg className={`torn-edge ${bottom ? 'torn-edge--bottom' : ''}`} viewBox="0 0 2400 40" aria-hidden="true" focusable="false">
      <path className="torn-fibre" d={tear(seed, 5)} />
      <path className="torn-face" d={tear(seed, 0)} />
    </svg>
  );
}

// Closing the strip lasts for this visit.
const CLOSED_KEY = 'spellstars.offerClosed';
const wasClosed = () => {
  try {
    return window.sessionStorage.getItem(CLOSED_KEY) === 'true';
  } catch (err) {
    return false;
  }
};

/** The spring offer: a crack runs across the screen as the page opens and tears apart, then
 *  the strip stays put while the prices scroll beneath it. Still with reduced motion. Where it
 *  would hide too much (a short window, or very large text) it sits in the page instead. */
function OfferBanner({ onClose }) {
  const strip = useRef(null);
  const [state, setState] = useState('waiting');
  const [pinned, setPinned] = useState(true);
  useLayoutEffect(() => {
    const el = strip.current;
    const fit = () => setPinned(el.offsetHeight < window.innerHeight * 0.42);
    // Tabbing to something behind the strip brings it out just below.
    const reveal = () => {
      const at = document.activeElement;
      if (!at || el.contains(at) || getComputedStyle(el.parentElement).position !== 'fixed') return;
      const box = (at.closest('label') || at).getBoundingClientRect();
      const cover = el.getBoundingClientRect();
      if (box.top < cover.bottom && box.bottom > cover.top) window.scrollBy({ top: box.top - cover.bottom - 12, behavior: 'instant' });
    };
    const onKey = (event) => {
      if (event.key === 'Tab') setTimeout(reveal, 60);
    };
    fit();
    // How far each edge travels, so the tear can start closed.
    el.style.setProperty('--half', `${el.offsetHeight / 2 - 18}px`);
    const start = setTimeout(() => setState('tearing'), 350);
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    window.addEventListener('resize', fit);
    window.addEventListener('keyup', onKey);
    return () => {
      clearTimeout(start);
      observer.disconnect();
      window.removeEventListener('resize', fit);
      window.removeEventListener('keyup', onKey);
    };
  }, []);

  const close = () => {
    try {
      window.sessionStorage.setItem(CLOSED_KEY, 'true');
    } catch (err) {
      // It still closes; it will just be back on the next page load.
    }
    setState('closing');
    const still = document.documentElement.dataset.reducedMotion === 'true';
    setTimeout(onClose, still ? 0 : 180);
  };

  return (
    <div className="torn-wrap" data-pinned={pinned} role="group" aria-labelledby="launch-heading">
      <div ref={strip} className="torn" data-state={state} data-testid="launch-offer">
        <TornEdge seed={421} />
        <div className="torn-body">
          <div className="torn-inner">
            <div>
              <p id="launch-heading" className="torn-title">
                <HandText bold>The whole site, free for life</HandText>
              </p>
              <p className="torn-text">
                Make an account by <strong>{OFFER_ENDS_TEXT}</strong>. No card details needed.
              </p>
            </div>
            <Link to="/account" className="torn-cta" data-testid="pricing-account">
              Make a free account
            </Link>
          </div>
          <button type="button" className="torn-close" onClick={close} aria-label="Close this offer" data-testid="launch-offer-close">
            <X className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
        <TornEdge seed={977} bottom />
      </div>
    </div>
  );
}

/** Per month, per year or lifetime: one choice for every price on the page. */
function BillingSwitch({ value, onChange }) {
  return (
    <fieldset className="mt-6">
      <legend className="sr-only">How would you like to pay?</legend>
      <div className="billing">
        {BILLING.map((option) => (
          <label key={option.id} className="billing-option">
            <input
              type="radio"
              name="billing"
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
              className="sr-only"
              data-testid={`billing-${option.id}`}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A planned price in the table, struck through while the offer is open. */
function StruckPrice({ price, per }) {
  if (!OPEN) return <span className="font-bold text-foreground">{price}</span>;
  return (
    <>
      <span className="sr-only">
        Planned price {price} {per}.
      </span>
      <s aria-hidden="true" className="text-lg font-bold text-foreground decoration-[hsl(var(--color-error))] decoration-2">
        {price}
      </s>
    </>
  );
}

export default function PricingPage() {
  const [billing, setBilling] = useState('life');
  const [showOffer, setShowOffer] = useState(() => OPEN && !wasClosed());
  const heading = useRef(null);
  const closeOffer = () => {
    setShowOffer(false);
    // The button that had focus has gone, so carry on from the prices.
    heading.current?.focus({ preventScroll: true });
  };
  const { per, note } = BILLING.find((option) => option.id === billing);
  return (
    <InfoPage
      path="/pricing"
      title="Prices"
      description="Sign up to Startling Spelling this spring and the whole site is free for life. See the prices planned for new accounts after that."
      heading="Fair, simple prices"
      intro={
        OPEN
          ? "Here's what Startling Spelling will cost. Sign up this spring and you will never pay it."
          : 'Pick the plan that fits. No charge per child, and you can stop at any time.'
      }
    >
      {showOffer && <OfferBanner onClose={closeOffer} />}
      <section className="px-5 pb-10 sm:px-8" aria-labelledby="plans-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="plans-heading" ref={heading} tabIndex={-1} className="outline-none font-display text-2xl font-bold text-foreground sm:text-3xl">
            {OPEN ? `Planned prices for new accounts after ${OFFER_ENDS_SHORT}` : 'Choose a plan'}
          </h2>
          {OPEN && (
            <p className="mt-2 max-w-2xl text-base text-foreground/80">
              Nobody has paid these prices, and you won&apos;t either if you{' '}
              <Link to="/account" className="font-semibold text-foreground underline underline-offset-4">
                make a free account
              </Link>{' '}
              by {OFFER_ENDS_SHORT}. Choose how to see them:
            </p>
          )}
          <BillingSwitch value={billing} onChange={setBilling} />
          <p className="mt-3 max-w-2xl text-base text-foreground/80" aria-live="polite">
            {note}
          </p>
          <div className="plans">
            <ul>
              {PLANS.map((plan) => (
                <li key={plan.id} className="plan" data-testid={`plan-${plan.id}`}>
                  <div className="plan-top">
                    <h3 className="font-display text-2xl font-bold text-foreground">{plan.name}</h3>
                    <p className="mt-1 text-base text-muted-foreground">{plan.who}</p>
                    <p className="plan-price" aria-hidden={OPEN}>
                      {plan.price[billing]}
                    </p>
                  </div>
                  <div className="plan-rest">
                    <p className="text-lg font-semibold text-foreground">
                      {OPEN ? `After ${OFFER_ENDS_SHORT}: ` : ''}
                      {plan.from ? 'from ' : ''}
                      {plan.price[billing]} {per}
                    </p>
                    <p className="mt-1 text-base font-medium text-success" data-testid={`saving-${plan.id}`}>
                      {compareLine(plan.price, billing)}
                    </p>
                    <ul className="mt-4 space-y-2.5">
                      {plan.points.map((point) => (
                        <li key={point} className="flex gap-3 text-base text-foreground">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="px-5 pb-10 sm:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">Whole school, by size</h2>
            <table className="mt-4 w-full text-left text-base">
              <thead>
                <tr className="border-b-2 border-foreground/80">
                  <th scope="col" className="py-2.5 pr-4 font-semibold">Children on roll</th>
                  <th scope="col" className="py-2.5 text-right font-semibold">{OPEN ? 'Planned price' : 'Price'}, {BILLING.find((option) => option.id === billing).label.toLowerCase()}</th>
                </tr>
              </thead>
              <tbody>
                {SCHOOL_SIZES.map((row) => (
                  <tr key={row.size} className="border-b border-foreground/25">
                    <th scope="row" className="py-3 pr-4 font-normal text-foreground">{row.size}</th>
                    <td className="py-3 pr-2 text-right">
                      <StruckPrice price={row.price[billing]} per={per} />
                      {billing === 'year' && <span className="block text-base text-success">Save {yearlySaving(row.price)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">Good to know</h2>
            <dl className="mt-4 space-y-5">
              {PRICE_FAQS.map(({ q, a }) => (
                <div key={q}>
                  <dt className="text-lg font-semibold text-foreground">{q}</dt>
                  <dd className="mt-1 text-base leading-relaxed text-foreground/80">{a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>
    </InfoPage>
  );
}
