import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { initialState, tripReducer } from './tripReducer';
import { pushMutation } from '../services/api';
import { loadQueue, loadTrip, saveQueue, saveTrip } from '../services/storage';
import {
  generateSeed,
  makeInitialData,
  newActivity,
  newDay,
  uid,
} from '../utils/helpers';

// Context shared with the whole app
const TripContext = createContext(null);

// Builds a sync mutation: what is sent to the server or stored in the offline queue
const mut = (kind, op, entity) => ({ id: uid(), kind, op, entity });
// Copy of an entity with a bumped version and a fresh lastModifiedAt
const touch = (entity, patch) => ({
  ...entity,
  ...patch,
  version: entity.version + 1,
  lastModifiedAt: Date.now(),
});

// Owns global state, persistence, optimistic sync and the offline queue
export function TripProvider({ children }) {
  const [state, dispatch] = useReducer(tripReducer, initialState);
  const [toast, setToast] = useState(null);
  const [conflict, setConflict] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const [pending, setPending] = useState(() => loadQueue().length);
  // Ref to the latest state so stable callbacks can read it without being re-created
  const stateRef = useRef(state);
  // Prevents two queue flushes from running at the same time
  const flushing = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Hydrate from local storage (delay lets the loading skeleton show).
  useEffect(() => {
    const t = setTimeout(
      () => dispatch({ type: 'HYDRATE', data: loadTrip() || makeInitialData() }),
      400,
    );
    return () => clearTimeout(t);
  }, []);

  // Persist every change.
  useEffect(() => {
    if (state.hydrated) saveTrip(state.present);
  }, [state.present, state.hydrated]);

  // Small helpers: toast messages and screen-reader announcements
  const notify = useCallback(
    (message, type = 'info') => setToast({ id: uid(), message, type }),
    [],
  );
  const dismissToast = useCallback(() => setToast(null), []);
  const announce = useCallback((m) => setAnnouncement(m), []);

  // Add a mutation to the persisted offline queue
  const enqueue = useCallback((m) => {
    const q = [...loadQueue(), m];
    saveQueue(q);
    setPending(q.length);
  }, []);

  // Optimistic sync: UI is already updated; roll back on 500, open modal on 409, queue when offline.
  const send = useCallback(
    async (mutation, snapshot) => {
      // Offline: keep the optimistic change and queue it for later
      if (!navigator.onLine) {
        enqueue(mutation);
        notify('Offline: change saved locally and queued.', 'info');
        return;
      }
      try {
        const { status, data } = await pushMutation(mutation);
        // 500 -> roll back the optimistic change; 409 -> open the conflict modal
        if (status === 500) {
          dispatch({ type: 'ROLLBACK', snapshot });
          notify('Sync failed (HTTP 500). Your change was reverted.', 'error');
        } else if (status === 409) {
          setConflict({ mutation, server: data.server });
        }
      } catch {
        enqueue(mutation);
        notify('Network error: change queued for later sync.', 'info');
      }
    },
    [enqueue, notify],
  );

  // Flush queued offline mutations (online event + periodic timer).
  const flush = useCallback(async () => {
    if (flushing.current || !navigator.onLine) return;
    flushing.current = true;
    try {
      let q = loadQueue();
      while (q.length) {
        const m = q[0];
        const { status, data } = await pushMutation(m);
        q = loadQueue().filter((x) => x.id !== m.id);
        saveQueue(q);
        setPending(q.length);
        if (status === 500) notify('A queued change failed to sync (HTTP 500).', 'error');
        if (status === 409) {
          setConflict({ mutation: m, server: data.server });
          break;
        }
      }
    } catch {
      // still unreachable: keep the queue for the next attempt
    } finally {
      flushing.current = false;
    }
  }, [notify]);

  useEffect(() => {
    const onOnline = () => flush();
    window.addEventListener('online', onOnline);
    const timer = setInterval(flush, 30000);
    flush();
    return () => {
      window.removeEventListener('online', onOnline);
      clearInterval(timer);
    };
  }, [flush]);

  // Dispatch an action; if it has a mutation, snapshot first so it can be rolled back
  const act = useCallback(
    (action, mutation) => {
      const snapshot = stateRef.current;
      dispatch(action);
      if (mutation) send(mutation, snapshot);
    },
    [send],
  );

  // Stable action helpers for components: build the entity, dispatch, then sync
  const actions = useMemo(() => {
    const find = (list, id) => stateRef.current.present[list].find((x) => x.id === id);
    const dayName = (id) => find('days', id)?.title ?? 'day';
    return {
      addDay: (title) => {
        const day = newDay(title);
        act({ type: 'ADD_DAY', day }, mut('day', 'create', day));
        announce(`Added ${title}`);
      },
      updateDay: (id, patch) => {
        const day = touch(find('days', id), patch);
        act({ type: 'UPDATE_DAY', day }, mut('day', 'update', day));
      },
      addActivity: (data) => {
        const activity = newActivity(data);
        act({ type: 'ADD_ACTIVITY', activity }, mut('activity', 'create', activity));
        announce(`Added ${activity.title} to ${dayName(activity.dayId)}`);
      },
      updateActivity: (id, patch) => {
        const activity = touch(find('activities', id), patch);
        act({ type: 'UPDATE_ACTIVITY', activity }, mut('activity', 'update', activity));
      },
      deleteActivity: (id) => {
        const entity = find('activities', id);
        act({ type: 'DELETE_ACTIVITY', id }, mut('activity', 'delete', entity));
        announce(`Deleted ${entity.title}`);
      },
      moveActivity: (id, dayId, beforeId = null) => {
        if (id === beforeId) return;
        const item = find('activities', id);
        if (!item) return;
        const now = Date.now();
        const entity = { ...item, dayId, version: item.version + 1, lastModifiedAt: now };
        act(
          { type: 'MOVE_ACTIVITY', id, dayId, beforeId, now },
          mut('activity', 'update', entity),
        );
        announce(`Moved ${item.title} to ${dayName(dayId)}`);
      },
      setBudget: (budget) => dispatch({ type: 'SET_BUDGET', budget }),
      undo: () => dispatch({ type: 'UNDO' }),
      redo: () => dispatch({ type: 'REDO' }),
      seed: () => {
        const { days, activities } = generateSeed();
        dispatch({ type: 'SEED', days, activities });
        notify(`Seeded ${activities.length} activities.`, 'success');
      },
    };
  }, [act, announce, notify]);

  // 'server' applies the server copy; 'mine' force-pushes the local copy
  const resolveConflict = useCallback(
    async (choice) => {
      if (!conflict) return;
      const { mutation, server } = conflict;
      setConflict(null);
      if (choice === 'server') {
        dispatch({ type: 'APPLY_SERVER', kind: mutation.kind, entity: server });
        notify('Server version applied.', 'success');
        return;
      }
      const entity = { ...mutation.entity, version: server.version + 1 };
      if (mutation.op !== 'delete')
        dispatch({ type: 'APPLY_SERVER', kind: mutation.kind, entity });
      try {
        await pushMutation({ ...mutation, entity }, true);
        notify('Your version was kept.', 'success');
      } catch {
        enqueue({ ...mutation, entity });
      }
    },
    [conflict, enqueue, notify],
  );

  // Context value: state, derived flags and actions
  const value = useMemo(
    () => ({
      ...state.present,
      hydrated: state.hydrated,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      ...actions,
      toast,
      notify,
      dismissToast,
      conflict,
      resolveConflict,
      announcement,
      pending,
    }),
    [
      state,
      actions,
      toast,
      notify,
      dismissToast,
      conflict,
      resolveConflict,
      announcement,
      pending,
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

// Hook for reading the context (throws if used outside the provider)
export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error('useTrip must be used inside TripProvider');
  return ctx;
}
