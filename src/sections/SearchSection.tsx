import { SlowSearchBar } from '../unoptimized/SearchBar';
import { FastSearchBar } from '../optimized/SearchBar';

/**
 * Debounce comparison — both variants side by side so you can type the same
 * phrase in each and compare the request counters directly.
 */
export default function SearchSection() {
  return (
    <section>
      <div className="section-intro card">
        <p>
          Type the same phrase (e.g. <em>“gaming mouse”</em>) into both boxes and compare the{' '}
          <strong>API requests fired</strong> counters. Debouncing waits until you pause typing
          (300ms) before firing; the optimized version also drops stale responses to avoid race
          conditions.
        </p>
      </div>
      <div className="two-col">
        <SlowSearchBar />
        <FastSearchBar />
      </div>
    </section>
  );
}
