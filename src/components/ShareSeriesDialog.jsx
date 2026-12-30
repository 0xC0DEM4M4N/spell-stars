// Share a whole series. The receiver gets their own copy (pages/SharedSeries.jsx).
// The name they see can be changed first, as a series name like
// "Sam, Year 1" may hold a child's name.
import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ShareLinkOptions } from "@/components/ShareDialog";
import { MAX_SERIES_NAME, upsertSeries } from "@/lib/series";
import { buildSeriesShare, makeShareId } from "@/lib/shareSeries";

export function ShareSeriesDialog({ series, lessons, onSaved, triggerClassName }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(series.name);
  const [share, setShare] = useState(null);
  const [error, setError] = useState("");
  const shareId = series.source ? series.source.shareId : null;
  const shownName = name.trim() || series.name;

  useEffect(() => {
    if (open) setName(series.name);
  }, [open, series.name]);

  // The series keeps one share id, so a later link can add to earlier copies.
  useEffect(() => {
    if (!open || shareId) return;
    const out = upsertSeries(window.localStorage, {
      ...series,
      source: { shareId: makeShareId() },
      updatedAt: new Date().toISOString(),
    });
    if (out.ok) onSaved();
    else setError(out.error);
  }, [open, shareId, series, onSaved]);

  useEffect(() => {
    if (!open || !shareId) return undefined;
    let current = true;
    setShare(null);
    buildSeriesShare({ shareId, name: shownName, lessons, origin: window.location.origin })
      .then((built) => current && setShare(built))
      .catch(() => current && setError("Couldn't make a link. Please try again."));
    return () => {
      current = false;
    };
    // `lessons` is rebuilt on every render; the ids and dates say when it changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shareId, shownName, lessons.map((l) => l.id + l.updatedAt).join()]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName} data-testid="series-share-button">
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share series
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto border-foreground/15 bg-popover text-foreground" data-testid="share-series-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-extrabold">Share this series</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Whoever opens the link can add their own copy of all {lessons.length}{" "}
            {lessons.length === 1 ? "lesson" : "lessons"}. Lesson names and words are shared, never your progress. Changes
            you make later don't reach them unless you send a new link.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label htmlFor="share-series-name" className="block text-sm font-semibold text-foreground">
              Series name they will see
            </label>
            <input
              id="share-series-name"
              value={name}
              maxLength={MAX_SERIES_NAME}
              onChange={(e) => setName(e.target.value)}
              aria-describedby="share-series-name-help"
              className="mt-2 w-full rounded-xl border border-foreground/15 bg-background px-3 py-2.5 text-sm text-foreground"
              data-testid="share-series-name"
            />
            <p id="share-series-name-help" className="mt-1.5 text-xs text-muted-foreground">
              Check for children's names, here and in the lesson names.
            </p>
          </div>

          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          {!error && !share && <p className="text-sm text-muted-foreground" role="status">Making the link…</p>}
          {share && (
            <>
              <ShareLinkOptions
                url={share.url}
                qrUrl={share.qrUrl}
                message={'Here is my "' + shownName + '" spelling series on Startling Spelling.'}
                emailSubject="A spelling series for you"
                emailFooter="Open the link to add these lessons to your own."
                qrAlt={"QR code for the " + shownName + " spelling series. Scan it with a phone camera and open the link it shows."}
                qrFileName={"startling-spelling-" + series.id + "-qr.png"}
                qrTooBig="This series is too big for a QR code that scans easily. Use the link instead."
                qrNote={share.qrSentencesDropped ? "Example sentences are left out so the code stays easy to scan." : ""}
              />
              {share.sentencesDropped && (
                <p className="text-xs text-muted-foreground">
                  This series is long, so the example sentences were left out to keep the link short. The words are all there.
                </p>
              )}
              {share.tooLong && (
                <p className="text-xs text-warning" role="status">
                  This link is very long, and some chat apps may cut it off. Copy it into an email, or share fewer lessons.
                </p>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
