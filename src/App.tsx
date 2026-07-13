// APP SHELL — route-level code splitting.
//
// Every section below is imported with React.lazy(() => import(...)), so
// Vite emits each one as a separate chunk. The browser downloads a section's
// code the FIRST time you open its tab — never before. <Suspense> shows a
// fallback during that (one-time) download.
//
// This is the single highest-leverage optimization in most real apps:
// memoization saves milliseconds, code splitting saves whole megabytes.

import { Suspense, lazy, useState } from 'react';
import { PerfModeProvider, type PerfMode } from './PerfModeContext';
import { MetricsSidebar } from './monitoring/MetricsSidebar';

const ProductsSection = lazy(() => import('./sections/ProductsSection'));
const ReviewsSection = lazy(() => import('./sections/ReviewsSection'));
const SearchSection = lazy(() => import('./sections/SearchSection'));
const PlaygroundSection = lazy(() => import('./sections/PlaygroundSection'));
const MetricsSection = lazy(() => import('./sections/MetricsSection'));

type Tab = 'products' | 'reviews' | 'search' | 'playground' | 'metrics';

const TABS: { id: Tab; label: string }[] = [
  { id: 'products', label: '🛒 Products' },
  { id: 'reviews', label: '💬 Reviews (10k)' },
  { id: 'search', label: '🔍 Search' },
  { id: 'playground', label: '🎛 Memo Playground' },
  { id: 'metrics', label: '📊 Metrics' },
];

export default function App() {
  const [tab, setTab] = useState<Tab>('products');
  const [mode, setMode] = useState<PerfMode>('slow');

  return (
    <PerfModeProvider value={mode}>
      <div className="app">
        <header className="app-header">
          <h1>⚡ React Performance Lab</h1>
          <button
            className={`mode-toggle mode-toggle--${mode}`}
            onClick={() => setMode((m) => (m === 'slow' ? 'fast' : 'slow'))}
            title="Toggle between the unoptimized and optimized implementations"
          >
            {mode === 'slow' ? '🐢 Unoptimized — click to optimize' : '⚡ Optimized — click to de-optimize'}
          </button>
        </header>

        <nav className="tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={tab === t.id ? 'tab tab--active' : 'tab'}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <div className="app-body">
          <main className="app-main">
            <Suspense fallback={<div className="card muted">Loading section chunk… (visible in the Network tab)</div>}>
              {tab === 'products' && <ProductsSection />}
              {tab === 'reviews' && <ReviewsSection />}
              {tab === 'search' && <SearchSection />}
              {tab === 'playground' && <PlaygroundSection />}
              {tab === 'metrics' && <MetricsSection />}
            </Suspense>
          </main>
          <MetricsSidebar />
        </div>
      </div>
    </PerfModeProvider>
  );
}
