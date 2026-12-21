// Memory match: turn over two cards at a time and match each word with its
// meaning.
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Message } from "./shared";

const FLIP_BACK_MS = 1100;

export function MemoryMatch({ deck, onFinish }) {
  const [open, setOpen] = useState([]); // up to two card ids turned over
  const [matched, setMatched] = useState(() => new Set()); // pair numbers
  const [misses, setMisses] = useState(0);
  const [note, setNote] = useState("");
  const timer = useRef(null);
  const finished = useRef(false);
  const pairs = deck.length / 2;

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (pairs && matched.size === pairs && !finished.current) {
      finished.current = true;
      setNote("Every pair found!");
      timer.current = setTimeout(() => onFinish({ errors: misses > pairs ? 1 : 0, total: pairs }), 900);
    }
  }, [matched, pairs, misses, onFinish]);

  const flip = (card) => {
    if (open.length === 2 || open.includes(card.id) || matched.has(card.pair)) return;
    const next = [...open, card.id];
    setOpen(next);
    if (next.length < 2) return;
    const [a, b] = next.map((id) => deck.find((c) => c.id === id));
    if (a.pair === b.pair) {
      setMatched(new Set(matched).add(a.pair));
      setOpen([]);
      setNote("A match!");
    } else {
      setMisses(misses + 1);
      setNote("Not a pair. Remember where they are.");
      timer.current = setTimeout(() => setOpen([]), FLIP_BACK_MS);
    }
  };

  return (
    <div data-testid="memory">
      <p className="text-sm text-muted-foreground">Turn over two cards. Match each word with its meaning.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3" role="group" aria-label="Cards">
        {deck.map((card, i) => {
          const faceUp = open.includes(card.id) || matched.has(card.pair);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => flip(card)}
              disabled={matched.has(card.pair)}
              aria-label={faceUp ? `${card.kind === "word" ? "Word" : "Meaning"}: ${card.text}` : `Card ${i + 1}, face down`}
              className={`relative flex min-h-[5.75rem] items-center justify-center rounded-2xl border-2 p-2 text-center sm:min-h-[6.5rem] sm:p-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                matched.has(card.pair)
                  ? "border-emerald-400/60 bg-emerald-400/10"
                  : faceUp
                    ? "border-primary bg-primary/10"
                    : "border-foreground/25 bg-foreground/5 hover:border-primary/60"
              } ${card.kind === "word" ? "font-display text-base font-bold sm:text-xl" : "text-xs leading-snug sm:text-sm"}`}
              data-testid={`memory-card-${card.id}`}
            >
              {faceUp ? card.text : <span className="text-3xl text-foreground/30" aria-hidden="true">?</span>}
              {matched.has(card.pair) && <Check className="absolute right-2 top-2 h-4 w-4 text-success" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 font-mono text-xs text-muted-foreground">
        {matched.size} of {pairs} pairs found
      </p>
      <Message kind={note.startsWith("Not") ? "no" : note ? "ok" : "info"}>{note}</Message>
    </div>
  );
}
