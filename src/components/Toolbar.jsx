import { useState } from 'react';
import { useTrip } from '../context/TripProvider';
import { TAGS } from '../utils/helpers';

// Search, tag filters, undo/redo, seed button and error simulation
export default function Toolbar({ q, setQ, tags, toggleTag, onAdd, resultCount }) {
  const { undo, redo, canUndo, canRedo, seed } = useTrip();
  const [sim, setSim] = useState(() => localStorage.getItem('sim:error') || 'none');

  // Writes the error mode that the MSW handler reads on each request
  const changeSim = (e) => {
    localStorage.setItem('sim:error', e.target.value);
    setSim(e.target.value);
  };

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-slate-300 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800">
      <input
        type="search"
        aria-label="Search activities"
        placeholder="Search…"
        className="input w-48"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div role="group" aria-label="Filter by category" className="flex gap-1">
        {TAGS.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tags.includes(t)}
            onClick={() => toggleTag(t)}
            className={tags.includes(t) ? 'btn-primary' : 'btn'}
          >
            {t}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-sm">
        {resultCount} activities shown
      </p>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <button type="button" className="btn-primary" onClick={onAdd}>
          Add activity (Ctrl+N)
        </button>
        <button type="button" className="btn" onClick={undo} disabled={!canUndo}>
          Undo
        </button>
        <button type="button" className="btn" onClick={redo} disabled={!canRedo}>
          Redo
        </button>
        <button type="button" className="btn" onClick={seed}>
          Seed 500+ (dev)
        </button>
        <label className="text-sm">
          Simulate{' '}
          <select className="input inline-block w-28" value={sim} onChange={changeSim}>
            <option value="none">no error</option>
            <option value="500">HTTP 500</option>
            <option value="409">HTTP 409</option>
          </select>
        </label>
      </div>
    </div>
  );
}
