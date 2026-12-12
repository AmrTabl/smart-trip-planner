import { useState } from 'react';
import ActivityCard from './ActivityCard';
import InlineEditor from './InlineEditor';
import { OVERPACKED_MINUTES, formatDuration, formatMoney } from '../utils/helpers';

// Virtualization constants: fixed row height (card + margin), viewport height, card-count threshold
const ROW = 104; // card height (96) + margin (8)
const VIEW = 480;
const VIRTUALIZE_AFTER = 30;

// One day: header with rollups, a drop zone, and a (virtualized) list of cards
export default function DayColumn({ day, items, totals, days, currency, handlers }) {
  const { onEdit, onDelete, onMove, onRename, onArchive, onAdd } = handlers;
  const [over, setOver] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);

  // Windowing: only render the cards in the visible range plus a small buffer
  const virtual = items.length > VIRTUALIZE_AFTER;
  const start = virtual ? Math.max(0, Math.floor(scrollTop / ROW) - 3) : 0;
  const end = virtual
    ? Math.min(items.length, Math.ceil((scrollTop + VIEW) / ROW) + 3)
    : items.length;
  // More than 12 hours scheduled in this day
  const overpacked = totals.duration > OVERPACKED_MINUTES;

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- drag targets; keyboard users move cards with the "Move to day" select
    <section
      aria-label={day.title}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOver(false);
      }}
      onDrop={(e) => {
        setOver(false);
        if (e.defaultPrevented) return; // a card already handled this drop
        e.preventDefault();
        onMove(e.dataTransfer.getData('text/plain'), day.id, null);
      }}
      className={`w-72 shrink-0 rounded border-2 p-3 ${
        over
          ? 'border-blue-700 bg-blue-100 dark:bg-blue-950'
          : 'border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-950'
      }`}
    >
      <header className="mb-2">
        <div className="flex items-center justify-between gap-2">
          <InlineEditor
            value={day.title}
            label="Day name"
            onSave={(t) => onRename(day.id, t)}
          />
          <button
            type="button"
            className="text-sm underline"
            aria-label={`Archive ${day.title}`}
            onClick={() => onArchive(day)}
          >
            Archive
          </button>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          {formatDuration(totals.duration)} · {formatMoney(totals.cost, currency)} ·{' '}
          {items.length} shown
        </p>
        {overpacked && (
          <p
            role="alert"
            className="mt-1 inline-block rounded bg-amber-200 px-2 py-0.5 text-sm font-semibold text-amber-950"
          >
            ⚠ Overpacked Day (over 12 hours)
          </p>
        )}
        <button type="button" className="btn mt-2 w-full" onClick={() => onAdd(day.id)}>
          + Add activity
        </button>
      </header>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-700 dark:text-slate-300">
          No activities here. Add one or drop a card.
        </p>
      ) : (
          <div
            role="region"
            aria-label={`Activities for ${day.title}`}
            tabIndex={0}
            className="overflow-y-auto"
            style={{ maxHeight: VIEW }}
            onScroll={virtual ? (e) => setScrollTop(e.currentTarget.scrollTop) : undefined}
          >
            <ul style={{ paddingTop: start * ROW, paddingBottom: (items.length - end) * ROW }}>
              {items.slice(start, end).map((a) => (
                <ActivityCard
                  key={a.id}
                  activity={a}
                  days={days}
                  currency={currency}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onMove={onMove}
                />
              ))}
            </ul>
          </div>
      )}
    </section>
  );
}
