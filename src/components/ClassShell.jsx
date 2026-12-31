// What the class pages and the school page share.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { useAccount } from '@/lib/useAccount';
import { useYearsConfig } from '@/lib/yearData';
import { classMode, getClassStore } from '@/lib/classStore';
import { MAX_SCHOOL_NAME, MAX_STAFF_NAME, PRETEND_SCHOOL } from '@/lib/school';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import '@/styles/level.css';
import '@/styles/classes.css';

export function Problem({ children }) {
  return children ? (
    <p role="alert" className="mt-3 text-base font-semibold text-destructive">
      {children}
    </p>
  ) : null;
}

/** Try-out only: there's no signing in, so this stands in for it. */
function ViewAs({ people, reload }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
      <label htmlFor="view-as" className="font-semibold">
        See it as
      </label>
      <select
        id="view-as"
        className="class-view-as"
        value={people.me.id}
        data-testid="view-as"
        onChange={async (e) => {
          await getClassStore().viewAs(e.target.value);
          await reload();
        }}
      >
        {people.staff.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
            {p.role === 'admin' ? ' (admin)' : ''}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Shell({ title, path = '/classes', people, reload, children }) {
  const { yearsConfig } = useYearsConfig();
  usePageMeta({ title: `${title} | Startling Spelling`, description: 'Make a class list and print a join card for each child. No pupil emails or passwords.', canonical: `${SITE_ORIGIN}${path}` });
  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="level outline-none">
        <div className="level-inner">
          {classMode() === 'tryout' && (
            <div className="class-tryout" data-testid="class-tryout">
              <p>
                <strong>This is a try-out.</strong> Please use made-up names. Everything is kept in this browser and nothing is sent anywhere.
              </p>
              {people?.staff.length > 1 && <ViewAs people={people} reload={reload} />}
            </div>
          )}
          {children}
        </div>
      </main>
      <SiteFooter totalWords={yearsConfig?.differentWords} teachingWeeks={yearsConfig && Math.max(...yearsConfig.years.map((y) => y.totalWeeks))} />
    </div>
  );
}

export function AskFirst({ label, question, yes, no, danger, onYes, testId }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const panel = useRef(null);
  useEffect(() => {
    if (asking) panel.current?.focus();
  }, [asking]);
  if (!asking) {
    return (
      <button type="button" className="level-quiet" onClick={() => setAsking(true)} data-testid={testId}>
        {label}
      </button>
    );
  }
  return (
    <div ref={panel} tabIndex={-1} role="group" aria-label={label} className="basis-full py-2 outline-none">
      <p className="max-w-[40rem] text-base font-semibold text-foreground">{question}</p>
      <div className="flex gap-x-6">
        <button
          type="button"
          className={`level-quiet ${danger ? '!text-destructive' : ''}`}
          disabled={busy}
          data-testid={`${testId}-yes`}
          onClick={async () => {
            setBusy(true);
            const res = await onYes();
            if (res.ok) return;
            setError(res.error);
            setBusy(false);
          }}
        >
          {yes}
        </button>
        <button type="button" className="level-quiet" onClick={() => setAsking(false)}>
          {no}
        </button>
      </div>
      <Problem>{error}</Problem>
    </div>
  );
}

/** First time here: make a school, or find out why yours isn't showing. */
function SetUpSchool({ email, reload }) {
  const tryout = classMode() === 'tryout';
  const [name, setName] = useState('');
  const [myName, setMyName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <>
      <h1 className="on-rule-display font-display font-semibold text-foreground">Set up your school</h1>
      {tryout ? (
        <p className="level-lede mt-5 text-foreground/85">Your classes belong to the school, so they stay put when staff come and go. If you teach on your own, use your own name.</p>
      ) : (
        <p className="level-lede mt-5 text-foreground/85">
          You&apos;re signed in as <strong className="break-words">{email}</strong>, which isn&apos;t on any school&apos;s staff list. If your school is already here, ask an
          admin to add this address. If not, set it up now.
        </p>
      )}
      <form
        className="class-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const res = await getClassStore().startSchool({ name, myName, email: tryout ? PRETEND_SCHOOL.email : email });
          if (res.ok) await reload();
          else {
            setError(res.error);
            setBusy(false);
          }
        }}
      >
        <div className="class-field">
          <label htmlFor="school-name">School&apos;s name</label>
          <input id="school-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_SCHOOL_NAME} autoComplete="off" data-testid="school-name" />
        </div>
        <div className="class-field">
          <label htmlFor="school-me">Your name, as colleagues know you</label>
          <input id="school-me" value={myName} onChange={(e) => setMyName(e.target.value)} maxLength={MAX_STAFF_NAME} autoComplete="off" data-testid="school-me" />
        </div>
        <button type="submit" className="level-main" disabled={busy || !name.trim() || !myName.trim()} data-testid="school-start">
          Set up the school
        </button>
        {tryout && !name && !myName && (
          <button
            type="button"
            className="level-quiet"
            data-testid="school-pretend"
            onClick={() => {
              setName(PRETEND_SCHOOL.name);
              setMyName(PRETEND_SCHOOL.me);
            }}
          >
            Fill in a made-up school
          </button>
        )}
      </form>
      <Problem>{error}</Problem>
    </>
  );
}

const Title = ({ children }) => <h1 className="on-rule-display font-display font-semibold text-foreground">{children}</h1>;

/**
 * The school and its classes, for a page. `instead` is what to show when they
 * can't be: switched off, not signed in, still loading, no school yet.
 */
export function useSchoolPage() {
  const mode = classMode();
  const { ready, user } = useAccount();
  const [school, setSchool] = useState(undefined);
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');
  const allowed = mode === 'tryout' || (mode === 'cloud' && Boolean(user));

  const reload = useCallback(async () => {
    const store = getClassStore();
    const people = await store.school();
    const list = people.ok && people.school ? await store.list() : people;
    if (list.ok) {
      setClasses(list.classes || []);
      setSchool(people.school);
    }
    setError(list.ok ? '' : list.error);
  }, []);
  useEffect(() => {
    setSchool(undefined);
    setClasses(null);
    if (allowed) reload();
  }, [allowed, reload, user?.id]);

  let instead = null;
  if (mode === 'off') {
    instead = (
      <>
        <Title>Class tools are on their way</Title>
        <p className="level-lede mt-5 text-foreground/85">Until then, you can make a lesson and share it with your class by link.</p>
        <Link to="/make" className="level-main mt-6">
          Make a lesson
        </Link>
      </>
    );
  } else if (mode === 'cloud' && ready && !user) {
    instead = (
      <>
        <Title>Your classes</Title>
        <p className="level-lede mt-5 text-foreground/85">
          Sign in with your school email address. If your school has added you to its staff list, its classes will be here. Your spellers won&apos;t need accounts.
        </p>
        <Link to="/account" className="level-main mt-6">
          Sign in
        </Link>
      </>
    );
  } else if (error && !classes) {
    instead = (
      <>
        <Title>Your classes</Title>
        <Problem>{error}</Problem>
        <button type="button" className="level-main mt-4" onClick={reload}>
          Try again
        </button>
      </>
    );
  } else if (!classes) {
    instead = (
      <p role="status" className="level-lede">
        Loading your classes
      </p>
    );
  } else if (!school) instead = <SetUpSchool email={user?.email} reload={reload} />;
  return { school, classes, reload, instead };
}
