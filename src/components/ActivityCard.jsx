import { memo } from 'react';
import { formatDuration, formatMoney } from '../utils/helpers';

// One draggable card. Wrapped in React.memo below so it only re-renders when its own props change
function ActivityCard({ activity, days, currency, onEdit, onDelete, onMove }) {
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- drag targets; keyboard users move cards with the "Move to day" select
    <li
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', activity.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault(); // tells the column the drop was already handled
        onMove(e.dataTransfer.getData('text/plain'), activity.dayId, activity.id);
      }}
      className="mb-2 h-24 cursor-grab list-none overflow-hidden rounded border border-slate-400 bg-white p-2 text-sm dark:border-slate-500 dark:bg-slate-800"
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(activity)}
          aria-label={`View or edit ${activity.title}`}
          className="truncate text-left font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-blue-700"
        >
          {activity.title}
        </button>
        <button
          type="button"
          onClick={() => onDelete(activity)}
          aria-label={`Delete ${activity.title}`}
          className="text-red-700 underline dark:text-red-300"
        >
          Delete
        </button>
      </div>
      <p className="text-slate-700 dark:text-slate-300">
        {formatDuration(activity.duration)} · {formatMoney(activity.cost, currency)}
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="flex flex-wrap gap-1">
          {activity.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </span>
        <select
          aria-label={`Move ${activity.title} to another day`}
          className="max-w-[7rem] rounded border border-slate-500 bg-white text-xs text-slate-900 dark:bg-slate-900 dark:text-slate-100"
          value={activity.dayId}
          onChange={(e) => onMove(activity.id, e.target.value, null)}
        >
          {days.map((d) => (
            <option key={d.id} value={d.id}>
              {d.title}
            </option>
          ))}
        </select>
      </div>
    </li>
  );
}

export default memo(ActivityCard);
