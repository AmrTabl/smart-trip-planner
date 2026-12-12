// Returns { field: message }; an empty object means the form is valid
export function validateActivity(f) {
  const errors = {};
  if (!f.title.trim()) errors.title = 'Title is required.';
  if (!Number.isInteger(Number(f.duration)) || Number(f.duration) <= 0)
    errors.duration = 'Duration must be a whole number of minutes above 0.';
  if (Number.isNaN(Number(f.cost)) || Number(f.cost) < 0)
    errors.cost = 'Cost must be 0 or more.';
  return errors;
}
