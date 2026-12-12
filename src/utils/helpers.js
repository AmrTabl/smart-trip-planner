import { useEffect, useRef } from 'react';

export const TAGS = ['Transit', 'Food', 'Sightseeing', 'Hotel'];
export const CURRENCIES = ['L.E.', 'USD', 'EUR'];
const RATES = { 'L.E.': 1, USD: 0.02, EUR: 0.018 }; // stored costs are always in L.E.
export const OVERPACKED_MINUTES = 720;
export const uid = () => crypto.randomUUID();

export function formatDuration(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h${m ? ` ${m}m` : ''}` : `${m}m`;
}

export function formatMoney(amountLE, currency) {
  const value = amountLE * RATES[currency];
  if (currency === 'L.E.') {
    return `${value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} L.E.`;
  }
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value);
}

export function calcTotals(activities) {
  return activities.reduce(
    (t, a) => ({ duration: t.duration + a.duration, cost: t.cost + a.cost }),
    { duration: 0, cost: 0 },
  );
}

export function filterActivities(activities, q, tags) {
  const needle = q.trim().toLowerCase();
  return activities.filter(
    (a) =>
      (!needle || `${a.title} ${a.notes}`.toLowerCase().includes(needle)) &&
      tags.every((t) => a.tags.includes(t)),
  );
}

export const newDay = (title) => ({
  id: uid(),
  title,
  archived: false,
  version: 1,
  lastModifiedAt: Date.now(),
});

export const newActivity = (data) => ({
  id: uid(),
  title: '',
  notes: '',
  duration: 60,
  cost: 0,
  tags: [],
  ...data,
  version: 1,
  lastModifiedAt: Date.now(),
});

export function makeInitialData() {
  const ideas = newDay('Unscheduled Ideas');
  const day1 = newDay('Day 1: Arrival');
  return {
    trip: { name: 'My Egypt Trip', budget: 20000 },
    days: [ideas, day1],
    activities: [
      newActivity({
        dayId: day1.id,
        title: 'Airport transfer',
        duration: 60,
        cost: 450,
        tags: ['Transit'],
      }),
      newActivity({
        dayId: day1.id,
        title: 'Hotel check-in',
        duration: 30,
        cost: 3000,
        tags: ['Hotel'],
      }),
      newActivity({
        dayId: ideas.id,
        title: 'Egyptian Museum',
        notes: 'Tutankhamun galleries',
        duration: 180,
        cost: 600,
        tags: ['Sightseeing'],
      }),
    ],
  };
}

// Generates 520 realistic activities (400 in the first column to exercise virtualization).
export function generateSeed() {
  const names = [
    'Unscheduled Ideas',
    'Day 1: Cairo',
    'Day 2: Giza',
    'Day 3: Luxor',
    'Day 4: Aswan',
  ];
  const days = names.map(newDay);
  const places = [
    'Khan el-Khalili',
    'Pyramids',
    'Nile cruise',
    'Karnak Temple',
    'Abu Simbel',
    'Koshary Tahrir',
    'Felucca ride',
    'Old Cairo',
    'Citadel',
    'Philae Temple',
  ];
  const kinds = [
    ['Transit', 'Taxi to'],
    ['Food', 'Lunch near'],
    ['Sightseeing', 'Visit'],
    ['Hotel', 'Rest at hotel by'],
  ];
  const activities = Array.from({ length: 520 }, (_, i) => {
    const [tag, verb] = kinds[i % 4];
    return newActivity({
      dayId: days[i < 400 ? 0 : 1 + (i % 4)].id,
      title: `${verb} ${places[i % places.length]} #${i + 1}`,
      notes: `Seeded activity ${i + 1}`,
      duration: 30 + (i % 6) * 15,
      cost: 50 + (i % 10) * 75,
      tags: [tag],
    });
  });
  return { days, activities };
}

// Focus trap + ESC dismissal + focus restore for dialogs.
export function useDialog(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const previous = document.activeElement;
    const node = ref.current;
    const sel = 'button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';
    node.querySelector(sel)?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...node.querySelectorAll(sel)].filter((el) => !el.disabled);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);
  return ref;
}
