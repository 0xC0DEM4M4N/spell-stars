import { HandText } from '@/components/HandText';

/** A rosette, drawn in the same hand as the words beside it. */
function Rosette() {
  return (
    <svg viewBox="0 0 60 74" className="h-14 w-auto shrink-0" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" aria-hidden="true" focusable="false">
      <path d="M20 42L11 69L21 64.5L27 72L33 47" fill="#ff8f5c" stroke="#c2410c" />
      <path d="M40 42L50 68L40 64.5L34 71.5L28 47" fill="#67dfee" stroke="#0e7490" />
      <path d="M30.6 3.6C12.5 3 4 14 4.6 27.4C5 41 16 50.4 30.4 50C45.4 49.6 55.8 40 55.4 26C55 12.6 45 4.2 28.6 3.8" fill="#ffd45e" stroke="#a16207" />
      <path d="M30.4 14L34.4 22.6L43.6 23.4L36.8 29.8L38.8 39L30.2 34.4L21.8 39.4L23.6 29.8L16.6 23.6L26 22.4Z" fill="#fffdf6" stroke="#a16207" strokeWidth="2.4" />
    </svg>
  );
}

/**
 * The moment a badge is won: a rosette and the badge's name, handwritten.
 * `status` is a new status level reached at the same time, if there is one.
 */
export function BadgeAward({ badges = [], status, className = '', ...rest }) {
  if (!badges.length && !status) return null;
  return (
    <div className={`flex items-center justify-center gap-3 text-left sm:gap-4 ${className}`} {...rest}>
      <Rosette />
      <div>
        {status && (
          <p className="text-sm font-semibold text-foreground">
            You've become a <HandText write className="block text-2xl text-success">{`${status.label}!`}</HandText>
          </p>
        )}
        {badges.length > 0 && (
          <div className={status ? 'mt-1' : ''}>
            <p className="text-sm font-semibold text-foreground">New badge{badges.length > 1 ? 's' : ''}</p>
            {badges.map((badge) => (
              <p key={badge.id} className="text-[1.3rem] leading-snug text-primary sm:text-2xl">
                <HandText write>{`${badge.label}!`}</HandText>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
