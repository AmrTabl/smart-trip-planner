import {
  Suspense,
  lazy,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { TripProvider, useTrip } from './context/TripProvider';
import ErrorBoundary from './components/ErrorBoundary';
import Header from './components/Header';
import Toolbar from './components/Toolbar';
import ItineraryBoard from './components/ItineraryBoard';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';
import { loadPrefs, savePrefs } from './services/storage';
import { filterActivities } from './utils/helpers';

// Lazy-loaded modals are built as separate chunks (code splitting)
const ActivityDetailModal = lazy(() => import('./components/ActivityDetailModal'));
const ConflictModal = lazy(() => import('./components/ConflictModal'));

// Read the search text and tag filters from the URL
const readUrl = () => {
  const p = new URLSearchParams(window.location.search);
  return { q: p.get('q') || '', tags: p.getAll('tag') };
};

// Main screen: owns transient UI state (filters, theme, currency, dialogs)
function Workspace() {
  const {
    hydrated,
    days,
    activities,
    undo,
    redo,
    deleteActivity,
    updateDay,
    toast,
    dismissToast,
    conflict,
    announcement,
  } = useTrip();
  const [q, setQ] = useState(() => readUrl().q);
  const [tags, setTags] = useState(() => readUrl().tags);
  const [theme, setTheme] = useState(() => loadPrefs().theme);
  const [currency, setCurrency] = useState(() => loadPrefs().currency);
  const [modal, setModal] = useState(null); // { activity?, dayId? }
  const [confirm, setConfirm] = useState(null); // { message, label, run }
  // Deferred search text, used only for the result count
  const deferredQ = useDeferredValue(q);

  // State -> URL
  useEffect(() => {
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    tags.forEach((t) => p.append('tag', t));
    const s = p.toString();
    const url = window.location.pathname + (s ? `?${s}` : '');
    if (url !== window.location.pathname + window.location.search)
      window.history.replaceState(null, '', url);
  }, [q, tags]);

  // URL -> State (back/forward)
  useEffect(() => {
    const onPop = () => {
      const u = readUrl();
      setQ(u.q);
      setTags(u.tags);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Theme + preferences
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    savePrefs({ theme, currency });
    return () => document.documentElement.classList.remove('dark');
  }, [theme, currency]);

  // Default day for quick-add (Ctrl+N)
  const firstDayId = useMemo(() => days.find((d) => !d.archived)?.id, [days]);
  const openAdd = useCallback(
    (dayId) => setModal({ dayId: dayId ?? firstDayId }),
    [firstDayId],
  );

  // Global shortcuts (ignored while typing in form fields)
  useEffect(() => {
    const onKey = (e) => {
      const el = e.target;
      if (el.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        undo();
      } else if (key === 'y') {
        e.preventDefault();
        redo();
      } else if (key === 'n') {
        e.preventDefault();
        openAdd();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, openAdd]);

  // Add or remove a tag from the active filters
  const toggleTag = useCallback(
    (t) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t])),
    [],
  );

  // Stable callbacks passed down to columns and cards
  const handlers = useMemo(
    () => ({
      onEdit: (activity) => setModal({ activity }),
      onAdd: openAdd,
      onDelete: (a) =>
        setConfirm({
          message: `Delete "${a.title}"?`,
          label: 'Delete',
          run: () => deleteActivity(a.id),
        }),
      onArchive: (d) =>
        setConfirm({
          message: `Archive "${d.title}"? Its activities will be hidden.`,
          label: 'Archive',
          run: () => updateDay(d.id, { archived: true }),
        }),
    }),
    [openAdd, deleteActivity, updateDay],
  );

  // Number of cards matching the filters (announced to screen readers)
  const resultCount = useMemo(() => {
    const active = new Set(days.filter((d) => !d.archived).map((d) => d.id));
    return filterActivities(activities, deferredQ, tags).filter((a) =>
      active.has(a.dayId),
    ).length;
  }, [activities, days, deferredQ, tags]);

  return (
    <div className="min-h-screen">
      <Header
        currency={currency}
        setCurrency={setCurrency}
        theme={theme}
        toggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />
      <Toolbar
        q={q}
        setQ={setQ}
        tags={tags}
        toggleTag={toggleTag}
        onAdd={() => openAdd()}
        resultCount={resultCount}
      />
      <main aria-busy={!hydrated}>
        {hydrated ? (
          <ItineraryBoard q={q} tags={tags} currency={currency} handlers={handlers} />
        ) : (
          <div role="status" aria-label="Loading trip" className="flex gap-4 p-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 w-72 animate-pulse rounded bg-slate-300 dark:bg-slate-700"
              />
            ))}
          </div>
        )}
      </main>
      <Suspense
        fallback={
          <p role="status" className="fixed bottom-4 left-4">
            Loading dialog…
          </p>
        }
      >
        {modal && (
          <ActivityDetailModal
            activity={modal.activity}
            defaultDayId={modal.dayId}
            onClose={() => setModal(null)}
          />
        )}
        {conflict && <ConflictModal />}
      </Suspense>
      {confirm && (
        <ConfirmDialog
          message={confirm.message}
          confirmLabel={confirm.label}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            confirm.run();
            setConfirm(null);
          }}
        />
      )}
      <Toast toast={toast} onClose={dismissToast} />
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

// Root: error boundary + global state provider
export default function App() {
  return (
    <ErrorBoundary>
      <TripProvider>
        <Workspace />
      </TripProvider>
    </ErrorBoundary>
  );
}
