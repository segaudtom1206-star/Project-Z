import Peer, { DataConnection } from 'peerjs';
import type {
  CoOpLobbyPlayer,
  CoOpLobbyState,
  NetworkRole,
} from '../types';
import {
  COOP_MAX_PLAYERS,
  COOP_PEER_PREFIX,
  COOP_SLOT_COLORS,
  CoOpInputPacket,
  CoOpNetEvent,
  CoOpWireMessage,
  CoOpWorldSnapshot,
  generateRoomCode,
  isCoOpWireMessage,
  roomCodeToPeerId,
} from './coopProtocol';

const COOP_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

const PEERJS_TIMEOUT_MS = 7_000;
const BC_PROBE_TIMEOUT_MS = 350;
const RELAY_PROBE_TIMEOUT_MS = 650;
const RELAY_JOIN_REPLY_TIMEOUT_MS = 3_200;
const HELLO_TIMEOUT_MS = 8_000;
const KICK_FLUSH_DELAY_MS = 60;
const MAX_PLAYER_NAME_LEN = 16;
const BROADCAST_CHANNEL_NAME = 'lockdown-coop-v1';
const HOST_POLL_INTERVAL_MS = 25;
const CLIENT_POLL_INTERVAL_MS = 33;

type LinkKind = 'LOCAL_TAB' | 'LAN_RELAY' | 'WEBRTC';

interface ClientLink {
  peerId: string;
  kind: LinkKind;
  open: boolean;
  send: (message: CoOpWireMessage) => void;
  close: () => void;
}

interface BroadcastPacketEnvelope {
  __lockdownCoop: true;
  roomCode: string;
  fromPeerId: string;
  toPeerId: string;
  payload: CoOpWireMessage;
}

interface BroadcastLeaveEnvelope {
  __lockdownCoopLeave: true;
  roomCode: string;
  peerId: string;
}

interface RelayPollEnvelope {
  from: string;
  payload: unknown;
}

