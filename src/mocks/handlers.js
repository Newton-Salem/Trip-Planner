import { http, HttpResponse, delay } from 'msw';
import { serverConfig } from './serverConfig.js';

// Wraps every handler: adds latency and the optional 500 error.
function withSimulation(resolver) {
  return async (info) => {
    await delay(serverConfig.latency);
    if (serverConfig.fail500) {
      return HttpResponse.json({ message: 'Server error' }, { status: 500 });
    }
    return resolver(info);
  };
}

export const handlers = [
  http.post(
    '/api/days',
    withSimulation(async ({ request }) =>
      HttpResponse.json(await request.json(), { status: 201 }),
    ),
  ),

  http.put(
    '/api/days/:id',
    withSimulation(async ({ request }) => HttpResponse.json(await request.json())),
  ),

  http.post(
    '/api/activities',
    withSimulation(async ({ request }) =>
      HttpResponse.json(await request.json(), { status: 201 }),
    ),
  ),

  http.put(
    '/api/activities/:id',
    withSimulation(async ({ request }) => {
      const item = await request.json();
      const force = new URL(request.url).searchParams.get('force');

      // Simulated version mismatch: the "server" has a different copy of the activity.
      if (serverConfig.conflict && !force) {
        const serverVersion = {
          ...item,
          title: `${item.title} (server)`,
          cost: item.cost + 100,
          duration: item.duration + 30,
          version: item.version + 1,
        };
        return HttpResponse.json({ server: serverVersion }, { status: 409 });
      }
      // Otherwise: Last-Write-Wins, the server just accepts our version.
      return HttpResponse.json(item);
    }),
  ),

  http.delete(
    '/api/activities/:id',
    withSimulation(() => HttpResponse.json({ ok: true })),
  ),
];
