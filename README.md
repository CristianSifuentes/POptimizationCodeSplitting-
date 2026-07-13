# POptimizationCodeSplitting- — React Performance Optimization & Code Splitting Lab

An e-commerce app built **twice** — once deliberately slow, once optimized — with a live metrics panel proving the difference in your own browser: render counts, computation timings, network requests, and Core Web Vitals, side by side.

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6%20strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/license-Apache--2.0-blue)
![web-vitals](https://img.shields.io/badge/web--vitals-4.2-success)

## Table of Contents

- [Overview](#overview)
- [Mental Model](#mental-model)
- [Repository Structure](#repository-structure)
- [Core Concepts](#core-concepts)
  - [1. `React.memo`: when it helps, when it doesn't](#1-reactmemo-when-it-helps-when-it-doesnt)
  - [2. `useMemo` vs. `useCallback`](#2-usememo-vs-usecallback)
  - [3. Code splitting with `React.lazy`](#3-code-splitting-with-reactlazy)
  - [4. Lazy-mounting with `IntersectionObserver`](#4-lazy-mounting-with-intersectionobserver)
  - [5. Virtual scrolling](#5-virtual-scrolling)
  - [6. Debouncing and request cancellation](#6-debouncing-and-request-cancellation)
  - [7. Measuring: render counts and Core Web Vitals](#7-measuring-render-counts-and-core-web-vitals)
- [Measured Results](#measured-results)
- [Common Pitfalls](#common-pitfalls)
- [Getting Started](#getting-started)
- [Where This Fits in Modern React](#where-this-fits-in-modern-react)
- [Self-Check Questions](#self-check-questions)
- [Further Reading / Related Repos](#further-reading--related-repos)
- [License](#license)

## Overview

Every technique in this lab answers the same question from a different angle: **how much work does the browser do that the user never asked for?** The app renders a small e-commerce catalog in two parallel implementations — `src/unoptimized/` and `src/optimized/` — toggled live via `PerfModeContext`, so a `ProductGrid`, a `ReviewList`, and a `SearchBar` each exist as a "everything anti-pattern" version and a fixed version behind the same UI. A `MetricsSidebar` (built on `useSyncExternalStore` over a shared `renderStore`) counts renders live, so the cost of each anti-pattern — and the effect of each fix — is visible, not asserted.

The five techniques covered: `React.memo` / `useMemo` / `useCallback` (skip unnecessary work), route-level code splitting via `React.lazy` + `Suspense` (ship less JavaScript upfront), `IntersectionObserver`-driven lazy mounting (defer offscreen work entirely), manual virtual scrolling (bound DOM node count independent of data size), and debounce + cancellation (bound network request count and eliminate race conditions).

## Mental Model

The app's initial bundle should only pay for the first screen. Everything else — other tabs, heavy widgets, offscreen images — is a **boundary**: a `React.lazy` import for code, an `IntersectionObserver` sentinel for mounting, a memoized subtree for re-render skipping. `App.tsx` draws these boundaries explicitly with one `lazy()` call per tab:

```mermaid
flowchart TB
    Entry["index.html\n+ index-*.js\n(React + shell, 147.78 kB / gzip 48 kB)"]

    Entry --> Tabs{"Tab navigation\n<Suspense fallback=...>"}

    Tabs -->|"first visit"| Products["ProductsSection chunk\n4.68 kB gzip 1.67 kB"]
    Tabs -->|"first visit"| Reviews["ReviewsSection chunk\n3.88 kB gzip 1.77 kB"]
    Tabs -->|"first visit"| Search["SearchSection chunk\n2.47 kB gzip 0.94 kB"]
    Tabs -->|"first visit"| Playground["PlaygroundSection chunk\n3.33 kB gzip 1.28 kB"]
    Tabs -->|"first visit"| Metrics["MetricsSection chunk\n9.59 kB gzip 3.78 kB\nincludes web-vitals lib"]

    Reviews --> Scroll{"IntersectionObserver\nsentinel scrolled into view"}
    Scroll -->|"only then"| Chart["HeavyChart chunk\n1.17 kB gzip 0.71 kB\ndownloads on scroll, not tab open"]

    Products --> Memo["React.memo(ProductCard)\nuseMemo(dealScores)\nuseCallback(onAddToCart)\nskips 400-card re-render cascades"]
    Reviews --> Virtual["Windowed list\n10,000 rows of data\n~16 DOM rows mounted"]
    Search --> Debounce["useDebouncedValue + cancellation\n13 keystrokes -> 1-2 requests"]

    style Entry fill:#22c55e,stroke:#333,color:#000
    style Chart fill:#3b82f6,stroke:#333,color:#fff
    style Scroll fill:#f97316,stroke:#333,color:#000
```

Two independent axes are at play, and this lab keeps them visually separate: **code splitting** decides what JavaScript is downloaded and when (network/bundle axis), while **memoization and virtualization** decide what already-downloaded code actually re-renders or mounts DOM for (CPU/DOM axis). Fixing one without the other leaves half the win on the table.

## Repository Structure

```
POptimizationCodeSplitting-/
├── index.html                       Vite entry
├── vite.config.js / tsconfig.json
├── PERFORMANCE_CHEATSHEET.md        fast reference: patterns, pitfalls, self-audit steps
└── src/
    ├── App.tsx                      tab shell; one React.lazy() per section = one chunk per tab
    ├── main.tsx                     createRoot bootstrap
    ├── PerfModeContext.tsx           slow/fast mode toggle consumed by unoptimized vs optimized panels
    ├── unoptimized/                  every anti-pattern, annotated inline
    │   ├── ProductGrid.tsx           no memo, inline callbacks, scores recomputed every keystroke
    │   ├── ReviewList.tsx            all 10,000 review rows mounted at once
    │   └── SearchBar.tsx             one request fired per keystroke, no cancellation
    ├── optimized/                    the fixed counterpart to each file above
    │   ├── ProductGrid.tsx           useMemo scores + React.memo cards + useCallback handler
    │   ├── VirtualReviewList.tsx     windowed rendering: ~16 DOM rows for 10,000 items
    │   ├── SearchBar.tsx             useDebouncedValue(300ms) + stale-response cancellation
    │   ├── LazyImage.tsx             IntersectionObserver-gated <img>, CLS-safe placeholder
    │   ├── useIntersection.ts        one-shot "has this element been seen?" hook
    │   └── HeavyChart.tsx            its own lazy chunk, mounted only when scrolled into view
    ├── sections/                     one lazy-loaded chunk per tab (route-level code splitting)
    │   ├── ProductsSection.tsx / ReviewsSection.tsx / SearchSection.tsx
    │   ├── PlaygroundSection.tsx     toggle memo/useCallback/useMemo independently, watch badges
    │   ├── MetricsSection.tsx        Core Web Vitals + navigation timing
    │   └── filters.ts
    ├── monitoring/                   the instrumentation layer, not part of the "product"
    │   ├── renderStore.ts            external store of render counts, read via useSyncExternalStore
    │   ├── useRenderCount.ts / RenderBadge.tsx
    │   ├── MetricsSidebar.tsx / WebVitalsPanel.tsx
    ├── utils/
    │   ├── debounce.ts               debounce/throttle implementations
    │   └── expensive.ts              deterministic CPU-burn helper (simulates the "deal score")
    └── data/
        ├── products.ts               400-item deterministic fake catalog
        └── reviews.ts                10,000-item deterministic fake review set
```

## Core Concepts

### 1. `React.memo`: when it helps, when it doesn't

By default, when a component re-renders, **every child re-renders too**, regardless of whether its props changed. `src/optimized/ProductGrid.tsx` wraps the expensive card in `memo`:

```tsx
// src/optimized/ProductGrid.tsx
const ProductCard = memo(function ProductCard({ product, onAddToCart }: CardProps) {
  const renders = useRenderCount('Fast ProductCard');
  return (
    <article className="product-card">
      <LazyImage src={product.image} alt={product.name} width={160} height={100} />
      {/* ... */}
      <RenderBadge count={renders} />
    </article>
  );
});
```

It helps because the child is comparatively expensive, receives stable props most of the time, and there are 400 instances of it. It does **not** help when props change every render anyway — inline functions and object/array literals are new references every time, which is the single most common way `memo` is silently defeated (the `PlaygroundSection` toggle for this exists specifically to make the failure visible: memo ON + `useCallback` OFF and the child re-renders exactly as if `memo` weren't there).

### 2. `useMemo` vs. `useCallback`

Both cache something across renders, keyed by a dependency array — `useMemo` caches a **value**, `useCallback` caches a **function** (`useCallback(fn, deps)` is definitionally `useMemo(() => fn, deps)`). The grid uses both, for two different reasons:

```tsx
// src/optimized/ProductGrid.tsx (scores depend only on static catalog data)
const scored = useMemo(() => PRODUCTS.map((p) => ({ ...p, dealScore: expensiveDealScore(p) })), []);
```

`useMemo` here caches the *return value* of a ~1–3 second computation across 400 products so it runs once instead of on every keystroke. `useCallback` on `onAddToCart` caches the *function identity* so it stays stable across renders — the load-bearing prerequisite for `memo(ProductCard)` to actually skip re-renders. Neither is free: each holds a cached value/closure and runs a dependency comparison every render, so both should be applied where the metrics panel shows a real problem, not by reflex.

### 3. Code splitting with `React.lazy`

`App.tsx` is where the code-splitting boundary is drawn — one line per tab:

```tsx
// src/App.tsx
const ProductsSection = lazy(() => import('./sections/ProductsSection'));
const ReviewsSection = lazy(() => import('./sections/ReviewsSection'));
const SearchSection = lazy(() => import('./sections/SearchSection'));
const PlaygroundSection = lazy(() => import('./sections/PlaygroundSection'));
const MetricsSection = lazy(() => import('./sections/MetricsSection'));
```

Real `npm run build` output for this project:

```
dist/assets/index-*.js              147.78 kB │ gzip: 48.00 kB   ← initial bundle (React + shell)
dist/assets/ProductsSection-*.js      4.68 kB │ gzip:  1.67 kB
dist/assets/ReviewsSection-*.js       3.88 kB │ gzip:  1.77 kB
dist/assets/PlaygroundSection-*.js    3.33 kB │ gzip:  1.28 kB
dist/assets/SearchSection-*.js        2.47 kB │ gzip:  0.94 kB
dist/assets/MetricsSection-*.js       9.59 kB │ gzip:  3.78 kB   ← includes web-vitals
dist/assets/HeavyChart-*.js           1.17 kB │ gzip:  0.71 kB   ← loads only when scrolled into view
```

A user who never opens the Metrics tab never downloads `web-vitals`. In production codebases the same trick applied to admin panels, rich-text editors, or charting libraries routinely removes 100–500 kB from the path every user pays for.

### 4. Lazy-mounting with `IntersectionObserver`

Code splitting decides *when JS downloads*; `src/optimized/useIntersection.ts` decides *when a component mounts at all*, which is a separate and often larger win:

```ts
// src/optimized/useIntersection.ts
export function useIntersection<T extends Element>(ref: RefObject<T>, rootMargin = '200px'): boolean {
  const [isVisible, setIsVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || isVisible) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setIsVisible(true);
        observer.disconnect(); // one-shot: don't unmount/remount on scroll-back
      }
    }, { rootMargin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, isVisible]);
  return isVisible;
}
```

`LazyImage.tsx` uses it to gate an `<img src>` swap (with `width`/`height` always set, so the layout doesn't shift and inflate CLS — a classic lazy-loading regression). `HeavyChart.tsx` in `ReviewsSection` goes one step further and is never even *mounted* until its sentinel intersects, meaning its whole chunk (downloaded via `React.lazy`) is deferred to the moment the user scrolls near it — combining both axes of the mental model above.

### 5. Virtual scrolling

Rendering 10,000 DOM rows costs layout, paint, and memory for nodes the viewport can't show. `VirtualReviewList.tsx` implements a minimal fixed-row-height windower:

```tsx
// src/optimized/VirtualReviewList.tsx
const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
const endIndex = Math.min(REVIEWS.length, startIndex + visibleCount);
const slice = REVIEWS.slice(startIndex, endIndex);
```

An inner spacer div is sized to `REVIEWS.length * ROW_HEIGHT` so the scrollbar reports the true, full-length range; only the visible slice (plus overscan) is mounted, absolutely positioned at its virtual offset. Result: **~16 DOM rows instead of 10,000**. Production code should reach for `@tanstack/react-virtual` or `react-window` (variable row heights, horizontal mode) — the mechanism here is the same idea made fully visible.

### 6. Debouncing and request cancellation

`src/optimized/SearchBar.tsx` fixes two independent bugs in the unoptimized version — request volume and request races:

```tsx
// src/optimized/SearchBar.tsx
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer); // cancel on every change
  }, [value, delayMs]);
  return debounced;
}
// ...
useEffect(() => {
  let cancelled = false;
  void searchApi(debouncedQuery).then((r) => {
    if (!cancelled) setResults(r); // drop stale responses
  });
  return () => { cancelled = true; };
}, [debouncedQuery]);
```

Debouncing collapses a 13-character query from 13 requests to 1–2 by waiting for a pause in typing. That alone doesn't eliminate race conditions — a slow early response can still resolve *after* a fast later one — which is why the effect's own cleanup flag independently drops any response whose request is no longer current. Debounce reduces volume; cancellation guarantees correctness. Both are needed.

### 7. Measuring: render counts and Core Web Vitals

`monitoring/renderStore.ts` is an external store (subscribed to via `useSyncExternalStore`, same primitive as [CRUP](https://github.com/CristianSifuentes/CRUP)'s instrumentation layer) that every component increments through `useRenderCount`, surfaced live as a `↻ n` `RenderBadge` next to each component and aggregated in `MetricsSidebar`. `WebVitalsPanel.tsx` wires up the `web-vitals` package for LCP / CLS / INP in the Metrics tab, and `MetricsSection.tsx` reads `PerformanceNavigationTiming` for DOM-interactive and load-complete timings — the lab's stance throughout is that every technique should be justified by a number from these panels, not from intuition, and that dev-mode `StrictMode` double-renders mean **only production builds** (`npm run build && npm run preview`) give trustworthy counts.

## Measured Results

Production build, reproduce on your own hardware — that's the point of the live Metrics panel:

| Metric | Unoptimized | Optimized |
|---|---|---|
| Products: one keystroke in filter | ~400 expensive scores recomputed (hundreds of ms, janky) | filter only (<1 ms), scores cached |
| Products: card renders per keystroke | 400 | only cards whose visibility changed |
| Products: "Add to cart" click | all 400 cards re-render | 0 card re-renders (memo + useCallback) |
| Reviews: DOM rows for 10,000 items | 10,000 | ~16 |
| Reviews: tab open | visible freeze (hundreds of ms to seconds) | instant |
| Search: requests for a 13-char query | 13 | 1–2 |
| Initial JS if everything were bundled | one large upfront chunk | 147.78 kB shell + chunks on demand |

## Common Pitfalls

1. **Memoizing everything.** Each memo adds comparison cost and memory. Profile first, optimize what's measurably slow.
2. **`React.memo` + inline callback.** The memo silently never fires — this lab's Playground toggle exists to make that failure visceral.
3. **Inline object props** (`style={{...}}`, `options={{...}}`) — a new reference every render, the same memo-killer as inline functions.
4. **Unstable `key`s** (`key={index}` on reorderable lists, `key={Math.random()}`) force remounts, destroying memoization *and* state.
5. **Effects that set state unconditionally** create render loops no memoization can fix.
6. **Measuring in dev mode.** Dev React is slower and `StrictMode` double-renders; judge performance only on production builds.

## Getting Started

```bash
npm install
npm run dev         # development (StrictMode doubles render counts on purpose)
npm run build        # tsc -b && vite build — see code-split chunk sizes in the output
npm run preview      # production build — true render counts, real chunk loading
npm run typecheck    # tsc -b --noEmit
```

## Where This Fits in Modern React

The **React Compiler**'s automatic memoization targets exactly the failure mode in [Core Concepts §1–2](#1-reactmemo-when-it-helps-when-it-doesnt) — inferring stable references and skip-conditions so `memo`/`useMemo`/`useCallback` stop being manual, error-prone bookkeeping. It does not, however, replace the other two axes this lab covers: code splitting (what ships to the browser) and virtualization/lazy-mounting (what gets built into DOM at all) are structural decisions the compiler cannot make for you. For server state — the kind of data this lab's mock `searchApi` stands in for — **TanStack Query** subsumes the debounce-plus-cancellation pattern in `SearchBar.tsx` with built-in request deduplication, caching, and automatic staleness handling; the manual version here exists so the underlying race condition and its fix are visible before reaching for a library that hides them.

## Self-Check Questions

<details>
<summary>A component wrapped in React.memo still re-renders every time its parent does. Name the two most likely prop culprits and the fix for each.</summary>

Inline functions (`onClick={() => ...}`) and inline object/array literals (`style={{...}}`, `options={[...]}`) are new references on every render, so `memo`'s shallow comparison always sees "changed" props. Fix: `useCallback` for functions, `useMemo` for objects/arrays, so the reference is stable across renders when the underlying data hasn't changed.
</details>

<details>
<summary>What exactly does useMemo cache, and what does useCallback cache?</summary>

`useMemo(fn, deps)` caches the *return value* of calling `fn`. `useCallback(fn, deps)` caches the *function itself* without calling it — it is equivalent to `useMemo(() => fn, deps)`.
</details>

<details>
<summary>Your app bundles a 300 kB chart library used only on an admin page. Which two APIs make regular users never download it?</summary>

`React.lazy(() => import('./AdminChart'))` splits the chart into its own chunk at build time; `Suspense` supplies the fallback while that chunk downloads the first time an admin visits the page. Regular users, who never render `<AdminChart />`, never trigger the `import()` and never pay for the bytes.
</details>

## Further Reading / Related Repos

This repository is part of a series of focused, expert-level React labs by [Cristian Sifuentes](https://github.com/CristianSifuentes):

- [ACHooks](https://github.com/CristianSifuentes/ACHooks) — custom hooks & composable logic
- [CRUP](https://github.com/CristianSifuentes/CRUP) — React 18 concurrent rendering & update prioritization
- [POptimizationCodeSplitting-](https://github.com/CristianSifuentes/POptimizationCodeSplitting-) — performance, memoization, code splitting (this repo)
- [RCP](https://github.com/CristianSifuentes/RCP)
- [ILGState-](https://github.com/CristianSifuentes/ILGState-)
- [ATypeScript](https://github.com/CristianSifuentes/ATypeScript)
- [SAPatterns](https://github.com/CristianSifuentes/SAPatterns)
- [tsconfig_](https://github.com/CristianSifuentes/tsconfig_)
- [rxt-mastery_](https://github.com/CristianSifuentes/rxt-mastery_)
- [React-State-Data-Management](https://github.com/CristianSifuentes/React-State-Data-Management)
- [Architectural-Server-Side-Paradigms](https://github.com/CristianSifuentes/Architectural-Server-Side-Paradigms)
- [React-Essential-2026-Skills](https://github.com/CristianSifuentes/React-Essential-2026-Skills)
- [React-Advanced-Patterns-Performance](https://github.com/CristianSifuentes/React-Advanced-Patterns-Performance)
- [agentReact-](https://github.com/CristianSifuentes/agentReact-)
- [_ReactHooks](https://github.com/CristianSifuentes/_ReactHooks)
- [_PropDrillingReact](https://github.com/CristianSifuentes/_PropDrillingReact)
- [ReactAdvancedConceptsStudio_](https://github.com/CristianSifuentes/ReactAdvancedConceptsStudio_)

## License

Apache-2.0 (see [LICENSE](./LICENSE)).
