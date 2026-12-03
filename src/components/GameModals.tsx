import { useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crosshair,
  Home,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  AudioMixerSettings,
  ComicBurstMode,
  CoOpPlayerHud,
  HudSnapshot,
  PerformanceMode,
  TouchControlsMode,
} from '../game/types';

export function formatEscapeTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface BeginnerTutorialDialogProps {
  open: boolean;
  onClose: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

type TutorialTabId = 'CONTROLS' | 'SURVIVAL' | 'PERKS' | 'ESCAPE';

interface TutorialTabMeta {
  id: TutorialTabId;
  label: string;
}

const TUTORIAL_TABS: readonly TutorialTabMeta[] = [
  { id: 'CONTROLS', label: 'CONTROLS' },
  { id: 'SURVIVAL', label: 'SURVIVAL BASICS' },
  { id: 'PERKS', label: 'PERKS & SECRETS' },
  { id: 'ESCAPE', label: 'ESCAPE QUEST' },
];

interface KeycapBinding {
  keys: string;
  action: string;
  detail: string;
}

const CONTROL_BINDINGS: readonly KeycapBinding[] = [
  { keys: 'WASD / ZQSD', action: 'Move', detail: 'Navigate cellblocks & train zombies around wide rooms' },
  { keys: 'SHIFT', action: 'Sprint', detail: 'Burst away from corners; drains stamina bar' },
  { keys: 'LEFT CLICK', action: 'Fire', detail: 'Aim toward cursor; head-level shots deal critical damage' },
  { keys: 'R', action: 'Reload', detail: 'Top off magazine between waves or behind cover' },
  { keys: 'V / RIGHT CLICK', action: 'Knife Melee', detail: 'Fast close-quarters slash; kills award +130 PTS' },
  { keys: 'G (HOLD)', action: 'Cook Frag Grenade', detail: 'Time the fuse before throwing; blasts cracked brick walls' },
  { keys: 'Q', action: 'Throw Monkey Bomb', detail: 'Mystery Box decoy (3 charges) that lures zombies before a massive blast' },
  { keys: 'C / MIDDLE CLICK', action: 'Tactical Ping', detail: 'Place a synced world, edge-arrow & map ping for solo or Co-op callouts' },
  { keys: 'F / E', action: 'Interact & Rebuild', detail: 'Buy doors, perks & boxes; HOLD near windows to repair planks' },
  { keys: '1-2 / SCROLL', action: 'Swap Weapons', detail: 'Switch between your 2 equipped loadout slots' },
  { keys: 'TAB', action: 'Interactive Prison Map', detail: 'Toggle pause, inspect real prison layout, sector dossiers & quest markers' },
  { keys: 'ESC', action: 'Pause', detail: 'Open tactical pause menu, comic callout toggle & live audio mixer' },
];

export function BeginnerTutorialDialog({
  open,
  onClose,
  onUiHover,
  onUiClick,
}: BeginnerTutorialDialogProps) {
  const [activeTab, setActiveTab] = useState<TutorialTabId>('CONTROLS');

  useEffect(() => {
    if (!open) {
      setActiveTab('CONTROLS');
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070505]/88 backdrop-blur-[2px] p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="How To Play — Ironwood Survival Guide"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onUiClick?.();
          onClose();
        }
      }}
    >
      <div className="w-full max-w-4xl bo2-metal-plate bg-[#120e0d]/98 border-2 border-[#070505] ring-1 ring-[#5a3b2c] shadow-[10px_10px_0_#070505,0_0_54px_rgba(242,100,25,0.22)] relative overflow-hidden flex flex-col max-h-[94dvh]">
        {/* Top fiery BO2 accent bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#f4b942] shrink-0" />

        {/* Header */}
        <div className="px-5 sm:px-6 pt-4 pb-3.5 border-b border-[#2e1f19] bg-[#0c0908]/90 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-xs font-bo2 font-bold tracking-[0.22em] uppercase text-[#f26419] flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>INMATE SURVIVAL BRIEFING · IRONWOOD PENITENTIARY</span>
            </div>
            <h2 className="font-bo2 text-3xl sm:text-4xl font-bold tracking-[0.14em] uppercase text-[#f0e8dd] leading-none mt-1 drop-shadow-[2px_2px_0_#070505]">
              HOW TO PLAY
            </h2>
          </div>

          <button
            type="button"
            onMouseEnter={() => onUiHover?.()}
            onClick={() => {
              onUiClick?.();
              onClose();
            }}
            aria-label="Close tutorial"
            className="bo2-menu-btn px-3.5 py-2 flex items-center gap-1.5 font-bo2 text-sm font-bold tracking-[0.16em] uppercase bg-[#1a1311] hover:bg-[#2a1b17] text-[#f0e8dd] border-2 border-[#070505] border-l-4 border-l-[#dc2626] cursor-pointer"
          >
            <X className="w-4 h-4 text-[#ef4444]" aria-hidden="true" />
            <span>CLOSE</span>
          </button>
        </div>

        {/* 4 Clickable Tabs */}
        <div
          className="px-5 sm:px-6 pt-3 pb-0 bg-[#0e0a09] border-b border-[#2e1f19] grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0"
          role="tablist"
          aria-label="Tutorial Sections"
        >
          {TUTORIAL_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  setActiveTab(tab.id);
                }}
                className={`px-3 py-2.5 font-bo2 text-sm sm:text-base font-bold tracking-[0.14em] uppercase border-2 border-b-0 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  selected
                    ? 'bg-[#1a1311] text-[#f4b942] border-[#5a3b2c] border-t-[#f26419] shadow-[inset_0_2px_0_#f26419]'
                    : 'bg-[#0b0807] text-[#9e8e82] hover:text-[#f0e8dd] border-[#241813] hover:bg-[#140e0c]'
                }`}
              >
                {tab.id === 'CONTROLS' && <Crosshair className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                {tab.id === 'SURVIVAL' && <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                {tab.id === 'PERKS' && <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                {tab.id === 'ESCAPE' && <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-[#110d0c]/95">
          {activeTab === 'CONTROLS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CONTROL_BINDINGS.map((item) => (
                <div
                  key={item.keys}
                  className="bg-[#181210] border-2 border-[#070505] ring-1 ring-[#38251d] p-3 flex items-start gap-3 shadow-[3px_3px_0_#070505]"
                >
                  <span className="shrink-0 px-2.5 py-1 bg-[#0a0706] border-2 border-[#5a3b2c] border-b-[3px] border-b-[#f26419] font-mono-num text-xs sm:text-sm font-bold tracking-[0.1em] uppercase text-[#f4b942] min-w-[108px] text-center shadow-[2px_2px_0_#070505]">
                    {item.keys}
                  </span>
                  <div className="min-w-0">
                    <div className="font-bo2 text-base font-bold tracking-[0.12em] uppercase text-[#f0e8dd]">
                      {item.action}
                    </div>
                    <p className="text-xs sm:text-sm text-[#b8a79a] leading-snug mt-0.5">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'SURVIVAL' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#dc2626] p-4 shadow-[3px_3px_0_#070505]">
                <div className="font-bo2 text-lg font-bold tracking-[0.14em] uppercase text-[#ef4444]">
                  3-HIT SURVIVAL &amp; BLOOD WARNINGS
                </div>
                <p className="text-sm text-[#dcd2c4] leading-relaxed mt-1.5">
                  Just like classic Zombies, there is <span className="text-[#f0e8dd] font-semibold">no numeric HP bar</span>. You can take <span className="text-[#f4b942] font-semibold">3 zombie hits</span> (or <span className="text-[#f4b942] font-semibold">6 hits with Juggernog</span>). Progressive crimson splatters and falling blood drops mean you are critical — <span className="text-[#f26419] font-semibold">retreat for 5.5 seconds</span> without taking damage to heal back to full.
                </p>
              </div>

              <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#f26419] p-4 shadow-[3px_3px_0_#070505]">
                <div className="font-bo2 text-lg font-bold tracking-[0.14em] uppercase text-[#f26419]">
                  HOLDING BARRICADE WINDOWS
                </div>
                <p className="text-sm text-[#dcd2c4] leading-relaxed mt-1.5">
                  You cannot walk through boarded cellblock windows, but <span className="text-[#f0e8dd] font-semibold">bullets pass straight through</span>. Hold <span className="text-[#f4b942] font-semibold">F / E</span> beside broken windows to nail planks back in place for <span className="text-[#f4b942] font-semibold">+10 PTS per plank</span> and slow down incoming hordes.
                </p>
              </div>

              <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#e5a93c] p-4 shadow-[3px_3px_0_#070505]">
                <div className="font-bo2 text-lg font-bold tracking-[0.14em] uppercase text-[#f4b942]">
                  POINT ECONOMY &amp; KNIFE KILLS
                </div>
                <p className="text-sm text-[#dcd2c4] leading-relaxed mt-1.5">
                  Early rounds are won with smart point farming: shoot zombies a few times with your M1911, then finish with <span className="text-[#f4b942] font-semibold">V / Right Click Knife Melee</span> for <span className="text-[#f4b942] font-semibold">+130 PTS per kill</span>. Every door, wall-buy, trap, and Mystery Box roll relies on points.
                </p>
              </div>

              <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#dc2626] p-4 shadow-[3px_3px_0_#070505]">
                <div className="font-bo2 text-lg font-bold tracking-[0.14em] uppercase text-[#ef4444]">
                  HELLHOUNDS, WARDENS &amp; BROWNOUTS
                </div>
                <p className="text-sm text-[#dcd2c4] leading-relaxed mt-1.5">
                  Every <span className="text-[#f4b942] font-semibold">5–6 waves</span>, fog heralds a <span className="text-[#f26419] font-semibold">Hellhound Round</span> (guaranteed Max Ammo). Shoot <span className="text-[#ef4444] font-semibold">red Fuel Barrels</span> to ignite napalm pools, survive periodic <span className="text-[#f4b942] font-semibold">Generator Brownouts</span> in strobe-lit darkness, and defeat armored Wardens to earn guaranteed <span className="text-[#f4b942] font-semibold">Empty Perk Bottles (+1 slot up to 7/7)</span>.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'PERKS' && (
            <div className="space-y-3.5">
              <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#f26419] p-3.5 shadow-[3px_3px_0_#070505]">
                <div className="font-bo2 text-base font-bold tracking-[0.14em] uppercase text-[#f26419]">
                  MAIN POWER SWITCH &amp; 4-PERK CAP (EXPANDABLE TO 7/7)
                </div>
                <p className="text-sm text-[#dcd2c4] mt-1 leading-snug">
                  Flip the <span className="text-[#f0e8dd] font-semibold">Main Power Switch</span> in the <span className="text-[#f4b942] font-semibold">Generator Sublevel</span> to power all 7 Perk-a-Cola machines, Electric Traps, and Containment Vault circuits. You start with a classic <span className="text-[#f4b942] font-semibold">4-perk cap</span> — slay Wardens to claim dropped <span className="text-[#f4b942] font-semibold">Empty Perk Bottles</span> and unlock up to <span className="text-[#f0e8dd] font-semibold">7/7 perks</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {[
                  {
                    name: 'QUICK REVIVE',
                    note: '500 PTS · Solo 3 Uses — auto-revives you when downed.',
                  },
                  {
                    name: 'JUGGERNOG',
                    note: '2,500 PTS · Doubles survivability from 3 hits to 6 hits.',
                  },
                  {
                    name: 'SPEED COLA',
                    note: '3,000 PTS · Slashes weapon reload time in half.',
                  },
                  {
                    name: 'DOUBLE TAP II',
                    note: '2,000 PTS · Boosts fire rate & fires double bullet damage.',
                  },
                  {
                    name: 'STAMIN-UP',
                    note: '2,000 PTS · Faster walk/sprint speed & extended stamina.',
                  },
                  {
                    name: 'ELECTRIC CHERRY',
                    note: '2,000 PTS · Generator Sublevel — reloading unleashes shock lightning that stuns nearby zombies.',
                  },
                  {
                    name: 'PHD FLOPPER',
                    note: '2,000 PTS · Courtyard — full explosive/napalm immunity & sprint-burst shockwaves.',
                  },
                ].map((perk) => (
                  <div
                    key={perk.name}
                    className="bg-[#16100f] border border-[#3d2920] p-2.5 shadow-[2px_2px_0_#070505]"
                  >
                    <div className="font-bo2 text-sm font-bold tracking-[0.14em] uppercase text-[#f4b942]">
                      {perk.name}
                    </div>
                    <div className="text-xs text-[#cbbab0] mt-0.5 leading-snug">{perk.note}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#e5a93c] p-3.5 shadow-[3px_3px_0_#070505]">
                  <div className="font-bo2 text-base font-bold tracking-[0.14em] uppercase text-[#f4b942]">
                    MYSTERY BOX, MONKEY BOMBS &amp; TRAPS
                  </div>
                  <p className="text-xs sm:text-sm text-[#dcd2c4] mt-1 leading-snug">
                    Roll the <span className="text-[#f4b942] font-semibold">Mystery Box (950 PTS)</span> for Wonder Weapons and <span className="text-[#f4b942] font-semibold">Monkey Bombs (Q)</span> — decoy wind-ups that lure hordes into a massive blast (refilled by Max Ammo). Flip <span className="text-[#f26419] font-semibold">Electric Traps (1,000 PTS)</span> to fry pursuing trains.
                  </p>
                </div>

                <div className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#dc2626] p-3.5 shadow-[3px_3px_0_#070505]">
                  <div className="font-bo2 text-base font-bold tracking-[0.14em] uppercase text-[#ef4444]">
                    PACK-A-PUNCH &amp; DOUBLE PAP MODS
                  </div>
                  <p className="text-xs sm:text-sm text-[#dcd2c4] mt-1 leading-snug">
                    Collect <span className="text-[#f4b942] font-semibold">3 Fuses</span> to open the <span className="text-[#f4b942] font-semibold">Pack-a-Punch Vault (5,000 PTS)</span>. Re-Pack upgraded guns for <span className="text-[#e879f9] font-semibold">2,500 PTS</span> to infuse Elemental Ammo Mods: <span className="text-[#38bdf8] font-semibold">Dead Wire</span>, <span className="text-[#f97316] font-semibold">Blast Furnace</span>, <span className="text-[#67e8f9] font-semibold">Cryo Freeze</span>, or <span className="text-[#a3e635] font-semibold">Brain Rot</span>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'ESCAPE' && (
            <div className="space-y-3">
              <div className="px-3.5 py-2 bg-[#1a100d] border border-[#5a3b2c] text-xs sm:text-sm font-bo2 font-bold tracking-[0.16em] uppercase text-[#f4b942]">
                OBJECTIVE: BREAK THE LOCKDOWN &amp; EXTRACT BY HELICOPTER (PRESS TAB TO TRACK PROGRESS)
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    step: 'STEP 01',
                    title: 'RESTORE POWER & UNSEAL VAULT',
                    desc: 'Turn on the Main Power Switch in the Generator Sublevel, collect all 3 Power Coil Fuses, and unlock the Containment Pack-a-Punch Vault.',
                  },
                  {
                    step: 'STEP 02',
                    title: 'OVERRIDE CONSOLE & KEYKEEPER WARDEN',
                    desc: "Activate the Security Override Console in the WARDEN'S OFFICE, then defeat the Keykeeper Warden to claim the dropped Master Key.",
                  },
                  {
                    step: 'STEP 03',
                    title: 'CHARGE ALL 3 SIGNAL RELAYS',
                    desc: 'Use the Master Key at the Infirmary, Mess Hall, and Generator Sublevel relays — charge each with 12 zombie kills inside its circle.',
                  },
                  {
                    step: 'STEP 04',
                    title: 'COURTYARD HOLDOUT & EXTRACTION',
                    desc: 'Trigger the Courtyard Extraction Pad and survive the 75-second Holdout until the rescue chopper arrives — escape or Continue Endless (All 7 Perks Free)!',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="bg-[#181210] border-2 border-[#070505] border-l-4 border-l-[#f26419] p-3.5 shadow-[3px_3px_0_#070505]"
                  >
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-[#0a0706] border border-[#5a3b2c] font-mono-num text-xs font-bold tracking-[0.14em] text-[#f4b942]">
                        {item.step}
                      </span>
                      <span className="font-bo2 text-base font-bold tracking-[0.12em] uppercase text-[#f0e8dd]">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#cbbab0] leading-snug mt-2">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface CoOpScoreboardTableProps {
  players: CoOpPlayerHud[];
  wave: number;
  secretsFound: number;
  secretsTotal: number;
}

function CoOpScoreboardTable({
  players,
  wave,
  secretsFound,
  secretsTotal,
}: CoOpScoreboardTableProps) {
  return (
    <div className="bo2-metal-plate bg-[#0c0908]/88 border-2 border-[#070505] ring-1 ring-[#4a3222] mb-6 shadow-[4px_4px_0_#070505] overflow-x-auto">
      <div className="min-w-[640px]">
        <div className="grid grid-cols-[1.6fr_1fr_0.75fr_0.75fr_0.8fr_0.75fr_0.85fr] gap-2 px-4 py-2.5 text-xs font-bo2 font-bold uppercase tracking-[0.16em] text-[#a8968a] bg-[#16100e]/90 border-b border-[#34221a]">
          <span>SURVIVOR</span>
          <span className="text-right">SCORE</span>
          <span className="text-right">KILLS</span>
          <span className="text-right">DOWNS</span>
          <span className="text-right">REVIVES</span>
          <span className="text-right">ROUND</span>
          <span className="text-right">SECRETS</span>
        </div>

        <div className="divide-y divide-[#251914]">
          {players.map((p) => (
            <div
              key={p.peerId}
              className={`grid grid-cols-[1.6fr_1fr_0.75fr_0.75fr_0.8fr_0.75fr_0.85fr] gap-2 px-4 py-3 items-center border-l-4 font-mono-num text-lg sm:text-xl font-bold ${
                p.isLocal ? 'border-l-[#f4b942] bg-[#f4b942]/[0.1]' : 'bg-[#120d0c]/75'
              }`}
              style={p.isLocal ? undefined : { borderLeftColor: p.color || '#5a3b2c' }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 shrink-0 border border-[#070505]"
                  style={{ backgroundColor: p.color || '#f26419' }}
                  aria-hidden="true"
                />
                <span
                  className={`font-bo2 tracking-[0.12em] uppercase truncate ${
                    p.isLocal ? 'text-[#f4b942]' : 'text-[#f0e8dd]'
                  }`}
                >
                  {p.name}
                </span>
                {p.isLocal && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bo2 font-bold tracking-[0.14em] uppercase bg-[#2a1d0b] text-[#f4b942] border border-[#f4b942]/70 leading-none shrink-0">
                    YOU
                  </span>
                )}
              </div>
              <span className="text-right text-[#f4b942]">{p.totalPointsEarned}</span>
              <span className="text-right text-[#f0e8dd]">{p.kills}</span>
              <span className="text-right text-[#ef4444]">{p.downs}</span>
              <span className="text-right text-[#f26419]">{p.revives}</span>
              <span className="text-right text-[#f0e8dd]">{wave}</span>
              <span className="text-right text-[#e5a93c]">
                {secretsFound}/{secretsTotal}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface GameModalsProps {
  hud: HudSnapshot;
  touchControlsMode?: TouchControlsMode;
  onChangeTouchControlsMode?: (mode: TouchControlsMode) => void;
  performanceMode?: PerformanceMode;
  onChangePerformanceMode?: (mode: PerformanceMode) => void;
  comicBurstMode?: ComicBurstMode;
  onChangeComicBurstMode?: (mode: ComicBurstMode) => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu?: () => void;
  onLeaveCoOp?: () => void;
  onContinueEndless?: () => void;
  onToggleMute: () => void;
  onAudioMixerChange: (partial: Partial<AudioMixerSettings>) => void;
  onAudioMixerReset: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

const TOUCH_MODE_OPTIONS: readonly { id: TouchControlsMode; label: string }[] = [
  { id: 'AUTO', label: 'AUTO' },
  { id: 'ON', label: 'ON' },
  { id: 'OFF', label: 'OFF' },
];

const PERF_MODE_OPTIONS: readonly { id: PerformanceMode; label: string }[] = [
  { id: 'AUTO', label: 'AUTO' },
  { id: 'HIGH', label: 'HIGH' },
  { id: 'MOBILE_PERF', label: 'MOBILE PERF' },
];

const COMIC_BURST_OPTIONS: readonly { id: ComicBurstMode; label: string }[] = [
  { id: 'FULL', label: 'FULL' },
  { id: 'PEAK', label: 'PEAK' },
  { id: 'OFF', label: 'OFF' },
];

const DEFAULT_MIXER: AudioMixerSettings = {
  master: 0.85,
  music: 0.65,
  sfx: 0.88,
  vox: 0.92,
  reverb: 0.68,
};

interface MixerSliderMeta {
  key: keyof AudioMixerSettings;
  label: string;
}

const MIXER_CHANNELS: readonly MixerSliderMeta[] = [
  { key: 'master', label: 'Master' },
  { key: 'music', label: 'Ambience & Music' },
  { key: 'sfx', label: 'Weapons & SFX' },
  { key: 'vox', label: 'Zombies & Announcer' },
  { key: 'reverb', label: 'Prison Reverb' },
];

const VICTORY_BACKDROP_URL = '/assets/lockdown/victory_escape_comic.jpg';

export function GameModals({
  hud,
  touchControlsMode = 'AUTO',
  onChangeTouchControlsMode,
  performanceMode = 'AUTO',
  onChangePerformanceMode,
  comicBurstMode = 'FULL',
  onChangeComicBurstMode,
  isFullscreen = false,
  onToggleFullscreen,
  onResume,
  onRestart,
  onMainMenu,
  onLeaveCoOp,
  onContinueEndless,
  onToggleMute,
  onAudioMixerChange,
  onAudioMixerReset,
  onUiHover,
  onUiClick,
}: GameModalsProps) {
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [victoryBgFailed, setVictoryBgFailed] = useState(false);

  const handleToggleFullscreen = () => {
    onUiClick?.();
    onToggleFullscreen?.();
  };

  useEffect(() => {
    if (hud.phase !== 'PAUSED' && tutorialOpen) {
      setTutorialOpen(false);
    }
  }, [hud.phase, tutorialOpen]);

  if (hud.phase !== 'PAUSED' && hud.phase !== 'GAME_OVER' && hud.phase !== 'VICTORY') {
    return null;
  }

  const isCoOp = Boolean(hud.networkRole && hud.networkRole !== 'SOLO');
  const isClient = hud.networkRole === 'COOP_CLIENT';
  const coopPlayersSorted: CoOpPlayerHud[] =
    hud.coopPlayers && hud.coopPlayers.length > 1
      ? [...hud.coopPlayers].sort((a, b) => b.totalPointsEarned - a.totalPointsEarned)
      : [];
  const hasCoOpScoreboard = coopPlayersSorted.length > 1;

  const mixer = hud.audioMixer ?? DEFAULT_MIXER;
  const handleMainMenu = () => {
    onUiClick?.();
    if (onMainMenu) {
      onMainMenu();
    } else {
      onRestart();
    }
  };
  const handleLeaveCoOpOrMenu = () => {
    if (isCoOp && onLeaveCoOp) {
      onUiClick?.();
      onLeaveCoOp();
    } else {
      handleMainMenu();
    }
  };

  if (hud.phase === 'PAUSED') {
    return (
      <>
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#070505]/84 backdrop-blur-[2px] p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={isCoOp ? 'Co-Op Tactical Menu' : 'Game Paused'}
        >
          <div className="w-full max-w-4xl bo2-metal-plate bg-[#120e0d]/96 border-2 border-[#070505] ring-1 ring-[#4a2e22] shadow-[8px_8px_0_#070505,0_0_48px_rgba(0,0,0,0.88)] relative overflow-hidden max-h-[94dvh] overflow-y-auto bo2-map-scroll">
            {/* Fiery orange/crimson BO2 top hairline */}
            <div className="h-1.5 w-full bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#f4b942]" />

            {/* Header Bar */}
            <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-[#2e1f19] bg-[#0d0908]/75 flex flex-wrap items-end justify-between gap-3">
              <div>
                <div className="text-xs sm:text-sm font-bo2 font-bold tracking-[0.2em] uppercase text-[#f26419]">
                  {isCoOp
                    ? `CO-OP MATCH LIVE · ROOM ${hud.roomCode ?? ''}`
                    : 'LOCKDOWN · IRONWOOD PENITENTIARY'}
                </div>
                <div className="text-sm font-bo2 tracking-[0.16em] uppercase text-[#b5a496] mt-0.5">
                  {hud.sectorName} · ROUND{' '}
                  <span className="font-mono-num text-[#f4b942] font-bold">{hud.wave}</span>
                </div>
              </div>
              <h2 className="font-bo2 text-4xl sm:text-5xl font-bold tracking-[0.14em] uppercase text-[#f0e8dd] leading-none drop-shadow-[3px_3px_0_#070505]">
                {isCoOp ? 'OPTIONS' : 'PAUSE'}
              </h2>
            </div>

            {/* 2-Column Smoked Metal Layout */}
            <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4 sm:gap-6 items-start">
              {/* Left Column: BO2 Menu Actions */}
              <div className="flex flex-col gap-2.5">
                <div className="text-xs font-bo2 font-bold tracking-[0.18em] uppercase text-[#9e8e82] mb-0.5">
                  Tactical Menu
                </div>

                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={() => {
                    onUiClick?.();
                    onResume();
                  }}
                  className="bo2-menu-btn w-full text-left py-3 px-4 font-bo2 text-2xl font-bold tracking-[0.14em] uppercase bg-gradient-to-r from-[#b81c14] to-[#d93218] hover:from-[#d9261b] hover:to-[#f26419] text-[#fff8f0] border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#ff7a29]/70 shadow-[3px_3px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  RESUME GAME
                </button>

                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={() => {
                    onUiClick?.();
                    setTutorialOpen(true);
                  }}
                  className="bo2-menu-btn w-full flex items-center justify-between py-2.5 px-4 font-bo2 text-lg font-bold tracking-[0.13em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#f4b942] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#e5a93c] hover:border-l-[#f26419] ring-1 ring-[#3d2920] shadow-[3px_3px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>HOW TO PLAY</span>
                  <BookOpen className="w-4 h-4 text-[#f4b942]" aria-hidden="true" />
                </button>

                {!isCoOp && (
                  <button
                    type="button"
                    onMouseEnter={() => onUiHover?.()}
                    onClick={() => {
                      onUiClick?.();
                      onRestart();
                    }}
                    className="bo2-menu-btn w-full text-left py-2.5 px-4 font-bo2 text-lg font-bold tracking-[0.13em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#4f3528] hover:border-l-[#f26419] ring-1 ring-[#3d2920] shadow-[3px_3px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                  >
                    RESTART ROUND 1
                  </button>
                )}

                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={() => {
                    onUiClick?.();
                    onToggleMute();
                  }}
                  className="bo2-menu-btn w-full text-left py-2.5 px-4 font-bo2 text-lg font-bold tracking-[0.13em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#4f3528] hover:border-l-[#f26419] ring-1 ring-[#3d2920] shadow-[3px_3px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  {hud.muted ? 'UNMUTE AUDIO' : 'MUTE AUDIO'}
                </button>

                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={handleLeaveCoOpOrMenu}
                  className="bo2-menu-btn w-full text-left py-2.5 px-4 font-bo2 text-lg font-bold tracking-[0.13em] uppercase bg-[#16100f]/95 hover:bg-[#241916] text-[#c7b8ab] hover:text-[#f4b942] border-2 border-[#070505] border-l-4 border-l-[#3d2920] hover:border-l-[#f4b942] ring-1 ring-[#33221a] shadow-[3px_3px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  {isCoOp ? 'LEAVE CO-OP' : 'MAIN MENU'}
                </button>
              </div>

              {/* Right Column: BO2 Audio Control Mixer + Mobile/Display Settings */}
              <div className="flex flex-col gap-3">
                <div className="bo2-metal-plate bg-[#161110]/90 border-2 border-[#070505] ring-1 ring-[#3d2920] p-4 sm:p-5 shadow-[4px_4px_0_#070505]">
                  <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-[#2b1e19]">
                    <span className="font-bo2 text-base font-bold tracking-[0.16em] uppercase text-[#f4b942]">
                      Audio Control Mixer
                    </span>
                    <button
                      type="button"
                      onMouseEnter={() => onUiHover?.()}
                      onClick={() => {
                        onUiClick?.();
                        onAudioMixerReset();
                      }}
                      className="bo2-menu-btn px-3 py-1 font-bo2 text-xs font-bold tracking-[0.14em] uppercase bg-[#1f1512] hover:bg-[#2d1e19] text-[#d6c7b9] hover:text-white border border-[#070505] ring-1 ring-[#4a3126] cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {MIXER_CHANNELS.map((ch) => {
                      const pct = Math.round(mixer[ch.key] * 100);
                      return (
                        <label
                          key={ch.key}
                          className="grid grid-cols-[140px_1fr_44px] sm:grid-cols-[158px_1fr_44px] items-center gap-3 text-xs sm:text-sm font-bo2 font-bold tracking-[0.1em] uppercase text-[#d4c8be]"
                        >
                          <span>{ch.label}</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={pct}
                            onChange={(e) =>
                              onAudioMixerChange({
                                [ch.key]: Number(e.target.value) / 100,
                              })
                            }
                            className="bo2-slider w-full"
                          />
                          <span className="font-mono-num text-right text-[#f4b942]">
                            {pct}%
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Touch Controls, Graphics Quality & Fullscreen */}
                <div className="bo2-metal-plate bg-[#161110]/90 border-2 border-[#070505] ring-1 ring-[#3d2920] p-3.5 sm:p-4 shadow-[4px_4px_0_#070505] flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bo2 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#d4c8be]">
                      Touch Controls
                    </span>
                    <div className="inline-flex border border-[#070505] bg-[#0c0807]">
                      {TOUCH_MODE_OPTIONS.map((opt) => {
                        const active = touchControlsMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onMouseEnter={() => onUiHover?.()}
                            onClick={() => {
                              onUiClick?.();
                              onChangeTouchControlsMode?.(opt.id);
                            }}
                            className={`px-2.5 py-1 font-bo2 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#f26419] text-[#fff8ee]'
                                : 'text-[#b5a599] hover:text-white hover:bg-[#1e1512]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bo2 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#d4c8be]">
                      Graphics Quality
                    </span>
                    <div className="inline-flex border border-[#070505] bg-[#0c0807]">
                      {PERF_MODE_OPTIONS.map((opt) => {
                        const active = performanceMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onMouseEnter={() => onUiHover?.()}
                            onClick={() => {
                              onUiClick?.();
                              onChangePerformanceMode?.(opt.id);
                            }}
                            className={`px-2.5 py-1 font-bo2 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#f4b942] text-[#070505]'
                                : 'text-[#b5a599] hover:text-white hover:bg-[#1e1512]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bo2 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#d4c8be]">
                      Comic Impact Callouts
                    </span>
                    <div className="inline-flex border border-[#070505] bg-[#0c0807]">
                      {COMIC_BURST_OPTIONS.map((opt) => {
                        const active = comicBurstMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onMouseEnter={() => onUiHover?.()}
                            onClick={() => {
                              onUiClick?.();
                              onChangeComicBurstMode?.(opt.id);
                            }}
                            className={`px-2.5 py-1 font-bo2 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#cc1f1a] text-[#fff8ee]'
                                : 'text-[#b5a599] hover:text-white hover:bg-[#1e1512]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {onToggleFullscreen && (
                    <div className="pt-1 border-t border-[#2b1e19] flex items-center justify-between gap-2">
                      <span className="font-bo2 text-xs sm:text-sm font-bold tracking-[0.14em] uppercase text-[#d4c8be]">
                        Display Mode
                      </span>
                      <button
                        type="button"
                        onMouseEnter={() => onUiHover?.()}
                        onClick={handleToggleFullscreen}
                        aria-pressed={isFullscreen}
                        className="bo2-menu-btn inline-flex items-center gap-1.5 px-3 py-1 font-bo2 text-xs font-bold uppercase tracking-[0.12em] bg-[#1f1512] hover:bg-[#2d1e19] text-[#f4b942] border border-[#070505] ring-1 ring-[#4a3126] cursor-pointer"
                      >
                        {isFullscreen ? (
                          <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isFullscreen ? 'EXIT FULLSCREEN' : 'FULLSCREEN'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer: Full Controls Legend */}
            <div className="px-6 py-3.5 bg-[#0c0807]/90 border-t border-[#2b1e19] text-xs font-bo2 tracking-[0.1em] uppercase text-[#b5a599] leading-relaxed">
              WASD / ZQSD Move · Shift Sprint · V/RMB Knife · G Frag · Q Monkey · C/MMB Ping · R Reload · 1-2 Weapons · F/E Interact · Tab Map · Esc Resume
            </div>
          </div>
        </div>

        <BeginnerTutorialDialog
          open={tutorialOpen}
          onClose={() => setTutorialOpen(false)}
          onUiHover={onUiHover}
          onUiClick={onUiClick}
        />
      </>
    );
  }

  const secretsFound = hud.secretsFound ?? 0;
  const secretsTotal = hud.secretsTotal ?? 2;

  if (hud.phase === 'VICTORY') {
    const escapeTimeStr = formatEscapeTime(hud.runElapsedSec ?? 0);
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6 bg-[#070505]"
        role="dialog"
        aria-modal="true"
        aria-label="Lockdown Broken — Victory"
      >
        {/* Fullscreen comic escape backdrop */}
        <div className="fixed inset-0 -z-10 overflow-hidden bg-[#0a0706]">
          {!victoryBgFailed ? (
            <img
              src={VICTORY_BACKDROP_URL}
              alt="Rescue helicopter lifting off from the burning Ironwood Penitentiary"
              onError={() => setVictoryBgFailed(true)}
              className="w-full h-full object-cover bo2-loadscreen-art select-none"
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background:
                  'radial-gradient(circle at 50% 35%, rgba(244,185,66,0.28) 0%, rgba(140,28,16,0.45) 45%, #070505 100%)',
              }}
            />
          )}

          {/* Warm dark-amber / crimson cinematic vignette */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, rgba(48,24,10,0.48) 0%, rgba(28,8,7,0.82) 58%, rgba(7,5,5,0.95) 100%)',
            }}
          />
        </div>

        {/* Centered BO2 Smoked-Metal Frame */}
        <div className="w-full max-w-4xl bo2-metal-plate bg-[#110c0b]/92 border-2 border-[#070505] ring-1 ring-[#8a5a2b] p-4 sm:p-6 shadow-[8px_8px_0_#070505,0_0_64px_rgba(242,100,25,0.34)] relative overflow-y-auto max-h-[94dvh] bo2-map-scroll">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#dc2626] via-[#f4b942] to-[#f26419]" />

          <div className="text-center mb-4 sm:mb-5 pt-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#18100d]/90 border border-[#5a3b2c] text-xs sm:text-sm font-bo2 font-bold tracking-[0.2em] uppercase text-[#e5a93c] mb-2">
              <Trophy className="w-3.5 h-3.5 text-[#f4b942]" aria-hidden="true" />
              <span>LOCKDOWN · IRONWOOD PENITENTIARY — HELICOPTER EXTRACTION COMPLETE</span>
            </div>

            <h2 className="font-bo2 text-4xl sm:text-5xl md:text-6xl font-bold tracking-[0.14em] uppercase text-[#f4b942] leading-[0.9] drop-shadow-[4px_4px_0_#070505]">
              LOCKDOWN BROKEN
            </h2>

            <p className="font-bo2 text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase text-[#f0e8dd] mt-2 drop-shadow-[2px_2px_0_#070505]">
              YOU ESCAPED ON ROUND{' '}
              <span className="text-[#f4b942] font-mono-num">{hud.wave}</span> · TIME{' '}
              <span className="text-[#f26419] font-mono-num">{escapeTimeStr}</span>
            </p>
          </div>

          {/* Classic BO2 Scoreboard (Co-Op 4-row or Solo 1-row) */}
          {hasCoOpScoreboard ? (
            <CoOpScoreboardTable
              players={coopPlayersSorted}
              wave={hud.wave}
              secretsFound={secretsFound}
              secretsTotal={secretsTotal}
            />
          ) : (
            <div className="bo2-metal-plate bg-[#0c0908]/88 border-2 border-[#070505] ring-1 ring-[#4a3222] mb-6 shadow-[4px_4px_0_#070505] overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.7fr_1fr_0.8fr] gap-2 px-4 py-2.5 text-xs font-bo2 font-bold uppercase tracking-[0.16em] text-[#a8968a] bg-[#16100e]/90 border-b border-[#34221a]">
                  <span>SURVIVOR</span>
                  <span className="text-right">SCORE</span>
                  <span className="text-right">KILLS</span>
                  <span className="text-right">GIBS</span>
                  <span className="text-right">ROUND</span>
                  <span className="text-right">ESCAPE TIME</span>
                  <span className="text-right">SECRETS</span>
                </div>

                <div className="grid grid-cols-[1.5fr_1fr_0.8fr_0.8fr_0.7fr_1fr_0.8fr] gap-2 px-4 py-3.5 items-center border-l-4 border-l-[#f4b942] bg-[#f4b942]/[0.1] font-mono-num text-lg sm:text-xl font-bold">
                  <span className="font-bo2 tracking-[0.12em] uppercase text-[#f4b942] truncate">
                    INMATE 04 · YOU
                  </span>
                  <span className="text-right text-[#f4b942]">{hud.totalPointsEarned}</span>
                  <span className="text-right text-[#f0e8dd]">{hud.kills}</span>
                  <span className="text-right text-[#ef4444]">{hud.gibs}</span>
                  <span className="text-right text-[#f0e8dd]">{hud.wave}</span>
                  <span className="text-right text-[#f26419]">{escapeTimeStr}</span>
                  <span className="text-right text-[#e5a93c]">
                    {secretsFound}/{secretsTotal}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Clean BO2 Action Buttons */}
          {isClient ? (
            <div className="flex flex-col gap-3">
              <div className="bo2-metal-plate bg-[#16100e]/90 border-2 border-[#070505] border-l-4 border-l-[#f4b942] py-2.5 px-4 text-center font-bo2 text-base font-bold tracking-[0.16em] uppercase text-[#f4b942]">
                HOST CONTROLS REMATCH
              </div>
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={handleLeaveCoOpOrMenu}
                className="bo2-menu-btn bo2-metal-plate w-full flex items-center justify-center gap-2 py-3 px-6 font-bo2 text-xl font-bold tracking-[0.16em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-[#f4b942] border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#f4b942] ring-1 ring-[#3d2920] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
              >
                <Home className="w-4 h-4 text-[#e5a93c]" aria-hidden="true" />
                <span>LEAVE CO-OP / MAIN MENU</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  onContinueEndless?.();
                }}
                className="bo2-menu-btn w-full flex items-center justify-center gap-2.5 py-3.5 px-6 font-bo2 text-xl sm:text-2xl font-bold tracking-[0.14em] uppercase bg-gradient-to-r from-[#b45309] via-[#e5a93c] to-[#f26419] hover:from-[#d97706] hover:via-[#f4b942] hover:to-[#f26419] text-[#070505] border-2 border-[#070505] border-l-4 border-l-[#fff8f0] ring-1 ring-[#f4b942]/80 shadow-[4px_4px_0_#070505,0_0_26px_rgba(244,185,66,0.42)] transition-all whitespace-nowrap cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>CONTINUE ENDLESS (ALL 7 PERKS + 5,000 PTS)</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={() => {
                    onUiClick?.();
                    onRestart();
                  }}
                  className="bo2-menu-btn bo2-metal-plate w-full flex items-center justify-center gap-2 py-3 px-6 font-bo2 text-xl font-bold tracking-[0.16em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#f0e8dd] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#f26419] ring-1 ring-[#3d2920] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4 text-[#f26419]" aria-hidden="true" />
                  <span>PLAY AGAIN</span>
                </button>

                <button
                  type="button"
                  onMouseEnter={() => onUiHover?.()}
                  onClick={handleLeaveCoOpOrMenu}
                  className="bo2-menu-btn bo2-metal-plate w-full flex items-center justify-center gap-2 py-3 px-6 font-bo2 text-xl font-bold tracking-[0.16em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-[#f4b942] border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#f4b942] ring-1 ring-[#3d2920] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
                >
                  <Home className="w-4 h-4 text-[#e5a93c]" aria-hidden="true" />
                  <span>{isCoOp ? 'LEAVE CO-OP' : 'MAIN MENU'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const roundLabel = hud.wave === 1 ? 'ROUND' : 'ROUNDS';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-6"
      style={{
        background:
          'radial-gradient(circle at 50% 38%, rgba(85,12,10,0.42) 0%, rgba(16,6,6,0.88) 54%, rgba(7,5,5,0.94) 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Game Over"
    >
      <div className="w-full max-w-4xl bo2-metal-plate bg-[#110c0b]/92 border-2 border-[#070505] ring-1 ring-[#5e2218] p-4 sm:p-6 shadow-[8px_8px_0_#070505,0_0_64px_rgba(220,38,38,0.28)] relative overflow-y-auto max-h-[94dvh] bo2-map-scroll">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#dc2626]" />

        {/* Classic BO2 Zombies Centered Top Typography */}
        <div className="text-center mb-4 sm:mb-5 pt-1">
          <div className="text-xs sm:text-sm font-bo2 font-bold tracking-[0.22em] uppercase text-[#c4b1a2] mb-1.5">
            LOCKDOWN · IRONWOOD PENITENTIARY — {hud.sectorName}
          </div>
          <h2
            className="font-bo2 text-5xl sm:text-6xl md:text-7xl font-bold tracking-[0.14em] uppercase text-[#f0e8dd] leading-[0.86]"
            style={{
              textShadow:
                '4px 4px 0 #070505, 0 0 24px rgba(239,68,68,0.85), 0 0 48px rgba(220,38,38,0.55)',
            }}
          >
            <span className="text-[#ef4444]">GAME</span> OVER
          </h2>
          <p className="font-bo2 text-xl sm:text-2xl font-bold tracking-[0.12em] uppercase text-[#f0e8dd] mt-2 drop-shadow-[2px_2px_0_#070505]">
            YOU SURVIVED <span className="text-[#f4b942] font-mono-num">{hud.wave}</span> {roundLabel}
          </p>
        </div>

        {/* Classic BO2 Zombies Horizontal Translucent Scoreboard Table */}
        {hasCoOpScoreboard ? (
          <CoOpScoreboardTable
            players={coopPlayersSorted}
            wave={hud.wave}
            secretsFound={secretsFound}
            secretsTotal={secretsTotal}
          />
        ) : (
          <div className="bo2-metal-plate bg-[#0c0908]/85 border-2 border-[#070505] ring-1 ring-[#3d261d] mb-6 shadow-[4px_4px_0_#070505] overflow-x-auto">
            <div className="min-w-[640px]">
              <div className="grid grid-cols-[1.6fr_1fr_0.8fr_0.8fr_0.8fr_0.8fr_0.9fr] gap-2 px-4 py-2.5 text-xs font-bo2 font-bold uppercase tracking-[0.16em] text-[#a8968a] bg-[#16100e]/85 border-b border-[#34221a]">
                <span>SURVIVOR</span>
                <span className="text-right">SCORE</span>
                <span className="text-right">KILLS</span>
                <span className="text-right">GIBS</span>
                <span className="text-right">ROUNDS</span>
                <span className="text-right">BEST</span>
                <span className="text-right">SECRETS</span>
              </div>

              <div className="grid grid-cols-[1.6fr_1fr_0.8fr_0.8fr_0.8fr_0.8fr_0.9fr] gap-2 px-4 py-3.5 items-center border-l-4 border-l-[#f4b942] bg-[#f4b942]/[0.09] font-mono-num text-lg sm:text-xl font-bold">
                <span className="font-bo2 tracking-[0.12em] uppercase text-[#f4b942] truncate">
                  INMATE 04 · YOU
                </span>
                <span className="text-right text-[#f4b942]">{hud.totalPointsEarned}</span>
                <span className="text-right text-[#f0e8dd]">{hud.kills}</span>
                <span className="text-right text-[#ef4444]">{hud.gibs}</span>
                <span className="text-right text-[#f0e8dd]">{hud.wave}</span>
                <span className="text-right text-[#f26419]">R{hud.bestWave}</span>
                <span className="text-right text-[#e5a93c]">
                  {secretsFound}/{secretsTotal}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Action Row */}
        {isClient ? (
          <div className="flex flex-col gap-3">
            <div className="bo2-metal-plate bg-[#16100e]/90 border-2 border-[#070505] border-l-4 border-l-[#f4b942] py-2.5 px-4 text-center font-bo2 text-base font-bold tracking-[0.16em] uppercase text-[#f4b942]">
              HOST CONTROLS REMATCH
            </div>
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={handleLeaveCoOpOrMenu}
              className="bo2-menu-btn bo2-metal-plate w-full py-3 px-6 font-bo2 text-2xl font-bold tracking-[0.16em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#f4b942] ring-1 ring-[#3d2920] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
            >
              LEAVE CO-OP / MAIN MENU
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUiClick?.();
                onRestart();
              }}
              className="bo2-menu-btn w-full py-3 px-6 font-bo2 text-2xl font-bold tracking-[0.16em] uppercase bg-gradient-to-r from-[#b81c14] via-[#d92818] to-[#c93d14] hover:from-[#d9261b] hover:to-[#f26419] text-[#fff8f0] border-2 border-[#070505] border-l-4 border-l-[#f4b942] ring-1 ring-[#ff7a29]/75 shadow-[4px_4px_0_#070505,0_0_24px_rgba(242,100,25,0.34)] transition-all whitespace-nowrap cursor-pointer"
            >
              PLAY AGAIN
            </button>

            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={handleLeaveCoOpOrMenu}
              className="bo2-menu-btn bo2-metal-plate w-full py-3 px-6 font-bo2 text-2xl font-bold tracking-[0.16em] uppercase bg-[#1a1311]/95 hover:bg-[#261b18] text-[#e3d7cb] hover:text-white border-2 border-[#070505] border-l-4 border-l-[#5a3b2c] hover:border-l-[#f4b942] ring-1 ring-[#3d2920] shadow-[4px_4px_0_#070505] transition-all whitespace-nowrap cursor-pointer"
            >
              {isCoOp ? 'LEAVE CO-OP' : 'MAIN MENU'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
