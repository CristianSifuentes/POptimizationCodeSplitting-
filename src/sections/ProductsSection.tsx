import { useState } from 'react';
import { usePerfMode } from '../PerfModeContext';
import { FilterPanel } from './FilterPanel';
import { DEFAULT_FILTERS, type Filters } from './filters';
import { SlowProductGrid } from '../unoptimized/ProductGrid';
import { FastProductGrid } from '../optimized/ProductGrid';

/**
 * Products page. Try this experiment in each mode:
 * 1. Drag the price slider back and forth.
 * 2. Watch "Slow grid: filter + score" timing and the ProductCard render
 *    counts in the Live Metrics panel.
 * In slow mode every slider tick recomputes 400 expensive scores and
 * re-renders 400 cards. In fast mode the scores are cached (useMemo) and
 * unchanged cards skip rendering (React.memo).
 */
export default function ProductsSection() {
  const mode = usePerfMode();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  return (
    <section>
      <div className="section-intro card">
        {mode === 'slow' ? (
          <p>
            🐢 <strong>Unoptimized:</strong> filtering + scoring run inline on every render, no{' '}
            <code>React.memo</code>, inline callbacks, eager images. Type in the filter and feel
            the lag.
          </p>
        ) : (
          <p>
            ⚡ <strong>Optimized:</strong> <code>useMemo</code> caches scores,{' '}
            <code>React.memo</code> + <code>useCallback</code> stop card re-renders, images
            lazy-load via IntersectionObserver. Same UI — compare the metrics panel.
          </p>
        )}
      </div>
      <FilterPanel filters={filters} onChange={setFilters} />
      {mode === 'slow' ? <SlowProductGrid filters={filters} /> : <FastProductGrid filters={filters} />}
    </section>
  );
}
