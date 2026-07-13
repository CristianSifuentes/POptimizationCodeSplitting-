import { useEffect, useRef } from 'react';
import { renderStore } from './renderStore';

/**
 * Tracks how many times THIS component instance has rendered, and reports
 * each committed render to the global renderStore under `name`.
 *
 * Implementation notes (these details matter):
 * - The ref increment happens during render, which is safe because refs
 *   don't trigger re-renders.
 * - The report to the store happens inside useEffect (i.e., after commit),
 *   NOT during render. Reporting during render would be a side effect in
 *   render — a React anti-pattern that breaks under StrictMode/concurrency.
 * - Under <StrictMode> in dev, React intentionally double-invokes renders,
 *   so counts appear doubled in dev. That's React verifying purity, not a bug.
 */
export function useRenderCount(name: string): number {
  const count = useRef(0);
  count.current += 1;

  useEffect(() => {
    renderStore.bump(name);
  });

  return count.current;
}
