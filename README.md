# ⚡ React Performance Optimization & Code Splitting Lab

An educational e-commerce app built **twice**: once deliberately slow, once optimized — with a live metrics panel proving the difference. Toggle between 🐢 **Unoptimized** and ⚡ **Optimized** modes and watch render counts, computation timings, and network requests change in real time.

```bash
npm install
npm run dev        # development (StrictMode doubles render counts on purpose)
npm run build      # see the code-split chunks in the output
npm run preview    # production build — true render counts, real chunk loading
```

## What's inside

| Tab | Unoptimized (🐢) | Optimized (⚡) |
|---|---|---|
| 🛒 Products | 400 products, expensive score recomputed on **every keystroke**, no memo, inline callbacks, eager images | `useMemo` caches scores, `React.memo` + `useCallback` skip card re-renders, `IntersectionObserver` lazy images |
| 💬 Reviews | **10,000 DOM rows** mounted at once | Virtual scrolling: ~16 DOM rows, same scrollbar |
| 🔍 Search | One API request **per keystroke**, race conditions possible | Debounced 300ms + stale-response cancellation |
| 🎛 Playground | — | Toggle `React.memo` / `useCallback` / `useMemo` independently and watch render badges |
| 📊 Metrics | — | Live Core Web Vitals, navigation timing, profiler guide |

Folder structure:

```
src/
├── unoptimized/   ❌ ProductGrid, ReviewList, SearchBar — every anti-pattern, annotated
├── optimized/     ✅ ProductGrid, VirtualReviewList, SearchBar, LazyImage, HeavyChart
├── monitoring/    📊 renderStore, useRenderCount, MetricsSidebar, WebVitalsPanel
├── sections/      🗂 One lazy-loaded chunk per tab (route-level code splitting)
├── utils/         🔧 debounce/throttle, expensive computation, timing helpers
└── data/          📦 Deterministic fake catalog (400 products, 10,000 reviews)
```

---

## 1. `React.memo`: when it helps, when it doesn't

By default, **when a component re-renders, all of its children re-render** — regardless of whether their props changed. `React.memo` wraps a component with a shallow prop comparison: same props (by reference) → skip the render.

```tsx
const ProductCard = memo(function ProductCard({ product, onAddToCart }: CardProps) { ... });
```

**It helps when:** the child is expensive (big subtree, heavy computation), it receives the same props most of the time, and there are many instances (our 400 cards).

**It does NOT help when:**
- Props change on every render anyway — especially **inline functions and object/array literals**, which are new references every time. This is the #1 memo killer (prove it in the 🎛 Playground: memo ON + useCallback OFF = child still re-renders).
- The component is cheap. The comparison itself has a cost; memoizing a `<li>` is noise.
- The component re-renders because its **own state or context** changed — memo only guards against parent-driven renders.

## 2. `useMemo` vs. `useCallback`

Both cache something across renders, keyed by a dependency array:

- **`useMemo(fn, deps)`** caches the **return value** of `fn`. Use it for expensive computations (our 400 deal scores: ~1–3 s recomputed per keystroke in 🐢 mode vs. paid once in ⚡ mode) and for **stabilizing object/array identities** passed to memoized children.
- **`useCallback(fn, deps)`** caches the **function itself** (`useCallback(fn, deps)` ≡ `useMemo(() => fn, deps)`). Use it for handlers passed to memoized children or used in effect dependency arrays.

Rule of thumb: `useMemo` for *data*, `useCallback` for *functions*. Neither is free — each holds memory and runs a deps comparison per render. Apply them where the metrics panel shows a problem, not by reflex.

Tip: the functional setState form (`setCart(c => [...c, id])`) lets a callback have an **empty deps array** — stable identity forever, no stale closure.

## 3. Code splitting with dynamic imports

Every `React.lazy(() => import('./sections/ProductsSection'))` becomes its own file at build time. Real output of `npm run build` for this project:

```
dist/assets/index-*.js              147.78 kB │ gzip: 48.00 kB   ← initial bundle (React + shell)
dist/assets/ProductsSection-*.js      4.68 kB │ gzip:  1.67 kB   ← loads on first visit to Products
dist/assets/ReviewsSection-*.js       3.88 kB │ gzip:  1.77 kB   ← loads on first visit to Reviews
dist/assets/PlaygroundSection-*.js    3.33 kB │ gzip:  1.28 kB
dist/assets/SearchSection-*.js        2.47 kB │ gzip:  0.94 kB
dist/assets/MetricsSection-*.js       9.59 kB │ gzip:  3.78 kB   ← includes web-vitals library
dist/assets/HeavyChart-*.js           1.17 kB │ gzip:  0.71 kB   ← loads only when scrolled into view
```

Users who never open the Metrics tab never download `web-vitals`. In real apps the savings are dramatic: admin panels, chart libraries, rich-text editors, and PDF generators routinely add 100–500 kB each — split them and the initial load only pays for the first screen.

## 4. Lazy loading with `React.lazy` + `Suspense`

```tsx
const HeavyChart = lazy(() => import('./optimized/HeavyChart')); // must be a default export

<Suspense fallback={<Spinner />}>
  <HeavyChart />
</Suspense>
```

