import { useEffect, useState } from 'react';
import { Check, Copy, LogIn, Play, Radio, ShieldAlert, UserX, Users, X } from 'lucide-react';
import { CoOpLobbyPlayer, CoOpLobbyState } from '../game/types';

export interface CoOpLobbyModalProps {
  open: boolean;
  mode: 'HOST' | 'JOIN' | null;
  lobby: CoOpLobbyState;
  playerName: string;
  onChangePlayerName: (name: string) => void;
  onStartHost: () => void;
  onJoinRoom: (roomCode: string) => void;
  onLaunchMatch: () => void;
  onKickPlayer: (peerId: string) => void;
  onClose: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

const SLOT_INDICES = [0, 1, 2, 3] as const;

function getStatusBadge(status: CoOpLobbyState['status']): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'LOBBY':
      return {
        label: 'LOBBY READY',
        className: 'bg-[#2a1d0b] text-[#f4b942] border-[#f4b942]/70',
      };
    case 'CREATING':
      return {
        label: 'CREATING ROOM',
        className: 'bg-[#2b1409] text-[#f26419] border-[#f26419]/70',
      };
    case 'CONNECTING':
      return {
        label: 'CONNECTING',
        className: 'bg-[#2b1409] text-[#f26419] border-[#f26419]/70',
      };
    case 'IN_MATCH':
      return {
        label: 'IN MATCH',
        className: 'bg-[#2a1d0b] text-[#f4b942] border-[#f4b942]/70',
      };
    case 'DISCONNECTED':
      return {
        label: 'DISCONNECTED',
        className: 'bg-[#2a0b0b] text-[#ef4444] border-[#dc2626]/80',
      };
    case 'ERROR':
      return {
        label: 'CONNECTION ERROR',
        className: 'bg-[#2a0b0b] text-[#ef4444] border-[#dc2626]/80',
      };
    default:
      return {
        label: 'STANDBY',
        className: 'bg-[#1a1311] text-[#b8a79a] border-[#4a3529]',
      };
  }
}

