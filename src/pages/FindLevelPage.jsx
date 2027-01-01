import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Volume2 } from 'lucide-react';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { HandText } from '@/components/HandText';
import { LearnerGate } from '@/components/LearnerGate';
import { useLearners } from '@/context/LearnerContext';
import { useVoiceSettings } from '@/context/VoiceSettingsContext';
import { getYearWords, useYearsConfig } from '@/lib/yearData';
import { MAX_STEPS, answer, buildSteps, currentQuestion, gapFor, hideWord, loadLevels, resultOf, saveLevel, startCheck } from '@/lib/levelCheck';
import { usePageMeta } from '@/lib/pageMeta';
import { infoTitle } from '@/lib/pageSeo';
import { termForWeek } from '@/lib/scope';
import { SITE_ORIGIN, weekPath } from '@/lib/weekRoutes';
import PAGES from '@/content/pages.json';
import '@/styles/level.css';

const ABOUT = MAX_STEPS * 4; // "about 20 words"
const START_YEAR = 'spellstars.levelYear'; // this visit only

const longDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const place = ({ label, week }) => `${label}, week ${week}`;

/** Says things aloud with the device's voice, using the visitor's voice settings. */
function useSpeech(slow) {
  const { applyTo } = useVoiceSettings();
  const apply = useRef(applyTo);
  apply.current = applyTo;
  const say = useCallback(
    (parts) => {
      const synth = window.speechSynthesis;
      if (!synth) return;
      synth.cancel();
      parts.forEach((text) => {
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = 'en-GB';
        apply.current(speech, slow ? 0.7 : 0.88);
        synth.speak(speech);
      });
    },
    [slow],
  );
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  return say;
}

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Text with the spelling word taken out of it. */
function Hidden({ text, word }) {
  const parts = hideWord(text, word);
  return parts.map((part, i) => (
    <span key={i}>
      {i > 0 && (
        <>
          <span className="level-gap" aria-hidden="true" />
          <span className="sr-only">blank</span>
        </>
      )}
      {part}
    </span>
  ));
}

