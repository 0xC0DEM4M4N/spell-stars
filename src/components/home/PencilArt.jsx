// The pencil (or stick of chalk) that does the writing. lib/pencil.js moves
// both parts and sets --lead and --b1..3 to the colour in hand.
export const PencilArt = ({ pencilRef, shadeRef, chalk = false }) => (
  <>
    <div
      ref={shadeRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-[8] h-[22px] origin-top-left opacity-0 blur-[3px]"
      style={{
        width: chalk ? 170 : 430,
        background: chalk
          ? 'linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.35) 55%,rgba(0,0,0,0))'
          : 'linear-gradient(90deg,rgba(11,18,32,.34),rgba(11,18,32,.10) 55%,rgba(11,18,32,0))',
        clipPath: 'polygon(0 50%,14% 0,100% 0,100% 100%,14% 100%)',
      }}
    />
    <svg
      ref={pencilRef}
      aria-hidden="true"
      width="460"
      height="44"
      viewBox="0 0 460 44"
      className="pointer-events-none absolute left-0 top-0 z-[9] max-w-none origin-top-left overflow-visible opacity-0"
      style={{ '--lead': '#2b303b', '--b1': '#ffd35c', '--b2': '#fbbf24', '--b3': '#d99a08' }}
    >
      {chalk ? (
        <>
          <path d="M3 13Q-2 22 4 32L12 38H146Q156 36 156 22Q156 8 146 6H12Z" style={{ fill: 'var(--b2)' }} />
          <path d="M12 6H146Q152 7 154 14H6Z" style={{ fill: 'var(--b1)' }} />
          <path d="M6 31H154Q151 37 146 38H12Z" style={{ fill: 'var(--b3)' }} />
        </>
      ) : (
        <>
          <path d="M0 22L22 15.5V28.5Z" style={{ fill: 'var(--lead)' }} />
          <path d="M20 16L70 2C66 8 72 12 67 15C73 20 66 25 71 29C66 34 71 38 70 42L20 28Z" fill="#eec48f" />
          <path d="M20 22L70 29C66 34 71 38 70 42L20 28Z" fill="#d9a468" />
          <path d="M70 2H384V15H67C72 12 66 8 70 2Z" style={{ fill: 'var(--b1)' }} />
          <path d="M67 15H384V29H71C66 25 73 20 67 15Z" style={{ fill: 'var(--b2)' }} />
          <path d="M71 29H384V42H70C71 38 66 34 71 29Z" style={{ fill: 'var(--b3)' }} />
          <path d="M384 1H422V43H384Z" fill="#b8c4d0" />
          <path d="M384 1H422V13H384Z" fill="#e3eaf0" />
          <path d="M390 1V43M397 1V43M409 1V43M416 1V43" stroke="#7d8b9a" strokeWidth="2" />
          <path d="M422 3H446Q460 3 460 22Q460 41 446 41H422Z" fill="#f4a3a0" />
          <path d="M422 27H459Q457 41 446 41H422Z" fill="#dd7f7d" />
        </>
      )}
    </svg>
  </>
);
