import { http, HttpResponse, delay } from 'msw';

// Toolbar writes these keys so errors/latency can be toggled at runtime.
const mode = () => localStorage.getItem('sim:error') || 'none';
const latency = () => Number(localStorage.getItem('sim:latency') || 600);

// One mock endpoint that simulates latency, HTTP 500 and HTTP 409
export const handlers = [
  http.post('/api/sync', async ({ request }) => {
    // Simulated network latency
    await delay(latency());
    const { entity } = await request.json();
    // Forced writes (conflict resolution) always succeed
    if (request.headers.get('X-Force')) return HttpResponse.json({ ok: true });
    // Simulated server failure: the client rolls back its optimistic change
    if (mode() === '500') return new HttpResponse(null, { status: 500 });
    // Simulated version mismatch: the 'server' holds its own edited copy
    if (mode() === '409') {
      const server = {
        ...entity,
        title: `${entity.title} (server)`,
        version: entity.version + 1,
        lastModifiedAt: Date.now(),
        ...(entity.cost !== undefined && {
          cost: entity.cost + 50,
          duration: entity.duration + 15,
        }),
      };
      return HttpResponse.json({ server }, { status: 409 });
    }
    return HttpResponse.json({ ok: true });
  }),
];
