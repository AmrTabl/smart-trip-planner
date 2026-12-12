import { useDeferredValue, useMemo } from 'react';
import DayColumn from './DayColumn';
import { useTrip } from '../context/TripProvider';
import { calcTotals, filterActivities } from '../utils/helpers';

// Board of day columns: computes filtered cards and per-day totals
export default function ItineraryBoard({ q, tags, currency, handlers }) {
  const { days, activities, addDay, updateDay, moveActivity } = useTrip();
  // Deferred search text keeps typing responsive on large lists
  const deferredQ = useDeferredValue(q);

  const activeDays = useMemo(() => days.filter((d) => !d.archived), [days]);
  const dayOptions = useMemo(
    () => activeDays.map((d) => ({ id: d.id, title: d.title })),
    [activeDays],
  );

  // Totals use ALL of a day's cards; the displayed list uses the filtered cards
  const columns = useMemo(() => {
    const filtered = filterActivities(activities, deferredQ, tags);
    return activeDays.map((d) => ({
      day: d,
      totals: calcTotals(activities.filter((a) => a.dayId === d.id)),
      items: filtered.filter((a) => a.dayId === d.id),
    }));
  }, [activities, activeDays, deferredQ, tags]);

  const shownCount = columns.reduce((n, c) => n + c.items.length, 0);
  const filtering = Boolean(deferredQ.trim() || tags.length);

  // Stable handler object so columns and cards don't re-render needlessly
  const colHandlers = useMemo(
    () => ({
      ...handlers,
      onMove: moveActivity,
      onRename: (id, title) => updateDay(id, { title }),
    }),
    [handlers, moveActivity, updateDay],
  );

  return (
    <div className="p-4">
      <button
        type="button"
        className="btn-primary mb-3"
        onClick={() => addDay('New day')}
      >
        + Add day
      </button>
      {activeDays.length === 0 && (
        <p className="p-6 text-center">
          No days yet. Add your first day to start planning.
        </p>
      )}
      {filtering && shownCount === 0 && activeDays.length > 0 && (
        <p className="p-6 text-center">No activities match your filters.</p>
      )}
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {columns.map((c) => (
          <DayColumn
            key={c.day.id}
            day={c.day}
            items={c.items}
            totals={c.totals}
            days={dayOptions}
            currency={currency}
            handlers={colHandlers}
          />
        ))}
      </div>
    </div>
  );
}
