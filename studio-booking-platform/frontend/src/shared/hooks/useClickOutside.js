import { useEffect, useRef } from 'react';

/**
 * Calls `onOutside` when a pointer lands outside the returned element, or on Escape.
 * Used by the dropdown pickers in the search bar.
 */
export function useClickOutside(active, onOutside) {
  const ref = useRef(null);

  useEffect(() => {
    if (!active) return undefined;

    function handlePointer(event) {
      if (ref.current && !ref.current.contains(event.target)) onOutside();
    }
    function handleKey(event) {
      if (event.key === 'Escape') onOutside();
    }

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [active, onOutside]);

  return ref;
}
