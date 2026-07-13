import { useSyncExternalStore } from 'react';
import { renderStore } from './renderStore';

// Chrome-only, non-standard API — hence the defensive typing.
interface PerformanceMemory {
  usedJSHeapSize: number;
  jsHeapSizeLimit: number;
}

function readHeapMB(): string {
  const memory = (performance as Performance & { memory?: PerformanceMemory }).memory;
  return memory ? `${(memory.usedJSHeapSize / 1024 / 1024).toFixed(1)} MB` : 'n/a (Chrome only)';
}

/**
 * Live metrics panel. Subscribes to the external renderStore via
 * useSyncExternalStore — the React 18 primitive for reading stores that
 * live outside React without tearing.
 */
export function MetricsSidebar() {
  useSyncExternalStore(renderStore.subscribe, renderStore.getVersion);

  const counts = [...renderStore.getRenderCounts().entries()].sort((a, b) => b[1] - a[1]);
  const timings = [...renderStore.getTimings().entries()];
  const totalRenders = counts.reduce((sum, [, n]) => sum + n, 0);

  return (
    <aside className="metrics-sidebar">
      <div className="metrics-sidebar__header">
        <h3>📊 Live Metrics</h3>
        <button className="btn btn--small" onClick={() => renderStore.reset()}>
          Reset
        </button>
      </div>

      <div className="metrics-stat">
        <span>Total renders committed</span>
        <strong>{totalRenders}</strong>
      </div>
      <div className="metrics-stat">
        <span>JS heap used</span>
        <strong>{readHeapMB()}</strong>
      </div>

      {timings.length > 0 && (
        <>
          <h4>⏱ Computation timings</h4>
          <ul className="metrics-list">
            {timings.map(([name, ms]) => (
              <li key={name}>
                <span className="metrics-list__name">{name}</span>
                <span className={ms > 50 ? 'timing timing--slow' : 'timing timing--fast'}>
                  {ms.toFixed(1)} ms
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h4>↻ Renders by component</h4>
      {counts.length === 0 ? (
        <p className="muted">Interact with the app to see render counts.</p>
      ) : (
        <ul className="metrics-list">
          {counts.map(([name, n]) => (
            <li key={name}>
              <span className="metrics-list__name">{name}</span>
              <span className={n > 100 ? 'timing timing--slow' : ''}>{n}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="muted metrics-tip">
        Tip: open React DevTools → Profiler and record while you interact. The
        flamechart shows exactly which components re-rendered and why.
      </p>
    </aside>
  );
}
