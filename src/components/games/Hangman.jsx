// Hangman, with stars: each wrong guess dims one of six stars. Lose them all
// and the word is shown. Nothing is drawn being hurt.
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { SpeakButton } from "@/components/SpeakButton";
import { HANGMAN_LIVES, maskWord } from "@/lib/wordGames";
import { Message, QuestionRunner } from "./shared";

const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("");

function Guess({ q, api, ttsRate }) {
  const [guessed, setGuessed] = useState(() => new Set());
  const [note, setNote] = useState("");
  const wrong = [...guessed].filter((ch) => !q.answer.includes(ch));
  const lives = HANGMAN_LIVES - wrong.length;
  const masked = maskWord(q.answer, guessed);
  const won = masked.every(Boolean);
  const lost = lives <= 0;
  const over = won || lost;

  const guess = (ch) => {
    if (over || guessed.has(ch)) return;
    setGuessed(new Set(guessed).add(ch));
    setNote(q.answer.includes(ch) ? `Yes, there is a "${ch}".` : `No "${ch}" in this word.`);
  };

  useEffect(() => {
    if (!over) return;
    if (lost) api.miss(q.entry);
    api.solved();
    setNote(won ? "You saved the stars!" : `Out of stars. The word was "${q.answer}".`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^[a-z]$/i.test(e.key)) return;
      guess(e.key.toLowerCase());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const clue = q.entry.definition || "";
  return (
    <div data-testid="hangman">
      <p className="text-sm text-muted-foreground">Guess the word one letter at a time. Each wrong guess dims a star.</p>
      <p className="mt-3 flex gap-1" role="img" aria-label={`${lives} of ${HANGMAN_LIVES} stars left`} data-testid="hangman-lives">
        {Array.from({ length: HANGMAN_LIVES }, (_, i) => (
          <Star key={i} className={`h-7 w-7 ${i < lives ? "fill-amber-400 text-amber-400" : "text-foreground/25"}`} aria-hidden="true" />
        ))}
      </p>
      {clue && <p className="mt-3 text-base">Clue: {clue}</p>}
      <div className="mt-2 flex items-center gap-2">
        <SpeakButton text={q.answer} ttsRate={ttsRate} label="Hear the word" />
        <span className="text-xs text-muted-foreground">Hear the word</span>
      </div>
      <p className="mt-5 flex flex-wrap gap-2 font-display text-3xl font-bold" role="img" aria-label={`The word: ${masked.map((c) => c || "blank").join(" ")}`} data-testid="hangman-word">
        {(lost ? [...q.answer] : masked).map((ch, i) => (
          <span key={i} className={`flex h-12 w-10 items-end justify-center border-b-4 ${lost && !guessed.has(ch) ? "border-rose-400 text-destructive" : "border-foreground/50"}`}>
            {ch || ""}
          </span>
        ))}
      </p>
      <div className="mt-5 flex flex-wrap gap-1.5" role="group" aria-label="Letters">
        {LETTERS.map((ch) => {
          const used = guessed.has(ch);
          const hit = used && q.answer.includes(ch);
          return (
            <button
              key={ch}
              type="button"
              disabled={used || over}
              onClick={() => guess(ch)}
              className={`h-11 w-11 rounded-lg border-2 text-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                hit ? "border-emerald-400/70 bg-emerald-400/15" : used ? "border-foreground/10 opacity-30" : "border-foreground/25 bg-foreground/5 hover:border-primary/60"
              }`}
              data-testid={`hangman-key-${ch}`}
            >
              {ch}
            </button>
          );
        })}
      </div>
      <Message kind={won ? "ok" : lost ? "no" : "info"}>{note}</Message>
    </div>
  );
}

export function Hangman({ questions, onMiss, onFinish, ttsRate }) {
  return (
    <QuestionRunner questions={questions} onMiss={onMiss} onFinish={onFinish}>
      {(q, api) => <Guess q={q} api={api} ttsRate={ttsRate} />}
    </QuestionRunner>
  );
}
