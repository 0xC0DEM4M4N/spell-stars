// The body of a "share this" dialog: the link with copy, WhatsApp, email, a QR
// code and the phone's own share sheet. Used for lessons and for series.
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Download, Mail, MessageCircle, QrCode, Share2 } from "lucide-react";

export const SHARE_OPTION =
  "press-soft inline-flex items-center justify-center gap-2 rounded-xl border border-foreground/15 bg-foreground/5 px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10";

/**
 * @param url      the link to share
 * @param qrUrl    the (possibly shorter) link for the QR code, or null if none fits
 */
export function ShareLinkOptions({ url, qrUrl, message, emailSubject, emailFooter, qrAlt, qrFileName, qrTooBig, qrNote }) {
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);
  const timer = useRef(null);
  const [qr, setQr] = useState(null); // { status: "loading" | "ready" | "error", src }
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    setQr(null);
    setCopied(false);
  }, [url]);

  const showQr = async () => {
    if (!qrUrl) return;
    setQr({ status: "loading" });
    try {
      // Loaded only when asked for, so it doesn't add to the page's weight.
      const mod = await import("qrcode");
      const QRCode = mod.default || mod;
      const src = await QRCode.toDataURL(qrUrl, { errorCorrectionLevel: "L", margin: 2, width: 560 });
      setQr({ status: "ready", src });
    } catch (err) {
      setQr({ status: "error" });
    }
  };

  const copyLink = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch (err) {
      // Older browsers and non-secure pages: select the text and copy it.
      try {
        inputRef.current?.select();
        ok = document.execCommand("copy");
      } catch (err2) {
        ok = false;
      }
    }
    if (!ok) inputRef.current?.select();
    setCopied(ok);
    clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setCopied(false), 2500);
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: "Startling Spelling challenge", text: message, url });
    } catch (err) {
      // Cancelled by the person: nothing to do.
    }
  };

  const whatsappHref = "https://wa.me/?text=" + encodeURIComponent(message + " " + url);
  const emailHref =
    "mailto:?subject=" + encodeURIComponent(emailSubject) +
    "&body=" + encodeURIComponent(message + "\n\n" + url + "\n\n" + emailFooter);

  return (
    <>
      <div className="flex gap-2">
        <input
          ref={inputRef}
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          aria-label="Share link"
          className="min-w-0 flex-1 truncate rounded-xl border border-foreground/15 bg-foreground/5 px-3 py-2.5 font-mono text-xs text-foreground"
          data-testid="share-link-input"
        />
        <button type="button" onClick={copyLink} className={SHARE_OPTION + " shrink-0"} data-testid="share-copy">
          {copied ? <Check className="h-4 w-4 text-success" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{copied ? "Link copied to clipboard" : ""}</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={SHARE_OPTION} data-testid="share-whatsapp">
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
        </a>
        <a href={emailHref} className={SHARE_OPTION} data-testid="share-email">
          <Mail className="h-4 w-4" aria-hidden="true" /> Email
        </a>
        <button
          type="button"
          onClick={showQr}
          disabled={!qrUrl || (qr && qr.status !== "error")}
          aria-expanded={Boolean(qr)}
          className={SHARE_OPTION + " disabled:opacity-60"}
          data-testid="share-qr-button"
        >
          <QrCode className="h-4 w-4" aria-hidden="true" /> QR code
        </button>
      </div>

      {!qrUrl && (
        <p className="text-xs text-muted-foreground" data-testid="share-qr-too-big">
          {qrTooBig}
        </p>
      )}
      {qr && qr.status === "loading" && <p className="text-sm text-muted-foreground">Making the QR code…</p>}
      {qr && qr.status === "error" && (
        <p className="text-sm text-destructive" role="alert">Couldn't make a QR code. Use the link instead.</p>
      )}
      {qr && qr.status === "ready" && (
        <div className="flex flex-col items-center gap-3" data-testid="share-qr">
          <img src={qr.src} alt={qrAlt} className="h-auto w-full max-w-[16rem] rounded-xl bg-white p-2" />
          <p className="text-center text-xs text-muted-foreground">
            Point a phone camera at this and open the link it shows.
            {qrNote && " " + qrNote}
          </p>
          <a
            href={qr.src}
            download={qrFileName}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            data-testid="share-qr-download"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" /> Save the image
          </a>
        </div>
      )}

      {canNativeShare && (
        <button type="button" onClick={nativeShare} className={SHARE_OPTION + " w-full"} data-testid="share-native">
          <Share2 className="h-4 w-4" aria-hidden="true" /> More ways to share
        </button>
      )}
    </>
  );
}
