// Artificially expensive, CPU-bound work. Real apps hit the same wall with
// large sorts, date formatting in loops, markdown parsing, chart layout, etc.
// The point: this cost is fine ONCE, and deadly when repeated on every render.

/**
 * Computes a "deal score" for a product. Burns ~30k iterations of math on
 * purpose so that recalculating it for 400 products on EVERY keystroke
 * (the unoptimized path) is visibly janky, while caching it with useMemo
 * (the optimized path) makes the exact same UI feel instant.
 */
export function expensiveDealScore(price: number, rating: number, stock: number): number {
  let acc = 0;
  for (let i = 1; i <= 30_000; i++) {
    acc += Math.sin(price / i) * Math.cos(rating * i) + Math.sqrt(i % (stock + 1));
  }
  // Normalize into a friendly 0..100 score.
  return Math.abs(Math.round((acc % 100) * 10) / 10);
}

/** Times a synchronous function and returns [result, elapsedMs]. */
export function timeIt<T>(fn: () => T): [T, number] {
  const start = performance.now();
  const result = fn();
  return [result, performance.now() - start];
}
