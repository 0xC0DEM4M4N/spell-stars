import { useEffect, useRef } from 'react';
import { PencilArt } from '@/components/home/PencilArt';
import { useDrawingSettings, useNarrow, usePencilEngine } from '@/components/home/usePencil';

/**
 * A section heading written by hand as it scrolls into view. The real text is
 * always in the <h2>; the drawing is decoration on top of it. The dyslexia and
 * high-contrast themes, and a browser that can't load the engine, show the
 * heading in ordinary type. `fit` is the space it expects, in letter units:
 * lower it for a short heading in a narrow column, so it isn't shrunk.
 */
export function HandTitle({ id, children: text, ink, dot, pencilOnly = false, fit = 200, className = '' }) {
  const { theme, scale, chalk, typed, reducedMotion } = useDrawingSettings();
  const { pencil, failed } = usePencilEngine();
  const narrow = useNarrow();
  const canvas = useRef(null);
  const stick = useRef(null);
  const shade = useRef(null);
  const plain = typed || failed;
  const asChalk = chalk && !pencilOnly;

  useEffect(() => {
    if (plain || !pencil || !canvas.current) return undefined;
    const scene = pencil.title({
      canvas: canvas.current,
      pencil: stick.current,
      shade: shade.current,
      text,
      size: (narrow ? 2.35 : 3.5) * scale,
      fit: narrow ? 150 : fit,
      wt: narrow ? 1.75 : 1.55,
      v: narrow ? 760 : 1080,
      ink: ink || (chalk ? '#f7f7f2' : '#343a46'),
      dot: dot || (chalk ? '#5d7090' : '#a9b8c8'),
    });
    return () => scene.dispose();
  }, [pencil, plain, narrow, scale, chalk, theme, reducedMotion, text, ink, dot, fit]);

  if (plain) {
    return (
      <h2 id={id} className={`home-title ${className}`}>
        {text}
      </h2>
    );
  }
  return (
    <h2 id={id} className={className}>
      <span className="sr-only">{text}</span>
      <span
        key={`${narrow}-${scale}-${chalk}`}
        aria-hidden="true"
        className="relative block w-full"
        style={{ height: narrow ? 90 : 105 * scale }}
      >
        <canvas ref={canvas} className="absolute inset-0 block h-full w-full" />
        <PencilArt pencilRef={stick} shadeRef={shade} chalk={asChalk} />
      </span>
    </h2>
  );
}
