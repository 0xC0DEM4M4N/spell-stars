// /privacy — what the site keeps, where, and who can see it. Written in plain
// English. Keep it in step with what the site really does: if you add
// something that stores or sends personal data, update this page.
import { Link } from 'react-router-dom';
import { InfoPage } from '@/components/InfoPage';
import { accountsConfigured } from '@/lib/supabaseClient';
import { activeSubprocessors } from '@/legal/subprocessors';

const UPDATED = '18 December 2026';

const card = 'holo-card relative rounded-2xl p-5 sm:p-6';
const h2 = 'type-card font-display text-xl font-bold text-foreground';
const p = 'mt-2 type-body text-sm leading-relaxed text-muted-foreground';
const ul = 'mt-3 list-disc space-y-1.5 pl-5 type-body text-sm leading-relaxed text-muted-foreground';
const link = 'underline underline-offset-2 hover:text-primary';

// Matches the dictation "Write with AI" button, which only exists when the
// site has been built with this switched on (see functions/api/dictation.js).
const aiDictationOn = process.env.REACT_APP_DICTATION_AI === 'true';

export default function PrivacyPage() {
  return (
    <InfoPage
      path="/privacy"
      title="Privacy"
      description="What Startling Spelling keeps on your device, what an optional account stores, what the optional AI dictation button sends, and what the site's analytics collect."
      eyebrow="Your data"
      heading="Privacy, in plain English"
      intro="Most of what you do on Startling Spelling stays on your own device. This page says what is kept, where, and what you can do about it."
    >
      <section className="px-5 pb-10 sm:px-8">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className={card}>
            <h2 className={h2}>The short version</h2>
            <ul className={ul}>
              <li>You don't need an account. Practice, lessons and series are kept in your browser.</li>
              <li>
                {accountsConfigured()
                  ? "An optional free account keeps your lessons and series in step across your devices. It stores your email address and those lessons. Nothing else."
                  : "An optional account, to use lessons on more than one device, is on its way. This page will be kept up to date when it arrives."}
              </li>
              <li>We don't ask for a child's name, and we don't sell your data or show advertising.</li>
              <li>Visit counting (Google Analytics and Cloudflare Web Analytics) only runs if you say yes in the cookie banner.</li>
            </ul>
          </div>

          <div className={card}>
            <h2 className={h2}>What stays on your device</h2>
            <p className={p}>
              Your practice progress, badges, settings (like text size and theme), lessons, series, Find
              your level results and any learner names you add are saved in your browser's own storage. They don't come to us. That's why clearing your browser's
              data removes them, and why the{' '}
              <Link to="/sync" className={link}>
                save page
              </Link>{' '}
              can back them up to a file, link or QR code that you keep.
            </p>
            <p className={p}>
              Learner names, if you add them, are only labels on your device. A backup file, link or QR code contains
              whatever you chose to back up, so keep it as private as you'd keep a photo of your child's work. A shared
              lesson link carries the lesson's words inside the link itself, after the <span className="font-mono">#</span>
              , which browsers don't send to our servers. A shared series link works the same way, and also carries the
              series and lesson names, so check those for children's names before you send it.
            </p>
          </div>

          <div className={card} data-testid="privacy-account">
            <h2 className={h2}>If you make an account</h2>
            <p className={p}>An account is optional and for adults. When you make one:</p>
            <ul className={ul}>
              <li>
                We store your <strong>email address</strong> and a copy of your <strong>lessons and series</strong> (their
                names and words), so they can follow you to your other devices.
              </li>
              <li>We don't store a password. You sign in with a link we email you.</li>
              <li>Practice progress, badges and learner names are not uploaded.</li>
              <li>
                The account service is run for us by Supabase, which keeps the data on its servers and sends the sign-in
                emails.
              </li>
              <li>We use your email only to let you sign in. We don't send marketing.</li>
            </ul>
            <p className={p}>
              You can delete your online copy, or the whole account, on the{' '}
              <Link to="/account" className={link}>
                account page
              </Link>
              . That removes your email and everything we stored. Lessons on your own devices stay.
            </p>
          </div>

          {aiDictationOn && (
            <div className={card} data-testid="privacy-ai">
              <h2 className={h2}>Dictation and AI sentences</h2>
              <p className={p}>
                Dictation reads sentences aloud using your device's own voice, and that stays on your device. The optional{' '}
                <strong>Write an AI story</strong> button is different: when you press it, the lesson's words are sent to an AI
                service (Cloudflare's Workers AI) that writes the sentences.
              </p>
              <ul className={ul}>
                <li>
                  The <strong>Add meanings with AI</strong> button on a lesson of your own works the same way: the lesson's words
                  that have no meaning yet are sent to the AI, and the meanings come back to your lesson. They are not stored on
                  our server.
                </li>
                <li>
                  What is sent: the lesson's <strong>words</strong>, the year group and the language. Never a name,
                  progress, or your email address.
                </li>
                <li>
                  For a week from the ready-made lists, the words are the week's own word list. The sentences that come
                  back are kept on our server and shown to other people who open the same week, so you may be given
                  sentences written for someone else. They are not linked to who asked.
                </li>
                <li>
                  For a lesson of your own, the words you typed are sent to the AI. The sentences that come back are kept
                  on your device only, not on our server.
                </li>
                <li>
                  Asking the AI for something new needs you to be signed in. We check your sign-in, and keep a count of
                  how many requests you have made that day, tied to your account, for two days, to keep within a daily limit.
                </li>
              </ul>
              <p className={p}>
                Please don't use a child's name or other personal details as a spelling word if you use this button. AI
                sentences can be wrong or oddly worded, so read them before you use them.
              </p>
            </div>
          )}

          <div className={card}>
            <h2 className={h2}>The feedback form</h2>
            <p className={p}>
              The message you type is stored so we can read it. We don't ask who you are. If you add an email address or
              other way to reply, we keep that with your message. Please don't put a child's full name or other personal
              details in it. To stop spam, we also keep a scrambled copy of your internet address with a count for two days,
              apart from your message. If you want a message of yours removed, tell us on the{' '}
              <Link to="/feedback" className={link}>
                feedback page
              </Link>{' '}
              and say which one.
            </p>
          </div>

          <div className={card} data-testid="privacy-third-parties">
            <h2 className={h2}>Other companies that handle data</h2>
            <p className={p}>
              These are all the outside companies that can receive anything from this site, and when. Fonts are served
              from this site itself, so no font company is contacted. There is no advertising and no social media tracking.
            </p>
            <ul className={ul}>
              {activeSubprocessors({ aiOn: aiDictationOn, accountsOn: accountsConfigured() }).map((s) => (
                <li key={s.id} data-testid={`third-party-${s.id}`}>
                  <strong>{s.name}</strong>. {s.purpose} It receives: {s.data[0].toLowerCase() + s.data.slice(1)} {s.when}
                </li>
              ))}
            </ul>
            <p className={p}>
              You can change your mind about visit counting at any time with "Cookie settings" at the bottom of every
              page, and saying no removes the cookies Google Analytics set. The part of a page address after{' '}
              <span className="font-mono">#</span> is kept out of what Google receives, so backups and shared links
              aren't sent to it. If your browser sends the Global Privacy Control signal, we treat it as a no.
            </p>
          </div>

          <div className={card}>
            <h2 className={h2}>Children</h2>
            <p className={p}>
              The site is made for children to practise spelling, with a parent or teacher in charge. Children don't need
              an account and are never asked for their name, their school or an email address. Accounts are for people
              aged 18 or over: before signing in we ask for a month and year of birth, use it once to check, and don't
              keep it. Someone who says they are under 18 is not offered an account on that device for a day. See also
              the{' '}
              <Link to="/terms" className={link}>
                terms of use
              </Link>
              .
            </p>
          </div>

          <div className={card}>
            <h2 className={h2}>Your choices</h2>
            <p className={p}>
              You can ask what we hold about you, ask us to correct or delete it, or object to how it's used. Signed-in
              people can delete their account themselves. For anything else, contact us on the{' '}
              <Link to="/feedback" className={link}>
                feedback page
              </Link>
              . If you're in the UK and we can't sort it out, you can complain to the Information Commissioner's Office
              at <span className="font-mono">ico.org.uk</span>.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">Last updated {UPDATED}.</p>
          </div>
        </div>
      </section>
    </InfoPage>
  );
}
