// /terms — the rules for using Startling Spelling, in plain English.
//
// THIS IS A DRAFT. It has not been reviewed by a lawyer. Fill in the two
// placeholders below and have it checked before relying on it, especially if
// the site ever takes payments, lets people post content, or gets aimed at
// children directly.
import { Link } from 'react-router-dom';
import { InfoPage } from '@/components/InfoPage';
import { MIN_AGE } from '@/lib/ageGate';

// Shown on the page as written.
const OPERATOR = 'HRedmond';
const JURISDICTION = 'England and Wales';
const UPDATED = '10 December 2026';

const card = 'holo-card relative rounded-2xl p-5 sm:p-6';
const h2 = 'type-card font-display text-xl font-bold text-foreground';
const p = 'mt-2 type-body text-sm leading-relaxed text-muted-foreground';
const ul = 'mt-3 list-disc space-y-1.5 pl-5 type-body text-sm leading-relaxed text-muted-foreground';
const link = 'underline underline-offset-2 hover:text-primary';

export default function TermsPage() {
  return (
    <InfoPage
      path="/terms"
      title="Terms of use"
      description="The rules for using Startling Spelling: who can use it, what the free site and optional account include, and what we ask in return."
      eyebrow="The rules"
      heading="Terms of use, in plain English"
      intro="Startling Spelling is free to use. These are the ground rules for using it. By using the site you agree to them."
    >
      <section className="px-5 pb-10 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className={card}>
            <h2 className={h2}>Who runs the site</h2>
            <p className={p}>
              Startling Spelling is run by {OPERATOR}. To get in touch, use the{' '}
              <Link to="/feedback" className={link}>
                feedback page
              </Link>
              .
            </p>
          </div>

          <div className={card}>
            <h2 className={h2}>Using the site</h2>
            <ul className={ul}>
              <li>
                The site is made for children to practise spelling, with a parent or teacher in charge. You can use it
                without an account.
              </li>
              <li>It is free for use at home and in school. Please don't copy the site or sell it on as your own.</li>
              <li>Please don't try to break it, overload it, or get into parts of it that aren't meant for you.</li>
              <li>
                The word lists follow the national curriculum for England, but we can't promise they match your school's
                own list or that they are free from mistakes. Check them against what your school sets.
              </li>
            </ul>
          </div>

          <div className={card}>
            <h2 className={h2}>Accounts</h2>
            <ul className={ul}>
              <li>
                An account is optional and only for people aged {MIN_AGE} or over. We ask when you were born before you
                sign in, and we don't keep the answer.
              </li>
              <li>An account keeps your lessons and series in step across your devices. Practice progress stays on the device.</li>
              <li>
                You can delete your account and everything we hold for it at any time on the{' '}
                <Link to="/account" className={link}>
                  account page
                </Link>
                .
              </li>
              <li>Keep your sign-in emails to yourself. You are responsible for what happens with your account.</li>
            </ul>
          </div>

          <div className={card}>
            <h2 className={h2}>Your lessons and what you type in</h2>
            <p className={p}>
              The lessons, words and notes you make are yours. We only keep them if you make an account or use the AI
              buttons, as the{' '}
              <Link to="/privacy" className={link}>
                privacy page
              </Link>{' '}
              explains. Please don't use real children's names or other personal details as spelling words or in feedback.
            </p>
            <p className={p}>
              AI sentences and meanings, where they are switched on, are written by a computer and can be wrong. They are
              marked so you can check them. Read them before you put them in front of a child.
            </p>
          </div>

          <div className={card}>
            <h2 className={h2}>Things that can go wrong</h2>
            <ul className={ul}>
              <li>The site is provided as it is, with no guarantee that it will always be available or error-free.</li>
              <li>
                Practice and lessons are saved in your browser, which can lose them if its data is cleared. Use the{' '}
                <Link to="/sync" className={link}>
                  save page
                </Link>{' '}
                to keep a backup.
              </li>
              <li>
                We aren't responsible for losses that come from using the site, except where the law says we can't limit
                that, such as for death or personal injury caused by negligence, or for fraud.
              </li>
              <li>We may change or stop any part of the site. We'll update this page if the rules change.</li>
            </ul>
          </div>

          <div className={card}>
            <h2 className={h2}>Law</h2>
            <p className={p}>
              These terms are governed by the law of {JURISDICTION}. If you are a consumer, you also keep any rights that
              the law of the place you live gives you.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">Last updated {UPDATED}.</p>
          </div>
        </div>
      </section>
    </InfoPage>
  );
}
