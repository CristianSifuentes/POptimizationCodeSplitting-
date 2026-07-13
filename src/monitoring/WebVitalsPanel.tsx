import { useEffect, useState } from 'react';
import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals';

interface VitalRow {
  name: string;
  value: number;
  rating: Metric['rating'];
  unit: 'ms' | '';
  description: string;
}

const DESCRIPTIONS: Record<string, string> = {
  LCP: 'Largest Contentful Paint — when the main content became visible. Good < 2500ms.',
  CLS: 'Cumulative Layout Shift — how much the page jumped around. Good < 0.1.',
  INP: 'Interaction to Next Paint — input responsiveness (replaced FID in 2024). Good < 200ms.',
  FCP: 'First Contentful Paint — first pixel of content. Good < 1800ms.',
  TTFB: 'Time To First Byte — server/network latency. Good < 800ms.',
};

/**
 * Collects real Core Web Vitals from THIS page using Google's web-vitals
 * library. Note: some metrics (CLS, INP, LCP) only report after interaction
 * or when the tab is backgrounded — that's how the spec works, not a bug.
 */
export function WebVitalsPanel() {
  const [vitals, setVitals] = useState<Record<string, VitalRow>>({});

  useEffect(() => {
    const report = (metric: Metric) => {
      setVitals((prev) => ({
        ...prev,
        [metric.name]: {
          name: metric.name,
          value: metric.value,
          rating: metric.rating,
          unit: metric.name === 'CLS' ? '' : 'ms',
          description: DESCRIPTIONS[metric.name] ?? '',
        },
      }));
    };
    onLCP(report);
    onCLS(report);
    onINP(report);
    onFCP(report);
    onTTFB(report);
  }, []);

  const rows = Object.values(vitals);

  return (
    <div className="card">
      <h3>🌐 Core Web Vitals (measured live on this page)</h3>
      {rows.length === 0 ? (
        <p className="muted">Waiting for metrics… interact with the page to generate INP.</p>
      ) : (
        <table className="vitals-table">
          <thead>
            <tr>
              <th>Metric</th>
              <th>Value</th>
              <th>Rating</th>
              <th>What it means</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((v) => (
              <tr key={v.name}>
                <td>
                  <strong>{v.name}</strong>
                </td>
                <td>
                  {v.unit === 'ms' ? v.value.toFixed(0) : v.value.toFixed(3)}
                  {v.unit}
                </td>
                <td>
                  <span className={`rating rating--${v.rating}`}>{v.rating}</span>
                </td>
                <td className="muted">{v.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
