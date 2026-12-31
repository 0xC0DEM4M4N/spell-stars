import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AskFirst, Problem, Shell, useSchoolPage } from '@/components/ClassShell';
import { toast } from '@/components/ui/sonner';
import { getClassStore, classMode } from '@/lib/classStore';
import { classTitle } from '@/lib/classes';
import { MAX_SCHOOL_NAME, MAX_STAFF_NAME, PRETEND_STAFF, admins, cleanEmail, hasClass, isAdmin, placeOf, staffEmail, unlikeOurs } from '@/lib/school';
import { andList, isPast, youngestFirst } from '@/pages/ClassesPage';

function RoleField({ id, value, onChange }) {
  return (
    <div className="class-field class-field--year">
      <label htmlFor={id}>Can do</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} data-testid={id}>
        <option value="staff">Staff</option>
        <option value="admin">Admin</option>
      </select>
    </div>
  );
}

function AddPerson({ school, act }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('staff');
  const [sure, setSure] = useState(''); // our domain, while asking about one that isn't
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pretend = PRETEND_STAFF.filter((p) => !school.staff.some((s) => s.email === p.email));
  const add = async () => {
    setBusy(true);
    const res = await act('addStaff', { name, email, role });
    setBusy(false);
    setSure('');
    setError(res.ok ? '' : res.error);
    if (!res.ok) return;
    toast.success(`${name.trim()} is on the list`, { description: `They can sign in with ${cleanEmail(email)}.` });
    setName('');
    setEmail('');
    setRole('staff');
  };
  return (
    <form
      noValidate
      className="class-form"
      onSubmit={(e) => {
        e.preventDefault();
        const ours = email.includes('@') && unlikeOurs(email, school.me.email);
        setError('');
        if (ours && !sure) setSure(ours);
        else add();
      }}
    >
      <div className="class-field">
        <label htmlFor="staff-name">Name</label>
        <input id="staff-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_STAFF_NAME} autoComplete="off" data-testid="staff-name" />
      </div>
      <div className="class-field">
        <label htmlFor="staff-email">Email they&apos;ll sign in with</label>
        <input
          id="staff-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSure('');
          }}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          data-testid="staff-email"
        />
      </div>
      <RoleField id="staff-role" value={role} onChange={setRole} />
      {!sure && (
        <button type="submit" className="level-main" disabled={busy || !name.trim() || !email.trim()} data-testid="staff-add">
          Add to the list
        </button>
      )}
      {classMode() === 'tryout' && !name && !email && pretend.length > 0 && (
        <button
          type="button"
          className="level-quiet"
          data-testid="staff-pretend"
          onClick={() => {
            setName(pretend[0].name);
            setEmail(pretend[0].email);
          }}
        >
          Fill in a made-up person
        </button>
      )}
      <div className="basis-full" role="status">
        {sure && (
          <div data-testid="staff-sure">
            <p className="max-w-[40rem] text-base font-semibold text-foreground">
              {cleanEmail(email)} isn&apos;t an @{sure} address like yours. They&apos;ll be able to see every class. Add it anyway?
            </p>
            <div className="flex gap-x-6">
              <button type="submit" className="level-quiet" disabled={busy} data-testid="staff-sure-yes">
                Yes, add it
              </button>
              <button type="button" className="level-quiet" onClick={() => setSure('')}>
                No, change it
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="basis-full">
        <Problem>{error}</Problem>
      </div>
    </form>
  );
}

