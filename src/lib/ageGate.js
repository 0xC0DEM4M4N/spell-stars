// A neutral age question before sign-in. Accounts are for adults (see the
// privacy page and terms). We ask for a month and year of birth with nothing
// pre-selected and no hint of the "right" answer, and we never keep the date:
// only a yes ("this device has confirmed an adult") or a no ("blocked for
// a day, so changing the answer straight away doesn't get round it").

export const MIN_AGE = 18;
export const CONFIRMED_KEY = "spellstars.ageConfirmed";
export const BLOCKED_KEY = "spellstars.ageBlocked";
export const BLOCK_MS = 24 * 60 * 60 * 1000;

/** Whole months between a month/year of birth and now (month is 1-12). */
export function monthsOld(year, month, now = new Date()) {
  return (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);
}

/** "ok", "under" or "invalid". Counts from the start of the birth month, so it never lets a child through. */
export function checkAge(year, month, now = new Date()) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isInteger(y) || !Number.isInteger(m) || m < 1 || m > 12) return "invalid";
  if (y < now.getFullYear() - 120 || y > now.getFullYear()) return "invalid";
  const months = monthsOld(y, m, now);
  if (months < 0) return "invalid";
  return months >= MIN_AGE * 12 + 1 ? "ok" : "under";
}

function read(storage, key) {
  try {
    return storage.getItem(key);
  } catch (err) {
    return null;
  }
}

export function isBlocked(storage = window.localStorage, now = Date.now()) {
  const at = Number(read(storage, BLOCKED_KEY));
  return Number.isFinite(at) && at > 0 && now - at < BLOCK_MS;
}

export function isConfirmed(storage = window.localStorage) {
  return read(storage, CONFIRMED_KEY) === "1";
}

export function recordResult(result, storage = window.localStorage, now = Date.now()) {
  try {
    if (result === "ok") {
      storage.setItem(CONFIRMED_KEY, "1");
      storage.removeItem(BLOCKED_KEY);
    } else if (result === "under") {
      storage.setItem(BLOCKED_KEY, String(now));
      storage.removeItem(CONFIRMED_KEY);
    }
  } catch (err) {
    /* the answer just won't be remembered on this device */
  }
}
