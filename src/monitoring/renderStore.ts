// A tiny external store that aggregates live performance signals from the app:
//   - how many times each component (by name) has committed a render
//   - how long named expensive computations took
// Components report in; the MetricsSidebar subscribes with useSyncExternalStore.
//
// Why an EXTERNAL store instead of React state? Because the metrics panel must
// observe renders WITHOUT causing more renders in the components it observes —
// putting the counters in React state would create feedback loops (observing
// a render triggers a state update, which triggers a render...).

type Listener = () => void;

const renderCounts = new Map<string, number>();
const timings = new Map<string, number>();
const listeners = new Set<Listener>();
let version = 0;
let scheduled = false;

// Notifications are batched on a 150ms timer: 400 product cards reporting a
// commit each would otherwise hammer the sidebar with hundreds of updates.
function scheduleNotify(): void {
  if (scheduled) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    version++;
    listeners.forEach((l) => l());
  }, 150);
}

export const renderStore = {
  /** Called (from useEffect) each time a tracked component commits. */
  bump(name: string): void {
    renderCounts.set(name, (renderCounts.get(name) ?? 0) + 1);
    scheduleNotify();
  },

  /** Record how long a named computation took, in ms. */
  reportTiming(name: string, ms: number): void {
    timings.set(name, ms);
    scheduleNotify();
  },

  reset(): void {
    renderCounts.clear();
    timings.clear();
    version++;
    listeners.forEach((l) => l());
  },

  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Snapshot for useSyncExternalStore — a version number is cheap and stable. */
  getVersion(): number {
    return version;
  },

  getRenderCounts(): ReadonlyMap<string, number> {
    return renderCounts;
  },

  getTimings(): ReadonlyMap<string, number> {
    return timings;
  },
};
