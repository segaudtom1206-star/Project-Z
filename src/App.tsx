import { useCallback, useEffect, useRef, useState } from 'react';
import { CoOpLobbyModal } from './components/CoOpLobbyModal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { OrientationGuard } from './components/OrientationGuard';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { IronblockEngine } from './game/engine';
import {
  AudioMixerSettings,
  ComicBurstMode,
  CoOpLobbyState,
  HudSnapshot,
  PerformanceMode,
  TouchControlsMode,
  WeaponId,
} from './game/types';
import { createInitialWeaponsState } from './game/weapons';

const TOUCH_CONTROLS_STORAGE_KEY = 'lockdown_touch_controls_v1';
const PERF_MODE_STORAGE_KEY = 'lockdown_perf_mode_v1';

function readStoredTouchMode(): TouchControlsMode {
  if (typeof window === 'undefined') return 'AUTO';
  try {
    const raw = window.localStorage.getItem(TOUCH_CONTROLS_STORAGE_KEY);
    if (raw === 'AUTO' || raw === 'ON' || raw === 'OFF') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'AUTO';
}

function readStoredPerfMode(): PerformanceMode {
  if (typeof window === 'undefined') return 'AUTO';
  try {
    const raw = window.localStorage.getItem(PERF_MODE_STORAGE_KEY);
    if (raw === 'AUTO' || raw === 'HIGH' || raw === 'MOBILE_PERF') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'AUTO';
}

function detectCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

interface WebKitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => Promise<void> | void;
}

interface WebKitElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

interface WebKitNavigator extends Navigator {
  standalone?: boolean;
}

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: string) => Promise<void>;
};

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const wkDoc = document as WebKitDocument;
  return document.fullscreenElement ?? wkDoc.webkitFullscreenElement ?? null;
}

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const wkNav = window.navigator as WebKitNavigator;
  if (wkNav.standalone) return true;
  if (typeof window.matchMedia === 'function') {
    return (
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: standalone)').matches
    );
  }
  return false;
}

function canUseFullscreenApi(): boolean {
  if (typeof document === 'undefined') return false;
  const wkDoc = document as WebKitDocument;
  const root = document.documentElement as WebKitElement;
  return Boolean(
    document.fullscreenEnabled ||
      wkDoc.webkitFullscreenEnabled ||
      typeof root.requestFullscreen === 'function' ||
      typeof root.webkitRequestFullscreen === 'function'
  );
}

