import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { useAccount } from '@/lib/useAccount';
import { useYearsConfig } from '@/lib/yearData';
import { classMode, getClassStore } from '@/lib/classStore';
import { CLASS_SIZE, MAX_CLASS_NAME, MAX_SPELLER_NAME, PRETEND_NAMES, readNames, showCode } from '@/lib/classes';
import { joinCardSheet, packCard } from '@/lib/joinCards';
import { openPrintWindow, wrapDocument } from '@/lib/printSheets';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import '@/styles/level.css';
import '@/styles/classes.css';

const count = (n) => `${n} ${n === 1 ? 'speller' : 'spellers'}`;

function Problem({ children }) {
  return children ? (
    <p role="alert" className="mt-3 text-base font-semibold text-destructive">
      {children}
    </p>
  ) : null;
}

function Shell({ title, yearsConfig, children }) {
  usePageMeta({ title: `${title} | Startling Spelling`, description: 'Make a class list and print a join card for each child. No pupil emails or passwords.', canonical: `${SITE_ORIGIN}/classes` });
  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="level outline-none">
        <div className="level-inner">
          {classMode() === 'tryout' && (
            <p className="class-tryout" data-testid="class-tryout">
              <strong>This is a try-out.</strong> Please use made-up names. The class is kept in this browser and nothing is sent anywhere.
            </p>
          )}
          {children}
        </div>
      </main>
      <SiteFooter totalWords={yearsConfig?.differentWords} teachingWeeks={yearsConfig && Math.max(...yearsConfig.years.map((y) => y.totalWeeks))} />
    </div>
  );
}

/** Name and year: used to start a class and to change one. */
function ClassForm({ years, group, button, onSave, onCancel }) {
  const [name, setName] = useState(group?.name || '');
  const [yearSlug, setYearSlug] = useState(group?.yearSlug || 'year3');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="class-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await onSave({ name, yearSlug });
        if (!res.ok) {
          setError(res.error);
          setBusy(false);
        }
      }}
    >
      <div className="class-field">
        <label htmlFor="class-name">Class name</label>
        <input id="class-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_CLASS_NAME} placeholder="Oak class" autoComplete="off" data-testid="class-name" />
      </div>
      <div className="class-field class-field--year">
        <label htmlFor="class-year">Year</label>
        <select id="class-year" value={yearSlug} onChange={(e) => setYearSlug(e.target.value)} data-testid="class-year">
          {years.map((y) => (
            <option key={y.slug} value={y.slug}>
              {y.label}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="level-main" disabled={busy || !name.trim()} data-testid="class-save">
        {button}
      </button>
      {onCancel && (
        <button type="button" className="level-quiet" onClick={onCancel}>
          Cancel
        </button>
      )}
      <div className="basis-full">
        <Problem>{error}</Problem>
      </div>
    </form>
  );
}

function AddSpellers({ group, onAdd }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const room = CLASS_SIZE - group.spellers.length;
  const { names, shortened, numbered, extra } = readNames(text, group.spellers.map((s) => s.name));
  if (room <= 0) {
    return <p className="mt-3 text-base text-foreground/85">This class is full. Remove a speller to make room for another.</p>;
  }
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await onAdd(names);
        setBusy(false);
        setError(res.ok ? '' : res.error);
        if (res.ok) setText('');
      }}
    >
      <label htmlFor="class-names" className="block text-base font-semibold text-foreground">
        One name on each line
      </label>
      <p id="class-names-help" className="mt-1 text-base text-foreground/80">
        First names or nicknames are enough. If you paste full names, we keep the first name and one initial.
      </p>
      <textarea id="class-names" aria-describedby="class-names-help" rows={6} value={text} onChange={(e) => setText(e.target.value)} className="class-names" autoComplete="off" spellCheck={false} data-testid="class-names" />
      <div role="status" className="text-base text-foreground/85">
        {names.length > 0 && (
          <p className="mt-2" data-testid="class-names-preview">
            <span className="font-semibold text-foreground">{count(names.length)}:</span> {names.join(', ')}
          </p>
        )}
        {shortened > 0 && <p className="mt-1">Surnames have been left out.</p>}
        {numbered > 0 && <p className="mt-1">Some names were the same, so we added a number. You can change them afterwards.</p>}
        {extra > 0 && (
          <p className="mt-1 font-semibold text-foreground">
            A class can have {CLASS_SIZE}, so the last {extra} won&apos;t be added.
          </p>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="submit" className="level-main" disabled={busy || !names.length} data-testid="class-add">
          {names.length ? `Add ${count(names.length)}` : 'Add spellers'}
        </button>
        {classMode() === 'tryout' && !text && (
          <button type="button" className="level-quiet" onClick={() => setText(PRETEND_NAMES.slice(0, room).join('\n'))} data-testid="class-pretend">
            Fill in made-up names
          </button>
        )}
      </div>
      <Problem>{error}</Problem>
    </form>
  );
}

