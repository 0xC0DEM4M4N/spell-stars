// Pieces every word game uses: the question-by-question runner, the button
// styles, and the "right / wrong" message.
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export const OPTION =
  "rounded-xl border-2 border-foreground/20 bg-foreground/5 px-4 py-3 text-left text-base font-semibold text-foreground transition-colors duration-200 hover:border-primary/60 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
export const OPTION_OK = "border-emerald-400/70 bg-emerald-400/15";
export const OPTION_NO = "border-rose-400/60 bg-rose-400/10 line-through";
export const TEXT_INPUT =
  "w-full rounded-xl border-2 border-foreground/25 bg-background px-4 py-3 text-lg font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
export const SMALL_BUTTON =
  "rounded-full border border-foreground/20 bg-foreground/5 px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** A short message under a question. `kind` is "ok", "no" or "info". */
export function Message({ kind = "info", children }) {
  const colour = { ok: "text-success", no: "text-destructive", info: "text-muted-foreground" }[kind];
  return (
    <p className={`mt-4 min-h-[1.75rem] text-base font-semibold ${colour}`} role="status" aria-live="polite">
      {children}
    </p>
  );
}

/**
 * Takes a list of questions one at a time. `children(question, api)` draws a
 * question; it calls `api.miss(entry)` for each slip and `api.solved()` when the
 * question is over, and the runner then offers the next one. At the end it
 * calls `onFinish({ errors, total })`, where `errors` is how many questions had
 * at least one slip.
 */
export function QuestionRunner({ questions, onMiss, onFinish, children }) {
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const slipped = useRef(new Set());
  const total = questions.length;

  const api = {
    answered,
    miss(entry) {
      if (!slipped.current.has(index) && entry && onMiss) onMiss(entry);
      slipped.current.add(index);
    },
    solved() {
      setAnswered(true);
    },
  };

  const next = () => {
    if (index + 1 >= total) onFinish({ errors: slipped.current.size, total });
    else {
      setIndex(index + 1);
      setAnswered(false);
    }
  };

  return (
    <div data-testid="game-runner">
      <div className="mb-4 flex items-center gap-3">
        <p className="shrink-0 font-mono text-xs text-muted-foreground">
          Question {index + 1} of {total}
        </p>
        <div
          className="h-2 flex-1 overflow-hidden rounded-full bg-foreground/10"
          role="progressbar"
          aria-label="Progress through this round"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={index + (answered ? 1 : 0)}
        >
          <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }} />
        </div>
      </div>
      <div key={index}>{children(questions[index], api)}</div>
      {answered && (
        <Button onClick={next} className="mt-4 rounded-full px-6" autoFocus data-testid="game-next">
          {index + 1 >= total ? "Finish" : "Next"}
        </Button>
      )}
    </div>
  );
}
