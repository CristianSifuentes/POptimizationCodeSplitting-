// Debounce vs. throttle — the two classic rate-limiting patterns.
//
// debounce: "wait until the user STOPS doing the thing, then fire once".
//   Ideal for search-as-you-type: you only care about the final query.
// throttle: "fire at most once every N ms WHILE the thing keeps happening".
//   Ideal for scroll/resize handlers: you want steady updates, not silence.

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  waitMs: number,
): ((...args: Args) => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = (...args: Args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), waitMs);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

export function throttle<Args extends unknown[]>(
  fn: (...args: Args) => void,
  intervalMs: number,
): (...args: Args) => void {
  let last = 0;
  let trailing: ReturnType<typeof setTimeout> | undefined;
  return (...args: Args) => {
    const now = Date.now();
    const remaining = intervalMs - (now - last);
    if (remaining <= 0) {
      last = now;
      fn(...args);
    } else {
      // Trailing call so the final event is never lost.
      clearTimeout(trailing);
      trailing = setTimeout(() => {
        last = Date.now();
        fn(...args);
      }, remaining);
    }
  };
}