function Speller({ speller, number, open, onOpen, onDone, onPrint, act }) {
  const [name, setName] = useState(speller.name);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const opener = useRef(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) opener.current?.focus();
    wasOpen.current = open;
    if (open) {
      setName(speller.name);
      setError('');
      setRemoving(false);
    }
  }, [open, speller.name]);
  const run = async (what, ...args) => {
    const res = await act(what, speller.id, ...args);
    setError(res.ok ? '' : res.error);
    return res.ok;
  };

  if (!open) {
    return (
      <li className="class-row">
        <span className="class-number">{number}</span>
        <span className="class-speller">{speller.name}</span>
        <span className="class-state">{speller.joinedAt ? 'Joined' : 'Not joined yet'}</span>
        <button ref={opener} type="button" className="level-quiet" onClick={onOpen} aria-label={`Change ${speller.name}`}>
          Change
        </button>
      </li>
    );
  }
  return (
    <li className="class-open">
      <form
        className="class-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run('renameSpeller', name)) onDone();
        }}
      >
        <div className="class-field">
          <label htmlFor="speller-name">Name</label>
          <input id="speller-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_SPELLER_NAME} autoComplete="off" autoFocus />
        </div>
        <button type="submit" className="level-main">
          Save
        </button>
        <button type="button" className="level-quiet" onClick={onDone}>
          Cancel
        </button>
      </form>
      <Problem>{error}</Problem>
      <p className="mt-4 text-base text-foreground/85">
        Join code: <span className="font-semibold tracking-wider text-foreground">{showCode(speller.code)}</span>
      </p>
      <div className="flex flex-wrap gap-x-6">
        <button type="button" className="level-quiet" onClick={() => onPrint([speller])}>
          Print this card
        </button>
        <button type="button" className="level-quiet" onClick={() => run('newCard')}>
          Lost card? Make a new code
        </button>
        {!removing && (
          <button type="button" className="level-quiet" onClick={() => setRemoving(true)}>
            Remove from the class
          </button>
        )}
      </div>
      {removing && (
        <div role="alert" className="mt-2">
          <p className="text-base font-semibold text-foreground">Remove {speller.name}? Their card will stop working.</p>
          <div className="flex gap-x-6">
            <button type="button" className="level-quiet !text-destructive" onClick={() => run('removeSpeller')}>
              Yes, remove
            </button>
            <button type="button" className="level-quiet" onClick={() => setRemoving(false)}>
              Keep
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function ClassList({ classes, years, onCreate }) {
  return (
    <>
      <h1 className="on-rule-display font-display font-semibold text-foreground">Your classes</h1>
      <p className="level-lede mt-5 text-foreground/85">
        Make a list of your spellers and print a card for each one. They scan it to join: no emails, no passwords.
      </p>
      {classes.length > 0 && (
        <ul className="class-list mt-8" data-testid="class-list">
          {classes.map((c) => (
            <li key={c.id} className="class-row class-row--class">
              <Link to={`/classes/${c.id}`} className="class-speller underline decoration-1 underline-offset-4">
                {c.name}
              </Link>
              <span className="class-state">{years.find((y) => y.slug === c.yearSlug)?.label}</span>
              <span className="class-state text-right">{count(c.spellers.length)}</span>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-12 font-display text-2xl font-bold text-foreground">{classes.length ? 'Start another class' : 'Start a class'}</h2>
      <ClassForm years={years} button="Make the class" onSave={onCreate} />
    </>
  );
}

function OneClass({ group, years, reload }) {
  const store = getClassStore();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState('');
  const qr = useRef(null);
  // Loaded ahead of time: a print window has to open straight from the press.
  useEffect(() => {
    import('qrcode').then((mod) => {
      qr.current = mod.default || mod;
    });
  }, []);

  const act = async (what, ...args) => {
    const res = await store[what](group.id, ...args);
    if (res.ok) await reload();
    return res;
  };
  const print = (spellers) => {
    if (!qr.current) return;
    const { origin, host } = window.location;
    const { title, style, body } = joinCardSheet({
      group,
      spellers,
      address: `${host}/join`,
      makeQr: (text) => qr.current.create(text, { errorCorrectionLevel: 'M' }),
      linkFor: (s) => `${origin}/join#${classMode() === 'tryout' ? packCard({ code: s.code, name: s.name, className: group.name, yearSlug: group.yearSlug }) : s.code}`,
    });
    openPrintWindow(wrapDocument(title, style, body));
  };
  const joined = group.spellers.filter((s) => s.joinedAt).length;

  return (
    <>
      <Link to="/classes" className="inline-flex min-h-11 items-center gap-2 text-base text-foreground/80 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your classes
      </Link>
      {editing ? (
        <ClassForm
          years={years}
          group={group}
          button="Save"
          onCancel={() => setEditing(false)}
          onSave={async (values) => {
            const res = await act('update', values);
            if (res.ok) setEditing(false);
            return res;
          }}
        />
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-6">
          <h1 className="on-rule-display font-display font-semibold text-foreground" data-testid="class-title">
            {group.name}
          </h1>
          <button type="button" className="level-quiet" onClick={() => setEditing(true)}>
            Change name or year
          </button>
        </div>
      )}
      <p className="level-lede mt-3 text-foreground/85" data-testid="class-summary">
        {years.find((y) => y.slug === group.yearSlug)?.label}. {count(group.spellers.length)}
        {group.spellers.length > 0 && `, ${joined === 0 ? 'none have joined yet' : joined === group.spellers.length ? 'all joined' : `${joined} joined`}`}.
      </p>

      <div className="class-columns">
        <section aria-labelledby="class-spellers">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id="class-spellers" className="font-display text-2xl font-bold text-foreground">
              Spellers
            </h2>
            {group.spellers.length > 0 && (
              <button type="button" className="level-main" onClick={() => print(group.spellers)} data-testid="class-print">
                Print {group.spellers.length === 1 ? 'the join card' : 'all join cards'}
              </button>
            )}
          </div>
          {group.spellers.length > 0 ? (
            <ol className="class-list mt-4" data-testid="class-spellers">
              {group.spellers.map((s, i) => (
                <Speller key={s.id} speller={s} number={i + 1} open={open === s.id} onOpen={() => setOpen(s.id)} onDone={() => setOpen(null)} onPrint={print} act={act} />
              ))}
            </ol>
          ) : (
            <p className="mt-3 text-base text-foreground/85">Nobody yet. Add your spellers and their join cards will be ready to print.</p>
          )}
        </section>
        <section aria-labelledby="class-adding">
          <h2 id="class-adding" className="font-display text-2xl font-bold text-foreground">
            Add spellers
          </h2>
          <div className="mt-3">
            <AddSpellers group={group} onAdd={(names) => act('addSpellers', names)} />
          </div>
        </section>
      </div>

      <div className="mt-14 border-t border-foreground/20 pt-4">
        {deleting ? (
          <div role="alert">
            <p className="text-base font-semibold text-foreground">
              Delete {group.name} and its list of spellers? Their cards will stop working. This can&apos;t be undone.
            </p>
            <div className="flex gap-x-6">
              <button
                type="button"
                className="level-quiet !text-destructive"
                data-testid="class-delete-yes"
                onClick={async () => {
                  const res = await store.remove(group.id);
                  if (!res.ok) return setError(res.error);
                  await reload();
                  return navigate('/classes');
                }}
              >
                Yes, delete the class
              </button>
              <button type="button" className="level-quiet" onClick={() => setDeleting(false)}>
                Keep it
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="level-quiet" onClick={() => setDeleting(true)} data-testid="class-delete">
            Delete this class
          </button>
        )}
        <Problem>{error}</Problem>
      </div>
    </>
  );
}

export default function ClassesPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const mode = classMode();
  const { ready, user } = useAccount();
  const { yearsConfig } = useYearsConfig();
  const [classes, setClasses] = useState(null);
  const [error, setError] = useState('');
  const allowed = mode === 'tryout' || (mode === 'cloud' && Boolean(user));

  const reload = useCallback(async () => {
    const res = await getClassStore().list();
    if (res.ok) setClasses(res.classes);
    setError(res.ok ? '' : res.error);
  }, []);
  useEffect(() => {
    setClasses(null);
    if (allowed) reload();
  }, [allowed, reload, user?.id]);

  const years = yearsConfig?.years;
  const group = classId && classes?.find((c) => c.id === classId);
  const title = group ? group.name : 'Your classes';
  let content;
  if (mode === 'off') {
    content = (
      <>
        <h1 className="on-rule-display font-display font-semibold text-foreground">Class tools are on their way</h1>
        <p className="level-lede mt-5 text-foreground/85">Until then, you can make a lesson and share it with your class by link.</p>
        <Link to="/make" className="level-main mt-6">
          Make a lesson
        </Link>
      </>
    );
  } else if (mode === 'cloud' && ready && !user) {
    content = (
      <>
        <h1 className="on-rule-display font-display font-semibold text-foreground">Your classes</h1>
        <p className="level-lede mt-5 text-foreground/85">Sign in first, so your class list is saved to your account. Your spellers won&apos;t need accounts.</p>
        <Link to="/account" className="level-main mt-6">
          Sign in
        </Link>
      </>
    );
  } else if (error && !classes) {
    content = (
      <>
        <h1 className="on-rule-display font-display font-semibold text-foreground">Your classes</h1>
        <Problem>{error}</Problem>
        <button type="button" className="level-main mt-4" onClick={reload}>
          Try again
        </button>
      </>
    );
  } else if (!classes || !years) {
    content = (
      <p role="status" className="level-lede">
        Loading your classes
      </p>
    );
  } else if (classId && !group) {
    content = (
      <>
        <h1 className="on-rule-display font-display font-semibold text-foreground">That class isn&apos;t here</h1>
        <p className="level-lede mt-5 text-foreground/85">It may have been deleted, or made on another device.</p>
        <Link to="/classes" className="level-main mt-6">
          Your classes
        </Link>
      </>
    );
  } else if (group) {
    content = <OneClass key={group.id} group={group} years={years} reload={reload} />;
  } else {
    content = (
      <ClassList
        classes={classes}
        years={years}
        onCreate={async (values) => {
          const res = await getClassStore().create(values);
          if (res.ok) {
            await reload();
            navigate(`/classes/${res.group.id}`);
          }
          return res;
        }}
      />
    );
  }
  return (
    <Shell title={title} yearsConfig={yearsConfig}>
      {content}
    </Shell>
  );
}
