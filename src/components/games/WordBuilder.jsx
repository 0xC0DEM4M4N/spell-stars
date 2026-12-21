// Word builder: put the pieces together and spell the result.
import { useState } from "react";
import { normaliseWord } from "@/lib/wordKey";
import { Message, QuestionRunner, SMALL_BUTTON, TEXT_INPUT } from "./shared";

const MAX_TRIES = 3;

function Build({ q, api }) {
  const [typed, setTyped] = useState("");
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  const [showRule, setShowRule] = useState(false);
  const clue = q.entry.definition || q.entry.exampleSentence || "";

  const check = (e) => {
    e.preventDefault();
    if (!typed.trim() || done) return;
    if (normaliseWord(typed) === q.answer) {
      setDone(true);
      setNote("That's right!");
      api.solved();
      return;
    }
    api.miss(q.entry);
    if (tries + 1 >= MAX_TRIES) {
      setDone(true);
      setNote(`It is spelt "${q.answer}".`);
      api.solved();
    } else {
      setTries(tries + 1);
      setNote("Not quite. Have another go.");
    }
  };

  return (
    <div>
      <p className="text-sm text-muted-foreground">Put the pieces together. Spell the new word.</p>
      <p className="mt-4 flex flex-wrap items-center gap-3 font-display text-3xl font-bold" data-testid="builder-parts">
        {q.parts.map((part, i) => (
          <span key={i} className="flex items-center gap-3">
            {i > 0 && <span aria-label="plus" className="text-muted-foreground">+</span>}
            <span className="rounded-xl border-2 border-primary/50 bg-primary/10 px-4 py-2">{part}</span>
          </span>
        ))}
        <span aria-label="makes" className="text-muted-foreground">=</span>
        <span className="rounded-xl border-2 border-dashed border-foreground/40 px-4 py-2" data-testid="builder-result">
          {done ? q.answer : "?"}
        </span>
      </p>
      {clue && <p className="mt-3 text-sm text-muted-foreground">Clue: {clue}</p>}
      {!done && (
        <form onSubmit={check} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="builder-input">The new word</label>
          <input
            id="builder-input"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={TEXT_INPUT}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-testid="builder-input"
          />
          <button type="submit" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:brightness-110" data-testid="builder-check">
            Check
          </button>
        </form>
      )}
      {!done && q.rule && (
        <div className="mt-4">
          {showRule ? (
            <p className="text-sm text-muted-foreground">Hint: {q.rule}.</p>
          ) : (
            <button type="button" className={SMALL_BUTTON} onClick={() => setShowRule(true)}>Show a hint</button>
          )}
        </div>
      )}
      {done && q.rule && <p className="mt-3 text-sm text-muted-foreground">The spelling rule: {q.rule}.</p>}
      <Message kind={done && note.startsWith("That") ? "ok" : note ? "no" : "info"}>{note}</Message>
    </div>
  );
}

export function WordBuilder({ questions, onMiss, onFinish }) {
  return (
    <QuestionRunner questions={questions} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Build q={q} api={api} />}
    </QuestionRunner>
  );
}