export interface CoOpTransportCallbacks {
  onLobbyChange: (state: CoOpLobbyState) => void;
  onMatchStart: (lobby: CoOpLobbyState) => void;
  onClientInput: (peerId: string, packet: CoOpInputPacket) => void;
  onSnapshot: (snapshot: CoOpWorldSnapshot) => void;
  onEvent: (event: CoOpNetEvent) => void;
  onClientJoinedMatch?: (player: CoOpLobbyPlayer) => void;
  onClientLeft?: (peerId: string) => void;
  onDisconnected: (reason: string) => void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBroadcastPacket(value: unknown): value is BroadcastPacketEnvelope {
  if (!isRecord(value)) return false;
  return (
    value.__lockdownCoop === true &&
    typeof value.roomCode === 'string' &&
    typeof value.fromPeerId === 'string' &&
    typeof value.toPeerId === 'string' &&
    isCoOpWireMessage(value.payload)
  );
}

function isBroadcastLeave(value: unknown): value is BroadcastLeaveEnvelope {
  if (!isRecord(value)) return false;
  return (
    value.__lockdownCoopLeave === true &&
    typeof value.roomCode === 'string' &&
    typeof value.peerId === 'string'
  );
}

function sanitizePlayerName(rawName: string, slot: number): string {
  const trimmed = rawName.trim().slice(0, MAX_PLAYER_NAME_LEN);
  if (trimmed.length > 0) {
    return trimmed;
  }
  return slot === 0 ? 'HOST' : `PLAYER ${slot + 1}`;
}

function getPeerErrorType(err: unknown): string | null {
  if (typeof err === 'object' && err !== null && 'type' in err) {
    const candidate = (err as { type: unknown }).type;
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return null;
}

function formatPeerError(err: unknown, role: NetworkRole): string {
  const errType = getPeerErrorType(err);
  switch (errType) {
    case 'peer-unavailable':
      return 'Room not found. Verify the room code and confirm the host is waiting.';
    case 'unavailable-id':
      return 'Room code is already in use. Please try hosting again.';
    case 'browser-incompatible':
      return 'This browser does not support WebRTC data channels.';
    case 'network':
      return role === 'COOP_HOST'
        ? 'Network connection to signaling server lost.'
        : 'Unable to reach host over the network.';
    case 'server-error':
    case 'socket-error':
    case 'socket-closed':
      return 'Signaling server connection failed.';
    default:
      if (err instanceof Error && err.message.trim().length > 0) {
        return err.message;
      }
      return 'Multiplayer connection error.';
  }
}

async function fetchJsonWithTimeout<T>(
  url: string,
  options: RequestInit,
  timeoutMs: number
): Promise<{ ok: boolean; data: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...options,
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      return { ok: false, data: null };
    }
    const parsed = (await res.json()) as T;
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, data: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Hybrid 3-layer Co-op transport (BroadcastChannel + Local/LAN HTTP Relay + PeerJS WebRTC)
 * supporting corporate networks, offline same-browser tabs, LAN play, and Internet WAN play.
 */
export class CoOpTransport {
  private readonly callbacks: CoOpTransportCallbacks;
  private lobby: CoOpLobbyState;
  private peer: Peer | null = null;
  private channel: BroadcastChannel | null = null;
  private relayActive = false;
  private relayPollTimer: ReturnType<typeof setInterval> | null = null;
  private relayPollInFlight = false;
  private activeClientMode: LinkKind | null = null;
  private hostRtcConnection: DataConnection | null = null;
  private readonly clientLinks = new Map<string, ClientLink>();
  private readonly pendingTimers = new Set<ReturnType<typeof setTimeout>>();
  private pendingReject: ((reason: Error) => void) | null = null;
  private unloadListener: (() => void) | null = null;
  private sessionId = 0;
  private isDisconnecting = false;

  constructor(callbacks: CoOpTransportCallbacks) {
    this.callbacks = callbacks;
    this.lobby = this.createIdleState();
  }

  public createIdleState(): CoOpLobbyState {
    return {
      role: 'SOLO',
      status: 'IDLE',
      roomCode: '',
      localPeerId: '',
      localSlot: 0,
      players: [],
      errorMessage: null,
      transportLabel: undefined,
      warningMessage: null,
    };
  }

  public getLobbyState(): CoOpLobbyState {
    return {
      ...this.lobby,
      players: this.lobby.players.map((player) => ({ ...player })),
    };
  }

  public hostRoom(playerName: string): Promise<string> {
    this.cleanupResources();
    const mySession = this.sessionId;
    const roomCode = generateRoomCode();
    const hostPeerId = roomCodeToPeerId(roomCode);
    const displayName = sanitizePlayerName(playerName, 0);

    this.lobby = {
      role: 'COOP_HOST',
      status: 'LOBBY',
      roomCode,
      localPeerId: hostPeerId,
      localSlot: 0,
      players: [
        {
          peerId: hostPeerId,
          slot: 0,
          name: displayName,
          color: COOP_SLOT_COLORS[0] ?? '#f4b942',
          isHost: true,
          ready: true,
        },
      ],
      errorMessage: null,
      transportLabel: 'SAME-BROWSER READY',
      warningMessage: null,
    };

    this.openHostBroadcastChannel(mySession, roomCode);
    this.registerUnloadHandler(roomCode, 'HOST');
    this.callbacks.onLobbyChange(this.getLobbyState());

    void this.initHostRelay(mySession, roomCode);
    this.initHostWebRtc(mySession, roomCode, hostPeerId);

    return Promise.resolve(roomCode);
  }

  public joinRoom(roomCode: string, playerName: string): Promise<void> {
    this.cleanupResources();
    const mySession = this.sessionId;
    const targetPeerId = roomCodeToPeerId(roomCode);
    const suffix = targetPeerId.slice(COOP_PEER_PREFIX.length);

    if (suffix.length === 0) {
      const reason = 'Invalid room code. Enter a 4-character code or IRON-XXXX.';
      this.lobby = {
        ...this.createIdleState(),
        role: 'COOP_CLIENT',
        status: 'ERROR',
        errorMessage: reason,
      };
      this.callbacks.onLobbyChange(this.getLobbyState());
      return Promise.reject(new Error(reason));
    }

    const normalizedCode = `IRON-${suffix}`;
    const displayName = sanitizePlayerName(playerName, 1);
    const myClientId = `client-${Math.random().toString(36).slice(2, 10)}`;

    this.lobby = {
      role: 'COOP_CLIENT',
      status: 'CONNECTING',
      roomCode: normalizedCode,
      localPeerId: myClientId,
      localSlot: -1,
      players: [],
      errorMessage: null,
      transportLabel: undefined,
      warningMessage: null,
    };
    this.callbacks.onLobbyChange(this.getLobbyState());

    return this.runClientDiscoveryJoin(mySession, normalizedCode, targetPeerId, myClientId, displayName);
  }

  private async runClientDiscoveryJoin(
    mySession: number,
    normalizedCode: string,
    targetPeerId: string,
    myClientId: string,
    displayName: string
  ): Promise<void> {
    if (typeof BroadcastChannel !== 'undefined') {
      const joinedViaBc = await this.tryJoinViaBroadcastChannel(
        mySession,
        normalizedCode,
        myClientId,
        displayName
      );
      if (mySession !== this.sessionId) {
        throw new Error('Co-op connection cancelled.');
      }
      if (joinedViaBc) {
        this.registerUnloadHandler(normalizedCode, myClientId);
        return;
      }
    }

    const relayAvailable = await this.checkRelayRoomExists(normalizedCode);
    if (mySession !== this.sessionId) {
      throw new Error('Co-op connection cancelled.');
    }
    if (relayAvailable) {
      await this.joinViaHttpRelay(mySession, normalizedCode, myClientId, displayName);
      this.registerUnloadHandler(normalizedCode, myClientId);
      return;
    }

    await this.joinViaWebRtc(mySession, normalizedCode, targetPeerId, displayName);
  }

  private tryJoinViaBroadcastChannel(
    mySession: number,
    normalizedCode: string,
    myClientId: string,
    displayName: string
  ): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      if (typeof BroadcastChannel === 'undefined') {
        resolve(false);
        return;
      }

      let resolved = false;
      const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
      this.channel = bc;

      const finish = (ok: boolean): void => {
        if (resolved) return;
        resolved = true;
        this.clearTimer(probeTimer);
        if (!ok && this.channel === bc) {
          try {
            bc.close();
          } catch {
            // Ignore close errors
          }
          this.channel = null;
        }
        resolve(ok);
      };

      const probeTimer = this.addTimer(() => finish(false), BC_PROBE_TIMEOUT_MS);

      bc.onmessage = (event: MessageEvent<unknown>) => {
        if (mySession !== this.sessionId || this.isDisconnecting) return;
        const data = event.data;

        if (isBroadcastLeave(data) && data.roomCode === normalizedCode && data.peerId === 'HOST') {
          if (this.activeClientMode === 'LOCAL_TAB') {
            this.handleClientDisconnect('Host closed the room.');
          }
          return;
        }

        if (!isBroadcastPacket(data) || data.roomCode !== normalizedCode) return;
        if (data.toPeerId !== myClientId && data.toPeerId !== '*') return;

        if (
          !resolved &&
          (data.payload.type === 'LOBBY_STATE' ||
            data.payload.type === 'START_MATCH' ||
            data.payload.type === 'KICK')
        ) {
          if (data.payload.type === 'KICK') {
            finish(false);
            return;
          }
          this.activeClientMode = 'LOCAL_TAB';
          this.lobby.transportLabel = 'LOCAL BROWSER LINK';
          finish(true);
        }

        this.handleClientWireMessage(data.payload, myClientId);
      };

      const hello: BroadcastPacketEnvelope = {
        __lockdownCoop: true,
        roomCode: normalizedCode,
        fromPeerId: myClientId,
        toPeerId: 'HOST',
        payload: { type: 'HELLO', name: displayName },
      };
      try {
        bc.postMessage(hello);
      } catch {
        finish(false);
      }
    });
  }

  private async checkRelayRoomExists(roomCode: string): Promise<boolean> {
    const res = await fetchJsonWithTimeout<{ exists?: boolean }>(
      `/__coop/exists?room=${encodeURIComponent(roomCode)}`,
      { method: 'GET' },
      RELAY_PROBE_TIMEOUT_MS
    );
    return Boolean(res.ok && res.data && res.data.exists === true);
  }

  private joinViaHttpRelay(
    mySession: number,
    normalizedCode: string,
    myClientId: string,
    displayName: string
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      if (mySession !== this.sessionId) {
        reject(new Error('Co-op connection cancelled.'));
        return;
      }

      let settled = false;
      this.pendingReject = reject;
      this.activeClientMode = 'LAN_RELAY';
      this.relayActive = true;

      const failJoin = (reason: string): void => {
        if (settled || mySession !== this.sessionId) return;
        settled = true;
        this.clearTimer(timeoutId);
        this.clearTimer(retryTimer);
        this.pendingReject = null;
        this.cleanupResources();
        this.lobby = {
          ...this.createIdleState(),
          role: 'COOP_CLIENT',
          status: 'ERROR',
          roomCode: normalizedCode,
          errorMessage: reason,
        };
        this.callbacks.onLobbyChange(this.getLobbyState());
        reject(new Error(reason));
      };

      const timeoutId = this.addTimer(() => {
        failJoin('Host on local/LAN relay did not respond.');
      }, RELAY_JOIN_REPLY_TIMEOUT_MS);

      const sendHello = (): void => {
        void this.postRelayMessage(normalizedCode, myClientId, 'HOST', {
          type: 'HELLO',
          name: displayName,
        });
      };

      const retryTimer = this.addTimer(() => {
        if (!settled && mySession === this.sessionId) {
          sendHello();
        }
      }, 700);

      this.relayPollTimer = setInterval(() => {
        if (mySession !== this.sessionId || this.isDisconnecting || this.relayPollInFlight) return;
        this.relayPollInFlight = true;
        void fetchJsonWithTimeout<{ messages?: RelayPollEnvelope[] }>(
          `/__coop/poll?room=${encodeURIComponent(normalizedCode)}&peer=${encodeURIComponent(myClientId)}`,
          { method: 'GET' },
          900
        )
          .then((res) => {
            if (mySession !== this.sessionId || this.isDisconnecting) return;
            if (!res.ok || !res.data || !Array.isArray(res.data.messages)) return;
            for (const env of res.data.messages) {
              if (!isCoOpWireMessage(env.payload)) continue;
              if (!settled && (env.payload.type === 'LOBBY_STATE' || env.payload.type === 'START_MATCH')) {
                settled = true;
                this.clearTimer(timeoutId);
                this.clearTimer(retryTimer);
                this.pendingReject = null;
                this.lobby.transportLabel = 'LAN HTTP RELAY';
                resolve();
              } else if (!settled && env.payload.type === 'KICK') {
                failJoin(env.payload.reason || 'Removed from room.');
                return;
              }
              this.handleClientWireMessage(env.payload, myClientId);
            }
          })
          .finally(() => {
            this.relayPollInFlight = false;
          });
      }, CLIENT_POLL_INTERVAL_MS);

      sendHello();
    });
  }

  private joinViaWebRtc(
    mySession: number,
    normalizedCode: string,
    targetPeerId: string,
    displayName: string
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      this.pendingReject = reject;

      const peer = new Peer({
        config: COOP_RTC_CONFIG,
        debug: 1,
      });
      this.peer = peer;

      const failPending = (reason: string): void => {
        if (settled || mySession !== this.sessionId) return;
        settled = true;
        this.clearTimer(timeoutId);
        this.pendingReject = null;
        this.cleanupResources();
        this.lobby = {
          ...this.createIdleState(),
          role: 'COOP_CLIENT',
          status: 'ERROR',
          roomCode: normalizedCode,
          errorMessage: reason,
        };
        this.callbacks.onLobbyChange(this.getLobbyState());
        reject(new Error(reason));
      };

      const timeoutId = this.addTimer(() => {
        failPending(
          'Connection timed out. Same-PC tabs connect automatically; for cross-network WebRTC check firewall or use LAN URL from LOCKDOWN.exe.'
        );
      }, PEERJS_TIMEOUT_MS);

      peer.on('open', (myId: string) => {
        if (settled || mySession !== this.sessionId) return;
        this.lobby.localPeerId = myId;

        const conn = peer.connect(targetPeerId, {
          reliable: true,
          serialization: 'json',
        });
        this.hostRtcConnection = conn;

        conn.on('open', () => {
          if (mySession !== this.sessionId || this.isDisconnecting) return;
          this.activeClientMode = 'WEBRTC';
          this.lobby.transportLabel = 'ONLINE P2P';
          this.safeSendRtc(conn, { type: 'HELLO', name: displayName });
        });

        conn.on('data', (raw: unknown) => {
          if (mySession !== this.sessionId || this.isDisconnecting) return;
          if (!isCoOpWireMessage(raw)) return;

          if (!settled) {
            if (raw.type === 'KICK') {
              failPending(raw.reason || 'Removed from room.');
              return;
            }
            if (raw.type === 'LOBBY_STATE' || raw.type === 'START_MATCH') {
              settled = true;
              this.clearTimer(timeoutId);
              this.pendingReject = null;
              resolve();
            }
          }
          this.handleClientWireMessage(raw, myId);
        });

        conn.on('close', () => {
          if (mySession !== this.sessionId || this.isDisconnecting) return;
          if (!settled) {
            failPending('Host closed the connection.');
          } else {
            this.handleClientDisconnect('Disconnected from host.');
          }
        });

        conn.on('error', (err: unknown) => {
          if (mySession !== this.sessionId || this.isDisconnecting) return;
          const reason = formatPeerError(err, 'COOP_CLIENT');
          if (!settled) {
            failPending(reason);
          } else {
            this.handleClientDisconnect(reason);
          }
        });
      });

      peer.on('error', (err: unknown) => {
        if (mySession !== this.sessionId || this.isDisconnecting) return;
        const reason = formatPeerError(err, 'COOP_CLIENT');
        if (!settled) {
          failPending(reason);
        } else if (peer.destroyed) {
          this.handleClientDisconnect(reason);
        }
      });

      peer.on('close', () => {
        if (mySession !== this.sessionId || this.isDisconnecting) return;
        const reason = 'Peer connection closed.';
        if (!settled) {
          failPending(reason);
        } else {
          this.handleClientDisconnect(reason);
        }
      });
    });
  }

  private openHostBroadcastChannel(mySession: number, roomCode: string): void {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    this.channel = bc;

    bc.onmessage = (event: MessageEvent<unknown>) => {
      if (mySession !== this.sessionId || this.isDisconnecting) return;
      const data = event.data;

      if (isBroadcastLeave(data) && data.roomCode === roomCode && data.peerId !== 'HOST') {
        this.removeHostClient(data.peerId);
        return;
      }

      if (!isBroadcastPacket(data) || data.roomCode !== roomCode || data.toPeerId !== 'HOST') {
        return;
      }

      this.handleHostInboundMessage(mySession, data.fromPeerId, 'LOCAL_TAB', data.payload, (msg) => {
        const envelope: BroadcastPacketEnvelope = {
          __lockdownCoop: true,
          roomCode,
          fromPeerId: 'HOST',
          toPeerId: data.fromPeerId,
          payload: msg,
        };
        try {
          bc.postMessage(envelope);
        } catch {
          // Ignore channel post errors
        }
      });
    };
  }

  private async initHostRelay(mySession: number, roomCode: string): Promise<void> {
    const reg = await fetchJsonWithTimeout<{ ok?: boolean }>(
      `/__coop/host?room=${encodeURIComponent(roomCode)}`,
      { method: 'POST' },
      2_500
    );
    if (!reg.ok || mySession !== this.sessionId || this.isDisconnecting) return;

    this.relayActive = true;
    this.updateHostTransportLabel();

    this.relayPollTimer = setInterval(() => {
      if (mySession !== this.sessionId || this.isDisconnecting || this.relayPollInFlight) return;
      this.relayPollInFlight = true;
      void fetchJsonWithTimeout<{ messages?: RelayPollEnvelope[] }>(
        `/__coop/poll?room=${encodeURIComponent(roomCode)}&peer=HOST`,
        { method: 'GET' },
        900
      )
        .then((res) => {
          if (mySession !== this.sessionId || this.isDisconnecting) return;
          if (!res.ok || !res.data || !Array.isArray(res.data.messages)) return;
          for (const env of res.data.messages) {
            if (typeof env.from !== 'string' || !isCoOpWireMessage(env.payload)) continue;
            const senderId = env.from;
            this.handleHostInboundMessage(mySession, senderId, 'LAN_RELAY', env.payload, (msg) => {
              void this.postRelayMessage(roomCode, 'HOST', senderId, msg);
            });
          }
        })
        .finally(() => {
          this.relayPollInFlight = false;
        });
    }, HOST_POLL_INTERVAL_MS);
  }

  private initHostWebRtc(mySession: number, roomCode: string, hostPeerId: string): void {
    let peer: Peer;
    try {
      peer = new Peer(hostPeerId, {
        config: COOP_RTC_CONFIG,
        debug: 1,
      });
    } catch {
      this.markHostWebRtcBlocked(mySession);
      return;
    }

    this.peer = peer;
    let rtcReady = false;

    const rtcTimer = this.addTimer(() => {
      if (rtcReady || mySession !== this.sessionId || this.isDisconnecting) return;
      if (this.peer === peer) {
        try {
          peer.destroy();
        } catch {
          // Ignore teardown errors
        }
        this.peer = null;
      }
      this.markHostWebRtcBlocked(mySession);
    }, PEERJS_TIMEOUT_MS);

    peer.on('open', (assignedId: string) => {
      if (mySession !== this.sessionId || this.isDisconnecting) {
        try {
          peer.destroy();
        } catch {
          // Ignore stale teardown
        }
        return;
      }
      rtcReady = true;
      this.clearTimer(rtcTimer);
      this.lobby = {
        ...this.lobby,
        localPeerId: assignedId || hostPeerId,
        warningMessage: null,
      };
      this.updateHostTransportLabel();
      this.callbacks.onLobbyChange(this.getLobbyState());
      this.broadcastToClients({ type: 'LOBBY_STATE', state: this.getLobbyState() });
    });

    peer.on('connection', (conn: DataConnection) => {
      if (mySession !== this.sessionId || this.isDisconnecting) {
        try {
          conn.close();
        } catch {
          // Ignore stale close
        }
        return;
      }
      this.handleIncomingRtcClientConnection(mySession, conn);
    });

    peer.on('disconnected', () => {
      if (mySession !== this.sessionId || this.isDisconnecting) return;
      if (!peer.destroyed) {
        try {
          peer.reconnect();
        } catch {
          // Ignore reconnect error
        }
      }
    });

    peer.on('error', () => {
      if (mySession !== this.sessionId || this.isDisconnecting) return;
      if (!rtcReady) {
        this.clearTimer(rtcTimer);
        if (this.peer === peer) {
          try {
            peer.destroy();
          } catch {
            // Ignore destroy errors
          }
          this.peer = null;
        }
        this.markHostWebRtcBlocked(mySession);
      }
    });

    void roomCode;
  }

  private markHostWebRtcBlocked(mySession: number): void {
    if (mySession !== this.sessionId || this.isDisconnecting || this.lobby.role !== 'COOP_HOST') return;
    this.lobby = {
      ...this.lobby,
      warningMessage:
        'Online P2P signaling blocked by firewall — Same-PC tabs & LAN Co-op remain active!',
    };
    this.updateHostTransportLabel();
    this.callbacks.onLobbyChange(this.getLobbyState());
  }

  private updateHostTransportLabel(): void {
    if (this.lobby.role !== 'COOP_HOST') return;
    const hasRtc = Boolean(this.peer && this.peer.open);
    let label = 'SAME-BROWSER READY';
    if (hasRtc && this.relayActive) {
      label = 'ONLINE P2P + LOCAL / LAN';
    } else if (hasRtc) {
      label = 'ONLINE P2P + LOCAL';
    } else if (this.relayActive) {
      label = 'LOCAL + LAN READY';
    }
    this.lobby = {
      ...this.lobby,
      transportLabel: label,
    };
    this.callbacks.onLobbyChange(this.getLobbyState());
  }

  private handleIncomingRtcClientConnection(mySession: number, conn: DataConnection): void {
    let authenticated = false;
    const helloTimer = this.addTimer(() => {
      if (authenticated || mySession !== this.sessionId) return;
      if (conn.open) {
        this.safeSendRtc(conn, { type: 'KICK', reason: 'Handshake timed out.' });
        this.addTimer(() => {
          try {
            conn.close();
          } catch {
            // Ignore
          }
        }, KICK_FLUSH_DELAY_MS);
      }
    }, HELLO_TIMEOUT_MS);

    conn.on('data', (raw: unknown) => {
      if (mySession !== this.sessionId || this.isDisconnecting) return;
      if (!isCoOpWireMessage(raw)) return;
      if (raw.type === 'HELLO') {
        authenticated = true;
        this.clearTimer(helloTimer);
      }
      this.handleHostInboundMessage(
        mySession,
        conn.peer,
        'WEBRTC',
        raw,
        (msg) => this.safeSendRtc(conn, msg),
        () => {
          try {
            conn.close();
          } catch {
            // Ignore close failure
          }
        }
      );
    });

    const handleDisconnect = (): void => {
      this.clearTimer(helloTimer);
      if (mySession !== this.sessionId || this.isDisconnecting) return;
      this.removeHostClient(conn.peer);
    };
    conn.on('close', handleDisconnect);
    conn.on('error', handleDisconnect);
  }

  private handleHostInboundMessage(
    mySession: number,
    senderPeerId: string,
    kind: LinkKind,
    msg: CoOpWireMessage,
    sendFn: (message: CoOpWireMessage) => void,
    closeFn?: () => void
  ): void {
    if (mySession !== this.sessionId || this.isDisconnecting) return;

    if (msg.type === 'HELLO') {
      const link: ClientLink = {
        peerId: senderPeerId,
        kind,
        open: true,
        send: sendFn,
        close: closeFn ?? (() => {}),
      };
      this.registerClientPlayer(link, msg.name);
      return;
    }

    if (msg.type === 'INPUT') {
      if (!this.clientLinks.has(senderPeerId)) return;
      this.callbacks.onClientInput(senderPeerId, msg.packet);
      return;
    }

    if (msg.type === 'PING') {
      sendFn({ type: 'PONG', sentAt: msg.sentAt });
    }
  }

  private handleClientWireMessage(raw: CoOpWireMessage, localPeerId: string): void {
    switch (raw.type) {
      case 'KICK': {
        this.handleClientDisconnect(raw.reason || 'Removed from room.');
        break;
      }
      case 'LOBBY_STATE': {
        this.applyClientLobbyState(raw.state, localPeerId);
        this.callbacks.onLobbyChange(this.getLobbyState());
        break;
      }
      case 'START_MATCH': {
        this.applyClientLobbyState({ ...raw.state, status: 'IN_MATCH' }, localPeerId);
        this.callbacks.onLobbyChange(this.getLobbyState());
        this.callbacks.onMatchStart(this.getLobbyState());
        break;
      }
      case 'SNAPSHOT': {
        this.callbacks.onSnapshot(raw.snapshot);
        break;
      }
      case 'EVENT': {
        this.callbacks.onEvent(raw.event);
        break;
      }
      case 'PING': {
        this.sendToHost({ type: 'PONG', sentAt: raw.sentAt });
        break;
      }
      case 'PONG':
      case 'HELLO':
      case 'INPUT':
        break;
    }
  }

  private handleClientDisconnect(reason: string): void {
    this.cleanupResources();
    this.lobby = {
      ...this.lobby,
      status: 'DISCONNECTED',
      errorMessage: reason,
    };
    this.callbacks.onLobbyChange(this.getLobbyState());
    this.callbacks.onDisconnected(reason);
  }

  public launchMatch(): void {
    if (this.lobby.role !== 'COOP_HOST') return;
    if (this.lobby.status !== 'LOBBY' && this.lobby.status !== 'IN_MATCH') return;

    this.lobby = {
      ...this.lobby,
      status: 'IN_MATCH',
      errorMessage: null,
    };
    const snapshotState = this.getLobbyState();
    this.callbacks.onLobbyChange(snapshotState);
    this.broadcastToClients({ type: 'START_MATCH', state: snapshotState });
    this.callbacks.onMatchStart(this.getLobbyState());
  }

  public sendInput(packet: CoOpInputPacket): void {
    if (this.lobby.role !== 'COOP_CLIENT') return;
    this.sendToHost({ type: 'INPUT', packet });
  }

  public broadcastSnapshot(snapshot: CoOpWorldSnapshot): void {
    if (this.lobby.role !== 'COOP_HOST') return;
    this.broadcastToClients({ type: 'SNAPSHOT', snapshot });
  }

  public broadcastEvent(event: CoOpNetEvent): void {
    if (this.lobby.role !== 'COOP_HOST') return;
    this.broadcastToClients({ type: 'EVENT', event });
  }

  public kickPlayer(peerId: string): void {
    if (this.lobby.role !== 'COOP_HOST') return;
    if (peerId === this.lobby.localPeerId) return;

    const link = this.clientLinks.get(peerId);
    this.clientLinks.delete(peerId);

    const existed = this.lobby.players.some((player) => player.peerId === peerId);
    if (existed) {
      this.lobby = {
        ...this.lobby,
        players: this.lobby.players.filter((player) => player.peerId !== peerId),
      };
    }

    if (link) {
      link.send({ type: 'KICK', reason: 'Removed by host.' });
      link.open = false;
      this.addTimer(() => link.close(), KICK_FLUSH_DELAY_MS);
    }

    if (existed) {
      const nextState = this.getLobbyState();
      this.callbacks.onLobbyChange(nextState);
      this.broadcastToClients({ type: 'LOBBY_STATE', state: nextState });
      this.callbacks.onClientLeft?.(peerId);
    }
  }

  public disconnect(): void {
    this.isDisconnecting = true;
    const prevRole = this.lobby.role;
    const prevRoom = this.lobby.roomCode;
    const prevPeer = this.lobby.localPeerId;
    try {
      this.notifyLeave(prevRole, prevRoom, prevPeer);
      this.cleanupResources();
      this.lobby = this.createIdleState();
      this.callbacks.onLobbyChange(this.getLobbyState());
    } finally {
      this.isDisconnecting = false;
    }
  }

  private registerClientPlayer(link: ClientLink, rawName: string): void {
    const existing = this.lobby.players.find((player) => player.peerId === link.peerId);

    if (existing) {
      const prevLink = this.clientLinks.get(link.peerId);
      if (prevLink && prevLink !== link) {
        prevLink.open = false;
        prevLink.close();
      }
      this.clientLinks.set(link.peerId, link);
      const updatedPlayer: CoOpLobbyPlayer = {
        ...existing,
        name: sanitizePlayerName(rawName, existing.slot),
        ready: true,
      };
      this.lobby = {
        ...this.lobby,
        players: this.lobby.players.map((p) => (p.peerId === link.peerId ? updatedPlayer : p)),
      };
      this.syncLobbyAfterJoin(link, updatedPlayer);
      return;
    }

    if (this.lobby.players.length >= COOP_MAX_PLAYERS) {
      link.send({ type: 'KICK', reason: `Room is full (max ${COOP_MAX_PLAYERS} players).` });
      link.open = false;
      this.addTimer(() => link.close(), KICK_FLUSH_DELAY_MS);
      return;
    }

    const assignedSlot = this.findLowestFreeSlot();
    if (assignedSlot < 0) {
      link.send({ type: 'KICK', reason: `Room is full (max ${COOP_MAX_PLAYERS} players).` });
      link.open = false;
      this.addTimer(() => link.close(), KICK_FLUSH_DELAY_MS);
      return;
    }

    const player: CoOpLobbyPlayer = {
      peerId: link.peerId,
      slot: assignedSlot,
      name: sanitizePlayerName(rawName, assignedSlot),
      color: COOP_SLOT_COLORS[assignedSlot] ?? COOP_SLOT_COLORS[0] ?? '#f4b942',
      isHost: false,
      ready: true,
    };

    this.clientLinks.set(link.peerId, link);
    this.lobby = {
      ...this.lobby,
      players: [...this.lobby.players, player].sort((a, b) => a.slot - b.slot),
    };
    this.syncLobbyAfterJoin(link, player);
  }

  private removeHostClient(peerId: string): void {
    const link = this.clientLinks.get(peerId);
    if (!link) return;
    link.open = false;
    this.clientLinks.delete(peerId);
    this.lobby = {
      ...this.lobby,
      players: this.lobby.players.filter((player) => player.peerId !== peerId),
    };
    const nextState = this.getLobbyState();
    this.callbacks.onLobbyChange(nextState);
    this.broadcastToClients({ type: 'LOBBY_STATE', state: nextState });
    this.callbacks.onClientLeft?.(peerId);
  }

  private syncLobbyAfterJoin(link: ClientLink, player: CoOpLobbyPlayer): void {
    const nextState = this.getLobbyState();
    this.callbacks.onLobbyChange(nextState);
    this.broadcastToClients({ type: 'LOBBY_STATE', state: nextState });

    if (this.lobby.status === 'IN_MATCH') {
      link.send({ type: 'START_MATCH', state: nextState });
      this.callbacks.onClientJoinedMatch?.(player);
    }
  }

  private findLowestFreeSlot(): number {
    const used = new Set(this.lobby.players.map((player) => player.slot));
    for (let slot = 1; slot < COOP_MAX_PLAYERS; slot++) {
      if (!used.has(slot)) {
        return slot;
      }
    }
    return -1;
  }

  private applyClientLobbyState(remoteState: CoOpLobbyState, localPeerId: string): void {
    const localPlayer = remoteState.players.find((player) => player.peerId === localPeerId);
    this.lobby = {
      role: 'COOP_CLIENT',
      status: remoteState.status,
      roomCode: remoteState.roomCode || this.lobby.roomCode,
      localPeerId,
      localSlot: localPlayer ? localPlayer.slot : this.lobby.localSlot,
      players: remoteState.players.map((player) => ({ ...player })),
      errorMessage: remoteState.errorMessage,
      transportLabel: this.lobby.transportLabel ?? remoteState.transportLabel,
      warningMessage: null,
    };
  }

  private sendToHost(message: CoOpWireMessage): void {
    if (this.activeClientMode === 'LOCAL_TAB' && this.channel && this.lobby.roomCode) {
      const env: BroadcastPacketEnvelope = {
        __lockdownCoop: true,
        roomCode: this.lobby.roomCode,
        fromPeerId: this.lobby.localPeerId,
        toPeerId: 'HOST',
        payload: message,
      };
      try {
        this.channel.postMessage(env);
      } catch {
        // Ignore post errors
      }
      return;
    }

    if (this.activeClientMode === 'LAN_RELAY' && this.lobby.roomCode) {
      void this.postRelayMessage(this.lobby.roomCode, this.lobby.localPeerId, 'HOST', message);
      return;
    }

    if (this.hostRtcConnection && this.hostRtcConnection.open) {
      this.safeSendRtc(this.hostRtcConnection, message);
    }
  }

  private broadcastToClients(message: CoOpWireMessage): void {
    let usesLocalTab = false;
    let usesLanRelay = false;

    for (const link of this.clientLinks.values()) {
      if (!link.open) continue;
      if (link.kind === 'LOCAL_TAB') {
        usesLocalTab = true;
      } else if (link.kind === 'LAN_RELAY') {
        usesLanRelay = true;
      } else {
        link.send(message);
      }
    }

    if (usesLocalTab && this.channel && this.lobby.roomCode) {
      const env: BroadcastPacketEnvelope = {
        __lockdownCoop: true,
        roomCode: this.lobby.roomCode,
        fromPeerId: 'HOST',
        toPeerId: '*',
        payload: message,
      };
      try {
        this.channel.postMessage(env);
      } catch {
        // Ignore broadcast errors
      }
    }

    if (usesLanRelay && this.lobby.roomCode) {
      void this.postRelayMessage(this.lobby.roomCode, 'HOST', '*', message);
    }
  }

  private async postRelayMessage(
    roomCode: string,
    fromPeer: string,
    toPeer: string,
    message: CoOpWireMessage
  ): Promise<void> {
    try {
      await fetch(
        `/__coop/send?room=${encodeURIComponent(roomCode)}&from=${encodeURIComponent(fromPeer)}&to=${encodeURIComponent(toPeer)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(message),
          cache: 'no-store',
        }
      );
    } catch {
      // Ignore transient relay write errors
    }
  }

  private safeSendRtc(conn: DataConnection, message: CoOpWireMessage): void {
    if (!conn.open) return;
    try {
      conn.send(message);
    } catch {
      // Ignore send errors while a data channel is tearing down.
    }
  }

  private notifyLeave(role: NetworkRole, roomCode: string, peerId: string): void {
    if (role === 'SOLO' || !roomCode) return;
    const leavePeer = role === 'COOP_HOST' ? 'HOST' : peerId;
    if (this.channel) {
      const env: BroadcastLeaveEnvelope = {
        __lockdownCoopLeave: true,
        roomCode,
        peerId: leavePeer,
      };
      try {
        this.channel.postMessage(env);
      } catch {
        // Ignore post failure
      }
    }
    if (this.relayActive && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        navigator.sendBeacon(
          `/__coop/leave?room=${encodeURIComponent(roomCode)}&peer=${encodeURIComponent(leavePeer)}`
        );
      } catch {
        // Ignore beacon failure
      }
    }
  }

  private registerUnloadHandler(roomCode: string, peerId: string): void {
    if (typeof window === 'undefined') return;
    if (this.unloadListener) {
      window.removeEventListener('beforeunload', this.unloadListener);
    }
    const handler = (): void => {
      this.notifyLeave(this.lobby.role, roomCode, peerId);
    };
    this.unloadListener = handler;
    window.addEventListener('beforeunload', handler);
  }

  private addTimer(callback: () => void, delayMs: number): ReturnType<typeof setTimeout> {
    const id = setTimeout(() => {
      this.pendingTimers.delete(id);
      callback();
    }, delayMs);
    this.pendingTimers.add(id);
    return id;
  }

  private clearTimer(id: ReturnType<typeof setTimeout>): void {
    if (this.pendingTimers.has(id)) {
      clearTimeout(id);
      this.pendingTimers.delete(id);
    }
  }

  private cleanupResources(): void {
    this.sessionId += 1;
    this.activeClientMode = null;
    this.relayActive = false;
    this.relayPollInFlight = false;

    if (typeof window !== 'undefined' && this.unloadListener) {
      window.removeEventListener('beforeunload', this.unloadListener);
      this.unloadListener = null;
    }

    if (this.relayPollTimer !== null) {
      clearInterval(this.relayPollTimer);
      this.relayPollTimer = null;
    }

    if (this.pendingReject) {
      const rejectFn = this.pendingReject;
      this.pendingReject = null;
      rejectFn(new Error('Co-op connection cancelled.'));
    }

    for (const timerId of this.pendingTimers) {
      clearTimeout(timerId);
    }
    this.pendingTimers.clear();

    for (const link of this.clientLinks.values()) {
      link.open = false;
      link.close();
    }
    this.clientLinks.clear();

    if (this.hostRtcConnection) {
      try {
        this.hostRtcConnection.close();
      } catch {
        // Ignore close failure during teardown.
      }
      this.hostRtcConnection = null;
    }

    if (this.channel) {
      try {
        this.channel.close();
      } catch {
        // Ignore channel close failure
      }
      this.channel = null;
    }

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore destroy failure during teardown.
      }
      this.peer = null;
    }
  }
}
