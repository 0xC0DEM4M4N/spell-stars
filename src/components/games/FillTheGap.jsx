// Fill the gap: finish the sentence with the right one of three spellings.
import { useState } from "react";
import { SpeakButton } from "@/components/SpeakButton";
import { Message, OPTION, OPTION_NO, OPTION_OK, QuestionRunner } from "./shared";

function Gap({ q, api, ttsRate }) {
  const [wrong, setWrong] = useState(() => new Set());
  const [right, setRight] = useState(false);

  const pick = (option) => {
    if (right || wrong.has(option)) return;
    if (option === q.answer) {
      setRight(true);
      api.solved();
    } else {
      setWrong(new Set(wrong).add(option));
      api.miss(q.entry);
    }
  };

  return (
    <div>
      <p className="text-sm text-muted-foreground">Which spelling finishes the sentence?</p>
      <p className="mt-4 text-2xl leading-snug" data-testid="gap-sentence">
        {q.before}
        <span className={`mx-1 inline-block min-w-[5rem] border-b-4 text-center ${right ? "border-emerald-400 font-bold text-success" : "border-foreground/40 text-transparent"}`}>
          {right ? q.answer : "_____"}
        </span>
        {q.after}
        {right && <SpeakButton text={`${q.before}${q.answer}${q.after}`} ttsRate={ttsRate} label="Hear the sentence" className="ml-3 align-middle" />}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3" role="group" aria-label="Spellings to choose from">
        {q.options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={wrong.has(option) || (right && option !== q.answer)}
            onClick={() => pick(option)}
            className={`${OPTION} ${wrong.has(option) ? OPTION_NO : ""} ${right && option === q.answer ? OPTION_OK : ""}`}
            data-testid={`gap-option-${option}`}
          >
            {option}
          </button>
        ))}
      </div>
      <Message kind={right ? "ok" : wrong.size ? "no" : "info"}>{right ? "That's it!" : wrong.size ? "Not that one. Try another." : ""}</Message>
    </div>
  );
}

export function FillTheGap({ questions, onMiss, onFinish, ttsRate }) {
  return (
    <QuestionRunner questions={questions} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Gap q={q} api={api} ttsRate={ttsRate} />}
    </QuestionRunner>
  );
}
