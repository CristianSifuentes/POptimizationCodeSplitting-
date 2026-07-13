// ✅ OPTIMIZED SEARCH — debounced input + stale-response protection.
//
// Two independent fixes:
// 1. Debounce (300ms): requests fire only when the user pauses typing.
//    Typing "wireless headphones" fluidly = 1-2 requests instead of 19.
// 2. Cancellation guard: each effect run "owns" its request; if the query
//    changed before the response arrived, the stale result is dropped.
//    Debouncing reduces races, only cancellation eliminates them.

import { useEffect, useState } from 'react';
import { PRODUCTS } from '../data/products';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';

async function searchApi(query: string): Promise<string[]> {
  await new Promise((r) => setTimeout(r, 150));
  return PRODUCTS.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 8)
    .map((p) => p.name);
}

/**
 * Reusable debounced-value hook: returns `value`, but only after it has
 * stopped changing for `delayMs`. State-as-signal, no timers leak.
 */
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer); // key line: cancel on every change
  }, [value, delayMs]);
  return debounced;
}

export function FastSearchBar() {
  const renders = useRenderCount('Fast SearchBar');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [keystrokes, setKeystrokes] = useState(0);

  const debouncedQuery = useDebouncedValue(query, 300);

  useEffect(() => {
    let cancelled = false;
    setRequestCount((c) => c + 1);
    void searchApi(debouncedQuery).then((r) => {
      if (!cancelled) setResults(r); // drop stale responses
    });
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery]);

  return (
    <div className="card">
      <h3>
        ✅ With debounce (300ms) <RenderBadge count={renders} />
      </h3>
      <input
        className="input"
        value={query}
        placeholder="Type to search products…"
        onChange={(e) => {
          setQuery(e.target.value);
          setKeystrokes((k) => k + 1);
        }}
      />
      <p>
        Keystrokes: <strong>{keystrokes}</strong> · API requests fired:{' '}
        <strong className="timing timing--fast">{requestCount}</strong>
      </p>
      <ul className="search-results">
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}
