// ❌ UNOPTIMIZED REVIEW LIST — mounts 10,000 DOM rows at once.
//
// The user's screen fits ~8 rows. The other 9,992 rows still cost:
//   - layout & paint time on mount (feel the freeze when this tab opens)
//   - memory for 10,000 DOM nodes
//   - slower scrolling because the browser tracks a huge layout tree
// Compare with the optimized VirtualReviewList: same data, ~14 DOM rows.

import { useEffect, useRef, useState } from 'react';
import { REVIEWS } from '../data/reviews';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';
import { renderStore } from '../monitoring/renderStore';

export function SlowReviewList() {
  const renders = useRenderCount('Slow ReviewList');
  const [mountMs, setMountMs] = useState<number | null>(null);
  const startRef = useRef(performance.now());

  useEffect(() => {
    // Measures render start → after first commit+paint of 10,000 rows.
    const elapsed = performance.now() - startRef.current;
    setMountMs(elapsed);
    renderStore.reportTiming('Slow list: mount 10,000 rows', elapsed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div>
      <div className="grid-header">
        <span>
          DOM rows: <strong className="timing timing--slow">{REVIEWS.length.toLocaleString()}</strong>
          {mountMs !== null && (
            <>
              {' '}
              · mounted in <strong>{mountMs.toFixed(0)} ms</strong>
            </>
          )}
        </span>
        <RenderBadge count={renders} />
      </div>
      <div className="review-viewport">
        {REVIEWS.map((r) => (
          <div key={r.id} className="review-row">
            <strong>{r.author}</strong> <span>{'⭐'.repeat(r.stars)}</span>
            <p className="muted">{r.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
