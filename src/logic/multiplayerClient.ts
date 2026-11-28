import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  MultiplayerRoomSnapshot,
  MultiplayerSettings,
  SportId,
} from '../types/game';

export interface PlayerIdentityPayload {
  name: string;
  teamId: string;
  playerId: string;
  playerName: string;
}

export type ServerEventPacket =
  | {
      type: 'cricket:delivery';
      seq: number;
      deliveryType: 'yorker' | 'swing' | 'bouncer';
      speedMult: number;
      swingDir: number;
      bowlerRole: 'host' | 'guest';
    }
  | {
      type: 'dart:throw';
      fromRole: 'host' | 'guest';
      normX: number;
      normY: number;
      label: string;
      pts: number;
    }
  | {
      type: 'badminton:sync';
      fromRole: 'host' | 'guest';
      px: number;
      py: number;
      pSwing: number;
      sx?: number;
      sy?: number;
      svx?: number;
      svy?: number;
      rally?: number;
      statusMsg?: string;
    }
  | {
      type: 'football:sync';
      fromRole: 'host' | 'guest';
      px: number;
      pz: number;
      facing: number;
      bx?: number;
      by?: number;
      bz?: number;
      bvx?: number;
      bvy?: number;
      bvz?: number;
      action?: string;
    }
  | {
      type: 'football:goal_event';
      scorerRole: 'host' | 'guest';
      hostScore: number;
      guestScore: number;
    };

export interface MultiplayerClientHandle {
  connected: boolean;
  connecting: boolean;
  role: 'host' | 'guest' | null;
  room: MultiplayerRoomSnapshot | null;
  error: string | null;
  clearError: () => void;
  createRoom: (
    sport: SportId,
    settings: MultiplayerSettings,
    identity: PlayerIdentityPayload
  ) => void;
  joinRoom: (code: string, identity: PlayerIdentityPayload) => void;
  updateSettings: (settings: MultiplayerSettings) => void;
  startMatch: () => void;
  rematch: () => void;
  leaveRoom: () => void;
  sendAction: (payload: Record<string, unknown>) => void;
  subscribeEvents: (listener: (ev: ServerEventPacket) => void) => () => void;
}

export function useMultiplayerRoom(): MultiplayerClientHandle {
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [role, setRole] = useState<'host' | 'guest' | null>(null);
  const [room, setRoom] = useState<MultiplayerRoomSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pendingQueueRef = useRef<string[]>([]);
  const listenersRef = useRef<Set<(ev: ServerEventPacket) => void>>(new Set());
  const mountedRef = useRef(true);

  const flushQueue = (ws: WebSocket) => {
    while (pendingQueueRef.current.length > 0 && ws.readyState === WebSocket.OPEN) {
      const next = pendingQueueRef.current.shift();
      if (next) ws.send(next);
    }
  };

  const ensureSocket = useCallback((): WebSocket | null => {
    if (typeof window === 'undefined') return null;
    const existing = wsRef.current;
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return existing;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    setConnecting(true);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      if (!mountedRef.current) return;
      setConnected(true);
      setConnecting(false);
      setError(null);
      flushQueue(ws);
    };

    ws.onmessage = (event) => {
      if (!mountedRef.current) return;
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = data.type;
      if (type === 'room:joined') {
        const nextRole = data.role === 'guest' ? 'guest' : 'host';
        const nextRoom = data.room as MultiplayerRoomSnapshot;
        setRole(nextRole);
        setRoom(nextRoom);
        setError(null);
        return;
      }
      if (type === 'room:state') {
        setRoom(data.room as MultiplayerRoomSnapshot);
        return;
      }
      if (type === 'room:error') {
        setError(typeof data.error === 'string' ? data.error : 'Multiplayer error');
        return;
      }

      if (
        type === 'cricket:delivery' ||
        type === 'dart:throw' ||
        type === 'badminton:sync' ||
        type === 'football:sync' ||
        type === 'football:goal_event'
      ) {
        const pkt = data as unknown as ServerEventPacket;
        for (const fn of listenersRef.current) {
          fn(pkt);
        }
      }
    };

    ws.onerror = () => {
      if (!mountedRef.current) return;
      setConnecting(false);
      setConnected(false);
      setError('Unable to reach multiplayer server. Please try again.');
    };

    ws.onclose = () => {
      if (!mountedRef.current) return;
      setConnected(false);
      setConnecting(false);
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };

    return ws;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, []);

  const sendRaw = useCallback(
    (payload: Record<string, unknown>) => {
      const ws = ensureSocket();
      if (!ws) return;
      const serialized = JSON.stringify(payload);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(serialized);
      } else {
        pendingQueueRef.current.push(serialized);
      }
    },
    [ensureSocket]
  );

  const createRoom = useCallback(
    (sport: SportId, settings: MultiplayerSettings, identity: PlayerIdentityPayload) => {
      setError(null);
      sendRaw({
        type: 'room:create',
        sport,
        settings,
        approved: true,
        ...identity,
      });
    },
    [sendRaw]
  );

  const joinRoom = useCallback(
    (code: string, identity: PlayerIdentityPayload) => {
      setError(null);
      sendRaw({
        type: 'room:join',
        code,
        ...identity,
      });
    },
    [sendRaw]
  );

  const updateSettings = useCallback(
    (settings: MultiplayerSettings) => {
      sendRaw({ type: 'room:update_settings', settings });
    },
    [sendRaw]
  );

  const startMatch = useCallback(() => {
    setError(null);
    sendRaw({ type: 'room:start' });
  }, [sendRaw]);

  const rematch = useCallback(() => {
    setError(null);
    sendRaw({ type: 'room:rematch' });
  }, [sendRaw]);

  const leaveRoom = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'room:leave' }));
    }
    pendingQueueRef.current = [];
    setRoom(null);
    setRole(null);
    setError(null);
  }, []);

  const sendAction = useCallback(
    (payload: Record<string, unknown>) => {
      sendRaw(payload);
    },
    [sendRaw]
  );

  const subscribeEvents = useCallback((listener: (ev: ServerEventPacket) => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return useMemo(
    () => ({
      connected,
      connecting,
      role,
      room,
      error,
      clearError,
      createRoom,
      joinRoom,
      updateSettings,
      startMatch,
      rematch,
      leaveRoom,
      sendAction,
      subscribeEvents,
    }),
    [
      clearError,
      connected,
      connecting,
      createRoom,
      error,
      joinRoom,
      leaveRoom,
      rematch,
      role,
      room,
      sendAction,
      startMatch,
      subscribeEvents,
      updateSettings,
    ]
  );
}
