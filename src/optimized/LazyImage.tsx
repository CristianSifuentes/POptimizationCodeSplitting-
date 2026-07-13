import { useRef } from 'react';
import { useIntersection } from './useIntersection';

// 1x1 transparent gif — the cheapest possible placeholder.
const PLACEHOLDER =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

interface LazyImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/**
 * ✅ Image that only loads when (nearly) in the viewport.
 * Width/height are always set so the layout doesn't shift when the real
 * image arrives — unset dimensions on lazy images are a classic CLS cause.
 *
 * (Modern browsers also support `loading="lazy"` natively; we implement it
 * manually here so you can see the IntersectionObserver mechanism, which
 * you also need for lazy-mounting COMPONENTS, not just images.)
 */
export function LazyImage({ src, alt, width, height }: LazyImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const visible = useIntersection(ref);

  return (
    <img
      ref={ref}
      src={visible ? src : PLACEHOLDER}
      alt={alt}
      width={width}
      height={height}
      className={visible ? 'lazy-img lazy-img--loaded' : 'lazy-img'}
    />
  );
}
