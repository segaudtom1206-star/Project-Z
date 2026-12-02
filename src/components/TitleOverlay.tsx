import { useState } from 'react';
import {
  BookOpen,
  LogIn,
  Maximize2,
  Minimize2,
  Play,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BeginnerTutorialDialog, formatEscapeTime } from './GameModals';

const LOADSCREEN_IMAGE_URL = '/src/assets/images/bo2_prison_loading_screen_1795556782241.jpg';
const LOCKDOWN_LOGO_URL = '/assets/lockdown/logo_lockdown.png';

interface TitleOverlayProps {
  bestWave: number;
  hasEscaped?: boolean;
  bestEscapeSec?: number | null;
  muted: boolean;
  isFullscreen?: boolean;
  onStart: () => void;
  onHostCoOp?: () => void;
  onJoinCoOp?: () => void;
  onToggleMute: () => void;
  onToggleFullscreen?: () => void;
  onUnlockAudio?: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

export function TitleOverlay({
  bestWave,
  hasEscaped,
  bestEscapeSec,
  muted,
  isFullscreen = false,
  onStart,
  onHostCoOp,
  onJoinCoOp,
  onToggleMute,
  onToggleFullscreen,
  onUnlockAudio,
  onUiHover,
  onUiClick,
}: TitleOverlayProps) {
  const [artFailed, setArtFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const showBestEscape = typeof bestEscapeSec === 'number' && bestEscapeSec > 0;

  return (
    <div className="bo2-title-root fixed inset-0 z-20 flex flex-col justify-between gap-3 p-4 sm:p-6 lg:p-8 bg-[#080606] overflow-y-auto overflow-x-hidden">
      {/* Full-bleed Black Ops 2 Zombies Graphic-Novel Comic Loading Screen */}
      <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0a0706]">
        {!artFailed ? (
          <img
            src={LOADSCREEN_IMAGE_URL}
            alt="Black Ops 2 style comic loading screen depicting the burning abandoned Ironwood Penitentiary"
            referrerPolicy="no-referrer"
            onError={() => setArtFailed(true)}
            className="w-full h-full object-cover bo2-loadscreen-art select-none"
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              background:
                'radial-gradient(circle at 22% 78%, rgba(242,100,25,0.28) 0%, rgba(16,10,9,0.96) 58%, #080606 100%)',
            }}
          />
        )}

