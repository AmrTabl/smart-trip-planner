import { http, HttpResponse, delay } from 'msw';

// Toolbar writes these keys so errors/latency can be toggled at runtime.
const mode = () => localStorage.getItem('sim:error') || 'none';
const latency = () => Number(localStorage.getItem('sim:latency') || 600);

export const handlers = [
  http.post('/api/sync', async ({ request }) => {
    await delay(latency());
    const { entity } = await request.json();
    if (request.headers.get('X-Force')) return HttpResponse.json({ ok: true });
    if (mode() === '500') return new HttpResponse(null, { status: 500 });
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
