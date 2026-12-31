import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { toast } from '@/components/ui/sonner';
import { useAccount } from '@/lib/useAccount';
import { useYearsConfig } from '@/lib/yearData';
import { classMode, getClassStore } from '@/lib/classStore';
import { CLASS_SIZE, MAX_FORMS, MAX_SPELLER_NAME, PRETEND_NAMES, classLabel, classTitle, intakeChoices, nextForms, readNames, showCode, yearOf } from '@/lib/classes';
import { joinCardEmail, joinCardSheet, packCard } from '@/lib/joinCards';
import { fileName, joinCardImage, saveFile, zipPictures } from '@/lib/joinCardImage';
import { openPrintWindow, wrapDocument } from '@/lib/printSheets';
import { usePageMeta } from '@/lib/pageMeta';
import { SITE_ORIGIN } from '@/lib/weekRoutes';
import '@/styles/level.css';
import '@/styles/classes.css';

const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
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

const andList = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** Which intake, and how many forms: used to make classes, and to correct one. */
function ClassForm({ classes, group, onSave, onCancel }) {
  const choices = intakeChoices();
  const [intake, setIntake] = useState(group?.intake || choices[4].intake);
  const [forms, setForms] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const others = classes.filter((c) => c.id !== group?.id);
  const same = others.filter((c) => c.intake === intake);
  const made = (group?.intake === intake ? [group.form] : nextForms(others, intake, group ? 1 : forms)).map((form) => ({ intake, form }));
  const names = made.map((c) => classLabel(c, [...others, ...made]));
  const renamed = same.length === 1 && same[0].name === String(intake) ? classLabel(same[0], [...others, ...made]) : '';
  return (
    <form
      className="class-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const res = await onSave({ intake, forms });
        setBusy(false);
        setError(res.ok ? '' : res.error);
        if (res.ok) setForms(1);
      }}
    >
      <div className="class-field">
        <label htmlFor="class-intake">Which year are they in now?</label>
        <select id="class-intake" value={intake} onChange={(e) => setIntake(Number(e.target.value))} data-testid="class-intake">
          {choices.map((c) => (
            <option key={c.intake} value={c.intake}>
              {c.label}
            </option>
          ))}
        </select>
      </div>
      {!group && (
        <div className="class-field class-field--year">
          <label htmlFor="class-forms">{same.length ? 'How many more?' : 'How many forms?'}</label>
          <select id="class-forms" value={forms} onChange={(e) => setForms(Number(e.target.value))} data-testid="class-forms">
            {Array.from({ length: MAX_FORMS }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </div>
      )}
      <button type="submit" className="level-main" disabled={busy} data-testid="class-save">
        {group ? 'Save' : `Make ${names.length === 1 ? 'the class' : `${names.length} classes`}`}
      </button>
      {onCancel && (
        <button type="button" className="level-quiet" onClick={onCancel}>
          Cancel
        </button>
      )}
      <div className="basis-full">
        <p role="status" className="max-w-[42rem] text-base text-foreground/85" data-testid="class-will-be">
          <span className="font-semibold text-foreground">
            {names.length === 1 ? 'The class will be' : 'The classes will be'} {andList(names)}
          </span>
          , because {intake} is the year they {intake > new Date().getFullYear() ? 'will start' : 'started'} Reception.{renamed && ` The class you already have will become ${renamed}.`}
        </p>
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

const canShareFiles = () => {
  try {
    return Boolean(navigator.canShare?.({ files: [new File(['x'], 'card.png', { type: 'image/png' })] }));
  } catch (err) {
    return false;
  }
};

/** One child's join card, as a picture to keep, print or send. */
function CardPanel({ speller, group, cards, onDone }) {
  const [picture, setPicture] = useState(null);
  const [error, setError] = useState('');
  const heading = useRef(null);
  const name = `${fileName(speller.name)} join card.png`;
  const email = joinCardEmail({ speller, group, link: cards.link(speller), address: cards.address });

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    let url;
    let gone = false;
    cards
      .picture(speller)
      .then((blob) => {
        if (gone) return;
        url = URL.createObjectURL(blob);
        setPicture({ blob, url });
      })
      .catch(() => !gone && setError("We couldn't make the picture. You can still print or email the card."));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speller.code, speller.name, group.name]);

  return (
    <li className="class-open" data-testid="card-panel">
      <h3 ref={heading} tabIndex={-1} className="text-lg font-bold text-foreground outline-none">
        {speller.name}&apos;s join card
      </h3>
      <div className="class-picture">
        {picture && <img src={picture.url} width="1200" height="750" alt={`Join card for ${speller.name} in ${group.name}. Code ${showCode(speller.code)}.`} />}
      </div>
      <Problem>{error}</Problem>
      <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
        <button type="button" className="level-main" disabled={!picture} onClick={() => saveFile(picture.blob, name)} data-testid="card-download">
          Download picture
        </button>
        {canShareFiles() && (
          <button
            type="button"
            className="level-quiet"
            disabled={!picture}
            data-testid="card-share"
            onClick={() =>
              navigator.share({ files: [new File([picture.blob], name, { type: 'image/png' })], title: email.subject, text: email.body }).catch((err) => {
                if (err.name !== 'AbortError') setError("That didn't send. Download the picture and attach it instead.");
              })
            }
          >
            Send the picture
          </button>
        )}
        <a href={email.href} className="level-quiet" data-testid="card-email">
          Write an email
        </a>
        <button type="button" className="level-quiet" onClick={() => cards.print([speller])}>
          Print
        </button>
        <button type="button" className="level-quiet" onClick={onDone}>
          Close
        </button>
      </div>
      <p className="mt-2 max-w-[38rem] text-base text-foreground/80">
        The email opens in your own email app with a joining link and code already written, for you to address and send. To include the picture,
        download it and attach it.
      </p>
    </li>
  );
}

