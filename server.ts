import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { RoomManager } from './server/roomManager.ts';
import type { MultiplayerRoomSnapshot } from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

interface SocketIdentity {
  code: string;
  role: 'host' | 'guest';
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws',
    maxPayload: 32 * 1024,
  });

  const roomManager = new RoomManager();
  const roomSockets = new Map<string, Set<WebSocket>>();
  const socketIdentity = new WeakMap<WebSocket, SocketIdentity>();

  const sendJson = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcastRoom = (code: string, payload: unknown, except?: WebSocket) => {
    const sockets = roomSockets.get(code);
    if (!sockets) return;
    const msg = JSON.stringify(payload);
    for (const client of sockets) {
      if (client !== except && client.readyState === WebSocket.OPEN) {
        client.send(msg);
      }
    }
  };

  const attachSocketToRoom = (ws: WebSocket, code: string, role: 'host' | 'guest') => {
    // Detach from any previous room first
    const prev = socketIdentity.get(ws);
    if (prev && prev.code !== code) {
      roomSockets.get(prev.code)?.delete(ws);
    }
    let set = roomSockets.get(code);
    if (!set) {
      set = new Set();
      roomSockets.set(code, set);
    }
    set.add(ws);
    socketIdentity.set(ws, { code, role });
  };

  const sendRoomUpdate = (room: MultiplayerRoomSnapshot, extraPayload?: Record<string, unknown>) => {
    broadcastRoom(room.code, { type: 'room:state', room });
    if (extraPayload) {
      broadcastRoom(room.code, extraPayload);
    }
  };

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        sendJson(ws, { type: 'room:error', error: 'Malformed message.' });
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'room:create') {
        const res = roomManager.createRoom(
          msg.sport,
          msg.settings as Record<string, unknown> | undefined,
          {
            name: msg.name,
            teamId: msg.teamId,
            playerId: msg.playerId,
            playerName: msg.playerName,
          },
          msg.approved !== false
        );
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        attachSocketToRoom(ws, res.room.code, 'host');
        sendJson(ws, {
          type: 'room:joined',
          role: 'host',
          room: res.room,
        });
        return;
      }

      if (type === 'room:join') {
        const res = roomManager.joinRoom(msg.code, {
          name: msg.name,
          teamId: msg.teamId,
          playerId: msg.playerId,
          playerName: msg.playerName,
        });
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        attachSocketToRoom(ws, res.room.code, 'guest');
        sendJson(ws, {
          type: 'room:joined',
          role: 'guest',
          room: res.room,
        });
        broadcastRoom(res.room.code, { type: 'room:state', room: res.room });
        return;
      }

      const id = socketIdentity.get(ws);
      if (!id) {
        sendJson(ws, { type: 'room:error', error: 'Join or create a room first.' });
        return;
      }

      if (type === 'room:leave') {
        roomSockets.get(id.code)?.delete(ws);
        socketIdentity.delete(ws);
        const snap = roomManager.setParticipantDisconnected(id.code, id.role);
        if (snap) {
          broadcastRoom(id.code, { type: 'room:state', room: snap });
        }
        return;
      }

      if (type === 'room:update_settings') {
        const res = roomManager.updateHostSettings(
          id.code,
          id.role,
          msg.settings as Record<string, unknown> | undefined
        );
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'room:start') {
        const res = roomManager.startMatch(id.code, id.role);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'room:rematch') {
        const res = roomManager.rematch(id.code, id.role);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'cricket:toss_call') {
        const res = roomManager.handleCricketTossCall(id.code, id.role, msg.call);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'cricket:toss_choice') {
        const res = roomManager.handleCricketTossChoice(id.code, id.role, msg.choice);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'cricket:bowl') {
        const res = roomManager.handleCricketBowl(id.code, id.role, msg.deliveryType);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        if (res.broadcastPayload) {
          broadcastRoom(id.code, res.broadcastPayload);
        }
        return;
      }

      if (type === 'cricket:ball_result') {
        const res = roomManager.handleCricketBallResult(
          id.code,
          id.role,
          msg.runs,
          msg.isWicket,
          msg.callout
        );
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'cricket:next_innings') {
        const res = roomManager.handleCricketNextInnings(id.code, id.role);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'player:progress') {
        const res = roomManager.handlePlayerProgress(
          id.code,
          id.role,
          msg.score,
          msg.secondaryStat,
          msg.finished
        );
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'dart:throw') {
        broadcastRoom(
          id.code,
          {
            type: 'dart:throw',
            fromRole: id.role,
            normX: typeof msg.normX === 'number' ? msg.normX : 0,
            normY: typeof msg.normY === 'number' ? msg.normY : 0,
            label: typeof msg.label === 'string' ? msg.label.slice(0, 32) : '',
            pts: typeof msg.pts === 'number' ? msg.pts : 0,
          },
          ws
        );
        return;
      }

      if (type === 'badminton:sync') {
        broadcastRoom(
          id.code,
          {
            type: 'badminton:sync',
            fromRole: id.role,
            px: typeof msg.px === 'number' ? msg.px : 190,
            py: typeof msg.py === 'number' ? msg.py : 410,
            pSwing: typeof msg.pSwing === 'number' ? msg.pSwing : 0,
            sx: typeof msg.sx === 'number' ? msg.sx : undefined,
            sy: typeof msg.sy === 'number' ? msg.sy : undefined,
            svx: typeof msg.svx === 'number' ? msg.svx : undefined,
            svy: typeof msg.svy === 'number' ? msg.svy : undefined,
            rally: typeof msg.rally === 'number' ? msg.rally : undefined,
            statusMsg: typeof msg.statusMsg === 'string' ? msg.statusMsg.slice(0, 40) : undefined,
          },
          ws
        );
        return;
      }

      if (type === 'badminton:point') {
        const res = roomManager.handleBadmintonPoint(id.code, id.role, msg.scorerRole, msg.rally);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room);
        return;
      }

      if (type === 'football:sync') {
        broadcastRoom(
          id.code,
          {
            type: 'football:sync',
            fromRole: id.role,
            px: typeof msg.px === 'number' ? msg.px : 0,
            pz: typeof msg.pz === 'number' ? msg.pz : 0,
            facing: typeof msg.facing === 'number' ? msg.facing : 0,
            bx: typeof msg.bx === 'number' ? msg.bx : undefined,
            bz: typeof msg.bz === 'number' ? msg.bz : undefined,
            by: typeof msg.by === 'number' ? msg.by : undefined,
            bvx: typeof msg.bvx === 'number' ? msg.bvx : undefined,
            bvz: typeof msg.bvz === 'number' ? msg.bvz : undefined,
            bvy: typeof msg.bvy === 'number' ? msg.bvy : undefined,
            action: typeof msg.action === 'string' ? msg.action.slice(0, 24) : undefined,
          },
          ws
        );
        return;
      }

      if (type === 'football:goal') {
        const res = roomManager.handleFootballGoal(id.code, id.role, msg.scorerRole);
        if (!res.ok) {
          sendJson(ws, { type: 'room:error', error: res.error });
          return;
        }
        sendRoomUpdate(res.room, res.broadcastPayload);
        return;
      }
    });

    ws.on('close', () => {
      const id = socketIdentity.get(ws);
      if (!id) return;
      roomSockets.get(id.code)?.delete(ws);
      const snap = roomManager.setParticipantDisconnected(id.code, id.role);
      if (snap) {
        broadcastRoom(id.code, { type: 'room:state', room: snap });
      }
    });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: roomManager.getRoomCount() });
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`CognitoPlay server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CognitoPlay server:', err);
  process.exit(1);
});