`lazy` splits the **code**; `Suspense` handles the loading gap. This lab layers a third level on top: the chart isn't even *mounted* until an `IntersectionObserver` sentinel scrolls into view — so the chunk downloads on scroll, not on tab open. Watch the Network tab in the 💬 Reviews tab.

## 5. Virtual scrolling for large lists

Rendering 10,000 rows costs layout, paint, and memory for 10,000 DOM nodes — while the viewport fits ~8. The windowing trick (`src/optimized/VirtualReviewList.tsx`):

1. An inner spacer div gets the full virtual height (`items × rowHeight`) so the scrollbar is honest.
2. On scroll, compute `startIndex = floor(scrollTop / rowHeight)`.
3. Mount only the visible slice (+ a few overscan rows), absolutely positioned at their virtual offsets.

Result in this lab: **16 DOM rows instead of 10,000**, instant mount instead of a multi-second freeze. Production: use `@tanstack/react-virtual` or `react-window` — same idea plus variable heights.

## 6. Debouncing / throttling

- **Debounce** = wait until the user *stops*; fire once. For search-as-you-type. Our demo: typing a 13-character query fires **13 requests** without debounce vs. **1–2** with a 300 ms debounce.
- **Throttle** = fire at most every N ms *while* it continues. For scroll/resize handlers.

Both are in `src/utils/debounce.ts`; the React-idiomatic version is the `useDebouncedValue` hook in `src/optimized/SearchBar.tsx`. Note the second, separate fix there: an effect cleanup flag that **drops stale responses** — debouncing reduces request count, only cancellation eliminates race conditions.

## 7. Measuring — never optimize blind

- **Render counts**: every component in this lab wears a `↻ n` badge (`useRenderCount` → external `renderStore` → `useSyncExternalStore` in the sidebar). Green → orange → red as waste accumulates.
- **React DevTools Profiler**: record an interaction, read the flamechart. Wide yellow bars = slow renders; gray = "did not render". Enable *"Record why each component rendered"*. Step-by-step guide in the 📊 Metrics tab.
- **Core Web Vitals** (`web-vitals` library, live in the Metrics tab): LCP < 2.5 s, CLS < 0.1, INP < 200 ms (INP replaced FID in 2024).
- **StrictMode caveat**: dev mode double-invokes renders, so badges show 2×. Use `npm run build && npm run preview` for true numbers.

## Measured results (production build, mid-range laptop — reproduce your own!)

| Metric | 🐢 Unoptimized | ⚡ Optimized |
|---|---|---|
| Products: one keystroke in filter | ~400 expensive scores recomputed (hundreds of ms, janky) | filter only (<1 ms), scores cached |
| Products: card renders per keystroke | 400 | only cards whose visibility changed |
| Products: "Add to cart" click | all 400 cards re-render | 0 card re-renders (memo + useCallback) |
| Reviews: DOM rows for 10,000 items | 10,000 | ~16 |
| Reviews: tab open | visible freeze (hundreds of ms to seconds) | instant |
| Search: requests for a 13-char query | 13 | 1–2 |
| Initial JS if all code were bundled | everything upfront | 147.78 kB shell + chunks on demand |

Numbers vary by machine — that's the point of the Live Metrics panel: measure on **your** hardware.

## Common pitfalls

1. **Memoizing everything.** Each memo adds comparison cost + memory. Profile first; optimize what's measurably slow.
2. **`React.memo` + inline callback.** The memo silently never works. Playground toggle #2 exists to burn this into memory.
3. **Inline object props** (`style={{...}}`, `options={{...}}`) — new reference every render, same memo-killer as inline functions.
4. **Unstable `key`s** (e.g. `key={index}` on reorderable lists, or `key={Math.random()}`) force remounts, destroying all memoization *and* state.
5. **Effects that set state unconditionally** → render loops that no memoization can save.
6. **Measuring in dev mode.** Dev React is much slower and StrictMode double-renders. Judge performance only on production builds.

## Self-check questions

1. A component wrapped in `React.memo` still re-renders every time its parent does. Name the two most likely prop culprits and the fix for each.
2. What exactly does `useMemo` cache, and what does `useCallback` cache? Express one in terms of the other.
3. Why does `setCart(c => [...c, id])` allow an empty `useCallback` deps array while `setCart([...cart, id])` doesn't? What bug does the second form cause with `[]` deps?
4. Your app bundles a 300 kB chart library used only on an admin page. Which two APIs do you combine to make regular users never download it, and what does each contribute?
5. In virtual scrolling, why is an inner spacer div with the full list height necessary? What breaks without it?
6. When would you choose throttle over debounce for a scroll handler? Why would debounce feel broken there?
7. Debouncing search input still allows a subtle data bug that cancellation fixes. Describe the exact sequence of events that triggers it.
8. Your PM says "the app feels slow, add React.memo everywhere." What do you do *first*, which tool do you use, and what are two ways blanket memoization can make things *worse*?

(Answer key reasoning is embedded in the source comments — every technique's file explains the why, the trade-off, and when *not* to use it.)

## Tech stack

React 18 · TypeScript (strict) · Vite 5 · web-vitals · IntersectionObserver · plain CSS. No state-management or virtualization libraries — every mechanism is implemented by hand so you can read it.