        {/* Measured BO2 loading-screen corner vignette scrim: preserves comic panels while anchoring contrast */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,6,6,0.72) 0%, rgba(8,6,6,0.12) 26%, rgba(8,6,6,0.16) 54%, rgba(8,6,6,0.92) 88%, rgba(8,6,6,0.98) 100%), linear-gradient(90deg, rgba(8,6,6,0.84) 0%, rgba(8,6,6,0.34) 44%, rgba(8,6,6,0.08) 100%)',
          }}
        />
      </div>

      {/* Top row: BO2 Zombies facility pill + best round + escape badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="inline-flex flex-wrap items-center gap-2 sm:gap-3 px-3 sm:px-4 py-1 sm:py-1.5 [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:py-0.5 bo2-metal-plate bg-[#0f0b0a]/88 border-2 border-[#070505] bo2-comic-badge text-sm sm:text-base md:text-lg [@media(max-height:480px)]:text-xs tracking-[0.14em] text-[#dcd2c4] font-bo2 uppercase">
            <span className="font-bold text-[#f0e8dd]">IRONWOOD PENITENTIARY · ZOMBIES</span>
            <span aria-hidden="true" className="text-[#f26419]">·</span>
            <span className="font-mono-num font-bold text-[#f4b942]">BEST ROUND {bestWave}</span>
          </div>

          {hasEscaped && (
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 sm:px-3.5 sm:py-1.5 [@media(max-height:480px)]:px-2.5 [@media(max-height:480px)]:py-0.5 bg-gradient-to-r from-[#58110c]/95 via-[#2a140d]/95 to-[#160f0b]/95 border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#e5a93c]/60 bo2-comic-badge text-xs sm:text-sm md:text-base font-bo2 font-bold tracking-[0.16em] uppercase text-[#f4b942] shadow-[3px_3px_0_#070505]">
              <Trophy className="w-4 h-4 text-[#f4b942] shrink-0" aria-hidden="true" />
              <span>LOCKDOWN BROKEN</span>
              {showBestEscape && (
                <>
                  <span aria-hidden="true" className="text-[#dc2626]">·</span>
                  <span className="font-mono-num text-[#f0e8dd]">
                    BEST ESCAPE {formatEscapeTime(bestEscapeSec)}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="hidden sm:inline-flex [@media(max-height:480px)]:hidden items-center gap-2 px-3.5 py-1 bg-[#120d0c]/88 border-2 border-[#070505] bo2-comic-badge text-xs md:text-sm font-bo2 font-bold tracking-[0.18em] uppercase text-[#dcd2c4]">
          <span className="w-2 h-2 rounded-full bg-[#dc2626] shadow-[0_0_8px_#f26419]" aria-hidden="true" />
          <span>LOCKDOWN · Ironwood Penitentiary</span>
        </div>
      </div>

      {/* Bottom-left BO2 Zombies Logo & Stacked Action Panel */}
      <div className="mt-auto">
        <div className="max-w-xl pb-1 sm:pb-4 [@media(max-height:480px)]:pb-0.5">
          <div className="inline-block [@media(max-height:480px)]:hidden px-2.5 py-0.5 mb-2 bg-[#160d0b]/90 border-2 border-[#070505] bo2-comic-badge text-xs sm:text-sm font-bo2 font-bold tracking-[0.22em] uppercase text-[#f26419]">
            LOCKDOWN · Ironwood Penitentiary
          </div>

          {!logoFailed ? (
            <img
              src={LOCKDOWN_LOGO_URL}
              alt="LOCKDOWN"
              onError={() => setLogoFailed(true)}
              className="bo2-title-logo h-14 sm:h-20 lg:h-24 w-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.95)] select-none"
            />
          ) : (
            <h1 className="font-bo2 text-5xl sm:text-7xl lg:text-8xl [@media(max-height:480px)]:text-4xl font-bold tracking-[0.1em] uppercase text-[#f0e8dd] leading-[0.86] drop-shadow-[4px_4px_0_#070505]">
              LOCKDOWN
            </h1>
          )}

          <div className="h-[3px] w-60 sm:w-72 mt-2 mb-2 [@media(max-height:480px)]:mt-1 [@media(max-height:480px)]:mb-1 bg-gradient-to-r from-[#dc2626] via-[#f26419] to-transparent" />
          <p className="bo2-title-desc text-sm sm:text-base lg:text-lg text-[#dcd2c4] leading-snug max-w-lg font-bo2 tracking-[0.04em] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
            Survive endless rounds inside the burning cellblocks of Ironwood Penitentiary. Hold the
            barricades, restore main power, and unseal the Containment Pack-a-Punch Vault.
          </p>

          {/* Authentic BO2 Zombies bottom-left vertical stacked action panel */}
          <div className="bo2-title-actions mt-4 flex flex-col gap-2 w-full max-w-[320px]">
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUnlockAudio?.();
                onUiClick?.();
                onStart();
              }}
              className="bo2-menu-btn w-full flex items-center justify-between px-5 py-2.5 font-bo2 text-xl sm:text-2xl font-bold tracking-[0.16em] uppercase bg-gradient-to-r from-[#b81b14] via-[#d92b18] to-[#c93f14] hover:from-[#d9261b] hover:to-[#f26419] active:translate-y-[1px] text-[#fff8f0] border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#ff7a29]/75 shadow-[4px_4px_0_#070505,0_0_24px_rgba(242,100,25,0.42)] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f26419]"
            >
              <span>PLAY SOLO</span>
              <Play className="w-5 h-5 fill-current text-[#f4b942]" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUnlockAudio?.();
                  onUiClick?.();
                  onHostCoOp?.();
                }}
                className="bo2-menu-btn bo2-metal-plate flex items-center justify-between px-3 py-2 font-bo2 text-sm sm:text-base font-bold tracking-[0.12em] uppercase bg-[#14100f]/92 hover:bg-[#1f1614] text-[#f0e8dd] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#f26419] hover:border-l-[#f4b942] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f26419]"
              >
                <span>HOST CO-OP</span>
                <Users className="w-4 h-4 text-[#f26419] shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUnlockAudio?.();
                  onUiClick?.();
                  onJoinCoOp?.();
                }}
                className="bo2-menu-btn bo2-metal-plate flex items-center justify-between px-3 py-2 font-bo2 text-sm sm:text-base font-bold tracking-[0.12em] uppercase bg-[#14100f]/92 hover:bg-[#1f1614] text-[#f0e8dd] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#e5a93c] hover:border-l-[#f26419] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f26419]"
              >
                <span>JOIN CO-OP</span>
                <LogIn className="w-4 h-4 text-[#f4b942] shrink-0" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUnlockAudio?.();
                onUiClick?.();
                setTutorialOpen(true);
              }}
              className="bo2-menu-btn bo2-metal-plate w-full flex items-center justify-between px-5 py-2 font-bo2 text-base sm:text-lg font-bold tracking-[0.14em] uppercase bg-[#14100f]/92 hover:bg-[#1f1614] text-[#f4b942] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#e5a93c] hover:border-l-[#f26419] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f26419]"
            >
              <span>HOW TO PLAY</span>
              <BookOpen className="w-4 h-4 text-[#f4b942]" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUnlockAudio?.();
                  onUiClick?.();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="bo2-menu-btn bo2-metal-plate flex items-center justify-between px-3 py-2 font-bo2 text-sm sm:text-base font-bold tracking-[0.12em] uppercase bg-[#14100f]/92 hover:bg-[#1f1614] text-[#f0e8dd] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#f26419] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f26419]"
              >
                <span>{muted ? 'AUDIO OFF' : 'AUDIO ON'}</span>
                {muted ? (
                  <VolumeX className="w-4 h-4 text-[#dc2626] shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#f26419] shrink-0" aria-hidden="true" />
                )}
              </button>

              {onToggleFullscreen && (
                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={() => {
                    onUnlockAudio?.();
                    onUiClick?.();
                    onToggleFullscreen();
                  }}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  aria-pressed={isFullscreen}
                  className={`bo2-menu-btn bo2-metal-plate flex items-center justify-between px-3 py-2 font-bo2 text-sm sm:text-base font-bold tracking-[0.12em] uppercase bg-[#14100f]/92 hover:bg-[#1f1614] hover:text-white border-2 border-[#070505] border-l-4 shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f26419] ${
                    isFullscreen
                      ? 'text-[#f4b942] border-l-[#f4b942]'
                      : 'text-[#f0e8dd] border-l-[#5a3b2c] hover:border-l-[#f4b942]'
                  }`}
                >
                  <span>{isFullscreen ? 'EXIT FULL' : 'FULLSCREEN'}</span>
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4 text-[#f4b942] shrink-0" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="w-4 h-4 text-[#f4b942] shrink-0" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>

            <span className="[@media(max-height:480px)]:hidden text-xs font-bo2 tracking-[0.18em] uppercase text-[#b8a79a] pl-1">
              Press Enter or Space to Deploy
            </span>
          </div>
        </div>

        {/* Bottom single flat BO2 loading-screen weapon & controls footer strip */}
        <div className="bo2-title-footer flex flex-wrap items-center justify-between gap-2 sm:gap-4 border-t-2 border-[#422a20]/90 pt-2.5 text-xs sm:text-sm tracking-[0.1em] sm:tracking-[0.12em] uppercase text-[#dcd2c4] font-bo2">
          <span>
            WASD / ZQSD Move · Shift Sprint · V/RMB Knife · G Frag · R Reload · 1-2 Weapons · F/E Interact · Tab Tactical Map · Esc Pause
          </span>
          <span className="text-[#f4b942] font-bold">AN-94 · HAMR · RAY GUN · BLUNDERGAT</span>
        </div>
      </div>

      <BeginnerTutorialDialog
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        onUiHover={onUiHover}
        onUiClick={onUiClick}
      />
    </div>
  );
}
