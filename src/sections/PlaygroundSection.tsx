// 🎛 MEMOIZATION PLAYGROUND
//
// One parent with a counter button, one expensive child. Three toggles let
// you turn each optimization on/off INDEPENDENTLY and watch the child's
// render count and compute time react:
//
//   React.memo     → child skips re-render when props are shallow-equal
//   useCallback    → keeps the `onSelect` prop's identity stable
//                    (memo WITHOUT this still fails — new function each time!)
//   useMemo        → caches the expensive items computation inside the child
//
// The most instructive combination: memo ON + useCallback OFF.
// Students expect memo to work; it doesn't, because the inline callback
// creates a new function identity on every parent render.

import { memo, useCallback, useMemo, useState, type ReactNode } from 'react';
import { expensiveDealScore, timeIt } from '../utils/expensive';
import { useRenderCount } from '../monitoring/useRenderCount';
import { RenderBadge } from '../monitoring/RenderBadge';

interface ChildProps {
  label: string;
  useMemoForItems: boolean;
  onSelect: (label: string) => void;
}

function ExpensiveChildInner({ label, useMemoForItems, onSelect }: ChildProps) {
  const renders = useRenderCount('Playground Child');

  // The "expensive" work: score 40 fake items (~1.2M loop iterations).
  const compute = () =>
    timeIt(() =>
      Array.from({ length: 40 }, (_, i) => expensiveDealScore(100 + i, 4, 50)).reduce(
        (a, b) => a + b,
        0,
      ),
    );

  // Both branches are called unconditionally to respect the Rules of Hooks;
  // the toggle just decides which result we display.
  const memoized = useMemo(compute, []); // cached across renders
  const recomputed = useMemoForItems ? null : compute(); // burns CPU every render

  const [total, elapsed] = useMemoForItems ? memoized : (recomputed as [number, number]);

  return (
    <div className="card playground-child">
      <h4>
        {label} <RenderBadge count={renders} />
      </h4>
      <p>
        Items total: <strong>{total.toFixed(1)}</strong>
      </p>
      <p>
        Compute cost this render:{' '}
        <strong className={elapsed > 5 ? 'timing timing--slow' : 'timing timing--fast'}>
          {useMemoForItems ? `${elapsed.toFixed(1)} ms (cached — paid once)` : `${elapsed.toFixed(1)} ms (paid EVERY render)`}
        </strong>
      </p>
      <button className="btn btn--small" onClick={() => onSelect(label)}>
        Select me
      </button>
    </div>
  );
}

const ExpensiveChildMemo = memo(ExpensiveChildInner);

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  );
}

export default function PlaygroundSection() {
  const renders = useRenderCount('Playground Parent');
  const [count, setCount] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  const [useMemoWrapper, setUseMemoWrapper] = useState(false);
  const [useStableCallback, setUseStableCallback] = useState(false);
  const [useMemoForItems, setUseMemoForItems] = useState(false);

  // Two candidate callbacks — the toggle picks which one we pass down.
  const stableOnSelect = useCallback((label: string) => setSelected(label), []);
  const unstableOnSelect = (label: string) => setSelected(label); // new identity every render

  const onSelect = useStableCallback ? stableOnSelect : unstableOnSelect;
  const Child = useMemoWrapper ? ExpensiveChildMemo : ExpensiveChildInner;

  return (
    <section>
      <div className="section-intro card">
        <p>
          Click <strong>“Re-render parent”</strong> repeatedly with different toggle combinations
          and watch the child's render badge. Key lesson: <code>React.memo</code> alone is{' '}
          <em>defeated</em> by an inline callback — you need <code>useCallback</code> too.
        </p>
      </div>

      <div className="card">
        <h3>
          Parent <RenderBadge count={renders} />
        </h3>
        <button className="btn" onClick={() => setCount((c) => c + 1)}>
          Re-render parent (count: {count})
        </button>
        <p className="muted">Selected child: {selected ?? 'none'}</p>

        <div className="toggle-row">
          <Toggle checked={useMemoWrapper} onChange={setUseMemoWrapper}>
            Wrap child in <code>React.memo</code>
          </Toggle>
          <Toggle checked={useStableCallback} onChange={setUseStableCallback}>
            Stabilize <code>onSelect</code> with <code>useCallback</code>
          </Toggle>
          <Toggle checked={useMemoForItems} onChange={setUseMemoForItems}>
            Cache computation with <code>useMemo</code>
          </Toggle>
        </div>

        <table className="vitals-table">
          <thead>
            <tr>
              <th>memo</th>
              <th>useCallback</th>
              <th>Result when parent re-renders</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>❌</td>
              <td>—</td>
              <td>Child always re-renders (default React behavior).</td>
            </tr>
            <tr>
              <td>✅</td>
              <td>❌</td>
              <td>
                Child STILL re-renders — the inline <code>onSelect</code> is a new function each
                time, so memo's shallow compare fails. The most common memoization mistake.
              </td>
            </tr>
            <tr>
              <td>✅</td>
              <td>✅</td>
              <td>Child skips re-rendering. Both pieces are required.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <Child label="Expensive child" useMemoForItems={useMemoForItems} onSelect={onSelect} />
    </section>
  );
}
