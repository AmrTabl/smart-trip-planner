import { useId, useState } from 'react';
import { useDialog, TAGS } from '../utils/helpers';
import { validateActivity } from '../utils/validators';
import { useTrip } from '../context/TripProvider';

// Form dialog to view/edit an existing activity or add a new one
export default function ActivityDetailModal({ activity, defaultDayId, onClose }) {
  const { days, addActivity, updateActivity } = useTrip();
  const ref = useDialog(onClose);
  const id = useId();
  // Local draft of the form (controlled inputs)
  const [form, setForm] = useState({
    title: activity?.title ?? '',
    notes: activity?.notes ?? '',
    duration: activity?.duration ?? 60,
    cost: activity?.cost ?? 0,
    tags: activity?.tags ?? [],
    dayId: activity?.dayId ?? defaultDayId,
  });
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const toggleTag = (t) =>
    setForm({
      ...form,
      tags: form.tags.includes(t) ? form.tags.filter((x) => x !== t) : [...form.tags, t],
    });

  // Validate, then add or update through the context actions
  const submit = (e) => {
    e.preventDefault();
    const found = validateActivity(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    const data = {
      ...form,
      title: form.title.trim(),
      duration: Number(form.duration),
      cost: Number(form.cost),
    };
    if (activity) updateActivity(activity.id, data);
    else addActivity(data);
    onClose();
  };

  const field = (name, label, props) => (
    <div className="mb-3">
      <label htmlFor={`${id}-${name}`} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={`${id}-${name}`}
        className="input"
        value={form[name]}
        onChange={set(name)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-${name}-err` : undefined}
        {...props}
      />
      {errors[name] && (
        <p id={`${id}-${name}-err`} className="text-sm text-red-700 dark:text-red-300">
          {errors[name]}
        </p>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      <form
        ref={ref}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-h`}
        className="max-h-full w-full max-w-md overflow-y-auto rounded bg-white p-5 dark:bg-slate-800"
      >
        <h2 id={`${id}-h`} className="mb-3 text-lg font-bold">
          {activity ? 'Activity details' : 'New activity'}
        </h2>
        {field('title', 'Title')}
        <div className="mb-3">
          <label htmlFor={`${id}-notes`} className="mb-1 block text-sm font-medium">
            Notes / description
          </label>
          <textarea
            id={`${id}-notes`}
            className="input"
            rows={3}
            value={form.notes}
            onChange={set('notes')}
          />
        </div>
        {field('duration', 'Duration (minutes)', { type: 'number', min: 1 })}
        {field('cost', 'Estimated cost (L.E.)', { type: 'number', min: 0, step: '0.01' })}
        <div className="mb-3">
          <label htmlFor={`${id}-day`} className="mb-1 block text-sm font-medium">
            Day
          </label>
          <select
            id={`${id}-day`}
            className="input"
            value={form.dayId}
            onChange={set('dayId')}
          >
            {days
              .filter((d) => !d.archived)
              .map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
          </select>
        </div>
        <fieldset className="mb-4">
          <legend className="mb-1 text-sm font-medium">Category tags</legend>
          {TAGS.map((t) => (
            <label key={t} className="mr-3 inline-flex items-center gap-1 text-sm">
              <input
                type="checkbox"
                checked={form.tags.includes(t)}
                onChange={() => toggleTag(t)}
              />
              {t}
            </label>
          ))}
        </fieldset>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary">
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
