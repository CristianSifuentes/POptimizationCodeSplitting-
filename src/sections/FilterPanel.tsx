// Shared filter panel used by BOTH grids. It's intentionally identical in
// the two modes — the difference in behavior comes from how the grid
// (the CONSUMER of this state) handles the resulting re-renders.

import { CATEGORIES, type Category } from '../data/products';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';
import type { Filters } from './filters';

interface FilterPanelProps {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function FilterPanel({ filters, onChange }: FilterPanelProps) {
  const renders = useRenderCount('FilterPanel');
  return (
    <div className="filter-panel">
      <input
        className="input"
        placeholder="Filter by name…"
        value={filters.query}
        onChange={(e) => onChange({ ...filters, query: e.target.value })}
      />
      <select
        className="input"
        value={filters.category}
        onChange={(e) => onChange({ ...filters, category: e.target.value as Category | 'all' })}
      >
        <option value="all">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <label className="filter-panel__price">
        Max ${filters.maxPrice}
        <input
          type="range"
          min={10}
          max={1600}
          value={filters.maxPrice}
          onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
        />
      </label>
      <RenderBadge count={renders} />
    </div>
  );
}
