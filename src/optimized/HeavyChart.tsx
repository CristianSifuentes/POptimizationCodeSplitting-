// A deliberately "heavy" widget (pretend it's a charting library — those are
// routinely 100-300 KB). It lives in its OWN chunk thanks to React.lazy in
// ReviewsSection, and it isn't even mounted until you scroll it into view.
// Open the Network tab: this chunk downloads on scroll, not on page load.

import { useMemo } from 'react';
import { REVIEWS } from '../data/reviews';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';

export default function HeavyChart() {
  const renders = useRenderCount('HeavyChart (lazy)');

  // Aggregate 10,000 reviews into a star histogram — once.
  const histogram = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const r of REVIEWS) counts[r.stars - 1] = (counts[r.stars - 1] ?? 0) + 1;
    return counts;
  }, []);

  const max = Math.max(...histogram);

  return (
    <div className="card">
      <h3>
        📈 Ratings histogram (lazy-mounted on scroll) <RenderBadge count={renders} />
      </h3>
      <svg width="100%" height="180" viewBox="0 0 500 180" role="img" aria-label="Star histogram">
        {histogram.map((count, i) => {
          const barHeight = (count / max) * 130;
          return (
            <g key={i}>
              <rect
                x={40 + i * 90}
                y={150 - barHeight}
                width={60}
                height={barHeight}
                fill="hsl(215, 70%, 55%)"
                rx={4}
              />
              <text x={70 + i * 90} y={168} textAnchor="middle" fontSize={13} fill="currentColor">
                {i + 1}⭐
              </text>
              <text
                x={70 + i * 90}
                y={143 - barHeight}
                textAnchor="middle"
                fontSize={12}
                fill="currentColor"
              >
                {count.toLocaleString()}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="muted">
        This component (and its code) loaded only when you scrolled here. Check the Network tab —
        a separate JS chunk appeared at that moment.
      </p>
    </div>
  );
}
