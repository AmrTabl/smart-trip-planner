export const initialState = {
  present: { trip: { name: 'My Trip', budget: 0 }, days: [], activities: [] },
  past: [],
  future: [],
  hydrated: false,
};

const upsert = (list, item) =>
  list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];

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

export function tripReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...initialState, present: action.data, hydrated: true };
    case 'ROLLBACK':
      return action.snapshot;
    case 'SET_BUDGET':
      return {
        ...state,
        present: {
          ...state.present,
          trip: { ...state.present.trip, budget: action.budget },
        },
      };
    case 'SEED':
      return {
        ...state,
        past: [],
        future: [],
        present: { ...state.present, days: action.days, activities: action.activities },
      };
    case 'APPLY_SERVER': {
      const p = state.present;
      const present =
        action.kind === 'day'
          ? { ...p, days: upsert(p.days, action.entity) }
          : { ...p, activities: upsert(p.activities, action.entity) };
      return { ...state, present };
    }
    case 'UNDO': {
      if (!state.past.length) return state;
      return {
        ...state,
        present: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future],
      };
    }
    case 'REDO': {
      if (!state.future.length) return state;
      return {
        ...state,
        present: state.future[0],
        past: [...state.past, state.present],
        future: state.future.slice(1),
      };
    }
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
