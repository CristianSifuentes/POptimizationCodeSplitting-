// ✅ VIRTUAL SCROLLING — 10,000 items, ~16 DOM rows.
//
// The trick: the scrollbar is "real" (an inner spacer div has the full
// 10,000-row height), but we only mount the rows that intersect the
// viewport, absolutely positioned at their virtual offset. Scrolling just
// swaps which slice is mounted.
//
// This is a minimal fixed-row-height windower so the mechanism is fully
// visible. Production apps use @tanstack/react-virtual or react-window,
// which add variable heights, horizontal mode, etc. — same core idea.

import { useState } from 'react';
import { REVIEWS } from '../data/reviews';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';

const ROW_HEIGHT = 72; // px — fixed height makes offset math trivial
const VIEWPORT_HEIGHT = 480; // px
const OVERSCAN = 3; // extra rows above/below to avoid blank flashes

export function VirtualReviewList() {
  const renders = useRenderCount('Fast VirtualReviewList');
  const [scrollTop, setScrollTop] = useState(0);

  const startIndex = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(VIEWPORT_HEIGHT / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(REVIEWS.length, startIndex + visibleCount);
  const slice = REVIEWS.slice(startIndex, endIndex);

  return (
    <div>
      <div className="grid-header">
        <span>
          DOM rows: <strong className="timing timing--fast">{slice.length}</strong> of{' '}
          {REVIEWS.length.toLocaleString()} items (window {startIndex}–{endIndex})
        </span>
        <RenderBadge count={renders} />
      </div>
      <div
        className="review-viewport"
        style={{ height: VIEWPORT_HEIGHT, overflowY: 'auto', position: 'relative' }}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      >
        {/* Spacer gives the scrollbar the full virtual height */}
        <div style={{ height: REVIEWS.length * ROW_HEIGHT, position: 'relative' }}>
          {slice.map((r, i) => (
            <div
              key={r.id}
              className="review-row"
              style={{
                position: 'absolute',
                top: (startIndex + i) * ROW_HEIGHT,
                height: ROW_HEIGHT,
                left: 0,
                right: 0,
              }}
            >
              <strong>{r.author}</strong> <span>{'⭐'.repeat(r.stars)}</span>
              <p className="muted">{r.text}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
