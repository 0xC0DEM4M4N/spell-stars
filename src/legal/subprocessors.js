// The one list of outside companies that can receive data from this site.
// The privacy page renders from it, so a service can't be on the page without
// being here, or here without being on the page.
//
// Keep it in step with the code: whenever you add a script, SDK, API call,
// embed or hosted font, add it here in the same change. (A test also fails if
// public/index.html loads a third-party script or font outside the consent
// loader.) `when` says what triggers it; `feature` marks things that only exist
// in some builds.

export const SUBPROCESSORS = [
  {
    id: "google-analytics",
    name: "Google Analytics",
    purpose: "Counts visits and which pages are used.",
    data: "The page address (without anything after #), device type, roughly where in the world, and a cookie that tells visits apart.",
    when: "Only if you say yes in the cookie banner.",
    consent: true,
  },
  {
    id: "cloudflare-analytics",
    name: "Cloudflare Web Analytics",
    purpose: "Also counts visits.",
    data: "The page address, where you came from, browser and device type, and country. It doesn't use cookies.",
    when: "Only if you say yes in the cookie banner.",
    consent: true,
  },
  {
    id: "cloudflare-hosting",
    name: "Cloudflare",
    purpose: "Hosts the site, and keeps the messages sent on the feedback page.",
    data: "The technical details of each request, such as your IP address, in its normal logs, and any feedback message you send.",
    when: "Whenever you use the site.",
  },
  {
    id: "cloudflare-ai",
    name: "Cloudflare Workers AI",
    purpose: "Writes dictation sentences and word meanings when you press an AI button.",
    data: "The lesson's words, the year group and the language. Never a name, progress or an email address.",
    when: "Only when you press an AI button.",
    feature: "ai",
  },
  {
    id: "supabase",
    name: "Supabase",
    purpose: "Runs the optional account: signing in by email link and keeping an online copy of your lessons and series.",
    data: "Your email address, and the names and words of your lessons and series.",
    when: "Only if you make an account.",
    feature: "accounts",
  },
  {
    id: "whatsapp",
    name: "WhatsApp (Meta)",
    purpose: "Opens when you choose to share a lesson by WhatsApp.",
    data: "Only the message you choose to send.",
    when: "Only when you press that share link.",
  },
];

/** The entries that apply to this build of the site. */
export function activeSubprocessors({ aiOn = false, accountsOn = false } = {}) {
  return SUBPROCESSORS.filter(
    (s) => !s.feature || (s.feature === "ai" && aiOn) || (s.feature === "accounts" && accountsOn),
  );
}
