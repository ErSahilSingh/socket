import { useEffect, useState } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  // plain debounce — keeps editor from spamming the server
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      window.clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
