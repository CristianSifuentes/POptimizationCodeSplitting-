// ❌ UNOPTIMIZED SEARCH — fires a (fake) API request on EVERY keystroke.
// Typing "wireless headphones" = 19 requests, 18 of them wasted.
// Beyond waste, this causes race conditions: an early slow response can
// arrive AFTER a later fast one and overwrite fresher results.

import { useState } from 'react';
import { PRODUCTS } from '../data/products';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';

// Fake API: resolves after a small latency, like a real backend would.
async function searchApi(query: string): Promise<string[]> {
  await new Promise((r) => setTimeout(r, 150));
  return PRODUCTS.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 8)
    .map((p) => p.name);
}

export function SlowSearchBar() {
  const renders = useRenderCount('Slow SearchBar');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [keystrokes, setKeystrokes] = useState(0);

  const handleChange = (value: string) => {
    setQuery(value);
    setKeystrokes((k) => k + 1);
    // ❌ One request per keystroke, no debounce, no cancellation.
    setRequestCount((c) => c + 1);
    void searchApi(value).then(setResults);
  };

  return (
    <div className="card">
      <h3>
        ❌ Without debounce <RenderBadge count={renders} />
      </h3>
      <input
        className="input"
        value={query}
        placeholder="Type to search products…"
        onChange={(e) => handleChange(e.target.value)}
      />
      <p>
        Keystrokes: <strong>{keystrokes}</strong> · API requests fired:{' '}
        <strong className="timing timing--slow">{requestCount}</strong>
      </p>
      <ul className="search-results">
        {results.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  );
}
