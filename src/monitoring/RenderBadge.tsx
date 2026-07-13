interface RenderBadgeProps {
  count: number;
}

/**
 * Small badge every demo component wears: "how many times did I render?"
 * Color escalates with the count so waste is visible at a glance.
 */
export function RenderBadge({ count }: RenderBadgeProps) {
  const level = count > 20 ? 'hot' : count > 5 ? 'warm' : 'cool';
  return (
    <span className={`render-badge render-badge--${level}`} title="Renders of this instance">
      ↻ {count}
    </span>
  );
}
