import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'neuroatlas:v4:';

function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * useState backed by localStorage. Every read and write is guarded: private
 * windows and blocked site data must not break the lab, they just make
 * progress session-only.
 */
export default function usePersistentState(key, fallback) {
  const [value, setValue] = useState(() => read(key, fallback));

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* storage unavailable — state stays in memory only */
    }
  }, [key, value]);

  const reset = useCallback(() => setValue(fallback), [fallback]);
  return [value, setValue, reset];
}
