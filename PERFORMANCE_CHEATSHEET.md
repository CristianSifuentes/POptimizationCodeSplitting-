# 🚀 React Performance Cheatsheet

Copy-paste-ready patterns. Every snippet compiles under `"strict": true`.

---

## Diagnosis first: common bottlenecks → solutions

| Symptom | Likely cause | Fix |
|---|---|---|
| Typing in an input lags | Expensive work runs in render on every keystroke | `useMemo` the computation; consider `useDeferredValue` for the consumer |
| Clicking anything re-renders the whole page | Parent state at the top, no memo boundaries | Move state down; `React.memo` expensive subtrees + `useCallback` their handlers |
| Long list is slow to mount/scroll | Thousands of DOM nodes | Virtual scrolling (`@tanstack/react-virtual`) |
| Initial load is slow | One giant bundle | Route-level `React.lazy` + `Suspense` |
| Search hammers the API | Request per keystroke | Debounce + stale-response cancellation |
| Page jumps while loading | Images without dimensions | Always set `width`/`height` (CLS) |
| Memoized child re-renders anyway | Inline function/object/array props | `useCallback` / `useMemo` / hoist constants out of the component |

---

## Memoization patterns

### React.memo + useCallback (they travel together)

```tsx
interface CardProps {
  item: Item;
  onSelect: (id: number) => void;
}

const Card = memo(function Card({ item, onSelect }: CardProps) {
  return <button onClick={() => onSelect(item.id)}>{item.name}</button>;
});

function List({ items }: { items: Item[] }) {
  const [selected, setSelected] = useState<number | null>(null);

  // Functional setState → no deps needed → identity stable forever.
  const handleSelect = useCallback((id: number) => setSelected(id), []);

  return (
    <>
      {items.map((item) => (
        <Card key={item.id} item={item} onSelect={handleSelect} />
      ))}
    </>
  );
}
```

### useMemo for expensive derived data

```tsx
const sorted = useMemo(
  () => [...products].sort((a, b) => a.price - b.price),
  [products], // recompute ONLY when products changes
);
```

### useMemo for identity stability (subtler, equally important)

```tsx
// ❌ new array every render → memoized child always re-renders
<Chart series={data.filter((d) => d.active)} />

// ✅ stable identity while `data` is unchanged
const activeSeries = useMemo(() => data.filter((d) => d.active), [data]);
<Chart series={activeSeries} />
```

### When NOT to memoize

```tsx
// ❌ Pointless: cheap computation, primitive result, cheap component
const doubled = useMemo(() => count * 2, [count]);   // just write count * 2
const Label = memo(({ text }: { text: string }) => <span>{text}</span>);
```

---

## Code splitting patterns

### Route/tab level (highest leverage)

```tsx
const AdminPage = lazy(() => import('./pages/AdminPage')); // default export required

<Suspense fallback={<PageSkeleton />}>
  {route === 'admin' && <AdminPage />}
</Suspense>
```

### Named exports with lazy

```tsx
const Editor = lazy(() =>
  import('./Editor').then((m) => ({ default: m.Editor })),
);
```

### Split a library, not a component

```tsx
async function exportPdf(data: Report) {
  const { generatePdf } = await import('./pdf-generator'); // loads on click, not on page load
  return generatePdf(data);
}
```

### Preload on intent (hover = ~200ms head start)

```tsx
const load = () => import('./pages/AdminPage');
const AdminPage = lazy(load);
<Link onMouseEnter={() => void load()} to="/admin">Admin</Link> // import() caches: called twice, fetched once
```

---

## Lazy loading with IntersectionObserver

```tsx
function useIntersection<T extends Element>(ref: RefObject<T>, rootMargin = '200px'): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { rootMargin },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, rootMargin, visible]);
  return visible;
}

// Usage: don't even MOUNT the heavy thing until it's near the viewport
const ref = useRef<HTMLDivElement>(null);
const visible = useIntersection(ref);
<div ref={ref}>{visible ? <HeavyWidget /> : <Skeleton />}</div>
```

For plain images, prefer the native attribute: `<img loading="lazy" width={…} height={…} />`.

---

## Debounce / throttle

```tsx
// Debounced value hook — the React-idiomatic way
function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}

// Search with debounce AND stale-response protection
const debouncedQuery = useDebouncedValue(query, 300);
useEffect(() => {
  let cancelled = false;
  void api.search(debouncedQuery).then((r) => {
    if (!cancelled) setResults(r); // a stale response can't overwrite a fresh one
  });
  return () => { cancelled = true; };
}, [debouncedQuery]);
```

Debounce = fire after the user *stops* (search input). Throttle = fire at most every N ms *while* it continues (scroll, resize, mousemove).

---

## Virtual scrolling (fixed row height, from scratch)

```tsx
const ROW = 72, VIEWPORT = 480, OVERSCAN = 3;
const [scrollTop, setScrollTop] = useState(0);

const start = Math.max(0, Math.floor(scrollTop / ROW) - OVERSCAN);
const count = Math.ceil(VIEWPORT / ROW) + OVERSCAN * 2;
const slice = items.slice(start, start + count);

<div style={{ height: VIEWPORT, overflowY: 'auto' }}
     onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
  <div style={{ height: items.length * ROW, position: 'relative' }}>
    {slice.map((item, i) => (
      <Row key={item.id} item={item}
           style={{ position: 'absolute', top: (start + i) * ROW, height: ROW, left: 0, right: 0 }} />
    ))}
  </div>
</div>
```

Production: `@tanstack/react-virtual` (variable heights, horizontal, sticky).

---

## React 18 built-ins worth knowing

```tsx
// useDeferredValue: keep typing snappy, let the heavy consumer lag behind
const deferredQuery = useDeferredValue(query);
const results = useMemo(() => heavyFilter(items, deferredQuery), [items, deferredQuery]);

// useTransition: mark a state update as non-urgent
const [isPending, startTransition] = useTransition();
startTransition(() => setTab(nextTab)); // urgent updates (typing) jump the queue

// useSyncExternalStore: subscribe to non-React stores without tearing
const value = useSyncExternalStore(store.subscribe, store.getSnapshot);
```

---

## Measuring in your own projects

```bash
npm run build            # 1. Always measure production builds
npx vite-bundle-visualizer   # 2. What's actually in the bundle?
```

3. **React DevTools Profiler**: record → interact → read the flamechart. Gray = didn't render (good). Enable *"Record why each component rendered"*.
4. **Chrome Performance panel**: CPU throttling 4× ≈ a mid-range phone. Long tasks (> 50 ms) block interaction.
5. **Web Vitals in code**:

```tsx
import { onLCP, onCLS, onINP } from 'web-vitals';
onLCP(console.log); onCLS(console.log); onINP(console.log);
```

Targets: LCP < 2.5 s · CLS < 0.1 · INP < 200 ms.

6. **Micro-timing**:

```tsx
performance.mark('calc-start');
const result = expensiveCalc();
performance.measure('calc', 'calc-start'); // shows up in the Performance panel
```

---

## The golden rules

1. **Measure → fix → measure again.** Never optimize from intuition.
2. Prefer **structural fixes** (move state down, split components, split code) over sprinkling memo.
3. `React.memo` without stable props is a no-op. Inline functions/objects are the silent killers.
4. The fastest render is the one that never happens; the fastest code is the code never downloaded.
5. Dev mode lies (StrictMode double-renders, unminified React). Judge on `npm run preview`.
