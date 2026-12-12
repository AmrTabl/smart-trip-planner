import { useMemo } from 'react';
import { useTrip } from '../context/TripProvider';
import { CURRENCIES, calcTotals, formatMoney } from '../utils/helpers';

// Trip budget vs spend, scheduled count, currency and theme controls
export default function Header({ currency, setCurrency, theme, toggleTheme }) {
  const { trip, days, activities, setBudget, pending } = useTrip();

  // Rollups over active (non-archived) days only
  const stats = useMemo(() => {
    const activeIds = new Set(days.filter((d) => !d.archived).map((d) => d.id));
    const scheduled = activities.filter((a) => activeIds.has(a.dayId));
    return { count: scheduled.length, spend: calcTotals(scheduled).cost };
  }, [days, activities]);

  const over = stats.spend > trip.budget;

  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
      <h1 className="text-xl font-bold">{trip.name}</h1>
      <p>
        Spend: <strong>{formatMoney(stats.spend, currency)}</strong> of{' '}
        {formatMoney(trip.budget, currency)}
      </p>
      <p>Scheduled activities: {stats.count}</p>
      <p
        aria-live="polite"
        className={over ? 'font-semibold text-red-700 dark:text-red-300' : 'sr-only'}
      >
        {over
          ? `Over budget by ${formatMoney(stats.spend - trip.budget, currency)}`
          : 'Within budget'}
      </p>
      {pending > 0 && <p>Pending sync: {pending}</p>}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <label className="text-sm">
          Budget (L.E.){' '}
          <input
            type="number"
            min="0"
            className="input inline-block w-28"
            value={trip.budget}
            onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
          />
        </label>
        <label className="text-sm">
          Currency{' '}
          <select
            className="input inline-block w-24"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {CURRENCIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn"
          onClick={toggleTheme}
          aria-pressed={theme === 'dark'}
        >
          {theme === 'dark' ? 'Light theme' : 'Dark theme'}
        </button>
      </div>
    </header>
  );
}
