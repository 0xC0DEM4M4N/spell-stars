// Missing letters: a word with some letters left out. Type them in.
import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "@/components/SpeakButton";
import { Message, QuestionRunner } from "./shared";

const MAX_TRIES = 3;
const BOX =
  "flex h-14 w-11 items-center justify-center rounded-xl border-2 text-center text-3xl font-bold sm:w-12";

function Gaps({ q, api, ttsRate }) {
  const [typed, setTyped] = useState(() => ({})); // position -> letter
  const [wrong, setWrong] = useState(() => new Set());
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [note, setNote] = useState("");
  const boxes = useRef({});

  useEffect(() => {
    if (boxes.current[q.blanks[0]]) boxes.current[q.blanks[0]].focus();
  }, [q]);

  const set = (pos, value) => {
    const ch = value.slice(-1).toLowerCase();
    if (ch && !/[a-z]/.test(ch)) return;
    setTyped({ ...typed, [pos]: ch });
    setWrong(new Set());
    if (ch) {
      const next = q.blanks[q.blanks.indexOf(pos) + 1];
      if (next != null && boxes.current[next]) boxes.current[next].focus();
    }
  };

  const onKey = (e, pos) => {
    if (e.key === "Backspace" && !typed[pos]) {
      const prev = q.blanks[q.blanks.indexOf(pos) - 1];
      if (prev != null && boxes.current[prev]) boxes.current[prev].focus();
    }
  };

  const check = (e) => {
    e.preventDefault();
    if (done || q.blanks.some((p) => !typed[p])) {
      if (!done) setNote("Fill in every gap first.");
      return;
    }
    const bad = q.blanks.filter((p) => typed[p] !== q.answer[p]);
    if (bad.length === 0) {
      setDone(true);
      setNote("That's right!");
      api.solved();
      return;
    }
    api.miss(q.entry);
    if (tries + 1 >= MAX_TRIES) {
      setDone(true);
      setTyped(Object.fromEntries(q.blanks.map((p) => [p, q.answer[p]])));
      setNote(`Not this time. It is spelt "${q.answer}".`);
      api.solved();
    } else {
      setTries(tries + 1);
      setWrong(new Set(bad));
      setNote(bad.length === q.blanks.length ? "Not quite. Have another go." : "Some are right. The red boxes need another go.");
    }
  };

  const clue = q.entry.definition || "";
  return (
    <form onSubmit={check} data-testid="missing">
      <p className="text-sm text-muted-foreground">Some letters have gone missing. Type them in, then check.</p>
      {clue && <p className="mt-3 text-base">Clue: {clue}</p>}
      <div className="mt-2 flex items-center gap-2">
        <SpeakButton text={q.answer} ttsRate={ttsRate} label="Hear the word" />
        <span className="text-xs text-muted-foreground">Hear the word</span>
      </div>
      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="The word, with gaps">
        {[...q.answer].map((ch, i) =>
          q.blanks.includes(i) ? (
            <input
              key={i}
              ref={(el) => (boxes.current[i] = el)}
              value={typed[i] || ""}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => onKey(e, i)}
              disabled={done}
              aria-label={`Missing letter ${q.blanks.indexOf(i) + 1} of ${q.blanks.length}`}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`${BOX} bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                done ? "border-emerald-400 bg-emerald-400/15" : wrong.has(i) ? "border-rose-400" : "border-primary"
              }`}
              data-testid={`missing-box-${i}`}
            />
          ) : (
            <span key={i} className={`${BOX} border-transparent bg-foreground/5`}>{ch}</span>
          ),
        )}
      </div>
      {!done && (
        <button type="submit" className="mt-5 rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:brightness-110" data-testid="missing-check">
          Check
        </button>
      )}
      <Message kind={done && note.startsWith("That") ? "ok" : note ? "no" : "info"}>{note}</Message>
    </form>
  );
}

export function MissingLetters({ questions, onMiss, onFinish, ttsRate }) {
  return (
    <QuestionRunner questions={questions} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Gaps q={q} api={api} ttsRate={ttsRate} />}
    </QuestionRunner>
  );
}