function Person({ person, school, classes, open, onOpen, onDone, act }) {
  const [name, setName] = useState(person.name);
  const [role, setRole] = useState(person.role);
  const [error, setError] = useState('');
  const row = useRef(null);
  const wasOpen = useRef(false);
  const me = person.id === school.me.id;
  const manage = isAdmin(school.me);
  const theirs = classes.filter((c) => hasClass(person, c)).map((c) => classTitle(c));
  useEffect(() => {
    if (wasOpen.current && !open) row.current?.querySelector('button')?.focus();
    wasOpen.current = open;
    if (open) {
      setName(person.name);
      setRole(person.role);
      setError('');
    }
  }, [open, person.name, person.role]);

  if (!open) {
    return (
      <li ref={row} className="class-row class-row--class" data-testid="staff-row">
        <span className="min-w-0 py-2.5">
          <span className="class-speller">
            {person.name}
            {me && ' (you)'}
          </span>
          {manage && <span className="class-state block break-words">{person.email}</span>}
          <span className="class-state block">
            {[isAdmin(person) && 'Admin', theirs.length > 0 && andList(theirs), !person.joinedAt && 'Not signed in yet'].filter(Boolean).join('. ')}
          </span>
        </span>
        {manage && (
          <button type="button" className="level-quiet" onClick={onOpen} aria-label={`Change ${person.name}`}>
            Change
          </button>
        )}
      </li>
    );
  }
  const email = staffEmail({ person, school, address: `${window.location.host}/account` });
  const run = async (...args) => {
    const res = await act(...args);
    setError(res.ok ? '' : res.error);
    return res;
  };
  return (
    <li className="class-open" data-testid="staff-open">
      <form
        className="class-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if ((await run('updateStaff', person.id, { name, role })).ok) onDone();
        }}
      >
        <div className="class-field">
          <label htmlFor="person-name">Name</label>
          <input id="person-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_STAFF_NAME} autoComplete="off" autoFocus />
        </div>
        <RoleField id="person-role" value={role} onChange={setRole} />
        <button type="submit" className="level-main" disabled={!name.trim()}>
          Save
        </button>
        <button type="button" className="level-quiet" onClick={onDone}>
          Close
        </button>
      </form>
      <Problem>{error}</Problem>
      <p className="mt-4 break-words text-base text-foreground/85">Signs in with {person.email}. If that changes, remove them and add the new address.</p>
      {classes.length > 0 && (
        <fieldset className="mt-5 min-w-0">
          <legend className="text-base font-semibold text-foreground">Their classes</legend>
          <p className="mt-1 max-w-[38rem] text-base text-foreground/80">
            Tick as many as you like. These come first in their list, and stay with the year group: whoever has Year 4 gets the next Year 4 in September.
          </p>
          <div className="class-ticks">
            {classes.map((c) => (
              <label key={c.id}>
                <input type="checkbox" checked={hasClass(person, c)} onChange={(e) => run('setPlace', person.id, placeOf(c), e.target.checked)} />
                {classTitle(c)}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {!me && (
        <div className="mt-3 flex flex-wrap items-center gap-x-6">
          <a href={email.href} className="level-quiet" data-testid="staff-write">
            Write them an email
          </a>
          <AskFirst
            label="Remove from the list"
            question={`Remove ${person.name}? They won't be able to see the school any more. The classes and children stay as they are.`}
            yes="Yes, remove"
            no="Keep"
            danger
            testId="staff-remove"
            onYes={() => run('removeStaff', person.id)}
          />
        </div>
      )}
    </li>
  );
}

function SchoolName({ school, act }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(school.name);
  const [error, setError] = useState('');
  if (!editing) {
    return (
      <div className="flex flex-wrap items-baseline gap-x-6">
        <h1 className="on-rule-display font-display font-semibold text-foreground" data-testid="school-title">
          {school.name}
        </h1>
        {isAdmin(school.me) && (
          <button
            type="button"
            className="level-quiet"
            onClick={() => {
              setName(school.name);
              setEditing(true);
            }}
          >
            Change the name
          </button>
        )}
      </div>
    );
  }
  return (
    <form
      className="class-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await act('renameSchool', name);
        setError(res.ok ? '' : res.error);
        if (res.ok) setEditing(false);
      }}
    >
      <div className="class-field">
        <label htmlFor="school-rename">School&apos;s name</label>
        <input id="school-rename" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_SCHOOL_NAME} autoComplete="off" autoFocus />
      </div>
      <button type="submit" className="level-main" disabled={!name.trim()}>
        Save
      </button>
      <button type="button" className="level-quiet" onClick={() => setEditing(false)}>
        Cancel
      </button>
      <div className="basis-full">
        <Problem>{error}</Problem>
      </div>
    </form>
  );
}

function Staff({ school, classes, reload }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(null);
  const manage = isAdmin(school.me);
  const inSchool = classes.filter((c) => !isPast(c) && placeOf(c)).sort(youngestFirst);
  const act = async (what, ...args) => {
    const res = await getClassStore()[what](...args);
    if (res.ok) await reload();
    return res;
  };
  return (
    <>
      <Link to="/classes" className="inline-flex min-h-11 items-center gap-2 text-base text-foreground/80 hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Your classes
      </Link>
      <SchoolName school={school} act={act} />
      <h2 className="mt-8 font-display text-2xl font-bold text-foreground">Staff</h2>
      <p className="mt-1 max-w-[42rem] text-base text-foreground/85">
        {manage
          ? 'Anyone on this list can sign in with their email and see every class. Admins can also change this list and delete classes.'
          : `To change this list, ask ${andList(admins(school.staff).map((p) => p.name))}.`}
      </p>
      <ul className="class-list mt-4" data-testid="staff-list">
        {school.staff.map((p) => (
          <Person key={p.id} person={p} school={school} classes={inSchool} open={manage && open === p.id} onOpen={() => setOpen(p.id)} onDone={() => setOpen(null)} act={act} />
        ))}
      </ul>
      {manage && school.staff.length > 1 && admins(school.staff).length === 1 && (
        <p className="mt-3 max-w-[42rem] text-base text-foreground/85" data-testid="second-admin">
          You&apos;re the only admin. Make someone else an admin too, so the school isn&apos;t stuck if you&apos;re away or leave.
        </p>
      )}
      {manage && (
        <>
          <h2 className="mt-12 font-display text-2xl font-bold text-foreground">Add someone</h2>
          <AddPerson school={school} act={act} />
          <div className="mt-14 border-t border-foreground/20 pt-4">
            <AskFirst
              label="Delete the school"
              question={`Delete ${school.name}, with all its classes, children and staff? Every join card will stop working. This can't be undone.`}
              yes="Yes, delete everything"
              no="Keep it"
              danger
              testId="school-delete"
              onYes={async () => {
                const res = await getClassStore().deleteSchool();
                if (res.ok) {
                  navigate('/classes');
                  await reload();
                }
                return res;
              }}
            />
          </div>
        </>
      )}
    </>
  );
}

export default function SchoolPage() {
  const { school, classes, reload, instead } = useSchoolPage();
  return (
    <Shell title="Staff and school" path="/school" people={school} reload={reload}>
      {instead || <Staff school={school} classes={classes} reload={reload} />}
    </Shell>
  );
}
