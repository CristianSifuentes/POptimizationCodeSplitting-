import { Suspense, lazy, useRef } from 'react';
import { usePerfMode } from '../PerfModeContext';
import { SlowReviewList } from '../unoptimized/ReviewList';
import { VirtualReviewList } from '../optimized/VirtualReviewList';
import { useIntersection } from '../optimized/useIntersection';

// Code splitting level 2: the chart is its own chunk (React.lazy)…
const HeavyChart = lazy(() => import('../optimized/HeavyChart'));

export default function ReviewsSection() {
  const mode = usePerfMode();

  // …and level 3: we don't even MOUNT it (so its chunk is never fetched)
  // until the sentinel div scrolls into view. Lazy code + lazy render.
  const sentinelRef = useRef<HTMLDivElement>(null);
  const chartVisible = useIntersection(sentinelRef);

  return (
    <section>
      <div className="section-intro card">
        {mode === 'slow' ? (
          <p>
            🐢 <strong>Unoptimized:</strong> all 10,000 review rows are mounted into the DOM at
            once. Notice the freeze when this tab opened, and how heavy scrolling feels.
          </p>
        ) : (
          <p>
            ⚡ <strong>Optimized:</strong> virtual scrolling mounts only the ~16 rows you can see.
            The scrollbar lies (nicely) — a spacer div fakes the full height.
          </p>
        )}
      </div>

      {mode === 'slow' ? <SlowReviewList /> : <VirtualReviewList />}

      <div ref={sentinelRef} className="chart-slot">
        {chartVisible ? (
          <Suspense fallback={<div className="card muted">Loading chart chunk…</div>}>
            <HeavyChart />
          </Suspense>
        ) : (
          <div className="card muted">
            ⬇ Scroll down: a chart component will lazy-load (code + render) when this area becomes
            visible.
          </div>
        )}
      </div>
    </section>
  );
}