const INITIAL_LOBBY: CoOpLobbyState = {
  role: 'SOLO',
  status: 'IDLE',
  roomCode: '',
  localPeerId: '',
  localSlot: 0,
  players: [],
  errorMessage: null,
};

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE_MENU',
  hp: 100,
  maxHp: 100,
  hpStateLabel: 'STEADY',
  points: 500,
  totalPointsEarned: 500,
  scoreTicks: [],
  wave: 1,
  waveState: 'ACTIVE',
  intermissionSeconds: 0,
  roundAnimPhase: 'IDLE',
  roundAnimProgress: 1,
  zombiesRemaining: 0,
  kills: 0,
  gibs: 0,
  bestWave: 1,
  sectorName: 'CENTRAL ROTUNDA',
  activeWeaponId: 'M1911',
  weapons: createInitialWeaponsState(),
  reloading: false,
  reloadProgress: 0,
  nearbyCrate: null,
  statusBanner: null,
  muted: false,
  damageFlash: 0,
  activePerks: [],
  activePowerUps: [],
  doublePointsActive: false,
  instaKillActive: false,
  audioMixer: {
    master: 0.85,
    music: 0.65,
    sfx: 0.88,
    vox: 0.92,
    reverb: 0.68,
  },
  loadout: ['M1911'],
  waveType: 'NORMAL',
  powerOn: false,
  grenades: 4,
  maxGrenades: 4,
  grenadeCookRatio: 0,
  stamina: 1,
  isSprinting: false,
  isDowned: false,
  reviveProgress: 0,
  quickReviveUsesLeft: 3,
  nukeFlashAlpha: 0,
  hitmarker: null,
  damageIndicators: [],
  fireSaleActive: false,
  dogRoundFog: 0,
  mapOpen: false,
  fusesCollected: 0,
  fusesTotal: 3,
  vaultOpen: false,
  secretsFound: 0,
  secretsTotal: 2,
  sectorBanner: null,
  escapeQuest: {
    stage: 'LOCKED_VAULT',
    hasMasterKey: false,
    relaysCompleted: 0,
    relaysTotal: 3,
    holdoutRemaining: 75,
    holdoutDuration: 75,
    extractProgress: 0,
    objectiveHeadline: 'Unlock Containment PaP Vault (3 Fuses)',
    endlessRewardActive: false,
  },
  runElapsedSec: 0,
  bestEscapeSec: null,
  hasEscaped: false,
  networkRole: 'SOLO',
  roomCode: '',
  coopPlayers: [],
  isSpectating: false,
  spectatingTargetName: null,
  bleedoutRatio: 0,
  maxPerkSlots: 4,
  monkeyBombs: 0,
  maxMonkeyBombs: 3,
  monkeyBombsUnlocked: false,
  activeAmmoMod: null,
  ammoModReadyRatio: 1,
  brownoutActive: false,
  brownoutRemaining: 0,
  brownoutWarning: false,
  comicBurstMode: 'FULL',
  activePings: [],
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<IronblockEngine | null>(null);
  const hudRecoilRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lobby, setLobby] = useState<CoOpLobbyState>(INITIAL_LOBBY);
  const [coopModalMode, setCoopModalMode] = useState<'HOST' | 'JOIN' | null>(null);
  const [playerName, setPlayerName] = useState<string>('INMATE 01');

  const [isCoarsePointer, setIsCoarsePointer] = useState<boolean>(() => detectCoarsePointer());
  const [touchControlsMode, setTouchControlsMode] = useState<TouchControlsMode>(() =>
    readStoredTouchMode()
  );
  const [performanceMode, setPerformanceMode] = useState<PerformanceMode>(() =>
    readStoredPerfMode()
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => Boolean(getFullscreenElement()) || isStandaloneDisplay()
  );
  const [fullscreenHint, setFullscreenHint] = useState<string | null>(null);
  const fullscreenHintTimerRef = useRef<number | null>(null);

  const touchControlsActive =
    touchControlsMode === 'ON' || (touchControlsMode === 'AUTO' && isCoarsePointer);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFs = () => {
      setIsFullscreen(Boolean(getFullscreenElement()) || isStandaloneDisplay());
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
      if (fullscreenHintTimerRef.current !== null) {
        window.clearTimeout(fullscreenHintTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(pointer: coarse)');
    const onChange = (e: MediaQueryListEvent) => setIsCoarsePointer(e.matches);
    setIsCoarsePointer(mql.matches);
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(TOUCH_CONTROLS_STORAGE_KEY, touchControlsMode);
    } catch {
      // Ignore storage write errors
    }
  }, [touchControlsMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PERF_MODE_STORAGE_KEY, performanceMode);
    } catch {
      // Ignore storage write errors
    }
    engineRef.current?.setPerformanceMode(performanceMode);
  }, [performanceMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new IronblockEngine(canvas, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onLobbyUpdate: (nextLobby) => {
        setLobby(nextLobby);
      },
      onRecoilFrame: (x, y, rotDeg, trauma) => {
        const el = hudRecoilRef.current;
        if (!el) return;
        const microScale = 1 + trauma * 0.012;
        el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg) scale(${microScale.toFixed(4)})`;
      },
    });

    engine.setPerformanceMode(performanceMode);
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const unlock = () => {
      engineRef.current?.unlockAudioFromGesture();
    };
    window.addEventListener('pointerdown', unlock, { passive: true, once: true });
    window.addEventListener('touchstart', unlock, { passive: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
    };
  }, []);

  useEffect(() => {
    if (hud.phase !== 'TITLE_MENU' && coopModalMode !== null) {
      setCoopModalMode(null);
    }
  }, [hud.phase, coopModalMode]);

  const handleUnlockAudio = useCallback(() => {
    engineRef.current?.unlockAudioFromGesture();
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startNewGame();
  }, []);

  const handleHostCoOp = useCallback(() => {
    setCoopModalMode('HOST');
    void engineRef.current?.hostCoOpRoom(playerName).catch(() => {});
  }, [playerName]);

  const handleJoinCoOp = useCallback(() => {
    setCoopModalMode('JOIN');
  }, []);

  const handleStartHost = useCallback(() => {
    void engineRef.current?.hostCoOpRoom(playerName).catch(() => {});
  }, [playerName]);

  const handleJoinRoom = useCallback(
    (roomCode: string) => {
      void engineRef.current?.joinCoOpRoom(roomCode, playerName).catch(() => {});
    },
    [playerName]
  );

  const handleLaunchCoOp = useCallback(() => {
    engineRef.current?.launchCoOpMatch();
  }, []);

  const handleKickPlayer = useCallback((peerId: string) => {
    engineRef.current?.kickCoOpPlayer(peerId);
  }, []);

  const handleCloseCoOpModal = useCallback(() => {
    setCoopModalMode(null);
    if (hud.phase === 'TITLE_MENU') {
      engineRef.current?.leaveCoOpLobby();
    }
  }, [hud.phase]);

  const handleLeaveCoOp = useCallback(() => {
    setCoopModalMode(null);
    engineRef.current?.leaveCoOpMatch();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleTogglePause = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleToggleMute = useCallback(() => {
    engineRef.current?.toggleMute();
  }, []);

  const handleToggleMap = useCallback(() => {
    engineRef.current?.toggleMap();
  }, []);

  const handleAudioMixerChange = useCallback((partial: Partial<AudioMixerSettings>) => {
    engineRef.current?.setAudioMixer(partial);
  }, []);

  const handleAudioMixerReset = useCallback(() => {
    engineRef.current?.resetAudioMixer();
  }, []);

  const handleSelectWeapon = useCallback((id: WeaponId) => {
    engineRef.current?.selectWeapon(id);
  }, []);

  const handleMainMenu = useCallback(() => {
    engineRef.current?.returnToTitleMenu();
  }, []);

  const handleContinueEndless = useCallback(() => {
    engineRef.current?.continueEndlessAfterEscape();
  }, []);

  const handleCloseMap = useCallback(() => {
    engineRef.current?.closeMap();
  }, []);

  const handleUiHover = useCallback(() => {
    engineRef.current?.playUiHover();
  }, []);

  const handleUiClick = useCallback(() => {
    engineRef.current?.playUiClick();
  }, []);

  const handleVirtualMove = useCallback((x: number, y: number, sprinting: boolean) => {
    engineRef.current?.setVirtualMove(x, y, sprinting);
  }, []);

  const handleVirtualAim = useCallback((x: number, y: number, autoFire: boolean) => {
    engineRef.current?.setVirtualAim(x, y, autoFire);
  }, []);

  const handleReleaseVirtualAim = useCallback(() => {
    engineRef.current?.releaseVirtualAim();
  }, []);

  const handleVirtualInteractHeld = useCallback((held: boolean) => {
    engineRef.current?.setVirtualInteractHeld(held);
  }, []);

  const handleVirtualGrenadeHeld = useCallback((held: boolean) => {
    engineRef.current?.setVirtualGrenadeHeld(held);
  }, []);

  const handleVirtualReload = useCallback(() => {
    engineRef.current?.triggerVirtualAction('RELOAD');
  }, []);

  const handleVirtualKnife = useCallback(() => {
    engineRef.current?.triggerVirtualAction('KNIFE');
  }, []);

  const handleVirtualSwapWeapon = useCallback(() => {
    engineRef.current?.triggerVirtualAction('WEAPON_NEXT');
  }, []);

  const handleVirtualMonkey = useCallback(() => {
    engineRef.current?.triggerVirtualAction('MONKEY_THROW');
  }, []);

  const handleVirtualPing = useCallback(() => {
    engineRef.current?.triggerVirtualAction('PING');
  }, []);

  const handleChangeComicBurstMode = useCallback((mode: ComicBurstMode) => {
    engineRef.current?.setComicBurstMode(mode);
  }, []);

  const handleCycleSpectate = useCallback(() => {
    engineRef.current?.cycleSpectateTarget();
  }, []);

  const showFullscreenHint = useCallback((msg: string) => {
    setFullscreenHint(msg);
    if (fullscreenHintTimerRef.current !== null) {
      window.clearTimeout(fullscreenHintTimerRef.current);
    }
    fullscreenHintTimerRef.current = window.setTimeout(() => {
      setFullscreenHint(null);
      fullscreenHintTimerRef.current = null;
    }, 4500);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    engineRef.current?.unlockAudioFromGesture();
    if (isStandaloneDisplay() && !getFullscreenElement()) {
      showFullscreenHint('Already running in installed Fullscreen PWA mode.');
      return;
    }
    if (!canUseFullscreenApi()) {
      showFullscreenHint('iOS Safari: tap Share → Add to Home Screen for true Fullscreen.');
      return;
    }

    const wkDoc = document as WebKitDocument;
    const root = document.documentElement as WebKitElement;
    try {
      if (getFullscreenElement()) {
        if (typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        } else {
          await wkDoc.webkitExitFullscreen?.();
        }
      } else {
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen();
        } else {
          await root.webkitRequestFullscreen?.();
        }
        if (isCoarsePointer) {
          try {
            const orientation = screen.orientation as LockableOrientation | undefined;
            await orientation?.lock?.('landscape');
          } catch {
            // Ignore orientation lock failures on unsupported browsers
          }
        }
      }
      window.setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 120);
    } catch {
      showFullscreenHint('iOS Safari: tap Share → Add to Home Screen for true Fullscreen.');
    }
  }, [isCoarsePointer, showFullscreenHint]);

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden bg-[#080606]">
      {/* Isolated full-viewport game canvas container */}
      <div
        className={`w-full h-full ${
          hud.phase === 'PLAYING' && !hud.mapOpen
            ? touchControlsActive
              ? 'game-crosshair'
              : 'cursor-none'
            : ''
        } ${touchControlsActive ? 'touch-zone' : ''}`}
      >
        <canvas ref={canvasRef} className="block w-full h-full" />
      </div>

      {/* Subtle COD2 film grit overlay (compositor-only, non-blocking) */}
      <div className="fixed inset-0 z-[5] pointer-events-none film-grain opacity-75" />

      {hud.phase === 'TITLE_MENU' && (
        <TitleOverlay
          bestWave={hud.bestWave}
          hasEscaped={hud.hasEscaped}
          bestEscapeSec={hud.bestEscapeSec}
          muted={hud.muted}
          isFullscreen={isFullscreen}
          onStart={handleStart}
          onHostCoOp={handleHostCoOp}
          onJoinCoOp={handleJoinCoOp}
          onToggleMute={handleToggleMute}
          onToggleFullscreen={() => {
            void handleToggleFullscreen();
          }}
          onUnlockAudio={handleUnlockAudio}
          onUiHover={handleUiHover}
          onUiClick={handleUiClick}
        />
      )}

      {hud.phase !== 'TITLE_MENU' && (
        <GameHud
          hud={hud}
          recoilRef={hudRecoilRef}
          touchControlsActive={touchControlsActive}
          isFullscreen={isFullscreen}
          onTogglePause={handleTogglePause}
          onToggleMute={handleToggleMute}
          onToggleMap={handleToggleMap}
          onToggleFullscreen={() => {
            void handleToggleFullscreen();
          }}
          onSelectWeapon={handleSelectWeapon}
          onCloseMap={handleCloseMap}
          onUiHover={handleUiHover}
          onUiClick={handleUiClick}
        />
      )}

      {touchControlsActive && hud.phase === 'PLAYING' && !hud.mapOpen && (
        <TouchControlsOverlay
          hud={hud}
          onMove={handleVirtualMove}
          onAim={handleVirtualAim}
          onReleaseAim={handleReleaseVirtualAim}
          onInteractHeld={handleVirtualInteractHeld}
          onGrenadeHeld={handleVirtualGrenadeHeld}
          onThrowMonkey={handleVirtualMonkey}
          onPing={handleVirtualPing}
          onReload={handleVirtualReload}
          onKnife={handleVirtualKnife}
          onSwapWeapon={handleVirtualSwapWeapon}
          onCycleSpectate={handleCycleSpectate}
          onUnlockAudio={handleUnlockAudio}
        />
      )}

      <GameModals
        hud={hud}
        touchControlsMode={touchControlsMode}
        onChangeTouchControlsMode={setTouchControlsMode}
        performanceMode={performanceMode}
        onChangePerformanceMode={setPerformanceMode}
        comicBurstMode={hud.comicBurstMode ?? 'FULL'}
        onChangeComicBurstMode={handleChangeComicBurstMode}
        isFullscreen={isFullscreen}
        onToggleFullscreen={() => {
          void handleToggleFullscreen();
        }}
        onResume={handleResume}
        onRestart={handleStart}
        onMainMenu={handleMainMenu}
        onLeaveCoOp={handleLeaveCoOp}
        onContinueEndless={handleContinueEndless}
        onToggleMute={handleToggleMute}
        onAudioMixerChange={handleAudioMixerChange}
        onAudioMixerReset={handleAudioMixerReset}
        onUiHover={handleUiHover}
        onUiClick={handleUiClick}
      />

      {fullscreenHint && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 bg-[#140e0c]/96 border-2 border-[#070505] border-l-4 border-l-[#f26419] ring-1 ring-[#f4b942]/45 shadow-[4px_4px_0_#070505] text-xs sm:text-sm font-bo2 font-bold uppercase tracking-[0.12em] text-[#f0e8dd] text-center max-w-[90vw]"
        >
          {fullscreenHint}
        </div>
      )}

      <CoOpLobbyModal
        open={hud.phase === 'TITLE_MENU' && coopModalMode !== null}
        mode={coopModalMode}
        lobby={lobby}
        playerName={playerName}
        onChangePlayerName={setPlayerName}
        onStartHost={handleStartHost}
        onJoinRoom={handleJoinRoom}
        onLaunchMatch={handleLaunchCoOp}
        onKickPlayer={handleKickPlayer}
        onClose={handleCloseCoOpModal}
        onUiHover={handleUiHover}
        onUiClick={handleUiClick}
      />

      <OrientationGuard active={isCoarsePointer || touchControlsMode === 'ON'} />
    </main>
  );
}
