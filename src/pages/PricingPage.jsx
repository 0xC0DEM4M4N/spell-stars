// /pricing: the spring sign-up offer, with the planned prices crossed out. The
// dates, words and numbers live in content/pricing.js.
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HandText } from '@/components/HandText';
import { InfoPage } from '@/components/InfoPage';
import { BILLING, OFFER_ENDS_SHORT, OFFER_ENDS_TEXT, PLANS, PRICE_FAQS, SCHOOL_SIZES, offerIsOpen } from '@/content/pricing';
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

/** The spring offer, torn askew across the middle of the prices. The first time it is
 *  seen, a crack runs across the page and tears open. Still with reduced motion. */
function OfferBanner() {
  const strip = useRef(null);
  const [state, setState] = useState(() => ('IntersectionObserver' in window ? 'waiting' : 'open'));
  useEffect(() => {
    const el = strip.current;
    if (state !== 'waiting' || !el) return undefined;
    // How far each edge travels, so the tear can start closed.
    el.style.setProperty('--half', `${el.offsetHeight / 2 - 18}px`);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setState('tearing');
      },
      { threshold: 0.45 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [state]);

  return (
    <div className="torn-wrap" role="group" aria-labelledby="launch-heading">
      <div ref={strip} className="torn" data-state={state} data-testid="launch-offer">
        <TornEdge seed={421} />
        <div className="torn-body">
          <div className="torn-inner">
            <div>
              <p id="launch-heading" className="torn-title">
                <HandText bold>The whole site, free for life</HandText>
              </p>
              <p className="torn-text">
                Make an account by <strong>{OFFER_ENDS_TEXT}</strong>. It takes an email address, and no card details.
              </p>
            </div>
            <Link to="/account" className="torn-cta" data-testid="pricing-account">
              Make a free account
            </Link>
          </div>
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
      <section className="plans-section px-5 pb-10 sm:px-8" aria-labelledby="plans-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="plans-heading" className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            {OPEN ? `Planned prices for new accounts after ${OFFER_ENDS_SHORT}` : 'Choose a plan'}
          </h2>
          {OPEN && (
            <p className="mt-2 max-w-2xl text-base text-foreground/80">
              Nobody has paid these prices, and you won&apos;t either if you sign up in time. Choose how to see them:
            </p>
          )}
          <BillingSwitch value={billing} onChange={setBilling} />
          <p className="mt-3 max-w-2xl text-base text-foreground/80" aria-live="polite">
            {note}
          </p>
          {/* The strip comes first for anyone listening, and is laid across the cards by pricing.css. */}
          <div className={`plans ${OPEN ? 'plans--offer' : ''}`}>
            {OPEN && <OfferBanner />}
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
