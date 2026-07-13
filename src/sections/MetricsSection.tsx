import { WebVitalsPanel } from '../monitoring/WebVitalsPanel';

/** Rough Time-to-Interactive proxy from the Navigation Timing API. */
function readNavTiming(): { domInteractive: number; loadComplete: number } | null {
  const [nav] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (!nav) return null;
  return {
    domInteractive: nav.domInteractive,
    loadComplete: nav.loadEventEnd || nav.domComplete,
  };
}

export default function MetricsSection() {
  const timing = readNavTiming();

  return (
    <section>
      <WebVitalsPanel />

      {timing && (
        <div className="card">
          <h3>⏱ Navigation timing (this session)</h3>
          <p>
            DOM interactive: <strong>{timing.domInteractive.toFixed(0)} ms</strong> · load complete:{' '}
            <strong>{timing.loadComplete.toFixed(0)} ms</strong>
          </p>
        </div>
      )}

      <div className="card">
        <h3>📦 Code splitting — see it yourself</h3>
        <ol className="steps">
          <li>
            Run <code>npm run build</code> and read the chunk list Vite prints: each lazy section
            (Products, Reviews, Search, Playground) and the HeavyChart are separate files.
          </li>
          <li>
            Run <code>npm run preview</code>, open DevTools → Network → JS, and reload: only the
            main bundle loads.
          </li>
          <li>
            Click each tab: watch its chunk download <em>on first visit only</em>.
          </li>
          <li>
            In Reviews, scroll to the bottom: the chart chunk downloads at that moment — code
            splitting (React.lazy) combined with lazy mounting (IntersectionObserver).
          </li>
        </ol>
        <p className="muted">
          Without splitting, ALL of this code would be in the initial bundle and every user would
          pay for tabs they never open.
        </p>
      </div>

      <div className="card">
        <h3>🔥 React DevTools Profiler — how to read flamecharts</h3>
        <ol className="steps">
          <li>Install the React Developer Tools browser extension.</li>
          <li>Open the Profiler tab and press record ⏺.</li>
          <li>In 🐢 mode, drag the price slider on the Products tab. Stop recording.</li>
          <li>
            The flamechart shows one bar per component per commit: wide yellow bars = slow renders.
            You'll see SlowProductGrid and 400 ProductCards rendering on every tick.
          </li>
          <li>
            Repeat in ⚡ mode: cards render gray (“did not render”). Enable “Record why each
            component rendered” to see the reason — props changed, hooks changed, or parent
            rendered.
          </li>
        </ol>
      </div>
    </section>
  );
}
