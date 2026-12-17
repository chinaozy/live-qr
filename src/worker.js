import { createApp } from './app.js';
import { RelayRoom } from './relay-room.js';

export { RelayRoom };

const app = createApp({
  getEnv: (c) => c.env,
  dispatchRelay: (c) => {
    const id = c.env.RELAY_ROOM.idFromName('global');
    const stub = c.env.RELAY_ROOM.get(id);
    return stub.fetch(c.req.raw);
  },
  serveStatic: async (c) => (c.env.ASSETS ? c.env.ASSETS.fetch(c.req.raw) : null),
});

export default {
  fetch(request, env, ctx) {
    return app.fetch(request, env, ctx);
  },
};
