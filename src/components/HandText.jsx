import { useMemo } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { canWrite, word } from '@/lib/handLetters';

const SPEED = 0.7; // seconds to write the whole line

/**
 * A few words in the child's handwriting, in the current text colour and size.
 * For praise, badges and the 404: never for a word someone is learning, or
 * for instructions, which stay in the clear typeface.
 *
 * The real text is always there for screen readers. The dyslexia and high
 * contrast themes, and any letter that hasn't been drawn, get ordinary type.
 *
 * `write` draws it on when it appears; it is still with reduced motion.
 * `struck` crosses it out.
 */
export function HandText({ children: text, write = false, struck = false, bold = false, hidden = false, className = '' }) {
  const { theme } = useTheme();
  const plain = theme === 'dyslexia' || theme === 'highContrast' || !canWrite(text);
  const words = useMemo(() => (plain ? [] : text.split(' ').filter(Boolean).map(word)), [plain, text]);

  if (plain) return <span className={`${struck ? 'line-through' : ''} ${className}`}>{text}</span>;

  const strokes = words.reduce((n, w) => n + w.d.length, 0);
  let nth = 0;
  return (
    <span className={`hand ${write ? 'hand--write' : ''} ${className}`}>
      {!hidden && <span className="sr-only">{text}</span>}
      <span aria-hidden="true">
        {words.map((w, i) => (
          <span key={i}>
            {i > 0 && ' '}
            <svg
              viewBox={`0 -10 ${w.w.toFixed(1)} 29`}
              style={{ width: `${(w.w * 0.055).toFixed(3)}em` }}
              className="hand-word"
              strokeWidth={bold ? 2.1 : 1.6}
              focusable="false"
            >
              {w.d.map((d, j) => {
                const at = nth++ / strokes;
                return (
                  <path
                    key={j}
                    d={d}
                    pathLength="1"
                    style={write ? { animationDelay: `${(at * SPEED).toFixed(2)}s` } : undefined}
                  />
                );
              })}
              {struck && <path className="hand-strike" d={`M-1 5.4Q${w.w * 0.3} 3.4 ${w.w * 0.55} 5T${w.w} 4`} />}
            </svg>
          </span>
        ))}
      </span>
    </span>
  );
}
