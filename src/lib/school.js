// A school: who works there, and which classes are theirs.
//
// The school owns the classes, not a person. An admin keeps a list of staff
// emails, and anyone who signs in with an address on the list is let in.
// Signing in is by a link sent to that address, which is what proves it's them.
// Everyone sees every class; the ones they're assigned come first.
//
// An assignment is a place, "4/1" for the first form in Year 4, not a class.
// Classes move up each September and teachers mostly don't, so whoever has Year 4
// gets the next Year 4 without anyone changing anything.
import { schoolYearStart } from "./classes";

export const MAX_STAFF = 200;
export const MAX_SCHOOL_NAME = 60;
export const MAX_STAFF_NAME = 40;

export const tidy = (raw, max) => String(raw || "").replace(/\s+/g, " ").trim().slice(0, max);
export const cleanEmail = (raw) => String(raw || "").trim().toLowerCase();
export const looksLikeEmail = (email) => email.length <= 254 && /^[^\s@<>",;:]+@[^\s@<>",;:.]+(\.[^\s@<>",;:.]+)+$/.test(email);

const PERSONAL = /^(gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|btinternet|sky|aol|proton|protonmail)\./;
const domain = (email) => email.split("@")[1] || "";

/** The admin's own domain, when a new address is from somewhere else. A nudge
 *  to check for a slip, never a rule: a shared domain doesn't let anyone in. */
export function unlikeOurs(email, mine) {
  const ours = domain(cleanEmail(mine));
  return ours && !PERSONAL.test(ours) && domain(cleanEmail(email)) !== ours ? ours : "";
}

/** "4/1", or null for a class that hasn't started or has left. */
export function placeOf({ intake, form }, now = new Date()) {
  const year = schoolYearStart(now) - intake;
  return year >= 0 && year <= 6 ? `${year}/${form}` : null;
}

export const hasClass = (person, group, now) => Boolean(person) && !group.archivedAt && person.places.includes(placeOf(group, now));
export const isAdmin = (person) => person?.role === "admin";
export const admins = (staff) => staff.filter(isAdmin);

/** Written for an admin to send from their own email app. We send nothing. */
export function staffEmail({ person, school, address }) {
  const subject = `${school.name} on Startling Spelling`;
  const body = [
    `Hello ${person.name},`,
    `I've added you to ${school.name} on Startling Spelling, where our children practise their spellings, so you can see our classes and print their join cards.`,
    `To get in, go to ${address} and sign in with this email address: ${person.email}. You'll be sent a link to open, so there's no password to remember.`,
    "Thank you",
  ].join("\r\n\r\n");
  return { subject, body, href: `mailto:${encodeURIComponent(person.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
}

/** Made-up staff, for trying it out. .example addresses can't belong to anyone. */
export const PRETEND_SCHOOL = { name: "Oakfield Primary", me: "Mrs Adeyemi", email: "adeyemi@oakfield.example" };
export const PRETEND_STAFF = [
  { name: "Miss Khan", email: "khan@oakfield.example", role: "staff" },
  { name: "Mr Doyle", email: "doyle@oakfield.example", role: "staff" },
];