function Speller({ speller, group, others, number, open, onOpen, onDone, cards, act }) {
  const [name, setName] = useState(speller.name);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState(false);
  const [to, setTo] = useState('');
  const row = useRef(null);
  const wasOpen = useRef(null);
  useEffect(() => {
    // Closing puts you back on the button you opened it with.
    if (wasOpen.current && !open) row.current?.querySelector(`[data-opens="${wasOpen.current}"]`)?.focus();
    wasOpen.current = open;
    if (open === 'change') {
      setName(speller.name);
      setError('');
      setRemoving(false);
      setTo('');
    }
  }, [open, speller.name]);
  const run = async (what, ...args) => {
    const res = await act(what, speller.id, ...args);
    setError(res.ok ? '' : res.error);
    return res.ok;
  };

  if (!open) {
    return (
      <li ref={row} className="class-row">
        <span className="class-number">{number}</span>
        <span className="class-who">
          <span className="class-speller">{speller.name}</span>
          <span className="class-state">{speller.joinedAt ? 'Joined' : 'Not joined yet'}</span>
        </span>
        <button type="button" data-opens="card" className="level-quiet" onClick={() => onOpen('card')} aria-label={`Card for ${speller.name}`}>
          Card
        </button>
        <button type="button" data-opens="change" className="level-quiet" onClick={() => onOpen('change')} aria-label={`Change ${speller.name}`}>
          Change
        </button>
      </li>
    );
  }
  if (open === 'card') return <CardPanel speller={speller} group={group} cards={cards} onDone={onDone} />;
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
        <button type="button" className="level-quiet" onClick={() => run('newCard')}>
          Lost card? Make a new code
        </button>
        {!removing && (
          <button type="button" className="level-quiet" onClick={() => setRemoving(true)}>
            Remove this child
          </button>
        )}
      </div>
      {others.length > 0 && !removing && (
        <form
          className="class-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const target = others.find((c) => c.id === to);
            if (await run('moveSpeller', to)) toast.success(`${speller.name} is now in ${classTitle(target)}`, { description: 'Their card and progress go with them.' });
          }}
        >
          <div className="class-field">
            <label htmlFor="speller-move">Move to another class</label>
            <select id="speller-move" value={to} onChange={(e) => setTo(e.target.value)} data-testid="speller-move">
              <option value="">Choose a class</option>
              {others.map((c) => (
                <option key={c.id} value={c.id}>
                  {classTitle(c)}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="level-main" disabled={!to} data-testid="speller-move-yes">
            Move
          </button>
        </form>
      )}
      {removing && (
        <div role="alert" className="mt-2">
          <p className="text-base font-semibold text-foreground">Remove {speller.name}? Their card will stop working. If they&apos;re only changing class, move them instead.</p>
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

function ClassRows({ classes, testId }) {
  return (
    <ul className="class-list mt-4" data-testid={testId}>
      {classes.map((c) => (
        <li key={c.id} className="class-row class-row--class">
          <Link to={`/classes/${c.id}`} className="class-speller underline decoration-1 underline-offset-4">
            {classTitle(c)}
          </Link>
          <span className="class-state text-right">{count(c.spellers.length)}</span>
        </li>
      ))}
    </ul>
  );
}

const isPast = (c) => Boolean(c.archivedAt) || yearOf(c.intake).state === 'after';
const youngestFirst = (a, b) => b.intake - a.intake || a.form - b.form;

function ClassList({ classes, onCreate }) {
  const now = classes.filter((c) => !isPast(c)).sort(youngestFirst);
  const past = classes.filter(isPast).sort(youngestFirst);
  return (
    <>
      <h1 className="on-rule-display font-display font-semibold text-foreground">Your classes</h1>
      <p className="level-lede mt-5 text-foreground/85">
        Each class keeps the same children from Reception to Year 6, and moves up by itself every September. Print a card for each child: they
        scan it to join, and it lasts until they leave.
      </p>
      {now.length > 0 && (
        <div className="mt-4">
          <ClassRows classes={now} testId="class-list" />
        </div>
      )}
      <h2 className="mt-12 font-display text-2xl font-bold text-foreground">{now.length ? 'Add another class' : 'Add a class'}</h2>
      <ClassForm classes={classes} onSave={onCreate} />
      {past.length > 0 && (
        <section aria-labelledby="class-archived" className="mt-14">
          <h2 id="class-archived" className="font-display text-2xl font-bold text-foreground">
            Past classes
          </h2>
          <p className="mt-1 text-base text-foreground/80">Classes that have finished Year 6, and any you&apos;ve archived. You can look back at these, but not change them.</p>
          <ClassRows classes={past} testId="class-archived-list" />
        </section>
      )}
    </>
  );
}

const BackToClasses = () => (
  <Link to="/classes" className="inline-flex min-h-11 items-center gap-2 text-base text-foreground/80 hover:text-foreground">
    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your classes
  </Link>
);

/** A button that asks first. `question` says what will happen. */
function AskFirst({ label, question, yes, no, danger, onYes, testId }) {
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

function DeleteClass({ group, reload }) {
  const navigate = useNavigate();
  return (
    <AskFirst
      label="Delete this class"
      question={`Delete class ${group.name} and all its spellers? Their cards will stop working. This can't be undone.`}
      yes="Yes, delete the class"
      no="Keep it"
      danger
      testId="class-delete"
      onYes={async () => {
        const res = await getClassStore().remove(group.id);
        if (res.ok) {
          navigate('/classes');
          await reload();
        }
        return res;
      }}
    />
  );
}

/** Looking back at a class that has left, or that was archived. */
function PastClass({ group, reload }) {
  const [error, setError] = useState('');
  return (
    <div data-testid="class-is-archived">
      <BackToClasses />
      <h1 className="on-rule-display font-display font-semibold text-foreground" data-testid="class-title">
        {classTitle(group)}
      </h1>
      <p className="level-lede mt-3 text-foreground/85">
        {group.archivedAt && `Archived on ${longDate(group.archivedAt)}. `}You can look back at this class, but not change it. The children&apos;s cards and progress still work.
      </p>
      <h2 className="mt-10 font-display text-2xl font-bold text-foreground">{count(group.spellers.length)}</h2>
      {group.spellers.length > 0 && (
        <ol className="class-list class-list--names mt-4">
          {group.spellers.map((s, i) => (
            <li key={s.id} className="class-row class-row--name">
              <span className="class-number">{i + 1}</span>
              <span className="class-speller">{s.name}</span>
              <span className="class-state">{s.joinedAt ? 'Joined' : 'Never joined'}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-foreground/20 pt-4">
        {group.archivedAt && (
          <button
            type="button"
            className="level-quiet"
            data-testid="class-bring-back"
            onClick={async () => {
              const res = await getClassStore().bringBack(group.id);
              if (res.ok) await reload();
              else setError(res.error);
            }}
          >
            Bring this class back
          </button>
        )}
        <DeleteClass group={group} reload={reload} />
      </div>
      <Problem>{error}</Problem>
    </div>
  );
}

function OneClass({ group, classes, reload }) {
  const store = getClassStore();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(null); // { id, what: 'card' | 'change' }
  const [packing, setPacking] = useState(false);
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
  const { origin, host } = window.location;
  const cards = {
    address: `${host}/join`,
    link: (s) => `${origin}/join#${classMode() === 'tryout' ? packCard({ code: s.code, name: s.name, className: group.name, intake: group.intake }) : s.code}`,
    async picture(speller) {
      const QRCode = qr.current || (await import('qrcode').then((mod) => mod.default || mod));
      return joinCardImage({ speller, group, address: cards.address, qr: QRCode.create(cards.link(speller), { errorCorrectionLevel: 'M' }) });
    },
    print(spellers) {
      if (!qr.current) return;
      const { title, style, body } = joinCardSheet({ group, spellers, address: cards.address, makeQr: (text) => qr.current.create(text, { errorCorrectionLevel: 'M' }), linkFor: cards.link });
      openPrintWindow(wrapDocument(title, style, body));
    },
    async downloadAll() {
      setPacking(true);
      setError('');
      try {
        const pictures = [];
        for (const s of group.spellers) pictures.push({ name: `${fileName(s.name)} join card.png`, blob: await cards.picture(s) });
        saveFile(await zipPictures(pictures), `Class ${fileName(group.name.replace('/', '-'))} join cards.zip`);
      } catch (err) {
        setError("We couldn't make the pictures. Try again, or print the cards instead.");
      }
      setPacking(false);
    },
  };
  const others = classes.filter((c) => c.id !== group.id && !isPast(c)).sort(youngestFirst);
  const joined = group.spellers.filter((s) => s.joinedAt).length;

  return (
    <>
      <BackToClasses />
      {editing ? (
        <ClassForm
          classes={classes}
          group={group}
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
            {classTitle(group)}
          </h1>
          <button type="button" className="level-quiet" onClick={() => setEditing(true)} data-testid="class-edit">
            Wrong year?
          </button>
        </div>
      )}
      <p className="level-lede mt-3 text-foreground/85" data-testid="class-summary">
        {count(group.spellers.length)}
        {group.spellers.length > 0 && `, ${joined === 0 ? 'none have joined yet' : joined === group.spellers.length ? 'all joined' : `${joined} joined`}`}.
      </p>

      <div className="class-columns">
        <section aria-labelledby="class-spellers">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h2 id="class-spellers" className="font-display text-2xl font-bold text-foreground">
              Spellers
            </h2>
            {group.spellers.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
                <button type="button" className="level-main" onClick={() => cards.print(group.spellers)} data-testid="class-print">
                  Print {group.spellers.length === 1 ? 'the join card' : 'all join cards'}
                </button>
                <button type="button" className="level-quiet" disabled={packing} onClick={cards.downloadAll} data-testid="class-download-all">
                  {packing ? 'Making the pictures' : 'Download as pictures'}
                </button>
              </div>
            )}
          </div>
          {group.spellers.length > 0 ? (
            <ol className="class-list mt-4" data-testid="class-spellers">
              {group.spellers.map((s, i) => (
                <Speller key={s.id} speller={s} number={i + 1} group={group} others={others} open={open?.id === s.id ? open.what : null} onOpen={(what) => setOpen({ id: s.id, what })} onDone={() => setOpen(null)} cards={cards} act={act} />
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

      <Problem>{error}</Problem>
      <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-foreground/20 pt-4">
        <AskFirst
          label="Archive this class"
          question={`Archive class ${group.name}? Do this if you no longer look after it here. The children keep their cards and progress, and you can bring the class back.`}
          yes="Yes, archive it"
          no="Not yet"
          testId="class-archive"
          onYes={async () => {
            const res = await store.archive(group.id);
            if (res.ok) {
              navigate('/classes');
              await reload();
              toast.success(`Class ${group.name} is archived`, { description: "You'll find it under Past classes." });
            }
            return res;
          }}
        />
        <DeleteClass group={group} reload={reload} />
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

  const group = classId && classes?.find((c) => c.id === classId);
  const title = group ? classTitle(group) : 'Your classes';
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
  } else if (!classes) {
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
    content = isPast(group) ? <PastClass group={group} reload={reload} /> : <OneClass key={group.id} group={group} classes={classes} reload={reload} />;
  } else {
    content = (
      <ClassList
        classes={classes}
        onCreate={async (values) => {
          const res = await getClassStore().create(values);
          if (res.ok) {
            await reload();
            if (res.ids.length === 1) navigate(`/classes/${res.ids[0]}`);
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
