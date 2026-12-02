"use client";

import { useEffect, useState } from "react";

/**
 * The value, but only after it has stopped changing for `delayMs`. Used to update a screen-reader
 * announcement once the user pauses typing, instead of reading out the result on every keystroke.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
