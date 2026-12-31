import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { HandText } from '@/components/HandText';
import { useLearners } from '@/context/LearnerContext';
import { useYearsConfig } from '@/lib/yearData';
import { classMode, getClassStore } from '@/lib/classStore';
import { MAX_SPELLER_NAME, loadMemberships, nameKey, readCode, saveMembership, uniqueName, yearOf } from '@/lib/classes';
import { unpackCard } from '@/lib/joinCards';
import { MAIN_LEARNER_ID, learnerProgressKeys } from '@/lib/learners';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import '@/styles/level.css';
import '@/styles/classes.css';

/** A child joins their class with the code on their card. */
export default function JoinPage() {
  const { hash } = useLocation();
  const { yearsConfig } = useYearsConfig();
  const { learners, addLearner, renameLearner, selectLearner } = useLearners();
  const [typed, setTyped] = useState('');
  const [card, setCard] = useState(null);
  const [joined, setJoined] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef(null);

  usePageMeta({ title: 'Join your class | Startling Spelling', description: 'Type the code from your join card to join your class.', canonical: `${SITE_ORIGIN}/join` });

  const look = useCallback(async (text) => {
    setError('');
    const code = readCode(text);
    if (!code) {
      setError("That code isn't quite right. It has nine letters and numbers, like BKM-47T-XRD.");
      return;
    }
    setBusy(true);
    const res = await getClassStore().card(code);
    setBusy(false);
    if (!res.ok) setError(res.error);
    else if (!res.card) setError(classMode() === 'tryout' ? "We can't find that code in this browser. In the try-out, type codes on the device that made the class, or scan the square." : "We can't find that code. Check it against your card, or ask your teacher for a new one.");
    else setCard(res.card);
  }, []);

  // Scanning the square brings the code along after the #. Take it out of the
  // address bar, so the next child on this device doesn't find it there.
  useEffect(() => {
    const text = hash.slice(1);
    if (!text) return;
    window.history.replaceState(window.history.state, '', '/join');
    const packed = classMode() === 'tryout' && unpackCard(text);
    if (packed) setCard(packed);
    else look(text);
  }, [hash, look]);

  useEffect(() => {
    if (card) heading.current?.focus({ preventScroll: true });
  }, [card, joined]);

  const join = async () => {
    const storage = window.localStorage;
    setBusy(true);
    setError('');
    const members = loadMemberships(storage);
    let id = learners.find((l) => members[l.id]?.code === card.code)?.id;
    if (!id) {
      const only = learners.length === 1 && learners[0].implicit && learnerProgressKeys(storage, MAIN_LEARNER_ID).length === 0;
      const name = uniqueName(card.name.slice(0, MAX_SPELLER_NAME), new Set(learners.filter((l) => l.name).map((l) => nameKey(l.name))));
      const res = only ? renameLearner(MAIN_LEARNER_ID, name) : addLearner(name);
      if (!res.ok) {
        setBusy(false);
        setError(/up to/.test(res.error) ? 'This device already has as many children on it as it can hold. Ask your teacher to remove one.' : res.error);
        return;
      }
      id = only ? MAIN_LEARNER_ID : res.learner.id;
    }
    const res = await getClassStore().join(card.code);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    saveMembership(storage, id, card);
    selectLearner(id);
    setJoined(true);
  };

  const year = card && yearOf(card.intake);
  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="level outline-none">
        <div className="level-inner">
          {joined ? (
            <div data-testid="join-done">
              <HandText write className="text-3xl text-primary">{`Hello, ${card.name}!`}</HandText>
              <h1 ref={heading} tabIndex={-1} className="level-place mt-4 font-display font-semibold text-foreground outline-none">
                You&apos;re in class {card.className}
              </h1>
              <p className="level-lede mt-4 text-foreground/85">You don&apos;t need your card again on this device, but keep it safe. It works right up to the end of Year 6.</p>
              <Link to={year.slug ? `/${year.slug}` : '/'} className="level-main mt-7" data-testid="join-go">
                Go to {year.slug ? `${year.label} spellings` : 'the spellings'}
              </Link>
            </div>
          ) : card ? (
            <div data-testid="join-check">
              <h1 ref={heading} tabIndex={-1} className="level-place font-display font-semibold text-foreground outline-none">
                Are you {card.name}?
              </h1>
              <p className="level-lede mt-4 text-foreground/85">You&apos;re joining class {card.className}{year.slug && `, in ${year.label}`}.</p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
                <button type="button" className="level-main" onClick={join} disabled={busy} data-testid="join-yes">
                  Yes, that&apos;s me
                </button>
                <button
                  type="button"
                  className="level-quiet"
                  onClick={() => {
                    setCard(null);
                    setTyped('');
                    setError('');
                  }}
                >
                  No, that&apos;s not me
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="on-rule-display font-display font-semibold text-foreground">Join your class</h1>
              <p className="level-lede mt-5 text-foreground/85">Type the code from your card. The dashes don&apos;t matter.</p>
              <form
                className="mt-8 max-w-[32rem]"
                onSubmit={(e) => {
                  e.preventDefault();
                  look(typed);
                }}
              >
                <label htmlFor="join-code" className="text-base font-semibold text-foreground">
                  Your code
                </label>
                <input
                  id="join-code"
                  className="level-line class-code"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value.toUpperCase())}
                  maxLength={16}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  data-testid="join-code"
                />
                <button type="submit" className="level-main mt-6" disabled={busy || !typed.trim()} data-testid="join-look">
                  {busy ? 'Looking' : 'Next'}
                </button>
              </form>
            </>
          )}
          {error && (
            <p role="alert" className="mt-5 max-w-[36rem] text-base font-semibold text-destructive" data-testid="join-error">
              {error}
            </p>
          )}
        </div>
      </main>
      <SiteFooter totalWords={yearsConfig?.differentWords} teachingWeeks={yearsConfig && Math.max(...yearsConfig.years.map((y) => y.totalWeeks))} />
    </div>
  );
}
