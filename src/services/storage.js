const KEYS = {
  trip: 'trip-planner:data',
  queue: 'trip-planner:queue',
  prefs: 'trip-planner:prefs',
};

// Safe localStorage read: returns the fallback if the value is missing or corrupted
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

// Safe localStorage write: failures (e.g. quota) must not crash the app
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable: the app keeps working in memory
  }
}

// Public API: trip data, offline mutation queue and UI preferences
export const loadTrip = () => read(KEYS.trip, null);
export const saveTrip = (data) => write(KEYS.trip, data);
export const loadQueue = () => read(KEYS.queue, []);
export const saveQueue = (q) => write(KEYS.queue, q);
export const loadPrefs = () => read(KEYS.prefs, { theme: 'light', currency: 'L.E.' });
export const savePrefs = (p) => write(KEYS.prefs, p);
