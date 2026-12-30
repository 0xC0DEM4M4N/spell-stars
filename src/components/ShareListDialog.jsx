// "Challenge someone": a dialog with the share link for a custom list. The
// link opens /shared, where the receiver can add the words to their own lists.
import { useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ShareLinkOptions } from "@/components/ShareDialog";
import { buildQrUrl, buildShareUrl, shareMessage } from "@/lib/shareList";

export function ShareListDialog({ list, triggerClassName }) {
  const [open, setOpen] = useState(false);
  const { url, sentencesDropped } = useMemo(
    () => buildShareUrl(list, window.location.origin),
    [list],
  );
  const qrSource = useMemo(() => buildQrUrl(list, window.location.origin), [list]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName} data-testid="custom-share-button">
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" /> Share
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-md border-foreground/15 bg-popover text-foreground" data-testid="share-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-extrabold">Challenge someone!</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Send this link. When they open it they can add these {list.words.length} words to their own lessons and try
            them for themselves. Only the words are shared, never your progress.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <ShareLinkOptions
            url={url}
            qrUrl={qrSource ? qrSource.url : null}
            message={shareMessage(list)}
            emailSubject="A spelling challenge for you"
            emailFooter="Open the link to add these words to your own lessons."
            qrAlt={"QR code for the " + list.name + " spelling challenge. Scan it with a phone camera and open the link it shows."}
            qrFileName={"startling-spelling-" + list.id + "-qr.png"}
            qrTooBig="This lesson has too many words to fit in a QR code that scans easily. Use the link instead."
            qrNote={qrSource && qrSource.sentencesDropped ? "Example sentences are left out so the code stays easy to scan." : ""}
          />
          {sentencesDropped && (
            <p className="text-xs text-muted-foreground">
              This lesson is long, so the example sentences were left out to keep the link short. The words are all there.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