export function CoOpLobbyModal({
  open,
  mode,
  lobby,
  playerName,
  onChangePlayerName,
  onStartHost,
  onJoinRoom,
  onLaunchMatch,
  onKickPlayer,
  onClose,
  onUiHover,
  onUiClick,
}: CoOpLobbyModalProps) {
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopied(false);
    }
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => {
      setCopied(false);
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!open) {
    return null;
  }

  const effectiveMode: 'HOST' | 'JOIN' =
    mode ?? (lobby.role === 'COOP_CLIENT' ? 'JOIN' : 'HOST');
  const statusBadge = getStatusBadge(lobby.status);
  const canJoinInput =
    effectiveMode === 'JOIN' &&
    (lobby.status === 'IDLE' || lobby.status === 'ERROR' || lobby.status === 'DISCONNECTED');
  const canCreateHost =
    effectiveMode === 'HOST' &&
    (lobby.status === 'IDLE' || lobby.status === 'ERROR' || lobby.status === 'DISCONNECTED');
  const showRoomCodeBadge =
    effectiveMode === 'HOST' ||
    lobby.status === 'LOBBY' ||
    lobby.status === 'IN_MATCH' ||
    Boolean(lobby.roomCode);

  const usesZeroBasedSlots = lobby.players.some((p) => p.slot === 0);
  const getSlotPlayer = (idx: number): CoOpLobbyPlayer | undefined => {
    const targetSlot = usesZeroBasedSlots ? idx : idx + 1;
    return lobby.players.find((p) => p.slot === targetSlot);
  };

  const handleCopyCode = async () => {
    if (!lobby.roomCode) return;
    onUiClick?.();
    try {
      await navigator.clipboard.writeText(lobby.roomCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleJoinSubmit = () => {
    const trimmed = roomCodeInput.trim().toUpperCase();
    if (!trimmed) return;
    onUiClick?.();
    onJoinRoom(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070505]/88 backdrop-blur-[2px] p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Co-Op Survival Lobby"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onUiClick?.();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-3xl bo2-metal-plate bg-[#0e0a09]/98 border-2 border-[#070505] ring-1 ring-[#5a3b2c] shadow-[10px_10px_0_#070505,0_0_54px_rgba(242,100,25,0.24)] relative overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Top fiery BO2 ember/gold accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#f4b942] shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-6 pt-3.5 pb-3 border-b border-[#2e1f19] bg-[#0a0706]/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-xs font-bo2 font-bold tracking-[0.22em] uppercase text-[#f26419] flex items-center gap-2">
              {effectiveMode === 'HOST' ? (
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>CO-OP SURVIVAL STAGING · IRONWOOD PENITENTIARY</span>
            </div>
            <h2 className="font-bo2 text-2xl sm:text-3xl font-bold tracking-[0.14em] uppercase text-[#f0e8dd] leading-none mt-1 drop-shadow-[2px_2px_0_#070505]">
              {effectiveMode === 'HOST' ? 'HOST CO-OP CELLBLOCK' : 'JOIN CO-OP CELLBLOCK'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lobby.transportLabel && (
              <span className="px-2 py-1 text-[11px] font-bo2 font-bold tracking-[0.14em] uppercase border bg-[#17110e] text-[#dcd2c4] border-[#5a3b2c]">
                {lobby.transportLabel}
              </span>
            )}
            <span
              className={`px-2.5 py-1 text-xs font-bo2 font-bold tracking-[0.16em] uppercase border ${statusBadge.className}`}
            >
              {statusBadge.label}
            </span>
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUiClick?.();
                onClose();
              }}
              aria-label="Close Co-op lobby"
              className="bo2-menu-btn px-3 py-1.5 flex items-center gap-1.5 font-bo2 text-sm font-bold tracking-[0.14em] uppercase bg-[#1a1311] hover:bg-[#2a1b17] text-[#f0e8dd] border-2 border-[#070505] border-l-4 border-l-[#dc2626] cursor-pointer"
            >
              <X className="w-4 h-4 text-[#ef4444]" aria-hidden="true" />
              <span>CLOSE</span>
            </button>
          </div>
        </div>

        {/* Scrollable Lobby Body */}
        <div className="p-4 sm:p-5 overflow-y-auto bo2-map-scroll flex flex-col gap-4">
          {/* Identity & Room Code Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Callsign Input */}
            <div className="bg-[#120d0c]/90 border-2 border-[#070505] ring-1 ring-[#3d2920] p-3.5 shadow-[3px_3px_0_#070505]">
              <label
                htmlFor="coop-callsign-input"
                className="block text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#f4b942] mb-1.5"
              >
                INMATE CALLSIGN
              </label>
              <input
                id="coop-callsign-input"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => onChangePlayerName(e.target.value)}
                placeholder="INMATE 01"
                className="w-full px-3 py-2 bg-[#080606] border-2 border-[#070505] ring-1 ring-[#4a3226] focus:ring-[#f26419] focus:outline-none font-bo2 text-lg font-bold tracking-[0.12em] uppercase text-[#f0e8dd] placeholder:text-[#5c4d43]"
              />
              <div className="mt-1.5 text-[11px] font-bo2 tracking-[0.12em] uppercase text-[#9e9086]">
                MAX 14 CHARACTERS · SHOWN TO SQUADMATES
              </div>
            </div>

            {/* Room Code / Connection Panel */}
            <div className="bg-[#120d0c]/90 border-2 border-[#070505] ring-1 ring-[#3d2920] p-3.5 shadow-[3px_3px_0_#070505] flex flex-col justify-between">
              {canJoinInput ? (
                <div>
                  <label
                    htmlFor="coop-room-code-input"
                    className="block text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#f4b942] mb-1.5"
                  >
                    ENTER ROOM CODE
                  </label>
                  <div className="flex items-stretch gap-2">
                    <input
                      id="coop-room-code-input"
                      type="text"
                      maxLength={16}
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleJoinSubmit();
                        }
                      }}
                      placeholder="IRON-XXXX"
                      className="flex-1 min-w-0 px-3 py-2 bg-[#080606] border-2 border-[#070505] ring-1 ring-[#4a3226] focus:ring-[#f26419] focus:outline-none font-mono-num text-lg font-bold tracking-[0.16em] uppercase text-[#f4b942] placeholder:text-[#5c4d43]"
                    />
                    <button
                      type="button"
                      disabled={!roomCodeInput.trim()}
                      onMouseEnter={() => onUiHover?.()}
                      onClick={handleJoinSubmit}
                      className="bo2-menu-btn px-4 py-2 flex items-center gap-1.5 font-bo2 text-base font-bold tracking-[0.14em] uppercase bg-gradient-to-r from-[#b81b14] to-[#d93218] hover:from-[#d9261b] hover:to-[#f26419] disabled:opacity-45 disabled:cursor-not-allowed text-[#fff8f0] border-2 border-[#070505] border-l-4 border-l-[#f4b942] cursor-pointer whitespace-nowrap"
                    >
                      <LogIn className="w-4 h-4 text-[#f4b942]" aria-hidden="true" />
                      <span>JOIN ROOM</span>
                    </button>
                  </div>
                </div>
              ) : effectiveMode === 'JOIN' && lobby.status === 'CONNECTING' ? (
                <div className="flex flex-col justify-center h-full">
                  <div className="text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#f26419] mb-1">
                    ESTABLISHING P2P LINK
                  </div>
                  <div className="px-3 py-2.5 bg-[#080606] border-2 border-[#070505] ring-1 ring-[#f26419]/60 font-bo2 text-lg font-bold tracking-[0.16em] uppercase text-[#f4b942] bo2-pap-pulse">
                    CONNECTING...
                  </div>
                </div>
              ) : showRoomCodeBadge ? (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#f4b942]">
                      ACTIVE ROOM CODE
                    </span>
                    {lobby.status === 'CREATING' && (
                      <span className="text-[11px] font-bo2 font-bold tracking-[0.14em] uppercase text-[#f26419]">
                        OPENING SIGNAL...
                      </span>
                    )}
                  </div>
                  <div className="flex items-stretch gap-2">
                    <div className="flex-1 min-w-0 px-3 py-2 bg-[#080606] border-2 border-[#070505] ring-1 ring-[#5a3b2c] font-mono-num text-xl font-bold tracking-[0.2em] uppercase text-[#f4b942] flex items-center justify-between truncate">
                      <span>{lobby.roomCode || 'GENERATING...'}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!lobby.roomCode}
                      onMouseEnter={() => onUiHover?.()}
                      onClick={() => void handleCopyCode()}
                      className="bo2-menu-btn px-3.5 py-2 flex items-center gap-1.5 font-bo2 text-sm font-bold tracking-[0.14em] uppercase bg-[#1a1311] hover:bg-[#261b18] disabled:opacity-45 disabled:cursor-not-allowed text-[#f0e8dd] border-2 border-[#070505] border-l-4 border-l-[#f4b942] cursor-pointer whitespace-nowrap"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4 text-[#f4b942]" aria-hidden="true" />
                          <span className="text-[#f4b942]">COPIED!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-[#f26419]" aria-hidden="true" />
                          <span>COPY CODE</span>
                        </>
                      )}
                    </button>
                  </div>
                  {canCreateHost && (
                    <button
                      type="button"
                      onMouseEnter={() => onUiHover?.()}
                      onClick={() => {
                        onUiClick?.();
                        onStartHost();
                      }}
                      className="bo2-menu-btn mt-2 w-full py-1.5 px-3 font-bo2 text-sm font-bold tracking-[0.14em] uppercase bg-[#1f1512] hover:bg-[#2c1c17] text-[#f4b942] border-2 border-[#070505] border-l-4 border-l-[#f26419] cursor-pointer"
                    >
                      CREATE ROOM
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col justify-center h-full">
                  <div className="text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#9e9086] mb-1">
                    ROOM CHANNEL
                  </div>
                  <div className="px-3 py-2 bg-[#080606] border-2 border-[#070505] font-bo2 text-base tracking-[0.14em] uppercase text-[#b8a79a]">
                    AWAITING CONNECTION...
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Warning / Error Banners */}
          {lobby.warningMessage && !lobby.errorMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 px-3.5 py-2 bg-[#231708]/95 border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#f4b942]/45 shadow-[3px_3px_0_#070505]"
            >
              <Radio className="w-4 h-4 text-[#f4b942] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-bo2 text-xs sm:text-sm font-bold tracking-[0.11em] uppercase text-[#fde68a]">
                {lobby.warningMessage}
              </span>
            </div>
          )}

          {lobby.errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-4 py-2.5 bg-[#2a0b0b]/95 border-2 border-[#070505] border-l-4 border-l-[#dc2626] ring-1 ring-[#dc2626]/50 shadow-[3px_3px_0_#070505]"
            >
              <ShieldAlert className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" aria-hidden="true" />
              <span className="font-bo2 text-sm font-bold tracking-[0.12em] uppercase text-[#fecaca]">
                {lobby.errorMessage}
              </span>
            </div>
          )}

          {/* 4 Inmate Slots Roster */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bo2 font-bold tracking-[0.2em] uppercase text-[#b8a79a]">
                CELLBLOCK MANIFEST (1–4 INMATES)
              </span>
              <span className="font-mono-num text-xs font-bold tracking-[0.14em] uppercase text-[#f4b942]">
                {lobby.players.length}/4 CONNECTED
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SLOT_INDICES.map((slotIdx) => {
                const slotLabel = `SLOT 0${slotIdx + 1}`;
                const player = getSlotPlayer(slotIdx);

                if (!player) {
                  return (
                    <div
                      key={slotLabel}
                      className="flex items-center justify-between gap-3 px-3.5 py-3 bg-[#0a0706]/85 border-2 border-[#070505] border-l-4 border-l-[#33231c] ring-1 ring-[#241813]"
                    >
                      <div className="min-w-0">
                        <div className="font-mono-num text-[11px] font-bold tracking-[0.18em] uppercase text-[#6e5e54]">
                          {slotLabel}
                        </div>
                        <div className="font-bo2 text-sm font-bold tracking-[0.12em] uppercase text-[#7c6b60] truncate mt-0.5">
                          OPEN INMATE SLOT — WAITING FOR CONNECTION
                        </div>
                      </div>
                    </div>
                  );
                }

                const isLocal =
                  (lobby.localPeerId !== '' && player.peerId === lobby.localPeerId) ||
                  (lobby.localPeerId === '' && player.slot === lobby.localSlot);
                const canKick = lobby.role === 'COOP_HOST' && !player.isHost;

                return (
                  <div
                    key={player.peerId || slotLabel}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#16100e]/95 border-2 border-[#070505] border-l-4 ring-1 ring-[#4a3224] shadow-[3px_3px_0_#070505]"
                    style={{ borderLeftColor: player.color || '#f26419' }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-[11px] font-bold tracking-[0.18em] uppercase text-[#a8988d]">
                          {slotLabel}
                        </span>
                        {player.isHost && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bo2 font-bold tracking-[0.14em] uppercase bg-[#2a1d0b] text-[#f4b942] border border-[#f4b942]/70 leading-none">
                            HOST
                          </span>
                        )}
                        {isLocal && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bo2 font-bold tracking-[0.14em] uppercase bg-[#33160a] text-[#f26419] border border-[#f26419]/80 leading-none">
                            YOU
                          </span>
                        )}
                        <span className="px-1.5 py-0.5 text-[10px] font-bo2 font-bold tracking-[0.14em] uppercase bg-[#1a1311] text-[#dcd2c4] border border-[#3d2920] leading-none">
                          CONNECTED
                        </span>
                      </div>

                      <div className="mt-1 flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 shrink-0 border border-[#070505]"
                          style={{ backgroundColor: player.color || '#f26419' }}
                          aria-hidden="true"
                        />
                        <span className="font-bo2 text-lg font-bold tracking-[0.12em] uppercase text-[#f0e8dd] truncate leading-none">
                          {player.name}
                        </span>
                      </div>
                    </div>

                    {canKick && (
                      <button
                        type="button"
                        onMouseEnter={() => onUiHover?.()}
                        onClick={() => {
                          onUiClick?.();
                          onKickPlayer(player.peerId);
                        }}
                        className="px-2.5 py-1.5 flex items-center gap-1 font-bo2 text-xs font-bold tracking-[0.14em] uppercase bg-[#260c0b] hover:bg-[#4a1210] text-[#fecaca] border border-[#070505] ring-1 ring-[#dc2626]/70 cursor-pointer shrink-0 transition-colors"
                        title={`Kick ${player.name}`}
                      >
                        <UserX className="w-3.5 h-3.5 text-[#ef4444]" aria-hidden="true" />
                        <span>KICK</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="px-5 sm:px-6 py-4 border-t border-[#2e1f19] bg-[#0a0706]/95 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onMouseEnter={() => onUiHover?.()}
            onClick={() => {
              onUiClick?.();
              onClose();
            }}
            className="bo2-menu-btn px-5 py-2.5 font-bo2 text-lg font-bold tracking-[0.14em] uppercase bg-[#181210] hover:bg-[#261b18] text-[#dcd2c4] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#dc2626] cursor-pointer"
          >
            LEAVE / CANCEL
          </button>

          {lobby.role === 'COOP_HOST' ? (
            <button
              type="button"
              disabled={lobby.status !== 'LOBBY'}
              onMouseEnter={() => {
                if (lobby.status === 'LOBBY') onUiHover?.();
              }}
              onClick={() => {
                onUiClick?.();
                onLaunchMatch();
              }}
              className="bo2-menu-btn flex-1 sm:flex-none flex items-center justify-center gap-2.5 px-7 py-2.5 font-bo2 text-xl font-bold tracking-[0.16em] uppercase bg-gradient-to-r from-[#b81b14] via-[#d92818] to-[#c93f14] hover:from-[#d9261b] hover:to-[#f26419] disabled:opacity-45 disabled:cursor-not-allowed text-[#fff8f0] border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#ff7a29]/75 shadow-[4px_4px_0_#070505,0_0_22px_rgba(242,100,25,0.38)] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current text-[#f4b942]" aria-hidden="true" />
              <span>LAUNCH CO-OP MATCH</span>
            </button>
          ) : lobby.role === 'COOP_CLIENT' && lobby.status === 'LOBBY' ? (
            <div className="px-4 py-2 bg-[#140e0c] border-2 border-[#070505] border-l-4 border-l-[#f4b942] font-bo2 text-base font-bold tracking-[0.16em] uppercase text-[#f4b942] bo2-pap-pulse">
              WAITING FOR HOST TO LAUNCH MATCH...
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