function Intro({ years, picked, onPick, onStart, starting, problem, last, name, say }) {
  return (
    <div className="level-inner level-intro">
      <div>
        <h1 className="on-rule-display font-display font-semibold text-foreground">Find your level</h1>
        <p className="level-lede mt-5 text-foreground/85">
          Not sure where to begin? Spell about {ABOUT} words and we&apos;ll find a good week to start from.
        </p>
        <p className="level-lede mt-3 text-foreground/85">
          It isn&apos;t a test, and nobody sees the answers. Some words will be easy and some will be hard. That&apos;s how it works.
        </p>
        {last && (
          <p className="mt-6 text-base text-foreground/85" data-testid="level-last">
            Last time{name ? ` for ${name}` : ''}, on {longDate(last.date)}:{' '}
            <Link to={weekPath(last.start.slug, last.start.week)} className="font-semibold text-foreground underline underline-offset-4">
              {place(last.start)}
            </Link>
          </p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onStart();
        }}
      >
        <fieldset>
          <legend className="text-xl font-bold text-foreground">Which year are you in{name ? `, ${name}` : ''}?</legend>
          <div className="level-years">
            {years.map((y) => (
              <label key={y.slug} className="level-year">
                <input type="radio" name="level-year" value={y.slug} checked={picked === y.slug} onChange={() => onPick(y.slug)} aria-label={y.label} data-testid={`level-year-${y.slug}`} />
                <span aria-hidden="true">{y.label.replace('Year ', '').replace('Reception', 'R')}</span>
                <svg aria-hidden="true" viewBox="0 0 100 100">
                  <path pathLength="1" d="M30 10C-4 26 -2 88 46 95C98 98 110 26 70 8C54 0 34 4 20 18" />
                </svg>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="submit" className="level-main" disabled={starting} data-testid="level-start">
            {starting ? 'Getting the words' : 'Start'}
          </button>
          {canSpeak() ? (
            <button type="button" className="level-quiet" onClick={() => say(['Hello. You will hear each word like this.'])} data-testid="level-sound">
              Check the sound
            </button>
          ) : null}
        </div>
        <p className="mt-5 max-w-[34rem] text-base text-foreground/80">
          {canSpeak()
            ? "Each word is read aloud in a sentence, so turn the sound up. If you can't hear it, you can show the meaning instead."
            : 'This browser can\u2019t read words aloud, so you\u2019ll see the meaning of each word instead.'}
        </p>
        {problem && (
          <p role="alert" className="mt-4 text-base font-semibold text-destructive">
            The words didn&apos;t load. Check your connection, then press Start again.
          </p>
        )}
      </form>
    </div>
  );
}

function Question({ question, number, gaps, say, onAnswer, onStop }) {
  const { entry } = question;
  const [typed, setTyped] = useState('');
  const [meaning, setMeaning] = useState(!canSpeak());
  const input = useRef(null);
  const heading = useRef(null);
  const gap = useMemo(() => (gaps ? gapFor(question) : null), [question, gaps]);
  const speak = useCallback(() => say([`${entry.word}.`, entry.exampleSentence, `${entry.word}.`]), [say, entry]);

  // Each word is a fresh screen: put the cursor (or the reader) in place, then say it.
  useEffect(() => {
    (input.current || heading.current)?.focus({ preventScroll: true });
    const id = setTimeout(speak, 350);
    return () => clearTimeout(id);
  }, [speak]);

  const again = () => {
    speak();
    input.current?.focus({ preventScroll: true });
  };

  return (
    <div className="level-inner level-ask">
      <div className="flex items-center justify-between gap-4">
        <h1 ref={heading} tabIndex={-1} className="text-base font-semibold text-foreground outline-none" data-testid="level-count">
          Word {number} <span className="font-normal text-foreground/75">of about {ABOUT}</span>
        </h1>
        <button type="button" className="level-quiet" onClick={onStop} data-testid="level-stop">
          Stop
        </button>
      </div>
      <div className="level-track" aria-hidden="true">
        <span style={{ transform: `scaleX(${Math.min(1, (number - 1) / (ABOUT + 1))})` }} />
      </div>

      <div className="level-word">
        {canSpeak() && (
          <button type="button" className="level-hear" onClick={again} data-testid="level-hear">
            <Volume2 className="h-6 w-6" aria-hidden="true" />
            Hear it again
          </button>
        )}

        {gap ? (
          <>
            <p className="level-spell">
              <span className="sr-only">Some letters are missing: </span>
              {gap.before}
              <span className="level-gap level-gap--letters" aria-hidden="true" style={{ width: `${gap.missing.length * 0.72}em` }} />
              <span className="sr-only"> blank </span>
              {gap.after}
            </p>
            <div role="group" aria-label="Which letters are missing?" className="level-choices">
              {gap.choices.map((choice) => (
                <button key={choice} type="button" onClick={() => onAnswer(gap.before + choice + gap.after)} data-testid="level-choice">
                  {choice}
                </button>
              ))}
            </div>
          </>
        ) : (
          <form
            className="contents"
            onSubmit={(e) => {
              e.preventDefault();
              if (typed.trim()) onAnswer(typed);
            }}
          >
            <p className="level-sentence">
              <Hidden text={entry.exampleSentence} word={entry.word} />
            </p>
            <label htmlFor="level-answer" className="sr-only">
              Type the missing word
            </label>
            <input
              ref={input}
              id="level-answer"
              className="level-line"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="next"
              maxLength={40}
              data-testid="level-answer"
            />
            <button type="submit" className="level-main" disabled={!typed.trim()} data-testid="level-next">
              Next word
            </button>
          </form>
        )}

        <div className="flex flex-wrap items-center gap-x-6">
          <button type="button" className="level-quiet" onClick={() => onAnswer('')} data-testid="level-skip">
            I don&apos;t know this one
          </button>
          {!meaning && (
            <button type="button" className="level-quiet" onClick={() => setMeaning(true)} data-testid="level-meaning">
              Show the meaning
            </button>
          )}
        </div>
        {meaning && (
          <p className="max-w-[40rem] text-lg text-foreground/85">
            <span className="font-semibold text-foreground">Meaning:</span> <Hidden text={entry.definition} word={entry.word} />
          </p>
        )}
      </div>
    </div>
  );
}

function RuleList({ title, lead, rules, years, link }) {
  if (!rules.length) return null;
  return (
    <section>
      <h2 className="font-display text-2xl font-bold text-foreground">{title}</h2>
      <p className="mt-1 text-base text-foreground/80">{lead}</p>
      <ul className="level-rules">
        {rules.map(({ rule, answers }) => (
          <li key={rule.slug + rule.focus}>
            <span className="block text-lg font-semibold leading-snug text-foreground">{rule.name}</span>
            <span className="mt-0.5 block text-base text-foreground/80">{answers.map((a) => a.entry.word).join(', ')}</span>
            {link && (
              <Link to={weekPath(rule.slug, rule.week)} className="level-quiet">
                Practise in {years.find((y) => y.slug === rule.slug)?.label}, week {rule.week}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Result({ result, years, termStructure, name, onAgain }) {
  const { start, top, sounds, strong, work, answers } = result;
  const heading = useRef(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, []);
  const term = termForWeek(start.week, termStructure);

  return (
    <div className="level-inner" data-testid="level-result">
      <HandText write className="text-3xl text-primary">
        {name ? `Well done, ${name}!` : 'Well done!'}
      </HandText>
      <h1 ref={heading} tabIndex={-1} className="level-place mt-4 font-display font-semibold text-foreground outline-none" data-testid="level-place">
        {top ? 'You can spell some of the hardest words we have' : `A good place to start is ${place(start)}`}
      </h1>
      <p className="level-lede mt-4 text-foreground/85">
        {top
          ? `Keep them fresh with ${place(start)}, or make a lesson from words you find tricky.`
          : sounds
            ? 'It begins with letter sounds, one each day, before moving on to whole words.'
            : `That's in the ${term} term's words. Work through a week at a time from there.`}
      </p>
      <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link to={weekPath(start.slug, start.week)} className="level-main" data-testid="level-go">
          Go to {place(start)}
        </Link>
        <button type="button" className="level-quiet" onClick={onAgain} data-testid="level-again">
          Do it again
        </button>
      </div>

      <div className="level-lists">
        <RuleList title="Good to practise next" lead="These need a bit more practice." rules={work} years={years} link />
        <RuleList title="Already strong" lead="Both words spelt correctly." rules={strong} years={years} />
      </div>

      <details className="level-all">
        <summary>See every word</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Word</th>
              <th scope="col">What you wrote</th>
            </tr>
          </thead>
          <tbody>
            {answers.map((a) => (
              <tr key={a.entry.word}>
                <th scope="row">{a.entry.word}</th>
                <td>{a.right ? 'Correct' : a.typed || 'Skipped'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p className="mt-8 max-w-[44rem] text-base text-foreground/80">
        This is a starting point from a short set of words, not a school assessment. If the week feels too easy or too hard, move
        forward or back. Try it again each half term to see what has changed: you&apos;ll get different words.
      </p>
    </div>
  );
}

export default function FindLevelPage() {
  const { status, yearsConfig } = useYearsConfig();
  const { activeLearnerId, activeLearner } = useLearners();
  const name = activeLearner?.name || '';
  const years = yearsConfig?.years || [];
  const [picked, setPicked] = useState(() => {
    try {
      return window.sessionStorage.getItem(START_YEAR) || 'year2';
    } catch (err) {
      return 'year2';
    }
  });
  const [check, setCheck] = useState(null);
  const [result, setResult] = useState(null);
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState(false);
  const young = ['reception', 'year1', 'year2'].includes(picked);
  const say = useSpeech(young);
  const past = useMemo(() => loadLevels(window.localStorage, activeLearnerId), [activeLearnerId, result, check]); // eslint-disable-line react-hooks/exhaustive-deps

  usePageMeta({
    title: infoTitle(PAGES['/find-your-level'].title),
    description: PAGES['/find-your-level'].description,
    canonical: `${SITE_ORIGIN}/find-your-level`,
  });

  // A check belongs to whoever started it.
  useEffect(() => {
    setCheck(null);
    setResult(null);
  }, [activeLearnerId]);

  const pick = (slug) => {
    setPicked(slug);
    try {
      window.sessionStorage.setItem(START_YEAR, slug);
    } catch (err) {
      // only a convenience
    }
  };

  const start = async () => {
    setStarting(true);
    setProblem(false);
    // Speaking inside the press lets phones play sound for the rest of the check.
    say([' ']);
    try {
      const lists = await Promise.all(years.map(async (y) => ({ slug: y.slug, label: y.label, entries: await getYearWords(y.slug, y.wordListPath) })));
      setResult(null);
      setCheck(startCheck(buildSteps(lists), picked, { avoid: past.slice(0, 2).flatMap((r) => r.words || []) }));
      window.scrollTo(0, 0);
    } catch (err) {
      setProblem(true);
    }
    setStarting(false);
  };

  const onAnswer = (typed) => {
    window.speechSynthesis?.cancel();
    const next = answer(check, typed);
    if (next.done) {
      const found = resultOf(next);
      saveLevel(window.localStorage, activeLearnerId, found);
      setResult(found);
      setCheck(null);
    } else setCheck(next);
  };

  const stop = () => {
    window.speechSynthesis?.cancel();
    setCheck(null);
    window.scrollTo(0, 0);
  };

  const question = check && currentQuestion(check);
  const number = check ? check.answers.length + 1 : 0;

  return (
    <div className="sheet min-h-screen bg-background text-foreground">
      <SiteHeader />
      <LearnerGate />
      <main id="main" tabIndex={-1} className="level outline-none">
        {question ? (
          <Question
            key={question.entry.id}
            question={question}
            number={number}
            gaps={picked === 'reception'}
            say={say}
            onAnswer={onAnswer}
            onStop={stop}
          />
        ) : result ? (
          <Result
            result={result}
            years={years}
            termStructure={yearsConfig.termStructure}
            name={name}
            onAgain={() => {
              setResult(null);
              window.scrollTo(0, 0);
            }}
          />
        ) : status === 'ready' ? (
          <Intro years={years} picked={picked} onPick={pick} onStart={start} starting={starting} problem={problem} last={past[0]} name={name} say={say} />
        ) : (
          <div className="level-inner">
            <h1 className="on-rule-display font-display font-semibold text-foreground">Find your level</h1>
            <p className="level-lede mt-5" role="status">
              {status === 'error' ? "This page didn't load. Check your connection and refresh." : 'Loading'}
            </p>
          </div>
        )}
      </main>
      {!question && <SiteFooter totalWords={yearsConfig?.differentWords} teachingWeeks={yearsConfig && Math.max(...years.map((y) => y.totalWeeks))} />}
    </div>
  );
}
