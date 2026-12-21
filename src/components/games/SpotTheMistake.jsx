// Spot the mistake: one word in a sentence is misspelt. Tap it, then type it
// correctly.
import { useState } from "react";
import { normaliseWord } from "@/lib/wordKey";
import { Message, QuestionRunner, SMALL_BUTTON, TEXT_INPUT } from "./shared";

const MAX_TRIES = 3;

function Spot({ q, api }) {
  const [stage, setStage] = useState("find"); // find, fix, done
  const [notWrong, setNotWrong] = useState(() => new Set());
  const [typed, setTyped] = useState("");
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState("");
  const [showMeaning, setShowMeaning] = useState(false);

  const tap = (i) => {
    if (stage !== "find" || notWrong.has(i)) return;
    if (i === q.wrongIndex) {
      setStage("fix");
      setNote("Yes, you found the mistake! Now type the word the right way.");
    } else {
      setNotWrong(new Set(notWrong).add(i));
      api.miss(q.entry);
      setNote("No, that word is spelt correctly. Have another look.");
    }
  };

  const check = (e) => {
    e.preventDefault();
    if (!typed.trim()) return;
    if (normaliseWord(typed) === normaliseWord(q.answer)) {
      setStage("done");
      setNote("Correct! You spotted it and put it right.");
      api.solved();
      return;
    }
    api.miss(q.entry);
    if (tries + 1 >= MAX_TRIES) {
      setStage("done");
      setNote(`Not this time. It is spelt "${q.answer}".`);
      api.solved();
    } else {
      setTries(tries + 1);
      setNote("Not quite. Have another go.");
    }
  };

  return (
    <div>
      {q.first && (
        <ol className="mb-4 list-decimal space-y-1 rounded-xl border border-foreground/15 bg-foreground/5 py-3 pl-8 pr-4 text-sm" data-testid="spot-howto">
          <li>Read the sentence. One word is spelt wrong.</li>
          <li>Click the word you think is the mistake. You'll find out straight away if you're right.</li>
          <li>Then type that word with the correct spelling.</li>
        </ol>
      )}
      <p className="text-base font-semibold text-foreground">
        {stage === "find" ? "Click the misspelt word." : stage === "fix" ? "Type the correct spelling." : "The sentence, put right:"}
      </p>
      <p className="mt-4 flex flex-wrap gap-x-1.5 gap-y-2 text-2xl leading-snug" data-testid="spot-sentence">
        {q.tokens.map((t, i) => {
          const isWrong = i === q.wrongIndex;
          return (
            <button
              key={i}
              type="button"
              disabled={stage !== "find" || notWrong.has(i)}
              onClick={() => tap(i)}
              className={`rounded-lg px-1.5 py-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default ${
                stage === "find" && !notWrong.has(i) ? "hover:bg-primary/15" : ""
              } ${notWrong.has(i) ? "text-success" : ""} ${isWrong && stage === "fix" ? "bg-rose-400/20 underline decoration-wavy" : ""} ${
                stage === "done" && isWrong ? "bg-emerald-400/20 font-bold" : ""
              }`}
              data-testid={`spot-word-${i}`}
            >
              {stage === "done" && isWrong ? q.fixed : t.text}
            </button>
          );
        })}
      </p>
      {stage === "fix" && (
        <form onSubmit={check} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="spot-fix">The correct spelling</label>
          <input
            id="spot-fix"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={TEXT_INPUT}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-testid="spot-input"
          />
          <button type="submit" className="rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:brightness-110" data-testid="spot-check">
            Check
          </button>
        </form>
      )}
      {q.entry.definition && stage !== "done" && (
        <div className="mt-4">
          {showMeaning ? (
            <p className="text-sm text-muted-foreground">Meaning of the word: {q.entry.definition}</p>
          ) : (
            <button type="button" className={SMALL_BUTTON} onClick={() => setShowMeaning(true)}>Show the meaning</button>
          )}
        </div>
      )}
      <Message kind={/^(Yes|Correct)/.test(note) ? "ok" : note ? "no" : "info"}>{note}</Message>
    </div>
  );
}

export function SpotTheMistake({ questions, onMiss, onFinish }) {
  const prepared = questions.map((q, i) => ({ ...q, first: i === 0, fixed: q.tokens[q.wrongIndex].text.replace(q.wrong, q.answer) }));
  return (
    <QuestionRunner questions={prepared} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Spot q={q} api={api} />}
    </QuestionRunner>
  );
}
