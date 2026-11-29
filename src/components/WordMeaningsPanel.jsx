// "Words and meanings" for one lesson of your own: every word with its meaning
// and example sentence, a filter for words with no meaning or with AI-written
// meanings that nobody has checked, a place to add words, type meanings, and
// ask the AI for the missing ones. AI-written text is flagged until a person
// checks it (marks it checked, or changes the meaning).
import { useState } from "react";
import { BookText, Check, Plus, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/sonner";
import { aiConfigured, getAccessToken } from "@/lib/aiAccess";
import { addWord, fillMissingMeanings, filterWords, markChecked, meaningCounts, setDefinition, setSentence } from "@/lib/meanings";

const FIELD = "w-full rounded-md border border-input bg-transparent px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";
const FILTERS = [
  { id: "all", label: "All" },
  { id: "missing", label: "No meaning" },
  { id: "unchecked", label: "AI-written, to check" },
];

function Row({ entry, aiOn, busy, onDefinition, onSentence, onChecked, onAi }) {
  // Edits are saved when the person leaves the box, so typing isn't interrupted.
  const [definition, setDef] = useState(entry.definition || "");
  const [sentence, setSent] = useState(entry.exampleSentence || "");
  const ai = entry.aiGenerated && entry.definition;
  return (
    <li className="rounded-xl border border-foreground/10 bg-foreground/[0.03] p-3" data-testid={`meaning-row-${entry.word}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-display text-base font-bold text-foreground">{entry.word}</span>
        {!entry.definition && (
          <span className="rounded-full border border-foreground/20 px-2 py-0.5 text-xs text-muted-foreground" data-testid="badge-missing">No meaning</span>
        )}
        {ai && (
          <span className="rounded-full border border-amber-400/70 bg-amber-300/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300" data-testid="badge-ai">
            AI-written: please check
          </span>
        )}
        <span className="ml-auto flex gap-2">
          {ai && (
            <Button type="button" size="sm" variant="outline" className="h-7 gap-1 rounded-full px-2.5 text-xs" onClick={onChecked} data-testid="mark-checked">
              <Check className="h-3.5 w-3.5" aria-hidden="true" /> Mark checked
            </Button>
          )}
          {aiOn && !entry.definition && (
            <Button type="button" size="sm" variant="outline" className="h-7 gap-1 rounded-full px-2.5 text-xs" onClick={onAi} disabled={busy} data-testid="word-ai">
              <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" /> Write with AI
            </Button>
          )}
        </span>
      </div>
      <label className="mt-2 block text-xs text-muted-foreground">
        Meaning
        <input
          className={FIELD + " mt-1"}
          value={definition}
          maxLength={200}
          onChange={(e) => setDef(e.target.value)}
          onBlur={() => definition.trim() !== (entry.definition || "") && onDefinition(definition)}
          placeholder="What the word means, in a few simple words"
        />
      </label>
      <label className="mt-2 block text-xs text-muted-foreground">
        Example sentence
        <input
          className={FIELD + " mt-1"}
          value={sentence}
          maxLength={200}
          onChange={(e) => setSent(e.target.value)}
          onBlur={() => sentence.trim() !== (entry.exampleSentence || "") && onSentence(sentence)}
          placeholder="A sentence that uses the word"
        />
      </label>
    </li>
  );
}

/**
 * @param {{ list: object, onChange: (words: object[]) => void, triggerClassName?: string }} props
 *   `onChange` gets the lesson's new words and saves them.
 */
export function WordMeaningsPanel({ list, onChange, triggerClassName }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [newWord, setNewWord] = useState("");
  const [busy, setBusy] = useState(false);
  const aiOn = aiConfigured();
  const counts = meaningCounts(list.words);
  const shown = filterWords(list.words, filter);

  const add = (e) => {
    e.preventDefault();
    const result = addWord(list.words, newWord);
    if (result.error) {
      toast.error(result.error);
      return;
    }
    onChange(result.words);
    setNewWord("");
    // Show the new word, which has no meaning yet.
    if (filter === "unchecked") setFilter("all");
  };

  const askAi = async (words, only) => {
    if (busy) return;
    setBusy(true);
    const token = await getAccessToken();
    const result = await fillMissingMeanings(only ? words.filter((w) => w.word === only) : words, { token });
    setBusy(false);
    if (result.filled > 0) {
      // Merge back by word, so nothing else in the lesson changes.
      const byWord = new Map(result.words.map((w) => [w.word, w]));
      onChange(list.words.map((w) => (!w.definition && byWord.get(w.word) ? byWord.get(w.word) : w)));
    }
    if (result.error === "signin") toast.error("Sign in to use the AI.");
    else if (result.error === "limit") toast.error("That's enough AI requests for today. Try again tomorrow.");
    else if (result.error) toast.error(result.filled > 0 ? "Added some, but couldn't get the rest just now." : "Couldn't get meanings just now. Please try again.");
    else if (result.filled === 0) toast.message("The AI wasn't sure about these words. You can type the meanings in.");
    else toast.success(`Added ${result.filled} AI-written meaning${result.filled === 1 ? "" : "s"}. They're flagged until you check them.`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={triggerClassName || "inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"}
          data-testid="custom-words-meanings"
        >
          <BookText className="h-3.5 w-3.5" aria-hidden="true" /> Words &amp; meanings
          {(counts.missing > 0 || counts.unchecked > 0) && (
            <span className="rounded-full bg-primary/15 px-1.5 text-xs text-primary" aria-label={`${counts.missing + counts.unchecked} need attention`}>
              {counts.missing + counts.unchecked}
            </span>
          )}
        </button>
      </DialogTrigger>

      <DialogContent className="max-h-[88vh] max-w-2xl overflow-hidden border-cyan-300/20 bg-popover p-0 text-foreground" data-testid="meanings-dialog">
        <div className="max-h-[88vh] overflow-y-auto p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-extrabold">Words and meanings</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground" data-testid="meanings-summary">
              {counts.total} word{counts.total === 1 ? "" : "s"}. {counts.missing} with no meaning. {counts.unchecked} written by AI and not checked yet.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={add} className="mt-4 flex gap-2">
            <input
              className={FIELD}
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="Add a word to this lesson"
              maxLength={40}
              aria-label="Add a word to this lesson"
              data-testid="meanings-add-input"
            />
            <Button type="submit" size="sm" className="gap-1 rounded-full" data-testid="meanings-add">
              <Plus className="h-4 w-4" aria-hidden="true" /> Add
            </Button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Show">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  filter === f.id ? "border-primary bg-primary/15 text-primary" : "border-foreground/15 text-muted-foreground hover:border-primary/40"
                }`}
                data-testid={`meanings-filter-${f.id}`}
              >
                {f.label}
              </button>
            ))}
            <span className="ml-auto flex gap-2">
              {counts.unchecked > 0 && (
                <Button type="button" size="sm" variant="outline" className="h-8 gap-1 rounded-full text-xs" onClick={() => onChange(markChecked(list.words))} data-testid="meanings-check-all">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Mark all checked
                </Button>
              )}
              {aiOn && counts.missing > 0 && (
                <Button type="button" size="sm" variant="outline" className="h-8 gap-1 rounded-full text-xs" onClick={() => askAi(list.words)} disabled={busy} data-testid="meanings-ai-all">
                  <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" /> {busy ? "Adding…" : `Add ${counts.missing} missing with AI`}
                </Button>
              )}
            </span>
          </div>

          {shown.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground" data-testid="meanings-empty">
              {filter === "missing" ? "Every word has a meaning." : filter === "unchecked" ? "No AI-written meanings are waiting to be checked." : "No words yet."}
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5" data-testid="meanings-list">
              {shown.map((entry) => (
                <Row
                  key={entry.word + (entry.definition || "") + (entry.aiGenerated ? "*" : "")}
                  entry={entry}
                  aiOn={aiOn}
                  busy={busy}
                  onDefinition={(text) => onChange(setDefinition(list.words, entry.word, text))}
                  onSentence={(text) => onChange(setSentence(list.words, entry.word, text))}
                  onChecked={() => onChange(markChecked(list.words, entry.word))}
                  onAi={() => askAi(list.words, entry.word)}
                />
              ))}
            </ul>
          )}
          <p className="mt-5 text-xs text-muted-foreground">
            Meanings are used by the crossword, the printed sheets and "guess from the meaning". Changing a meaning, or pressing Mark checked, removes its AI flag.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
