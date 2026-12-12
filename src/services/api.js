// Sends one mutation to the (MSW-mocked) backend. Throws on network failure.
// force=true adds X-Force so the mock server accepts the write (used by 'Keep My Version')
export async function pushMutation(mutation, force = false) {
  const res = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(force ? { 'X-Force': '1' } : {}) },
    body: JSON.stringify(mutation),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}
