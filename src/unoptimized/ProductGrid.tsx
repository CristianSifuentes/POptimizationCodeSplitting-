// ❌ UNOPTIMIZED PRODUCT GRID — every anti-pattern on purpose.
//
// Problems demonstrated here:
// 1. Filtering + expensive scoring run inline in render — recomputed on
//    EVERY keystroke in the filter panel, for all 400 products.
// 2. ProductCard is a plain component (no React.memo) — when the parent
//    re-renders, all 400 cards re-render even if their props didn't change.
// 3. All images load eagerly — 400 network/decode hits on first paint.
// 4. onAddToCart is recreated inline per card per render, guaranteeing
//    memoization could never work anyway (new function identity every time).

import { useState } from 'react';
import { PRODUCTS, type Product } from '../data/products';
import { expensiveDealScore, timeIt } from '../utils/expensive';
import { renderStore } from '../monitoring/renderStore';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';
import type { Filters } from '../sections/filters';

interface ScoredProduct extends Product {
  dealScore: number;
}

function ProductCard({ product, onAddToCart }: { product: ScoredProduct; onAddToCart: (id: number) => void }) {
  const renders = useRenderCount('Slow ProductCard');
  return (
    <article className="product-card">
      {/* Eager image: browser decodes all 400 immediately */}
      <img src={product.image} alt={product.name} width={160} height={100} />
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
}

export function SlowProductGrid({ filters }: { filters: Filters }) {
  const renders = useRenderCount('Slow ProductGrid');
  const [cart, setCart] = useState<number[]>([]);

  // ❌ THE core mistake: this block runs on every single render.
  // Typing "gaming" in the filter = 6 keystrokes = 6 full recomputations
  // of 400 expensive scores. Watch the timing in the Live Metrics panel.
  const [visible, elapsed] = timeIt<ScoredProduct[]>(() =>
    PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(filters.query.toLowerCase()) &&
        (filters.category === 'all' || p.category === filters.category) &&
        p.price <= filters.maxPrice,
    ).map((p) => ({ ...p, dealScore: expensiveDealScore(p.price, p.rating, p.stock) })),
  );
  renderStore.reportTiming('Slow grid: filter + score', elapsed);

  return (
    <div>
      <div className="grid-header">
        <span>
          {visible.length} products · cart: {cart.length} · last compute:{' '}
          <strong className={elapsed > 50 ? 'timing timing--slow' : ''}>{elapsed.toFixed(0)} ms</strong>
        </span>
        <RenderBadge count={renders} />
      </div>
      <div className="product-grid">
        {visible.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            // ❌ New function identity on every render — even if ProductCard
            // were wrapped in React.memo, this prop alone would defeat it.
            onAddToCart={(id) => setCart((c) => [...c, id])}
          />
        ))}
      </div>
    </div>
  );
}
