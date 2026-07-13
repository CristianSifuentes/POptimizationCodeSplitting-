// ✅ OPTIMIZED PRODUCT GRID — same UI as the slow one, four fixes applied.
//
// Fix 1 — useMemo for the expensive work: scores are computed ONCE per
//         product (they depend only on immutable catalog data), and the
//         filtered list is recomputed only when `filters` actually changes.
// Fix 2 — React.memo on ProductCard: parent re-renders no longer cascade
//         into 400 child re-renders when card props are unchanged.
// Fix 3 — useCallback for onAddToCart: keeps the function identity stable
//         across renders. Without this, Fix 2 would be useless — a new
//         function prop every render makes memo's shallow compare fail.
// Fix 4 — LazyImage: images load only when scrolled near the viewport.
//
// Trade-off honesty: every memo/useMemo/useCallback costs memory (the cache)
// and a comparison per render. It pays off HERE because the computation is
// heavy and the child tree is large. Memoizing a cheap <li> would be noise.

import { memo, useCallback, useMemo, useState } from 'react';
import { PRODUCTS, type Product } from '../data/products';
import { expensiveDealScore, timeIt } from '../utils/expensive';
import { renderStore } from '../monitoring/renderStore';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';
import { LazyImage } from './LazyImage';
import type { Filters } from '../sections/filters';

interface ScoredProduct extends Product {
  dealScore: number;
}

interface CardProps {
  product: ScoredProduct;
  onAddToCart: (id: number) => void;
}

// React.memo does a shallow compare of props on each parent render:
// same product reference + same callback reference = skip the render.
const ProductCard = memo(function ProductCard({ product, onAddToCart }: CardProps) {
  const renders = useRenderCount('Fast ProductCard');
  return (
    <article className="product-card">
      <LazyImage src={product.image} alt={product.name} width={160} height={100} />
      <h4>{product.name}</h4>
      <p className="muted">{product.category}</p>
      <p>
        <strong>${product.price.toFixed(2)}</strong> · ⭐ {product.rating}
      </p>
      <p className="deal-score">Deal score: {product.dealScore}</p>
      <button className="btn btn--small" onClick={() => onAddToCart(product.id)}>
        Add to cart
      </button>
      <RenderBadge count={renders} />
    </article>
  );
});

export function FastProductGrid({ filters }: { filters: Filters }) {
  const renders = useRenderCount('Fast ProductGrid');
  const [cart, setCart] = useState<number[]>([]);

  // Scores depend ONLY on the static catalog → empty dependency array →
  // computed exactly once for the lifetime of this component.
  const scored = useMemo<ScoredProduct[]>(() => {
    const [result, elapsed] = timeIt(() =>
      PRODUCTS.map((p) => ({ ...p, dealScore: expensiveDealScore(p.price, p.rating, p.stock) })),
    );
    renderStore.reportTiming('Fast grid: score once (useMemo)', elapsed);
    return result;
  }, []);

  // Filtering is cheap, but memoizing it keeps the ARRAY IDENTITY stable
  // when unrelated state (like `cart`) changes — which is what lets the
  // memoized cards below skip re-rendering.
  const visible = useMemo(() => {
    const [result, elapsed] = timeIt(() =>
      scored.filter(
        (p) =>
          p.name.toLowerCase().includes(filters.query.toLowerCase()) &&
          (filters.category === 'all' || p.category === filters.category) &&
          p.price <= filters.maxPrice,
      ),
    );
    renderStore.reportTiming('Fast grid: filter (memoized)', elapsed);
    return result;
  }, [scored, filters]);

  // Stable identity forever: the functional setState form means we don't
  // even need `cart` in the dependency array.
  const handleAddToCart = useCallback((id: number) => {
    setCart((c) => [...c, id]);
  }, []);

  return (
    <div>
      <div className="grid-header">
        <span>
          {visible.length} products · cart: {cart.length}
        </span>
        <RenderBadge count={renders} />
      </div>
      <div className="product-grid">
        {visible.map((p) => (
          <ProductCard key={p.id} product={p} onAddToCart={handleAddToCart} />
        ))}
      </div>
    </div>
  );
}
