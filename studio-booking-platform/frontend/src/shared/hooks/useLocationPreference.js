import { useCallback, useEffect, useState } from 'react';

const KEY = 'sb.belt';
const EVENT = 'sb:belt-changed';

function read() {
  try {
    return window.localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

/**
 * The shoot belt the visitor last chose, kept in localStorage so the site opens
 * on their area next time. An empty string means "all locations".
 *
 * Changes are broadcast on a window event so every component using this hook
 * (the navbar control, the first-visit prompt) stays in step without a store.
 */
export function useLocationPreference() {
  const [belt, setBelt] = useState(read);

  useEffect(() => {
    const sync = () => setBelt(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const choose = useCallback((value) => {
    try {
      if (value) window.localStorage.setItem(KEY, value);
      else window.localStorage.removeItem(KEY);
    } catch {
      /* private mode: keep it in memory for this page only */
    }
    setBelt(value || '');
    window.dispatchEvent(new Event(EVENT));
  }, []);

  /** True until the visitor has made a choice, including choosing "all". */
  const asked = (() => {
    try {
      return window.localStorage.getItem(`${KEY}.asked`) === '1';
    } catch {
      return true;
    }
  })();

  const markAsked = useCallback(() => {
    try {
      window.localStorage.setItem(`${KEY}.asked`, '1');
    } catch {
      /* ignore */
    }
  }, []);

  return { belt, choose, asked, markAsked };
}
