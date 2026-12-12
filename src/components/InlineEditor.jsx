import { useState } from 'react';

// Click-to-edit text: Enter or blur saves, Esc cancels
export default function InlineEditor({ value, onSave, label }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  // Save only when the new text is non-empty and changed
  const commit = () => {
    setEditing(false);
    if (draft.trim() && draft !== value) onSave(draft.trim());
  };

  if (!editing) {
    return (
      <button
        type="button"
        aria-label={`${label}: ${value}. Press Enter to rename`}
        className="rounded px-1 text-left font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-blue-700"
        onClick={() => {
          setDraft(value);
          setEditing(true);
        }}
      >
        {value}
      </button>
    );
  }
  return (
    <input
      className="input"
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') setEditing(false);
      }}
      // eslint-disable-next-line jsx-a11y/no-autofocus
      autoFocus
    />
  );
}
