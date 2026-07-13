import { useEffect, useState, type RefObject } from 'react';

/**
 * Returns true once the element has entered the viewport.
 * Built on IntersectionObserver — the browser tells us when the element is
 * visible instead of us polling scroll positions on every frame.
 *
 * "Once" semantics on purpose: for lazy-loading you want to load a thing a
 * single time and keep it; unloading offscreen content again would re-trigger
 * network requests and layout shifts as the user scrolls back.
 */
export function useIntersection<T extends Element>(
  ref: RefObject<T>,
  rootMargin = '200px', // start loading slightly BEFORE the element is visible
): boolean {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || isVisible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect(); // one-shot: stop observing after first hit
        }
      },
      { rootMargin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, rootMargin, isVisible]);

  return isVisible;
}
