// Scramble and snap: tap the jumbled letters in the right order. You can also
// type them.
import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "@/components/SpeakButton";
import { Message, QuestionRunner, SMALL_BUTTON } from "./shared";

const TILE =
  "flex h-12 w-12 items-center justify-center rounded-xl border-2 text-2xl font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Jumble({ q, api, ttsRate }) {
  const [placed, setPlaced] = useState([]); // tile ids, in order
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const box = useRef(null);
  const clue = q.entry.definition || "";

  useEffect(() => {
    if (box.current) box.current.focus();
  }, []);

  const attempt = (ids) => {
    const word = ids.map((id) => q.letters.find((l) => l.id === id).ch).join("");
    if (word === q.answer) {
      setDone(true);
      setNote("Snap! That's the word.");
      api.solved();
    } else {
      api.miss(q.entry);
      setNote("Not quite. The letters are back, have another go.");
      setPlaced([]);
    }
  };

  const place = (id) => {
    if (done || placed.includes(id)) return;
    const next = [...placed, id];
    setNote("");
    setPlaced(next);
    if (next.length === q.letters.length) attempt(next);
  };

  const remove = (id) => {
    if (!done) setPlaced(placed.filter((p) => p !== id));
  };

  const firstLetter = () => {
    const first = q.letters.find((l) => l.ch === q.answer[0] && !placed.includes(l.id));
    api.miss(q.entry);
    setPlaced(first ? [first.id] : []);
    setNote("The first letter is in place.");
  };

  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      setPlaced(placed.slice(0, -1));
    } else if (/^[a-z]$/i.test(e.key)) {
      const tile = q.letters.find((l) => l.ch === e.key.toLowerCase() && !placed.includes(l.id));
      if (tile) place(tile.id);
    }
  };

  return (
    <div ref={box} tabIndex={-1} onKeyDown={onKey} className="outline-none" data-testid="scramble">
      <p className="text-sm text-muted-foreground">Put the letters in order to spell the word.</p>
      {clue && <p className="mt-3 text-base">Clue: {clue}</p>}
      <div className="mt-2 flex items-center gap-2">
        <SpeakButton text={q.answer} ttsRate={ttsRate} label="Hear the word" />
        <span className="text-xs text-muted-foreground">Hear the word</span>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Your word" data-testid="scramble-slots">
        {q.letters.map((_, slot) => {
          const id = placed[slot];
          const letter = id != null ? q.letters.find((l) => l.id === id).ch : "";
          return letter ? (
            <button key={slot} type="button" onClick={() => remove(id)} aria-label={`${letter}, tap to take back`} className={`${TILE} ${done ? "border-emerald-400 bg-emerald-400/15" : "border-primary bg-primary/15"}`}>
              {letter}
            </button>
          ) : (
            <span key={slot} className={`${TILE} border-dashed border-foreground/30`} aria-hidden="true" />
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2" aria-label="Letters to use" data-testid="scramble-tiles">
        {q.letters.map((l) => (
          <button
            key={l.id}
            type="button"
            disabled={placed.includes(l.id) || done}
            onClick={() => place(l.id)}
            className={`${TILE} border-foreground/30 bg-foreground/5 hover:border-primary/60 disabled:opacity-25`}
            data-testid="scramble-tile"
          >
            {l.ch}
          </button>
        ))}
      </div>

      {!done && (
        <div className="mt-5 flex gap-2">
          <button type="button" className={SMALL_BUTTON} onClick={() => setPlaced([])}>Start again</button>
          <button type="button" className={SMALL_BUTTON} onClick={firstLetter}>Give me the first letter</button>
        </div>
      )}
      <Message kind={done ? "ok" : note.startsWith("Not") ? "no" : "info"}>{note}</Message>
    </div>
  );
}

export function Scramble({ questions, onMiss, onFinish, ttsRate }) {
  const rounds = questions.map((r) => ({ ...r, entry: r.entry }));
  return (
    <QuestionRunner questions={rounds} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Jumble q={q} api={api} ttsRate={ttsRate} />}
    </QuestionRunner>
  );
}
