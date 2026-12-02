import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'http';
import fs from 'fs';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

interface RelayEnvelope {
  from: string;
  payload: unknown;
}

interface RelayRoom {
  createdAt: number;
  lastActivityAt: number;
  queues: Map<string, RelayEnvelope[]>;
}

const MAX_RELAY_QUEUE_SIZE = 36;
const ROOM_IDLE_TTL_MS = 5 * 60 * 1000;
const MAX_RELAY_BODY_BYTES = 262_144;

function isSnapshotMessage(payload: unknown): boolean {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    'type' in payload &&
    (payload as {type: unknown}).type === 'SNAPSHOT'
  );
}

function createCoopRelayMiddleware() {
  const rooms = new Map<string, RelayRoom>();

  const pruneRooms = (): void => {
    const now = Date.now();
    for (const [roomKey, room] of rooms.entries()) {
      if (now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        rooms.delete(roomKey);
      }
    }
  };

  const normalizeRoomKey = (raw: string | null): string =>
    (raw ?? '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');

  const normalizePeerKey = (raw: string | null): string =>
    (raw ?? '').trim().slice(0, 80);

  const enqueueToPeer = (room: RelayRoom, targetPeer: string, env: RelayEnvelope): void => {
    let q = room.queues.get(targetPeer);
    if (!q) {
      q = [];
      room.queues.set(targetPeer, q);
    }
    if (q.length >= MAX_RELAY_QUEUE_SIZE) {
      const snapIdx = q.findIndex((item) => isSnapshotMessage(item.payload));
      if (snapIdx >= 0) {
        q.splice(snapIdx, 1);
      } else {
        q.shift();
      }
    }
    q.push(env);
  };

  const writeJson = (res: ServerResponse, status: number, data: unknown): void => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.end(JSON.stringify(data));
  };

  const readJsonBody = (req: IncomingMessage): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      let totalBytes = 0;
      req.on('data', (chunk: Buffer) => {
        totalBytes += chunk.length;
        if (totalBytes > MAX_RELAY_BODY_BYTES) {
          reject(new Error('Payload too large'));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf-8').trim();
        if (!raw) {
          resolve(null);
          return;
        }
        try {
          resolve(JSON.parse(raw) as unknown);
        } catch {
          reject(new Error('Invalid JSON'));
        }
      });
      req.on('error', reject);
    });

  return (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
    const rawUrl = req.url ?? '';
    if (!rawUrl.startsWith('/__coop/')) {
      next();
      return;
    }

    if ((req.method ?? '').toUpperCase() === 'OPTIONS') {
      writeJson(res, 200, {ok: true});
      return;
    }

    pruneRooms();
    const parsed = new URL(rawUrl, 'http://localhost');
    const action = parsed.pathname.slice('/__coop/'.length);
    const roomKey = normalizeRoomKey(parsed.searchParams.get('room'));
    const method = (req.method ?? 'GET').toUpperCase();

    if (action === 'ping' && method === 'GET') {
      writeJson(res, 200, {ok: true});
      return;
    }

    if (action === 'host' && method === 'POST') {
      if (!roomKey) {
        writeJson(res, 400, {ok: false});
        return;
      }
      const now = Date.now();
      const existing = rooms.get(roomKey);
      if (existing) {
        existing.lastActivityAt = now;
        if (!existing.queues.has('HOST')) {
          existing.queues.set('HOST', []);
        }
      } else {
        const queues = new Map<string, RelayEnvelope[]>();
        queues.set('HOST', []);
        rooms.set(roomKey, {createdAt: now, lastActivityAt: now, queues});
      }
      writeJson(res, 200, {ok: true});
      return;
    }

    if (action === 'exists' && method === 'GET') {
      writeJson(res, 200, {exists: Boolean(roomKey && rooms.has(roomKey))});
      return;
    }

    if (action === 'poll' && method === 'GET') {
      const peerKey = normalizePeerKey(parsed.searchParams.get('peer'));
      const room = roomKey ? rooms.get(roomKey) : undefined;
      if (!room || !peerKey) {
        writeJson(res, 200, {messages: []});
        return;
      }
      room.lastActivityAt = Date.now();
      const q = room.queues.get(peerKey);
      const messages = q && q.length > 0 ? q.splice(0, q.length) : [];
      if (!room.queues.has(peerKey)) {
        room.queues.set(peerKey, []);
      }
      writeJson(res, 200, {messages});
      return;
    }

    if (action === 'send' && method === 'POST') {
      const fromKey = normalizePeerKey(parsed.searchParams.get('from'));
      const toKey = normalizePeerKey(parsed.searchParams.get('to'));
      const room = roomKey ? rooms.get(roomKey) : undefined;
      if (!room || !fromKey || !toKey) {
        writeJson(res, 404, {ok: false});
        return;
      }
      void readJsonBody(req)
        .then((payload) => {
          if (payload === null) {
            writeJson(res, 400, {ok: false});
            return;
          }
          room.lastActivityAt = Date.now();
          if (!room.queues.has(fromKey)) {
            room.queues.set(fromKey, []);
          }
          const env: RelayEnvelope = {from: fromKey, payload};
          if (toKey === '*') {
            for (const targetPeer of room.queues.keys()) {
              if (targetPeer !== 'HOST' && targetPeer !== fromKey) {
                enqueueToPeer(room, targetPeer, env);
              }
            }
          } else {
            enqueueToPeer(room, toKey, env);
          }
          writeJson(res, 200, {ok: true});
        })
        .catch(() => {
          writeJson(res, 400, {ok: false});
        });
      return;
    }

    if (action === 'leave' && method === 'POST') {
      const peerKey = normalizePeerKey(parsed.searchParams.get('peer'));
      const room = roomKey ? rooms.get(roomKey) : undefined;
      if (room && peerKey) {
        if (peerKey === 'HOST') {
          rooms.delete(roomKey);
        } else {
          room.queues.delete(peerKey);
        }
      }
      writeJson(res, 200, {ok: true});
      return;
    }

    writeJson(res, 404, {ok: false});
  };
}

function coopRelayPlugin(): Plugin {
  const middleware = createCoopRelayMiddleware();
  return {
    name: 'lockdown-coop-relay',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      coopRelayPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
