import { useEffect, useRef, useState } from 'react';

/**
 * Counts up to `target` once it is known, for the figures in the stat band.
 *
 * Returns null while there is no number yet, so the caller can keep showing
 * its loading placeholder rather than animating up to a zero and correcting
 * itself a moment later.
 *
 * Honours prefers-reduced-motion: anything that moves on arrival, with no way
 * to stop it, is exactly what that setting is for, so there the figure is just
 * printed. The same applies when the tab is hidden, where requestAnimationFrame
 * does not run at all and a visitor switching back would otherwise find the
 * count frozen part way.
 */
export function useCountUp(target, duration = 900) {
  const known = Number.isFinite(target);
  const [value, setValue] = useState(0);
  // What is on screen right now, so a target that changes mid count carries on
  // from the figure the eye last saw instead of jumping back to zero.
  const shown = useRef(0);
  const frame = useRef(0);

  useEffect(() => {
    if (!known) return undefined;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced || duration <= 0 || document.visibilityState === 'hidden') {
      shown.current = target;
      setValue(target);
      return undefined;
    }

    const from = shown.current;
    const began = performance.now();

    function tick(now) {
      const t = Math.min(1, (now - began) / duration);
      // easeOutCubic: quick off the mark, settling onto the final figure
      // rather than stopping dead on it.
      const next = Math.round(from + (target - from) * (1 - (1 - t) ** 3));
      shown.current = next;
      setValue(next);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    }

    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [known, target, duration]);

  return known ? value : null;
}
