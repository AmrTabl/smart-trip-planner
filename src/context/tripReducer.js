// present = current trip data; past/future = undo/redo stacks; hydrated = loaded from storage
export const initialState = {
  present: { trip: { name: 'My Trip', budget: 0 }, days: [], activities: [] },
  past: [],
  future: [],
  hydrated: false,
};

// Replace the item with the same id, or append it if it does not exist
const upsert = (list, item) =>
  list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];

// Pure change logic for tracked actions (each one creates an undo history entry)
function applyChange(p, a) {
  switch (a.type) {
    case 'ADD_DAY':
      return { ...p, days: [...p.days, a.day] };
    case 'UPDATE_DAY':
      return { ...p, days: p.days.map((d) => (d.id === a.day.id ? a.day : d)) };
    case 'ADD_ACTIVITY':
      return { ...p, activities: [...p.activities, a.activity] };
    case 'UPDATE_ACTIVITY':
      return {
        ...p,
        activities: p.activities.map((x) => (x.id === a.activity.id ? a.activity : x)),
      };
    case 'DELETE_ACTIVITY':
      return { ...p, activities: p.activities.filter((x) => x.id !== a.id) };
    // Remove the card, then re-insert it before `beforeId` (or at the end) in the target day
    case 'MOVE_ACTIVITY': {
      const item = p.activities.find((x) => x.id === a.id);
      if (!item) return p;
      const moved = {
        ...item,
        dayId: a.dayId,
        version: item.version + 1,
        lastModifiedAt: a.now,
      };
      const rest = p.activities.filter((x) => x.id !== a.id);
      const idx = a.beforeId ? rest.findIndex((x) => x.id === a.beforeId) : -1;
      const list =
        idx < 0 ? [...rest, moved] : [...rest.slice(0, idx), moved, ...rest.slice(idx)];
      return { ...p, activities: list };
    }
    default:
      return p;
  }
}

// Wrapper reducer: untracked actions are handled here, tracked ones also record history
export function tripReducer(state, action) {
  switch (action.type) {
    // Load saved data; starts with empty history
    case 'HYDRATE':
      return { ...initialState, present: action.data, hydrated: true };
    // Restore a full snapshot when the server rejects an optimistic change
    case 'ROLLBACK':
      return action.snapshot;
    // Budget edits are deliberately not part of undo history
    case 'SET_BUDGET':
      return {
        ...state,
        present: {
          ...state.present,
          trip: { ...state.present.trip, budget: action.budget },
        },
      };
    // Replace days/activities with generated data and reset history
    case 'SEED':
      return {
        ...state,
        past: [],
        future: [],
        present: { ...state.present, days: action.days, activities: action.activities },
      };
    // Insert or replace an entity from conflict resolution (no history entry)
    case 'APPLY_SERVER': {
      const p = state.present;
      const present =
        action.kind === 'day'
          ? { ...p, days: upsert(p.days, action.entity) }
          : { ...p, activities: upsert(p.activities, action.entity) };
      return { ...state, present };
    }
    // Current state goes to `future`; the last `past` entry becomes current
    case 'UNDO': {
      if (!state.past.length) return state;
      return {
        ...state,
        present: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future],
      };
    }
    // Opposite of UNDO
    case 'REDO': {
      if (!state.future.length) return state;
      return {
        ...state,
        present: state.future[0],
        past: [...state.past, state.present],
        future: state.future.slice(1),
      };
    }
    // Any tracked change: save the old state to history (max 50 entries) and clear redo
    default: {
      const next = applyChange(state.present, action);
      if (next === state.present) return state;
      return {
        ...state,
        present: next,
        past: [...state.past.slice(-49), state.present],
        future: [],
      };
    }
  }
}
