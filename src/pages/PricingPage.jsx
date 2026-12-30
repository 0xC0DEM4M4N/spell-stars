// /pricing: free during the launch, with the planned prices crossed out. The
// words and numbers live in content/pricing.js.
import { Check, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { HandText } from '@/components/HandText';
import { InfoPage } from '@/components/InfoPage';
import { CLASS_SIZE, LAUNCH_FREE, PLANS, PRICE_FAQS, SCHOOL_SIZES } from '@/content/pricing';

const cta =
  'inline-flex min-h-14 items-center justify-center rounded-full bg-[#0b1220] px-7 py-3 text-lg font-semibold text-white transition-transform hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring';

/** A price, scribbled out while everything is free. Read aloud as a sentence. */
function Price({ price, per, small = false }) {
  if (!LAUNCH_FREE) {
    return (
      <span className="font-bold text-foreground">
        {price} {per}
      </span>
    );
  }
  return (
    <span className="relative inline-block">
      <span className="sr-only">
        Planned price {price} {per}, free for now.
      </span>
      <s aria-hidden="true" className={`font-bold text-muted-foreground no-underline ${small ? 'text-lg' : 'text-5xl tracking-tight'}`}>
        {price}
      </s>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -inset-x-2 inset-y-0 h-full w-[calc(100%+1rem)] text-error"
        fill="none"
        stroke="currentColor"
        strokeWidth={small ? 2.5 : 4}
        strokeLinecap="round"
      >
        <path vectorEffect="non-scaling-stroke" d="M3 27C30 21 66 16 97 11C70 19 36 25 8 33C40 29 70 25 94 22" />
      </svg>
    </span>
  );
}

export default function PricingPage() {
  return (
    <InfoPage
      path="/pricing"
      title="Prices"
      description="Startling Spelling is free during the launch. Make an account now and keep one class free for ever. See the prices planned for later."
      heading={LAUNCH_FREE ? 'Free for now. Fair later.' : 'Fair, simple prices'}
      intro={
        LAUNCH_FREE
          ? 'Everything is free during our launch. Make an account before it ends and one class is yours to keep, free, for ever.'
          : 'Pick the plan that fits. No charge per child, and you can stop at any time.'
      }
    >
      {LAUNCH_FREE && (
        <section className="px-5 pb-8 sm:px-8" aria-labelledby="launch-heading">
          <div className="mx-auto grid max-w-7xl items-center gap-6 rounded-3xl border-2 border-[#0b1220] bg-[#fbbf24] p-6 text-[#0b1220] sm:p-9 md:grid-cols-[1fr_auto]" data-testid="launch-offer">
            <div>
              <h2 id="launch-heading" className="text-4xl leading-tight sm:text-5xl">
                <HandText write bold>One class, free for ever</HandText>
              </h2>
              <p className="mt-3 max-w-2xl text-lg leading-relaxed">
                That&apos;s up to {CLASS_SIZE} children, or your own family. Just make an account during the launch. It takes
                an email address, and no card details.
              </p>
            </div>
            <Link to="/account" className={cta} data-testid="pricing-account">
              Make a free account
            </Link>
          </div>
        </section>
      )}

      <section className="px-5 pb-10 sm:px-8" aria-labelledby="plans-heading">
        <div className="mx-auto max-w-7xl">
          <h2 id="plans-heading" className="font-display text-2xl font-bold text-foreground sm:text-3xl">
            {LAUNCH_FREE ? 'What we plan to charge after the launch' : 'Choose a plan'}
          </h2>
          {LAUNCH_FREE && (
            <p className="mt-2 max-w-2xl text-base text-foreground/80">
              Nobody pays these prices yet. We&apos;re showing them now so there are no surprises later.
            </p>
          )}
          <ul className="mt-6 grid gap-5 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <li
                key={plan.id}
                className="flex flex-col rounded-3xl border-2 border-foreground/80 bg-[hsl(var(--card-solid))] p-6 sm:p-7"
                data-testid={`plan-${plan.id}`}
              >
                <h3 className="font-display text-2xl font-bold text-foreground">{plan.name}</h3>
                <p className="mt-1 text-base text-muted-foreground">{plan.who}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <Price price={plan.price} per={plan.per} />
                  {LAUNCH_FREE && (
                    <span className="text-3xl text-success" aria-hidden="true">
                      <HandText hidden bold>Free for now</HandText>
                    </span>
                  )}
                </div>
                <p className="mt-2 text-base text-muted-foreground">
                  {LAUNCH_FREE ? 'Later: ' : ''}
                  {plan.price} {plan.per}, {plan.also}
                </p>
                <ul className="mt-6 space-y-2.5">
                  {plan.points.map((point) => (
                    <li key={point} className="flex gap-3 text-base text-foreground">
                      <Check className="mt-0.5 h-5 w-5 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />
                      {point}
                    </li>
                  ))}
                </ul>
                {LAUNCH_FREE && plan.keep && (
                  <p className="mt-auto pt-6 text-base font-semibold text-foreground">
                    <Star className="mr-2 inline h-5 w-5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    Join during the launch and this stays free
                  </p>
                )}
              </li>
            ))}
          </ul>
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
                  <th scope="col" className="py-2.5 text-right font-semibold">{LAUNCH_FREE ? 'Planned price a year' : 'Price a year'}</th>
                </tr>
              </thead>
              <tbody>
                {SCHOOL_SIZES.map((row) => (
                  <tr key={row.size} className="border-b border-foreground/25">
                    <th scope="row" className="py-3 pr-4 font-normal text-foreground">{row.size}</th>
                    <td className="py-3 pr-2 text-right">
                      <Price price={row.price} per="a year" small />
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
