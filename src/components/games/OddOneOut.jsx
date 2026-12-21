// Odd one out: three of the four words follow the same spelling rule.
import { useState } from "react";
import { Message, OPTION, OPTION_NO, OPTION_OK, QuestionRunner } from "./shared";

function Odd({ q, api }) {
  const [wrong, setWrong] = useState(() => new Set());
  const [right, setRight] = useState(false);

  const pick = (word) => {
    if (right || wrong.has(word)) return;
    if (word === q.answer) {
      setRight(true);
      api.solved();
    } else {
      setWrong(new Set(wrong).add(word));
      api.miss(q.odd);
    }
  };

  return (
    <div>
      <p className="text-sm text-muted-foreground">Three of these words follow the same spelling rule. Which one doesn't?</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Words">
        {q.options.map((word) => (
          <button
            key={word}
            type="button"
            disabled={wrong.has(word) || (right && word !== q.answer)}
            onClick={() => pick(word)}
            className={`${OPTION} text-xl ${wrong.has(word) ? OPTION_NO : ""} ${right && word === q.answer ? OPTION_OK : ""}`}
            data-testid={`odd-option-${word}`}
          >
            {word}
          </button>
        ))}
      </div>
      <Message kind={right ? "ok" : wrong.size ? "no" : "info"}>
        {right ? "Yes!" : wrong.size ? "That one follows the rule. Look again." : ""}
      </Message>
      {right && (
        <div className="mt-1 space-y-1 rounded-xl border border-foreground/15 bg-foreground/5 p-3 text-sm" data-testid="odd-explain">
          <p>The other three: {q.rule}.</p>
          <p>
            <strong>{q.answer}</strong> goes with: {q.oddRule}.
          </p>
        </div>
      )}
    </div>
  );
}

export function OddOneOut({ questions, onMiss, onFinish }) {
  return (
    <QuestionRunner questions={questions} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Odd q={q} api={api} />}
    </QuestionRunner>
  );
}
