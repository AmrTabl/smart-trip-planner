import { useId } from 'react';
import { useDialog } from '../utils/helpers';
import { useTrip } from '../context/TripProvider';

// Compares my version with the server version; differing rows are highlighted
export default function ConflictModal() {
  const { conflict, resolveConflict, days } = useTrip();
  const id = useId();
  const ref = useDialog(() => resolveConflict('server'));
  const { mutation, server } = conflict;
  const local = mutation.entity;
  const dayName = (d) => days.find((x) => x.id === d)?.title ?? '—';

  // Rows to compare (day columns only have a title)
  const fields =
    mutation.kind === 'day'
      ? [['Title', local.title, server.title]]
      : [
          ['Title', local.title, server.title],
          ['Cost (L.E.)', local.cost, server.cost],
          ['Duration (min)', local.duration, server.duration],
          ['Day', dayName(local.dayId), dayName(server.dayId)],
        ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        className="w-full max-w-lg rounded bg-white p-5 dark:bg-slate-800"
      >
        <h2 id={id} className="mb-1 text-lg font-bold">
          Sync conflict (HTTP 409)
        </h2>
        <p className="mb-3 text-sm">
          The server has a different version. Differences are highlighted.
        </p>
        <table className="mb-4 w-full text-left text-sm">
          <thead>
            <tr>
              <th scope="col">Field</th>
              <th scope="col">My version</th>
              <th scope="col">Server version</th>
            </tr>
          </thead>
          <tbody>
            {fields.map(([name, a, b]) => {
              const differs = String(a) !== String(b);
              return (
                <tr
                  key={name}
                  className={differs ? 'bg-yellow-200 font-semibold text-slate-900' : ''}
                >
                  <th scope="row">{name}</th>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={() => resolveConflict('server')}>
            Use Server Version
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => resolveConflict('mine')}
          >
            Keep My Version
          </button>
        </div>
      </div>
    </div>
  );
}
