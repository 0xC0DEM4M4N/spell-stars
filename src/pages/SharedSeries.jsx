// What /shared shows for a series link: the lessons in it, and a button that
// saves a copy. Nothing is saved until it is pressed.
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers } from "lucide-react";
import { getYearsConfig, getYearWords } from "@/lib/yearData";
import { addBuiltInMeanings, loadLists } from "@/lib/customLists";
import { MAX_SERIES_NAME, loadSeries } from "@/lib/series";
import { decodeSeriesShare, importSeries, planSeriesImport } from "@/lib/shareSeries";

const primary =
  "press-soft inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60";
const plural = (n, one, many) => n + " " + (n === 1 ? one : many);

const prepareWords = async (words) =>
  (await addBuiltInMeanings(words, { getYearsConfig, getYearWords })).words;

export default function SharedSeries({ hash, Invalid }) {
  const navigate = useNavigate();
  const [state, setState] = useState({ status: "loading" });
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setState({ status: "loading" });
    decodeSeriesShare(hash).then((shared) => {
      if (!current) return;
      if (!shared) return setState({ status: "invalid" });
      const plan = planSeriesImport(shared, loadLists(window.localStorage), loadSeries(window.localStorage));
      setName(shared.name);
      return setState({ status: "ready", shared, plan });
    });
    return () => {
      current = false;
    };
  }, [hash]);

  if (state.status === "loading") {
    return <p className="text-center text-muted-foreground" role="status">Opening the series…</p>;
  }
  if (state.status === "invalid") return <Invalid />;

  const { shared, plan } = state;
  const existing = plan.series;
  const nothingNew = existing && plan.missing.length === 0;

  const add = async () => {
    setSaving(true);
    setError("");
    try {
      const result = await importSeries(window.localStorage, shared, { name, prepareWords });
      if (!result.ok) {
        setError(result.error);
        setSaving(false);
        return;
      }
      navigate("/series/" + result.seriesId, { replace: true });
    } catch (err) {
      setError("Something went wrong saving the series. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl" data-testid="shared-series">
      <h1 className="on-rule-display font-display font-semibold text-foreground">
        {existing ? "You have this series" : "A spelling series for you"}
      </h1>
      <p className="mt-4 type-body text-base text-muted-foreground">
        {existing
          ? nothingNew
            ? "Your copy of “" + existing.name + "” already has all of these lessons."
            : "This link has " + plural(plan.missing.length, "lesson", "lessons") + " your copy of “" + existing.name + "” doesn't. Lessons you already have, and your progress, stay as they are."
          : plural(shared.lessons.length, "lesson", "lessons") + " to work through in order. Nothing is saved until you add them."}
      </p>

      <ol className="mt-8 divide-y divide-foreground/10" data-testid="shared-series-lessons">
        {shared.lessons.map((lesson, i) => (
          <li key={lesson.key} className="flex items-baseline gap-3 py-3">
            <span className="w-6 font-mono text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-foreground">{lesson.name}</span>
              <span className="block text-sm text-muted-foreground">{lesson.words.map((w) => w.word).join(", ")}</span>
            </span>
            {existing && !plan.ids[i] && <span className="rounded-full border border-primary/40 px-2 py-0.5 text-xs font-semibold text-primary">New</span>}
          </li>
        ))}
      </ol>

      {!existing && (
        <div className="mt-8">
          <label htmlFor="shared-series-name" className="font-mono text-xs text-muted-foreground">
            Series name
          </label>
          <input
            id="shared-series-name"
            value={name}
            maxLength={MAX_SERIES_NAME}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full sheet-solid rounded-xl border border-foreground/15 px-3 py-2.5 text-sm text-foreground"
            data-testid="shared-series-name"
          />
        </div>
      )}

      {error && <p className="mt-4 text-sm text-destructive" role="alert">{error}</p>}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {nothingNew ? (
          <Link to={"/series/" + existing.id} className={primary} data-testid="shared-series-open">
            <Layers className="h-4 w-4" aria-hidden="true" /> Open my copy
          </Link>
        ) : (
          <button type="button" onClick={add} disabled={saving} className={primary} data-testid="shared-series-add">
            <Layers className="h-4 w-4" aria-hidden="true" />
            {saving ? "Adding…" : existing ? "Add new lessons" : "Add this series"}
          </button>
        )}
        <Link to="/" className="text-sm text-muted-foreground transition-colors hover:text-primary">
          No thanks
        </Link>
      </div>
    </div>
  );
}
