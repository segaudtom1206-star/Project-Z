import { RefObject, useState } from 'react';
import { Map as MapIcon, Maximize2, Minimize2, Pause, Volume2, VolumeX } from 'lucide-react';
import {
  ActivePowerUp,
  BossHudState,
  DamageIndicator,
  HitmarkerState,
  HudSnapshot,
  InteractionKind,
  PerkId,
  PowerUpKind,
  RoundAnimPhase,
  WeaponId,
} from '../game/types';
import { ELEMENTAL_MOD_META } from '../game/systems/packAPunch';
import { WEAPONS, getEffectiveWeaponSpec } from '../game/weapons';
import { BlueprintMapOverlay } from './BlueprintMapOverlay';
import { WeaponSilhouette } from './WeaponSilhouette';
import perkElectricCherryImg from '../assets/images/perk_electric_cherry_1796300045780.jpg';
import perkPhdFlopperImg from '../assets/images/perk_phd_flopper_1796300047202.jpg';
import iconMonkeyBombImg from '../assets/images/icon_monkey_bomb_1796300049597.jpg';
import puEmptyPerkBottleImg from '../assets/images/pu_empty_perk_bottle_1796300047549.jpg';

interface GameHudProps {
  hud: HudSnapshot;
  recoilRef: RefObject<HTMLDivElement | null>;
  touchControlsActive?: boolean;
  isFullscreen?: boolean;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onToggleMap?: () => void;
  onToggleFullscreen?: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onCloseMap?: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

interface PerkMeta {
  name: string;
  shortTag: string;
  iconPath: string;
  borderColor: string;
  textColor: string;
  glowRgba: string;
}

const PERK_META: Record<PerkId, PerkMeta> = {
  QUICK_REVIVE: {
    name: 'Quick Revive',
    shortTag: 'QR',
    iconPath: '/assets/lockdown/icons/perk_quick_revive.png',
    borderColor: '#38bdf8',
    textColor: '#bae6fd',
    glowRgba: 'rgba(56, 189, 248, 0.35)',
  },
  JUGGERNOG: {
    name: 'Juggernog',
    shortTag: 'JUG',
    iconPath: '/assets/lockdown/icons/perk_juggernog.png',
    borderColor: '#ef4444',
    textColor: '#fecaca',
    glowRgba: 'rgba(239, 68, 68, 0.38)',
  },
  SPEED_COLA: {
    name: 'Speed Cola',
    shortTag: 'SPD',
    iconPath: '/assets/lockdown/icons/perk_speed_cola.png',
    borderColor: '#22c55e',
    textColor: '#bbf7d0',
    glowRgba: 'rgba(34, 197, 94, 0.35)',
  },
  DOUBLE_TAP: {
    name: 'Double Tap II',
    shortTag: '2X',
    iconPath: '/assets/lockdown/icons/perk_double_tap.png',
    borderColor: '#f97316',
    textColor: '#fed7aa',
    glowRgba: 'rgba(249, 115, 22, 0.38)',
  },
  STAMIN_UP: {
    name: 'Stamin-Up',
    shortTag: 'STM',
    iconPath: '/assets/lockdown/icons/perk_stamin_up.png',
    borderColor: '#facc15',
    textColor: '#fef08a',
    glowRgba: 'rgba(250, 204, 21, 0.35)',
  },
  ELECTRIC_CHERRY: {
    name: 'Electric Cherry',
    shortTag: 'CHRY',
    iconPath: perkElectricCherryImg,
    borderColor: '#38bdf8',
    textColor: '#bae6fd',
    glowRgba: 'rgba(56, 189, 248, 0.42)',
  },
  PHD_FLOPPER: {
    name: 'PhD Flopper',
    shortTag: 'PHD',
    iconPath: perkPhdFlopperImg,
    borderColor: '#c084fc',
    textColor: '#f3e8ff',
    glowRgba: 'rgba(192, 132, 252, 0.42)',
  },
};

interface PowerUpMeta {
  label: string;
  iconPath: string;
  accentColor: string;
  glowRgba: string;
}

const POWERUP_META: Record<PowerUpKind, PowerUpMeta> = {
  INSTA_KILL: {
    label: 'Insta-Kill',
    iconPath: '/assets/lockdown/icons/pu_insta_kill.png',
    accentColor: '#ef4444',
    glowRgba: 'rgba(239, 68, 68, 0.36)',
  },
  DOUBLE_POINTS: {
    label: 'Double Points',
    iconPath: '/assets/lockdown/icons/pu_double_points.png',
    accentColor: '#e5a93c',
    glowRgba: 'rgba(229, 169, 60, 0.36)',
  },
  MAX_AMMO: {
    label: 'Max Ammo',
    iconPath: '/assets/lockdown/icons/pu_max_ammo.png',
    accentColor: '#f0e8dd',
    glowRgba: 'rgba(240, 232, 221, 0.28)',
  },
  NUKE: {
    label: 'Kaboom',
    iconPath: '/assets/lockdown/icons/pu_nuke.png',
    accentColor: '#f26419',
    glowRgba: 'rgba(242, 100, 25, 0.4)',
  },
  CARPENTER: {
    label: 'Carpenter',
    iconPath: '/assets/lockdown/icons/pu_carpenter.png',
    accentColor: '#e5a93c',
    glowRgba: 'rgba(229, 169, 60, 0.36)',
  },
  FIRE_SALE: {
    label: 'Fire Sale',
    iconPath: '/assets/lockdown/icons/pu_fire_sale.png',
    accentColor: '#f26419',
    glowRgba: 'rgba(242, 100, 25, 0.38)',
  },
  EMPTY_PERK_BOTTLE: {
    label: '+1 Perk Slot',
    iconPath: puEmptyPerkBottleImg,
    accentColor: '#f4b942',
    glowRgba: 'rgba(244, 185, 66, 0.44)',
  },
};

const INTERACTION_TAG: Record<InteractionKind, string> = {
  CRATE: 'Supply',
  BARRICADE: 'Barricade',
  PERK: 'Perk-a-Cola',
  PACK_A_PUNCH: 'Pack-a-Punch',
  MYSTERY_BOX: 'Mystery Box',
  DOOR: 'Cellblock Door',
  POWER_SWITCH: 'Power Grid',
  ELECTRIC_TRAP: 'Electric Trap',
  FUSE: 'Power Coil',
  SECRET_STASH: 'Secret Cache',
  VAULT_DOOR: 'PaP Vault',
  OVERRIDE_CONSOLE: 'Override Console',
  MASTER_KEY: 'Master Key',
  SIGNAL_RELAY: 'Signal Relay',
  EXTRACTION_BEACON: 'Extraction Pad',
  REVIVE: 'Revive',
};

function formatCountdownMmSs(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface BloodDripSpec {
  leftPct: number;
  widthPx: number;
  heightPx: number;
  delaySec: number;
  durationSec: number;
}

const BLOOD_DRIPS: readonly BloodDripSpec[] = [
  { leftPct: 6, widthPx: 4, heightPx: 68, delaySec: 0, durationSec: 3.1 },
  { leftPct: 16, widthPx: 5, heightPx: 92, delaySec: 0.7, durationSec: 3.6 },
  { leftPct: 29, widthPx: 3, heightPx: 58, delaySec: 1.4, durationSec: 2.8 },
  { leftPct: 43, widthPx: 6, heightPx: 104, delaySec: 0.3, durationSec: 3.9 },
  { leftPct: 58, widthPx: 4, heightPx: 74, delaySec: 1.8, durationSec: 3.2 },
  { leftPct: 71, widthPx: 5, heightPx: 88, delaySec: 0.9, durationSec: 3.5 },
  { leftPct: 84, widthPx: 3, heightPx: 62, delaySec: 2.1, durationSec: 2.9 },
  { leftPct: 93, widthPx: 5, heightPx: 82, delaySec: 1.1, durationSec: 3.4 },
];

function computeBloodOverlayOpacity(healthRatio: number, damageFlash: number): number {
  if (healthRatio >= 0.96 && damageFlash <= 0.05) {
    return 0;
  }

  let base = 0;
  if (healthRatio < 0.96) {
    if (healthRatio >= 0.85) {
      base = ((0.96 - healthRatio) / 0.11) * 0.24;
    } else if (healthRatio >= 0.55) {
      base = 0.24 + ((0.85 - healthRatio) / 0.3) * 0.34;
    } else if (healthRatio >= 0.3) {
      base = 0.58 + ((0.55 - healthRatio) / 0.25) * 0.36;
    } else {
      base = 0.94;
    }
  }

  const flashBoost = damageFlash > 0.05 ? Math.min(0.94, damageFlash * 0.72) : 0;
  return Math.max(base, flashBoost);
}

function PerkIconGlyph({ perkId, color }: { perkId: PerkId; color: string }) {
  if (perkId === 'QUICK_REVIVE') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.5" stroke={color} strokeWidth="1.6" />
        <path
          d="M10 5.5L13.2 9.5H11.2V14.5H8.8V9.5H6.8L10 5.5Z"
          fill={color}
          stroke="#070505"
          strokeWidth="0.7"
        />
      </svg>
    );
  }
  if (perkId === 'JUGGERNOG') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <path
          d="M8.2 3.2H11.8V8.2H16.8V11.8H11.8V16.8H8.2V11.8H3.2V8.2H8.2V3.2Z"
          fill={color}
          stroke="#070505"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (perkId === 'SPEED_COLA') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <path
          d="M4 5L9.5 10L4 15M10.5 5L16 10L10.5 15"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (perkId === 'DOUBLE_TAP') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <path
          d="M6.5 3.5L8.2 6.5V16.5H4.8V6.5L6.5 3.5ZM13.5 3.5L15.2 6.5V16.5H11.8V6.5L13.5 3.5Z"
          fill={color}
          stroke="#070505"
          strokeWidth="1.1"
        />
      </svg>
    );
  }
  if (perkId === 'ELECTRIC_CHERRY') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <path
          d="M11.5 2L5 10.5H9.8L8.2 18L15.2 9.2H10.4L11.5 2Z"
          fill={color}
          stroke="#070505"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <circle cx="14.5" cy="14.8" r="2.6" fill="#ef4444" stroke="#070505" strokeWidth="0.9" />
      </svg>
    );
  }
  if (perkId === 'PHD_FLOPPER') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="6.8" stroke={color} strokeWidth="1.5" />
        <path d="M10 10L6.2 4.5A6.5 6.5 0 0 1 13.8 4.5Z" fill={color} />
        <path d="M10 10L4 13.4A6.5 6.5 0 0 0 10 16.5Z" fill={color} />
        <path d="M10 10L16 13.4A6.5 6.5 0 0 1 10 16.5Z" fill={color} />
        <circle cx="10" cy="10" r="1.9" fill="#070505" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none" aria-hidden="true">
      <path
        d="M11.5 2.5L4.5 11H10L8.5 17.5L15.5 9H10L11.5 2.5Z"
        fill={color}
        stroke="#070505"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PowerUpGlyph({ kind, color }: { kind: PowerUpKind; color: string }) {
  if (kind === 'INSTA_KILL') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
        <circle cx="10" cy="8.5" r="5.5" fill={color} stroke="#070505" strokeWidth="1.2" />
        <rect x="7.5" y="13" width="5" height="3.5" rx="0.8" fill={color} stroke="#070505" strokeWidth="1" />
        <circle cx="8.1" cy="8.2" r="1.1" fill="#070505" />
        <circle cx="11.9" cy="8.2" r="1.1" fill="#070505" />
      </svg>
    );
  }
  if (kind === 'DOUBLE_POINTS') {
    return (
      <span
        className="font-mono-num text-sm font-bold leading-none px-1 border border-[#070505]"
        style={{ backgroundColor: color, color: '#070505' }}
        aria-hidden="true"
      >
        2X
      </span>
    );
  }
  if (kind === 'FIRE_SALE') {
    return (
      <span
        className="font-mono-num text-xs font-bold leading-none px-1 py-0.5 border border-[#070505]"
        style={{ backgroundColor: color, color: '#070505' }}
        aria-hidden="true"
      >
        $10
      </span>
    );
  }
  if (kind === 'MAX_AMMO') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
        <rect x="3.5" y="6" width="13" height="10" rx="1" fill={color} stroke="#070505" strokeWidth="1.2" />
        <path d="M6.5 6V4H13.5V6" stroke={color} strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === 'CARPENTER') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M4 7.5H13.5V4.5H16V10.5H13.5V9.5H10.5V16.5H8V9.5H4V7.5Z"
          fill={color}
          stroke="#070505"
          strokeWidth="1.1"
        />
      </svg>
    );
  }
  if (kind === 'EMPTY_PERK_BOTTLE') {
    return (
      <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M8 2.5H12V5.5L14 8.5V16.5C14 17.1 13.5 17.5 12.9 17.5H7.1C6.5 17.5 6 17.1 6 16.5V8.5L8 5.5V2.5Z"
          fill={color}
          stroke="#070505"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <line x1="7.5" y1="12" x2="12.5" y2="12" stroke="#070505" strokeWidth="1.2" />
        <line x1="10" y1="9.5" x2="10" y2="14.5" stroke="#070505" strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="6" fill={color} stroke="#070505" strokeWidth="1.2" />
      <circle cx="10" cy="10" r="2" fill="#070505" />
    </svg>
  );
}

/**
 * Angled Call of Duty BO2 Perk-a-Cola shield crest (.bo2-perk-shield)
 */
function PerkMedallion({ perkId }: { perkId: PerkId }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = PERK_META[perkId];

  return (
    <div
      title={meta.name}
      aria-label={meta.name}
      className="relative w-10 h-11 select-none"
      style={{
        filter: `drop-shadow(2px 3px 0 #070505) drop-shadow(0 0 8px ${meta.glowRgba})`,
      }}
    >
      {/* Colored shield rim */}
      <div
        className="w-full h-full bo2-perk-shield p-[2px]"
        style={{ backgroundColor: meta.borderColor }}
      >
        {/* Smoked dark shield body */}
        <div
          className="w-full h-full bo2-perk-shield flex flex-col items-center justify-center pb-1.5"
          style={{
            background:
              'linear-gradient(180deg, rgba(24, 18, 16, 0.96) 0%, rgba(10, 8, 7, 0.98) 100%)',
          }}
        >
          {!imgFailed ? (
            <img
              src={meta.iconPath}
              alt={meta.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className={`w-7 h-7 drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] select-none ${
                perkId === 'ELECTRIC_CHERRY' || perkId === 'PHD_FLOPPER'
                  ? 'object-cover rounded-[2px]'
                  : 'object-contain'
              }`}
              draggable={false}
            />
          ) : (
            <>
              <PerkIconGlyph perkId={perkId} color={meta.textColor} />
              <span
                className="font-mono-num text-[9px] font-bold leading-none tracking-wider mt-0.5"
                style={{ color: meta.textColor }}
              >
                {meta.shortTag}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PerkBadges({ perks, maxPerkSlots }: { perks: PerkId[]; maxPerkSlots: number }) {
  if (perks.length === 0 && maxPerkSlots <= 4) return null;
  const isCapped = perks.length >= maxPerkSlots;
  const isExpanded = maxPerkSlots > 4;

  return (
    <div className="flex items-center justify-center gap-2 pt-0.5" aria-label="Active perks">
      {perks.map((perkId) => (
        <PerkMedallion key={perkId} perkId={perkId} />
      ))}
      <div
        title={`Perk Slots (${perks.length} of ${maxPerkSlots} active — Wardens drop +1 Empty Perk Bottles)`}
        className="flex flex-col items-start pl-1 select-none bo2-hud-shadow"
      >
        <span className="font-bo2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#b8a99a] leading-none">
          PERKS
        </span>
        <span
          className={`font-mono-num text-sm font-bold leading-none mt-0.5 ${
            isExpanded ? 'text-[#f4b942]' : isCapped ? 'text-[#f26419]' : 'text-[#f0e8dd]'
          }`}
        >
          {perks.length}/{maxPerkSlots}
        </span>
      </div>
    </div>
  );
}

function PowerUpMedallion({ powerUp }: { powerUp: ActivePowerUp }) {
  const [imgFailed, setImgFailed] = useState(false);
  const meta = POWERUP_META[powerUp.kind];
  const isExpiring = powerUp.remaining < 5;
  const pct = Math.max(0, Math.min(100, (powerUp.remaining / Math.max(0.1, powerUp.duration)) * 100));
  const timeText =
    powerUp.remaining < 5 ? `${Math.max(0, powerUp.remaining).toFixed(1)}s` : `${Math.ceil(powerUp.remaining)}s`;

  return (
    <div
      className={`bg-[#0d0a09]/88 border border-[#2d221d]/90 px-2.5 py-1.5 ${
        isExpiring ? 'bo2-powerup-blink' : ''
      }`}
      style={{
        boxShadow: `3px 3px 0 #070505, 0 0 10px ${meta.glowRgba}`,
      }}
    >
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 flex items-center justify-center bg-[#080606] border border-[#2d221d] shrink-0 overflow-hidden">
          {!imgFailed ? (
            <img
              src={meta.iconPath}
              alt={meta.label}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-5 h-5 object-contain select-none"
              draggable={false}
            />
          ) : (
            <PowerUpGlyph kind={powerUp.kind} color={meta.accentColor} />
          )}
        </div>
        <span
          className="font-bo2 text-xs font-bold uppercase tracking-[0.12em] leading-none"
          style={{ color: meta.accentColor }}
        >
          {meta.label}
        </span>
        <span className="font-mono-num text-sm font-bold text-[#f0e8dd] leading-none">
          {timeText}
        </span>
      </div>
      <div className="mt-1 h-1 w-full bg-[#140e0c] border border-[#070505] overflow-hidden">
        <div
          className="h-full"
          style={{
            width: `${pct}%`,
            backgroundColor: isExpiring ? '#ef4444' : meta.accentColor,
          }}
        />
      </div>
    </div>
  );
}

function PowerUpTimers({ powerUps }: { powerUps: ActivePowerUp[] }) {
  if (powerUps.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-2" aria-label="Active power-ups">
      {powerUps.map((pu) => (
        <PowerUpMedallion key={pu.kind} powerUp={pu} />
      ))}
    </div>
  );
}

function BossHealthBars({ bosses }: { bosses: readonly BossHudState[] | undefined }) {
  if (!bosses || bosses.length === 0) return null;

  return (
    <div className="flex flex-col items-center gap-1.5 w-[min(92vw,360px)]" aria-label="Boss health">
      {bosses.map((boss) => {
        const hpPct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
        const displayName =
          boss.name || (boss.variant === 'ELECTRO_WARDEN' ? 'ELECTRO-WARDEN' : 'THE WARDEN');

        return (
          <div key={boss.id} className="w-full">
            <div className="flex items-baseline justify-between gap-2 mb-0.5">
              <span className="font-bo2 text-sm md:text-base font-bold uppercase tracking-[0.14em] text-[#f0e8dd] bo2-hud-shadow leading-none truncate">
                {displayName}
              </span>
              <span
                className={`font-bo2 text-[11px] font-bold uppercase tracking-[0.12em] bo2-hud-shadow leading-none shrink-0 ${
                  boss.helmetBroken ? 'text-[#f26419]' : 'text-[#b8a99a]'
                }`}
              >
                {boss.helmetBroken ? '[HELMET BROKEN]' : '[ARMORED HELMET]'}
              </span>
            </div>
            <div className="h-2.5 w-full bg-[#0a0706]/90 border-2 border-[#070505] shadow-[2px_2px_0_#070505] overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${hpPct}%`,
                  background: 'linear-gradient(90deg, #cc1f1a 0%, #e63b1c 52%, #f26419 100%)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function BulletPips({ ammoInMag, magSize }: { ammoInMag: number; magSize: number }) {
  const safeMag = Math.max(1, magSize);
  const safeAmmo = Math.max(0, Math.min(safeMag, ammoInMag));
  const useScaledPips = safeMag > 32;
  const totalPips = useScaledPips ? 24 : safeMag;
  const filledPips = useScaledPips
    ? safeAmmo === 0
      ? 0
      : Math.max(1, Math.min(totalPips, Math.round((safeAmmo / safeMag) * totalPips)))
    : safeAmmo;

  return (
    <div
      className="flex items-end justify-end gap-[2px] flex-nowrap"
      aria-label={`Magazine rounds: ${safeAmmo} of ${safeMag}`}
    >
      {Array.from({ length: totalPips }, (_, idx) => {
        const isFilled = idx < filledPips;
        return (
          <svg
            key={idx}
            viewBox="0 0 6 18"
            className="w-[5px] h-[16px] shrink-0"
            fill="none"
            aria-hidden="true"
          >
            {/* Pointed cartridge silhouette */}
            <path
              d="M3 0.5L5.2 5.2V16.8H0.8V5.2L3 0.5Z"
              fill={isFilled ? '#f26419' : 'rgba(20, 14, 12, 0.72)'}
              stroke={isFilled ? '#e5a93c' : 'rgba(240, 232, 221, 0.2)'}
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
            {isFilled && (
              <rect x="1.6" y="7" width="2.8" height="8" fill="#e5a93c" fillOpacity="0.35" />
            )}
          </svg>
        );
      })}
    </div>
  );
}

function EquipmentIconsRow({
  grenades,
  cookRatio,
  cookUrgent,
  monkeyBombs,
  monkeyBombsUnlocked,
  stamina,
}: {
  grenades: number;
  cookRatio: number;
  cookUrgent: boolean;
  monkeyBombs: number;
  monkeyBombsUnlocked: boolean;
  stamina: number;
}) {
  const [monkeyImgFailed, setMonkeyImgFailed] = useState(false);
  const isExhausted = stamina < 0.2;

  return (
    <div className="flex items-center justify-end gap-3 mt-1.5" aria-label="Equipment status">
      {/* 0. Monkey Bomb icon when unlocked from Mystery Box */}
      {monkeyBombsUnlocked && (
        <div
          className={`flex items-center justify-center ${
            monkeyBombs > 0 ? 'opacity-100' : 'opacity-30 grayscale'
          }`}
          title="Monkey Bomb Decoy (Q)"
        >
          {!monkeyImgFailed ? (
            <img
              src={iconMonkeyBombImg}
              alt="Monkey Bomb"
              referrerPolicy="no-referrer"
              onError={() => setMonkeyImgFailed(true)}
              className="w-5 h-5 object-cover border border-[#f4b942]/80 shadow-[1px_2px_0_#070505] select-none"
              draggable={false}
            />
          ) : (
            <svg viewBox="0 0 20 20" className="w-4.5 h-4.5 text-[#f4b942] drop-shadow-[1px_2px_0_#070505]" fill="none" aria-hidden="true">
              <circle cx="10" cy="10" r="6" fill="currentColor" stroke="#070505" strokeWidth="1.2" />
              <circle cx="8" cy="9" r="1.1" fill="#070505" />
              <circle cx="12" cy="9" r="1.1" fill="#070505" />
              <path d="M7.5 13H12.5" stroke="#070505" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          )}
        </div>
      )}

      {/* 1. Frag Grenade white silhouette */}
      <div
        className={`flex items-center justify-center ${
          cookRatio > 0
            ? cookUrgent
              ? 'text-[#ef4444] bo2-cook-alert'
              : 'text-[#f26419]'
            : grenades > 0
            ? 'text-[#f0e8dd]'
            : 'text-[#f0e8dd] opacity-30'
        }`}
        title="Frag Grenade (G)"
      >
        <svg viewBox="0 0 18 20" className="w-4 h-4.5 drop-shadow-[1px_2px_0_#070505]" fill="none" aria-hidden="true">
          <path d="M7 2H11V4.5H7V2Z" fill="currentColor" stroke="#070505" strokeWidth="0.9" />
          <path d="M11 2.8H13.5L14 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <ellipse cx="9" cy="11.5" rx="5.2" ry="6.2" fill="currentColor" stroke="#070505" strokeWidth="1" />
          <line x1="4.5" y1="11.5" x2="13.5" y2="11.5" stroke="#070505" strokeWidth="0.9" />
          <line x1="9" y1="6" x2="9" y2="17" stroke="#070505" strokeWidth="0.9" />
        </svg>
      </div>

      {/* 2. Combat Knife crisp white vector blade */}
      <div className="flex items-center justify-center text-[#f0e8dd]" title="Combat Knife (V)">
        <svg viewBox="0 0 22 20" className="w-5 h-4.5 drop-shadow-[1px_2px_0_#070505]" fill="none" aria-hidden="true">
          <path
            d="M19 2.5C15.5 3.5 11.5 6.5 9.2 10.2L11.5 12.2C15 9.5 17.8 6 19 2.5Z"
            fill="currentColor"
            stroke="#070505"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          <path d="M7.8 9.2L12.5 13.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M8.8 11.6L4 16.5L5.6 18L10.4 13.1"
            fill="currentColor"
            stroke="#070505"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* 3. Sprint Boot with integrated subtle stamina bar underneath */}
      <div className="flex flex-col items-center gap-0.5" title="Sprint Stamina (Shift)">
        <svg
          viewBox="0 0 20 18"
          className={`w-4.5 h-4 drop-shadow-[1px_2px_0_#070505] ${
            isExhausted ? 'text-[#ef4444]' : 'text-[#f0e8dd]'
          }`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 2.5H10.5V9.5L16.5 11.5V14.5H4.5V2.5Z"
            fill="currentColor"
            stroke="#070505"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <line x1="4.5" y1="15.8" x2="16.8" y2="15.8" stroke="#070505" strokeWidth="1.2" />
        </svg>
        <div
          className={`w-7 h-[3px] bg-[#0a0706]/90 border border-[#070505] overflow-hidden ${
            isExhausted ? 'bo2-cook-alert' : ''
          }`}
        >
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${Math.round(stamina * 100)}%`,
              backgroundColor: isExhausted ? '#ef4444' : stamina < 0.45 ? '#f26419' : '#f0e8dd',
            }}
          />
        </div>
      </div>
    </div>
  );
}

function HitmarkerOverlay({ hitmarker }: { hitmarker: HitmarkerState | null | undefined }) {
  if (!hitmarker || hitmarker.timer <= 0) return null;
  const ratio = Math.max(0, Math.min(1, hitmarker.timer / Math.max(0.01, hitmarker.maxTimer)));
  const isSpecial = hitmarker.isKill || hitmarker.isCritical;
  const strokeColor = hitmarker.isKill
    ? '#ef4444'
    : hitmarker.isCritical
    ? '#e5a93c'
    : '#f0e8dd';
  const innerAccent = hitmarker.isKill ? '#e5a93c' : strokeColor;
  const scale = 0.92 + ratio * 0.24;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-25 pointer-events-none flex items-center justify-center"
    >
      <svg
        viewBox="0 0 40 40"
        className="w-10 h-10"
        style={{
          opacity: Math.min(1, ratio * 1.25),
          transform: `scale(${scale.toFixed(3)})`,
        }}
      >
        <g stroke="#070505" strokeWidth={isSpecial ? 4.2 : 3.4} strokeLinecap="round">
          <line x1="7" y1="7" x2="14.5" y2="14.5" />
          <line x1="33" y1="7" x2="25.5" y2="14.5" />
          <line x1="7" y1="33" x2="14.5" y2="25.5" />
          <line x1="33" y1="33" x2="25.5" y2="25.5" />
        </g>
        <g stroke={strokeColor} strokeWidth={isSpecial ? 2.4 : 1.9} strokeLinecap="round">
          <line x1="7" y1="7" x2="14.5" y2="14.5" />
          <line x1="33" y1="7" x2="25.5" y2="14.5" />
          <line x1="7" y1="33" x2="14.5" y2="25.5" />
          <line x1="33" y1="33" x2="25.5" y2="25.5" />
        </g>
        {isSpecial && (
          <g stroke={innerAccent} strokeWidth="1.2" strokeLinecap="round">
            <line x1="12" y1="12" x2="15" y2="15" />
            <line x1="28" y1="12" x2="25" y2="15" />
            <line x1="12" y1="28" x2="15" y2="25" />
            <line x1="28" y1="28" x2="25" y2="25" />
          </g>
        )}
      </svg>
    </div>
  );
}

function DamageIndicatorsOverlay({
  indicators,
}: {
  indicators: readonly DamageIndicator[] | undefined;
}) {
  if (!indicators || indicators.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-25 pointer-events-none flex items-center justify-center overflow-hidden"
    >
      <div className="relative w-[min(74vw,74vh)] h-[min(74vw,74vh)]">
        {indicators.map((ind) => {
          const alpha = Math.max(0, Math.min(1, ind.alpha));
          if (alpha <= 0.01) return null;
          return (
            <svg
              key={ind.id}
              viewBox="0 0 200 200"
              className="absolute inset-0 w-full h-full"
              style={{
                opacity: alpha,
                transform: `rotate(${ind.angleRad}rad)`,
              }}
            >
              <path
                d="M174 58 A90 90 0 0 1 174 142"
                fill="none"
                stroke="#070505"
                strokeWidth="12"
                strokeLinecap="round"
                strokeOpacity="0.55"
              />
              <path
                d="M174 58 A90 90 0 0 1 174 142"
                fill="none"
                stroke="#cc1f1a"
                strokeWidth="8.5"
                strokeLinecap="round"
              />
              <path
                d="M178 72 A84 84 0 0 1 178 128"
                fill="none"
                stroke="#f0e8dd"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.65"
              />
            </svg>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Authentic Black Ops 2 Zombies bottom-left hand-scratched chalk round tally.
 * - Rounds 1-5: Rough scratched crimson/lava-orange tally slashes (with diagonal 5th slash).
 * - Round 6+: Glowing Agency FB numeral.
 * - ENDING phase: Incandescent white-to-lava-orange pulse during uncut round-end audio.
 * - STARTING phase: Blinding white flash -> molten orange -> glowing crimson chalk redraw.
 */
function Bo2RoundTally({
  wave,
  phase,
  progress,
  isDogRound,
}: {
  wave: number;
  phase: RoundAnimPhase;
  progress: number;
  isDogRound: boolean;
}) {
  let primaryStroke = isDogRound ? '#ef4444' : '#cc1f1a';
  let slashStroke = isDogRound ? '#f26419' : '#ef3222';
  let coreHighlightOpacity = isDogRound ? 0.34 : 0.16;
  let containerOpacity = 1;

  if (phase === 'ENDING') {
    const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI * 10);
    primaryStroke = pulse > 0.45 ? '#fff3e2' : '#ff7b29';
    slashStroke = pulse > 0.45 ? '#ffffff' : '#ff9947';
    coreHighlightOpacity = 0.45 + pulse * 0.45;
    if (progress > 0.88) {
      containerOpacity = Math.max(0.2, 1 - (progress - 0.88) * 6.5);
    }
  } else if (phase === 'STARTING') {
    if (progress < 0.22) {
      primaryStroke = '#ffffff';
      slashStroke = '#fff4e0';
      coreHighlightOpacity = 0.96;
    } else if (progress < 0.42) {
      primaryStroke = '#ff6b1a';
      slashStroke = '#ff9233';
      coreHighlightOpacity = 0.58;
    } else {
      primaryStroke = isDogRound ? '#ef4444' : '#cc1f1a';
      slashStroke = isDogRound ? '#f26419' : '#ef3222';
      coreHighlightOpacity = isDogRound ? 0.34 : 0.22;
    }
  }

  const animClass =
    phase === 'STARTING'
      ? 'bo2-tally-flash'
      : phase === 'ENDING'
      ? 'bo2-tally-ending'
      : 'bo2-tally-idle';

  const strokeReveal = phase === 'STARTING' ? Math.min(1, progress / 0.18) : 1;

  if (wave > 5) {
    return (
      <div
        key={`round-num-${wave}-${phase === 'STARTING' ? 'start' : 'steady'}`}
        className={`origin-bottom-left select-none ${animClass}`}
        style={{ opacity: containerOpacity }}
        aria-label={`Round ${wave}`}
      >
        <span
          className="font-bo2 text-7xl md:text-8xl font-bold leading-[0.8] tracking-tight font-mono-num"
          style={{ color: primaryStroke }}
        >
          {wave}
        </span>
      </div>
    );
  }

  const count = Math.max(1, Math.min(5, wave));
  const strokes = [
    { id: 1, d: 'M8 6 Q6 29 4 54', len: 52, isSlash: false },
    { id: 2, d: 'M21 5 Q20 28 18 55', len: 52, isSlash: false },
    { id: 3, d: 'M34 7 Q33 30 31 54', len: 52, isSlash: false },
    { id: 4, d: 'M47 6 Q46 28 44 55', len: 52, isSlash: false },
    { id: 5, d: 'M1 42 Q28 30 57 14', len: 68, isSlash: true },
  ];

  return (
    <div
      key={`round-tally-${wave}-${phase === 'STARTING' ? 'start' : 'steady'}`}
      className={`flex items-end gap-2 origin-bottom-left ${animClass}`}
      style={{ opacity: containerOpacity }}
      aria-label={`Round ${wave}`}
    >
      <svg
        viewBox="0 0 60 60"
        className="w-16 h-16 md:w-[70px] md:h-[70px] overflow-visible"
        aria-hidden="true"
      >
        {strokes.slice(0, count).map((s, idx) => {
          const isNewestStroke = idx === count - 1;
          const dashOffset = isNewestStroke ? s.len * (1 - strokeReveal) : 0;
          const baseColor = s.isSlash ? slashStroke : primaryStroke;

          return (
            <g key={s.id}>
              <path
                d={s.d}
                fill="none"
                stroke={baseColor}
                strokeWidth={s.isSlash ? 6.4 : 5.8}
                strokeLinecap="round"
                strokeDasharray={s.len}
                strokeDashoffset={dashOffset}
              />
              <path
                d={s.d}
                fill="none"
                stroke="#fff6ea"
                strokeOpacity={coreHighlightOpacity}
                strokeWidth={s.isSlash ? 2.2 : 1.8}
                strokeLinecap="round"
                strokeDasharray={s.len}
                strokeDashoffset={dashOffset}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function GameHud({
  hud,
  recoilRef,
  touchControlsActive = false,
  isFullscreen = false,
  onTogglePause,
  onToggleMute,
  onToggleMap,
  onToggleFullscreen,
  onSelectWeapon,
  onCloseMap,
  onUiHover,
  onUiClick,
}: GameHudProps) {
  const activeState = hud.weapons[hud.activeWeaponId];
  const isActivePap = Boolean(activeState?.packAPunched);
  const activeSpec = getEffectiveWeaponSpec(hud.activeWeaponId, isActivePap);
  const activeWeaponName = activeState?.displayName ?? activeSpec.name;

  const healthRatio = Math.max(0, Math.min(1, hud.hp / Math.max(1, hud.maxHp)));
  const missingRatio = 1 - healthRatio;
  const vignetteStrength = Math.max(
    0,
    Math.min(1, Math.max(hud.damageFlash * 0.85, missingRatio * 0.72))
  );
  const bloodOverlayOpacity = computeBloodOverlayOpacity(healthRatio, hud.damageFlash);
  const pulseBlood = healthRatio < 0.55;
  const showBloodDrips = healthRatio < 0.34 || hud.hpStateLabel === 'CRITICAL';

  const ammoInMag = activeState?.ammoInMag ?? 0;
  const ammoReserve = activeState?.ammoReserve ?? 0;
  const isLowAmmo = ammoInMag <= Math.ceil(activeSpec.magSize * 0.25);

  const nearbyCrate = hud.nearbyCrate;
  const crateProgress =
    nearbyCrate && typeof nearbyCrate.progress === 'number'
      ? Math.max(0, Math.min(1, nearbyCrate.progress))
      : null;

  const activePerks = hud.activePerks ?? [];
  const maxPerkSlots = hud.maxPerkSlots ?? 4;
  const activePowerUps = hud.activePowerUps ?? [];
  const isDogRound = hud.waveType === 'DOG_ROUND';
  const powerOn = Boolean(hud.powerOn);
  const fusesCollected = hud.fusesCollected ?? 0;
  const fusesTotal = hud.fusesTotal ?? 3;
  const vaultOpen = Boolean(hud.vaultOpen);
  const secretsFound = hud.secretsFound ?? 0;
  const secretsTotal = hud.secretsTotal ?? 2;
  const lockedMachinesCount = hud.lockedMachinesCount ?? 0;
  const showFusesQuest = powerOn || (hud.fusesTotal ?? 0) > 0 || vaultOpen;
  const stamina = Math.max(0, Math.min(1, hud.stamina ?? 1));
  const grenades = hud.grenades ?? 0;
  const maxGrenades = hud.maxGrenades ?? 4;
  const monkeyBombs = hud.monkeyBombs ?? 0;
  const maxMonkeyBombs = hud.maxMonkeyBombs ?? 3;
  const monkeyBombsUnlocked = Boolean(hud.monkeyBombsUnlocked);
  const activeAmmoMod = isActivePap ? (hud.activeAmmoMod ?? activeState?.ammoMod ?? null) : null;
  const activeAmmoModMeta = activeAmmoMod ? ELEMENTAL_MOD_META[activeAmmoMod] : null;
  const ammoModReadyRatio = Math.max(0, Math.min(1, hud.ammoModReadyRatio ?? 1));
  const brownoutActive = Boolean(hud.brownoutActive);
  const brownoutWarning = Boolean(hud.brownoutWarning);
  const brownoutRemaining = Math.max(0, Math.ceil(hud.brownoutRemaining ?? 0));
  const cookRatio = Math.max(0, Math.min(1, hud.grenadeCookRatio ?? 0));
  const cookUrgent = cookRatio > 0.65;
  const nukeFlashAlpha = Math.max(0, Math.min(1, hud.nukeFlashAlpha ?? 0));
  const isDowned = Boolean(hud.isDowned);
  const reviveProgress = Math.max(0, Math.min(1, hud.reviveProgress ?? 0));
  const hasQuickRevive = activePerks.includes('QUICK_REVIVE');
  const isCoOp = Boolean(hud.networkRole && hud.networkRole !== 'SOLO');
  const coopPlayers = hud.coopPlayers ?? [];
  const coopTeammates = coopPlayers.length > 1 ? coopPlayers.filter((p) => !p.isLocal) : [];
  const isCoOpDowned = isDowned && hud.bleedoutRatio !== undefined && coopPlayers.length > 1;
  const bleedoutRatio = Math.max(0, Math.min(1, hud.bleedoutRatio ?? 0));
  const sectorBanner = hud.sectorBanner;
  const activeBosses = hud.activeBosses;

  const rawLoadout = hud.loadout && hud.loadout.length > 0 ? hud.loadout : [hud.activeWeaponId];
  const slotWeapons: Array<WeaponId | null> = [rawLoadout[0] ?? null, rawLoadout[1] ?? null];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none overflow-hidden">
      {/* Layer A — Progressive Crimson Damage Vignette */}
      {vignetteStrength > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(127,29,29,0) 42%, rgba(185,28,28,${(
              vignetteStrength * 0.62
            ).toFixed(3)}) 78%, rgba(127,29,29,${(vignetteStrength * 0.94).toFixed(3)}) 100%)`,
          }}
        />
      )}

      {/* Layer B — AI Inked Blood Splatters */}
      {bloodOverlayOpacity > 0.005 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-10"
          style={{ opacity: bloodOverlayOpacity }}
        >
          <img
            src="/assets/lockdown/blood_overlay_screen.png"
            alt=""
            className={`w-full h-full object-cover select-none ${pulseBlood ? 'bo2-blood-pulse' : ''}`}
            draggable={false}
          />
        </div>
      )}

      {/* Layer C — Critical-HP Falling Blood Drops */}
      {showBloodDrips && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          {BLOOD_DRIPS.map((drip, idx) => (
            <div
              key={idx}
              className="bo2-blood-drip absolute top-0 rounded-b-full"
              style={{
                left: `${drip.leftPct}%`,
                width: `${drip.widthPx}px`,
                height: `${drip.heightPx}px`,
                animationDelay: `${drip.delaySec}s`,
                animationDuration: `${drip.durationSec}s`,
                background:
                  'linear-gradient(180deg, rgba(127, 29, 29, 0.08) 0%, rgba(153, 27, 27, 0.78) 58%, #ef4444 90%, #7f1d1d 100%)',
                boxShadow: '0 2px 6px rgba(127, 29, 29, 0.85)',
              }}
            >
              <span
                className="block absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full"
                style={{
                  width: `${drip.widthPx + 3}px`,
                  height: `${drip.widthPx + 5}px`,
                  background:
                    'radial-gradient(circle at 38% 32%, #ef4444 0%, #b91c1c 58%, #7f1d1d 100%)',
                }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Viewport-pinned Directional Damage Arcs */}
      <DamageIndicatorsOverlay indicators={hud.damageIndicators} />

      {/* Viewport-pinned BO2 Crosshair Hitmarker */}
      <HitmarkerOverlay hitmarker={hud.hitmarker} />

      {/* Top-Center Stack: Spectator Banner · Boss HP Bars · Extraction Banner · Cinematic Sector Entry Ribbon · Status Toast */}
      <div
        className={`pointer-events-none fixed left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 sm:gap-2 max-w-[calc(100vw-2rem)] ${
          touchControlsActive ? 'top-16 sm:top-20' : 'top-3 sm:top-5'
        }`}
      >
        {hud.isSpectating && (
          <div
            aria-live="polite"
            className="bo2-metal-plate px-4 sm:px-5 py-1.5 sm:py-2 bg-[#0e0a09]/92 border-2 border-[#070505] border-l-4 border-l-[#f4b942] shadow-[4px_4px_0_#070505] text-center"
          >
            <span className="font-bo2 text-xs sm:text-base font-bold uppercase tracking-[0.14em] sm:tracking-[0.16em] text-[#f0e8dd]">
              SPECTATING{' '}
              <span className="text-[#f4b942]">{hud.spectatingTargetName ?? 'TEAMMATE'}</span>
              <span aria-hidden="true" className="text-[#f26419] mx-1.5">
                ·
              </span>
              {touchControlsActive ? 'RESPAWNS NEXT ROUND' : 'RESPAWNS NEXT ROUND (CLICK TO CYCLE)'}
            </span>
          </div>
        )}

        <BossHealthBars bosses={activeBosses} />

        {(brownoutActive || brownoutWarning) && (
          <div
            aria-live="assertive"
            className={`px-4 py-1.5 bg-[#120808]/92 border-2 border-[#070505] border-l-4 shadow-[4px_4px_0_#070505] text-center ${
              brownoutActive
                ? 'border-l-[#ef4444] bo2-blood-pulse'
                : 'border-l-[#f4b942] bo2-cook-alert'
            }`}
          >
            <div className="font-bo2 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] leading-none flex items-center justify-center gap-2">
              <span className={brownoutActive ? 'text-[#ef4444]' : 'text-[#f4b942]'}>
                {brownoutActive ? 'GENERATOR BROWNOUT' : 'GENERATOR OVERLOAD'}
              </span>
              <span aria-hidden="true" className="text-[#6b5c52]">
                ·
              </span>
              <span className="font-mono-num text-[#f0e8dd]">
                {brownoutActive ? `${brownoutRemaining}S` : 'SURGE IMMINENT'}
              </span>
            </div>
          </div>
        )}

        {(hud.escapeQuest?.stage === 'HOLDOUT' || hud.escapeQuest?.stage === 'EXTRACT_READY') && (
          <div
            aria-live="polite"
            className={`${touchControlsActive ? 'w-64 sm:w-80' : 'w-80'} bg-[#0d0a09]/92 border-2 border-[#070505] shadow-[4px_4px_0_#070505] overflow-hidden`}
          >
            {hud.escapeQuest.stage === 'HOLDOUT' ? (
              <>
                <div className="h-[3px] w-full bg-[#ef4444] bo2-blood-pulse" />
                <div className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bo2 text-sm font-bold uppercase tracking-[0.14em] text-[#ef4444] leading-none">
                      COURTYARD EXTRACTION IN{' '}
                      <span className="font-mono-num text-[#f4b942]">
                        {formatCountdownMmSs(hud.escapeQuest.holdoutRemaining)}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[#1a110f] border border-[#070505] overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(
                            100,
                            (hud.escapeQuest.holdoutRemaining /
                              Math.max(1, hud.escapeQuest.holdoutDuration)) *
                              100
                          )
                        )}%`,
                        background:
                          'linear-gradient(90deg, #cc1f1a 0%, #f26419 60%, #f4b942 100%)',
                      }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div
                  className="h-[3px] w-full bg-[#f4b942]"
                  style={{ boxShadow: '0 0 10px rgba(244, 185, 66, 0.85)' }}
                />
                <div className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bo2 text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#f4b942] leading-none">
                      CHOPPER ON STATION — BOARD IN COURTYARD
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#f0e8dd] leading-none shrink-0">
                      {Math.round(Math.max(0, Math.min(1, hud.escapeQuest.extractProgress)) * 100)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[#1a110f] border border-[#070505] overflow-hidden">
                    <div
                      className="h-full transition-all duration-100"
                      style={{
                        width: `${Math.max(
                          0,
                          Math.min(100, hud.escapeQuest.extractProgress * 100)
                        )}%`,
                        background: 'linear-gradient(90deg, #f26419 0%, #f4b942 100%)',
                      }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {sectorBanner && sectorBanner.alpha > 0.01 && (
          <div
            aria-live="polite"
            className="px-10 py-2 text-center min-w-[280px] max-w-md border-y border-[#e5a93c]/35"
            style={{
              opacity: Math.max(0, Math.min(1, sectorBanner.alpha)),
              background:
                'linear-gradient(90deg, rgba(7,5,5,0) 0%, rgba(10,7,6,0.82) 22%, rgba(10,7,6,0.82) 78%, rgba(7,5,5,0) 100%)',
            }}
          >
            <div className="font-bo2 text-xl md:text-2xl font-bold uppercase tracking-[0.22em] text-[#f0e8dd] bo2-hud-shadow leading-none">
              {sectorBanner.name}
            </div>
            {sectorBanner.subtitle && (
              <div className="mt-1 font-bo2 text-xs font-bold uppercase tracking-[0.2em] text-[#e5a93c] bo2-hud-shadow leading-none">
                {sectorBanner.subtitle}
              </div>
            )}
          </div>
        )}

        {hud.statusBanner && (
          <div
            className="px-6 py-1 text-center font-bo2 text-sm md:text-base font-bold tracking-[0.16em] uppercase text-[#e5a93c] bo2-hud-shadow"
            style={{
              background:
                'linear-gradient(90deg, rgba(7,5,5,0) 0%, rgba(10,7,6,0.72) 20%, rgba(10,7,6,0.72) 80%, rgba(7,5,5,0) 100%)',
            }}
          >
            {hud.statusBanner}
          </div>
        )}
      </div>

      {/* Last Stand / Auto-Revive Crimson Vignette & Overlay */}
      {isDowned && (
        <div
          aria-live="assertive"
          className="fixed inset-0 z-25 pointer-events-none flex flex-col items-center justify-center"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(120,12,12,0.14) 32%, rgba(127,18,18,0.72) 100%)',
          }}
        >
          <div
            className="bo2-metal-plate px-6 py-3.5 text-center min-w-[260px] max-w-md"
            style={{
              boxShadow: `5px 5px 0 #070505, inset 0 0 0 1px ${
                hasQuickRevive ? '#e5a93c' : '#ef4444'
              }`,
            }}
          >
            <div
              className={`font-bo2 text-2xl font-bold uppercase tracking-[0.18em] leading-none ${
                hasQuickRevive ? 'text-[#e5a93c]' : 'text-[#ef4444]'
              }`}
            >
              {hasQuickRevive ? 'Last Stand · Quick Revive' : 'Downed · Last Stand'}
            </div>
            {isCoOpDowned ? (
              <>
                <div className="mt-1.5 text-xs font-bo2 font-bold uppercase tracking-[0.14em] text-[#dcd2c4]">
                  {touchControlsActive
                    ? 'BLEEDING OUT · HOLD INTERACT NEAR TEAMMATE OR WAIT FOR REVIVE'
                    : 'BLEEDING OUT · HOLD F NEAR TEAMMATE OR WAIT FOR REVIVE'}
                </div>
                <div className="mt-2 h-2 w-full bg-[#1e1210] border border-[#070505] overflow-hidden">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${bleedoutRatio * 100}%`,
                      backgroundColor: '#ef4444',
                    }}
                  />
                </div>
                {reviveProgress > 0 && (
                  <div className="mt-2">
                    <div className="text-[11px] font-mono-num font-bold uppercase tracking-[0.14em] text-[#e5a93c]">
                      REVIVING {Math.round(reviveProgress * 100)}%
                    </div>
                    <div className="mt-1 h-1.5 w-full bg-[#1e1210] border border-[#070505] overflow-hidden">
                      <div
                        className="h-full transition-all duration-75"
                        style={{
                          width: `${reviveProgress * 100}%`,
                          backgroundColor: '#e5a93c',
                        }}
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="mt-1.5 text-xs font-mono-num uppercase tracking-[0.14em] text-[#dcd2c4]">
                  {hasQuickRevive
                    ? `Auto-Reviving ${Math.round(reviveProgress * 100)}%`
                    : `Bleeding Out ${Math.round((1 - reviveProgress) * 100)}%`}
                </div>
                <div className="mt-2 h-2 w-full bg-[#1e1210] border border-[#070505] overflow-hidden">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${reviveProgress * 100}%`,
                      backgroundColor: hasQuickRevive ? '#e5a93c' : '#cc1f1a',
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* S5-UI-01 / S9: Toggle TAB Interactive Top-Down Prison Map */}
      {hud.mapOpen && (
        <BlueprintMapOverlay
          mapOpen={Boolean(hud.mapOpen)}
          blueprint={hud.blueprint}
          escapeQuest={hud.escapeQuest}
          sectorName={hud.sectorName}
          powerOn={hud.powerOn}
          fusesCollected={hud.fusesCollected}
          fusesTotal={hud.fusesTotal}
          vaultOpen={hud.vaultOpen}
          secretsFound={hud.secretsFound}
          secretsTotal={hud.secretsTotal}
          onClose={onCloseMap}
          onUiHover={onUiHover}
          onUiClick={onUiClick}
        />
      )}

      {/* S4-FX-01: Nuke Full-Screen White-Gold Blinding Flash */}
      {nukeFlashAlpha > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none"
          style={{
            opacity: nukeFlashAlpha,
            background:
              'radial-gradient(circle at 50% 50%, #ffffff 0%, #fff7d6 45%, #fde68a 100%)',
          }}
        />
      )}

      {/* Recoil-coupled container driven directly at 60fps via ref by IronblockEngine */}
      <div
        ref={recoilRef}
        className={`bo2-hud-frame relative z-20 w-full h-full flex flex-col justify-between will-change-transform ${
          touchControlsActive ? 'safe-area-hud' : 'p-3 sm:p-4 lg:p-6'
        }`}
      >
        {/* TOP PERIMETER: Raw Borderless Sector Typography (Left) · Compact Mobile Strip (Center if Touch) · Utility Controls (Right) */}
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Raw Borderless BO2 Typography */}
          <div
            className={`flex flex-col items-start select-none ${
              touchControlsActive ? 'max-w-[138px] sm:max-w-[190px] shrink-0' : ''
            }`}
          >
            <div
              className={`font-bo2 font-bold uppercase tracking-[0.08em] text-[#f0e8dd] bo2-hud-shadow leading-none ${
                touchControlsActive
                  ? 'text-sm sm:text-lg truncate w-full'
                  : 'text-2xl md:text-[26px]'
              }`}
            >
              {hud.sectorName}
            </div>
            <div
              className={`mt-1 font-bo2 font-bold uppercase tracking-[0.14em] bo2-hud-shadow leading-none ${
                touchControlsActive ? 'text-[10px] sm:text-xs' : 'text-xs md:text-sm'
              } ${powerOn ? 'text-[#e5a93c]' : 'text-[#b8a99a]'}`}
            >
              {powerOn ? 'POWER ON' : 'POWER OFF'}
            </div>
            {isCoOp && hud.roomCode && (
              <div
                className={`mt-1 font-bo2 font-bold uppercase tracking-[0.16em] text-[#f0e8dd] bo2-hud-shadow leading-none ${
                  touchControlsActive ? 'text-[10px]' : 'text-xs'
                }`}
              >
                CO-OP ·{' '}
                <span className="font-mono-num text-[#f4b942]">ROOM {hud.roomCode}</span>
              </div>
            )}
            <div
              className={`mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-bo2 font-bold uppercase tracking-[0.12em] text-[#a8988d] bo2-hud-shadow leading-tight ${
                touchControlsActive ? 'text-[10px] sm:text-xs' : 'text-xs gap-x-2.5'
              }`}
            >
              <span className={hud.waveState === 'INTERMISSION' ? 'text-[#f26419]' : 'text-[#dcd2c4]'}>
                {hud.waveState === 'INTERMISSION'
                  ? `NEXT ROUND IN ${hud.intermissionSeconds}S`
                  : `${hud.zombiesRemaining} LEFT`}
              </span>

              {showFusesQuest && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className={vaultOpen || fusesCollected >= fusesTotal ? 'text-[#e5a93c]' : 'text-[#b8a99a]'}>
                    {vaultOpen ? 'VAULT OPEN' : `${fusesCollected}/${fusesTotal} FUSES`}
                  </span>
                </>
              )}

              {secretsFound > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#e5a93c]">
                    {secretsFound}/{secretsTotal} SECRETS
                  </span>
                </>
              )}

              {lockedMachinesCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#ef4444]">
                    {lockedMachinesCount} LOCKED
                  </span>
                </>
              )}

              {isDogRound && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#ef4444]">HELLHOUNDS</span>
                </>
              )}

              {hud.escapeQuest?.endlessRewardActive && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#f4b942]">ENDLESS MASTER</span>
                </>
              )}

              {hud.escapeQuest?.hasMasterKey && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#f4b942]">MASTER KEY</span>
                </>
              )}

              {hud.escapeQuest?.stage === 'CHARGE_RELAYS' && (
                <>
                  <span aria-hidden="true" className="text-[#6b5c52]">
                    ·
                  </span>
                  <span className="text-[#e5a93c]">
                    RELAYS {hud.escapeQuest.relaysCompleted}/{hud.escapeQuest.relaysTotal}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Mobile Top-Center Compact HUD Strip (leaves bottom twin-stick corners completely clear) */}
          {touchControlsActive && (
            <div className="flex-1 min-w-0 flex flex-col items-center gap-1 select-none">
              <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 px-2 py-1 bg-[#0d0a09]/88 border-2 border-[#070505] ring-1 ring-[#3b2820] shadow-[3px_3px_0_#070505] max-w-full overflow-hidden">
                {/* Round Badge */}
                <span
                  className={`px-1.5 py-0.5 font-mono-num text-xs sm:text-sm font-bold uppercase leading-none border border-[#070505] shrink-0 ${
                    isDogRound
                      ? 'bg-[#7f1d1d] text-[#fecaca]'
                      : 'bg-[#58110c] text-[#f4b942]'
                  }`}
                >
                  R{hud.wave}
                </span>

                {/* Points ($) */}
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-mono-num text-sm sm:text-base font-bold text-[#f26419] leading-none">
                    ${hud.points}
                  </span>
                  {hud.doublePointsActive && (
                    <span className="px-1 py-0.5 text-[9px] font-mono-num font-bold bg-[#e5a93c] text-[#070505] leading-none">
                      2X
                    </span>
                  )}
                </div>

                {/* Compact HP Bar */}
                <div className="flex items-center gap-1 shrink-0" aria-label={`HP ${Math.ceil(hud.hp)}`}>
                  <div className="w-10 sm:w-14 h-2 bg-[#1a120f] border border-[#070505] overflow-hidden">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${healthRatio * 100}%`,
                        backgroundColor:
                          healthRatio < 0.34
                            ? '#ef4444'
                            : healthRatio < 0.65
                              ? '#f26419'
                              : '#22e584',
                      }}
                    />
                  </div>
                  <span className="font-mono-num text-[10px] font-bold text-[#dcd2c4] leading-none">
                    {Math.ceil(hud.hp)}
                  </span>
                </div>

                {/* Tappable Weapon + Ammo Pill */}
                <button
                  type="button"
                  onClick={() => {
                    const unlocked = rawLoadout.filter((id) => hud.weapons[id]?.unlocked);
                    if (unlocked.length <= 1) return;
                    const curIdx = unlocked.indexOf(hud.activeWeaponId);
                    const nextId = unlocked[(curIdx + 1) % unlocked.length];
                    if (nextId) {
                      onUiClick?.();
                      onSelectWeapon(nextId);
                    }
                  }}
                  className={`px-1.5 py-0.5 border border-[#070505] flex items-center gap-1.5 text-left min-w-0 cursor-pointer active:scale-95 transition-transform ${
                    isActivePap
                      ? 'bg-[#2a0e35] text-[#f5d0fe]'
                      : 'bg-[#17110f] text-[#f0e8dd]'
                  }`}
                  title="Tap to swap weapon"
                >
                  <span className="font-bo2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.06em] truncate max-w-[68px] sm:max-w-[100px] leading-none">
                    {activeWeaponName}
                  </span>
                  {hud.reloading ? (
                    <span className="font-mono-num text-[10px] font-bold text-[#f26419] leading-none shrink-0">
                      {Math.round(hud.reloadProgress * 100)}%
                    </span>
                  ) : (
                    <span className="font-mono-num text-xs font-bold leading-none shrink-0">
                      <span
                        className={
                          ammoInMag === 0
                            ? 'text-[#ef4444]'
                            : isLowAmmo
                              ? 'text-[#f26419]'
                              : 'text-[#f0e8dd]'
                        }
                      >
                        {ammoInMag}
                      </span>
                      <span className="text-[#f26419]">/{ammoReserve}</span>
                    </span>
                  )}
                </button>
              </div>

              {/* Compact Perks + Co-Op Teammate Chips */}
              {(activePerks.length > 0 || coopTeammates.length > 0) && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-full">
                  {activePerks.map((perkId) => {
                    const meta = PERK_META[perkId];
                    return (
                      <span
                        key={perkId}
                        title={meta.name}
                        className="px-1.5 py-0.5 bg-[#0d0a09]/90 border font-mono-num text-[9px] font-bold uppercase leading-none"
                        style={{
                          borderColor: meta.borderColor,
                          color: meta.textColor,
                        }}
                      >
                        {meta.shortTag}
                      </span>
                    );
                  })}

                  {coopTeammates.map((teammate) => (
                    <span
                      key={teammate.peerId}
                      className="px-1.5 py-0.5 bg-[#0d0a09]/88 border border-[#070505] border-l-2 font-bo2 text-[10px] font-bold uppercase leading-none flex items-center gap-1 text-[#f0e8dd]"
                      style={{ borderLeftColor: teammate.color || '#f26419' }}
                    >
                      <span className="truncate max-w-[54px]">{teammate.name}</span>
                      <span className="font-mono-num text-[#e5a93c]">{teammate.points}</span>
                      {teammate.isDowned ? (
                        <span className="text-[#ef4444]">DOWN</span>
                      ) : teammate.isSpectating ? (
                        <span className="text-[#9e9086]">DEAD</span>
                      ) : null}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Top-Right: Minimalist Ghost Utility Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
            {touchControlsActive ? (
              <button
                type="button"
                onClick={() => {
                  onUiClick?.();
                  onToggleMap?.();
                }}
                className="touch-zone inline-flex items-center gap-1 px-2.5 h-9 bg-[#140e0c]/88 hover:bg-[#1f1613] border border-[#3b2820] active:border-[#f26419] text-[#f4b942] font-bo2 text-xs font-bold uppercase tracking-[0.12em] shadow-[2px_2px_0_#070505] cursor-pointer"
                aria-label="Open tactical map"
              >
                <MapIcon className="w-3.5 h-3.5 text-[#f26419]" aria-hidden="true" />
                <span>MAP</span>
              </button>
            ) : (
              <span className="font-bo2 text-xs font-bold uppercase tracking-[0.16em] text-[#b5a89a] bo2-hud-shadow whitespace-nowrap select-none mr-1">
                [TAB] MAP · [C] PING
              </span>
            )}
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUiClick?.();
                onToggleMute();
              }}
              className={`inline-flex items-center justify-center bg-[#0d0a09]/45 hover:bg-[#1a120e]/80 border border-transparent hover:border-[#f26419]/60 text-[#dcd2c4] hover:text-[#f26419] transition-colors cursor-pointer ${
                touchControlsActive ? 'touch-zone w-9 h-9 bg-[#140e0c]/85 border-[#3b2820]' : 'w-8 h-8'
              }`}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              title={hud.muted ? 'Unmute audio' : 'Mute audio'}
            >
              {hud.muted ? (
                <VolumeX className="w-4 h-4 text-[#cc1f1a]" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            {onToggleFullscreen && (
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  onToggleFullscreen();
                }}
                className={`inline-flex items-center justify-center bg-[#0d0a09]/45 hover:bg-[#1a120e]/80 border border-transparent hover:border-[#f4b942]/70 transition-colors cursor-pointer ${
                  isFullscreen ? 'text-[#f4b942]' : 'text-[#dcd2c4] hover:text-[#f4b942]'
                } ${
                  touchControlsActive
                    ? 'touch-zone w-9 h-9 bg-[#140e0c]/85 border-[#3b2820]'
                    : 'w-8 h-8'
                }`}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" />
                ) : (
                  <Maximize2 className="w-4 h-4" />
                )}
              </button>
            )}
            <button
              type="button"
              onMouseEnter={() => onUiHover?.()}
              onClick={() => {
                onUiClick?.();
                onTogglePause();
              }}
              className={`inline-flex items-center justify-center bg-[#0d0a09]/45 hover:bg-[#1a120e]/80 border border-transparent hover:border-[#f26419]/60 text-[#dcd2c4] hover:text-[#f26419] transition-colors cursor-pointer ${
                touchControlsActive ? 'touch-zone w-9 h-9 bg-[#140e0c]/85 border-[#3b2820]' : 'w-8 h-8'
              }`}
              aria-label="Pause game"
              title="Pause / Settings (Esc)"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* BOTTOM PERIMETER: Score Splatter + Round Tally (Left) · Power-Ups + Prompt + Perks (Center) · Bullets + Equip + Weapon Chassis (Right) */}
        <div className="flex items-end justify-between gap-2 sm:gap-4 min-w-0">
          {/* Bottom-Left: Co-Op Teammate Rows + Raw Score Blood-Splatter Cluster + Iconic Glowing Round Tally */}
          <div
            className={
              touchControlsActive
                ? 'hidden'
                : 'flex flex-col items-start justify-end pl-0.5 sm:pl-1 pb-0.5 min-w-[155px] sm:min-w-[185px] shrink-0'
            }
          >
            {coopTeammates.length > 0 && (
              <div className="bo2-hud-teammate-stack mb-1.5 sm:mb-2 flex flex-col gap-1 sm:gap-1.5 max-h-[34dvh] overflow-hidden">
                {coopTeammates.map((teammate) => (
                  <div
                    key={teammate.peerId}
                    className="flex items-center gap-2 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-[#0d0a09]/82 border border-[#070505] border-l-4 min-w-[168px] sm:min-w-[196px] shadow-[2px_2px_0_#070505]"
                    style={{ borderLeftColor: teammate.color || '#f26419' }}
                  >
                    <img
                      src="/assets/lockdown/survivor_portrait_bo2.png"
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      className={`w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 select-none ${
                        teammate.isSpectating ? 'opacity-45 grayscale' : ''
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-bo2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#f0e8dd] truncate leading-none">
                          {teammate.name}
                        </span>
                        {teammate.isDowned ? (
                          <span className="px-1 py-0.5 text-[10px] font-bo2 font-bold uppercase tracking-[0.1em] bg-[#7f1d1d] text-[#fecaca] border border-[#ef4444] bo2-blood-pulse leading-none shrink-0">
                            DOWNED
                          </span>
                        ) : teammate.isSpectating ? (
                          <span className="px-1 py-0.5 text-[10px] font-bo2 font-bold uppercase tracking-[0.1em] bg-[#1a1412] text-[#9e9086] border border-[#4a3b34] leading-none shrink-0">
                            DEAD
                          </span>
                        ) : null}
                      </div>
                      <div className="font-mono-num text-sm sm:text-base font-bold text-[#e5a93c] leading-none mt-0.5">
                        {teammate.points}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Score + Portrait Cluster with blood-and-charcoal smear */}
            <div className="relative flex items-center gap-2 sm:gap-2.5 mb-1.5 sm:mb-2 pr-3 sm:pr-5 py-0.5 sm:py-1">
              <img
                src="/assets/lockdown/score_splatter_bo2.png"
                alt=""
                aria-hidden="true"
                draggable={false}
                className="pointer-events-none absolute -left-3 -right-4 top-1/2 -translate-y-1/2 h-14 sm:h-16 w-[calc(100%+2rem)] max-w-none object-fill opacity-90 select-none"
              />
              <img
                src="/assets/lockdown/survivor_portrait_bo2.png"
                alt="Survivor"
                draggable={false}
                className="relative z-10 w-11 h-11 sm:w-14 sm:h-14 object-contain drop-shadow-[2px_3px_4px_rgba(0,0,0,0.95)] select-none shrink-0"
              />
              <div className="relative z-10 flex flex-col items-start">
                <div className="flex items-center gap-2">
                  <span className="font-bo2 text-[11px] font-bold uppercase tracking-[0.14em] text-[#dcd2c4] bo2-hud-shadow leading-none">
                    KILLS {hud.kills}
                  </span>
                  {hud.doublePointsActive && (
                    <span className="px-1 py-0.5 text-[10px] font-mono-num font-bold bg-[#e5a93c] text-[#070505] border border-[#070505] leading-none">
                      2X
                    </span>
                  )}
                </div>
                <span
                  className="bo2-hud-score-num font-mono-num text-4xl sm:text-5xl font-bold text-[#f26419] leading-none mt-0.5"
                  style={{
                    textShadow:
                      '2px 3px 0 #070505, 0 0 14px rgba(242, 100, 25, 0.45)',
                  }}
                >
                  {hud.points}
                </span>

                {/* Floating BO2 score delta popups (+10, +60, +130, -2000) */}
                <div className="pointer-events-none absolute -top-4 right-0 flex flex-col items-end">
                  {hud.scoreTicks.map((tick) => (
                    <span
                      key={tick.id}
                      className={`bo2-score-tick font-mono-num text-base font-bold bo2-hud-shadow leading-none ${
                        tick.delta >= 0 ? 'text-[#e5a93c]' : 'text-[#ef4444]'
                      }`}
                    >
                      {tick.delta >= 0 ? `+${tick.delta}` : tick.delta}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <Bo2RoundTally
              wave={hud.wave}
              phase={hud.roundAnimPhase}
              progress={hud.roundAnimProgress}
              isDogRound={isDogRound}
            />
          </div>

          {/* Bottom-Center: Power-Up Medallions · Cook Warning · Borderless Prompt · Angled Perk Shields */}
          <div
            className={`flex-1 min-w-0 flex flex-col items-center justify-end gap-2 pb-0.5 ${
              touchControlsActive ? 'px-28 sm:px-36 mb-1' : ''
            }`}
          >
            {cookRatio > 0 && (
              <div
                className={`w-48 bg-[#0d0a09]/85 border px-3 py-1.5 ${
                  cookUrgent ? 'border-[#ef4444] bo2-cook-alert' : 'border-[#f26419]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bo2 font-bold uppercase tracking-[0.14em] mb-1">
                  <span className={cookUrgent ? 'text-[#ef4444]' : 'text-[#e5a93c]'}>
                    {cookUrgent ? 'Release Frag!' : 'Cooking Frag'}
                  </span>
                  <span className="font-mono-num text-[#f0e8dd]">
                    {Math.round(cookRatio * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#1a120f] border border-[#070505] overflow-hidden">
                  <div
                    className="h-full"
                    style={{
                      width: `${cookRatio * 100}%`,
                      backgroundColor: cookUrgent ? '#ef4444' : '#f26419',
                    }}
                  />
                </div>
              </div>
            )}

            <PowerUpTimers powerUps={activePowerUps} />

            {!touchControlsActive && nearbyCrate && (
              <div className="flex flex-col items-center text-center max-w-lg px-2">
                <div
                  className={`font-bo2 font-bold uppercase tracking-[0.06em] bo2-hud-shadow leading-tight text-[#f0e8dd] ${
                    touchControlsActive ? 'text-base sm:text-xl' : 'text-2xl md:text-[26px]'
                  }`}
                >
                  <span className="text-[#dcd2c4]">[</span>
                  <span className="text-[#e62e1e]">
                    {touchControlsActive ? 'INTERACT' : nearbyCrate.keyHint ?? 'F / E'}
                  </span>
                  <span className="text-[#dcd2c4]">]</span>{' '}
                  <span
                    className={
                      nearbyCrate.kind === 'PACK_A_PUNCH'
                        ? 'text-[#e879f9]'
                        : nearbyCrate.kind === 'REVIVE'
                        ? 'text-[#ef4444]'
                        : 'text-[#f0e8dd]'
                    }
                  >
                    {nearbyCrate.actionText}
                  </span>
                  {nearbyCrate.cost > 0 && (
                    <>
                      {' '}
                      <span
                        className={`font-mono-num ${
                          nearbyCrate.canAfford ? 'text-[#e5a93c]' : 'text-[#ef4444]'
                        }`}
                      >
                        [{nearbyCrate.cost}]
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-0.5 font-bo2 text-xs font-bold uppercase tracking-[0.14em] text-[#b8a99a] bo2-hud-shadow leading-none">
                  {nearbyCrate.kind && (
                    <span
                      className={
                        nearbyCrate.kind === 'PACK_A_PUNCH'
                          ? 'text-[#d946ef]'
                          : nearbyCrate.kind === 'REVIVE'
                          ? 'text-[#ef4444]'
                          : 'text-[#dcd2c4]'
                      }
                    >
                      {INTERACTION_TAG[nearbyCrate.kind]} ·{' '}
                    </span>
                  )}
                  <span>{nearbyCrate.label}</span>
                </div>

                {crateProgress !== null && (
                  <div className="mt-1.5 w-44 sm:w-52 h-1.5 bg-[#0d0a09]/90 border border-[#070505] overflow-hidden">
                    <div
                      className="h-full transition-all duration-75"
                      style={{
                        width: `${crateProgress * 100}%`,
                        backgroundColor:
                          nearbyCrate.kind === 'PACK_A_PUNCH'
                            ? '#d946ef'
                            : nearbyCrate.kind === 'REVIVE'
                            ? '#ef4444'
                            : '#f26419',
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {!touchControlsActive && <PerkBadges perks={activePerks} maxPerkSlots={maxPerkSlots} />}
          </div>

          {/* Bottom-Right: Individual Bullet Pips · White Equipment Icons · Smoked Dark Weapon Plate */}
          <div
            className={
              touchControlsActive
                ? 'hidden'
                : 'flex flex-col items-end shrink-0 w-56 sm:w-64 lg:w-72'
            }
          >
            {/* Borderless Bullet Pips & Equipment Silhouettes directly above weapon plate */}
            <div className="w-full flex flex-col items-end pr-1 mb-1">
              <BulletPips ammoInMag={ammoInMag} magSize={activeSpec.magSize} />
              <EquipmentIconsRow
                grenades={grenades}
                cookRatio={cookRatio}
                cookUrgent={cookUrgent}
                monkeyBombs={monkeyBombs}
                monkeyBombsUnlocked={monkeyBombsUnlocked}
                stamina={stamina}
              />
            </div>

            {/* Sleek Smoked Dark Weapon Plate */}
            <div
              className={`bo2-hud-weapon-plate w-56 sm:w-64 lg:w-72 bg-[#0d0a09]/85 border px-3 py-2 sm:px-4 sm:py-2.5 shadow-[4px_4px_0_rgba(7,5,5,0.9)] ${
                isActivePap
                  ? 'border-[#d946ef]/85 bo2-comic-pap'
                  : 'border-[#2d221d]/80'
              }`}
            >
              {/* Top Row: Weapon Name + Caliber Subtitle | White Line-Art Silhouette */}
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div
                    className="font-bo2 text-lg sm:text-2xl font-bold tracking-[0.06em] uppercase leading-none truncate"
                    style={{
                      color: isActivePap
                        ? '#f5d0fe'
                        : activeSpec.isPlasma
                        ? '#22e584'
                        : '#f0e8dd',
                    }}
                  >
                    {activeWeaponName}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {isActivePap && (
                      <span className="px-1.5 py-0.5 text-[10px] font-mono-num font-bold uppercase tracking-wider bg-[#4a105c] text-[#f5d0fe] border border-[#d946ef] leading-none shrink-0">
                        PAP
                      </span>
                    )}
                    {activeAmmoModMeta ? (
                      <span
                        className="font-bo2 text-[11px] font-bold tracking-[0.12em] uppercase leading-none truncate"
                        style={{ color: activeAmmoModMeta.color }}
                      >
                        {activeAmmoModMeta.shortLabel}
                        {ammoModReadyRatio >= 0.99 ? ' · READY' : ''}
                      </span>
                    ) : (
                      <span className="text-[11px] font-bo2 tracking-[0.1em] uppercase text-[#a8988c] truncate">
                        {activeSpec.caliberLabel}
                      </span>
                    )}
                  </div>
                </div>

                <WeaponSilhouette
                  weaponId={hud.activeWeaponId}
                  isPackAPunched={isActivePap}
                  className={`w-24 h-8 shrink-0 ${
                    isActivePap
                      ? 'text-[#f5d0fe]'
                      : activeSpec.isPlasma
                      ? 'text-[#9ff0c4]'
                      : 'text-[#f0e8dd]'
                  }`}
                />
              </div>

              {activeAmmoModMeta && (
                <div className="mt-1.5 h-[3px] w-full bg-[#1a1310] border border-[#070505] overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      width: `${Math.round(ammoModReadyRatio * 100)}%`,
                      backgroundColor: activeAmmoModMeta.color,
                      boxShadow:
                        ammoModReadyRatio >= 0.99
                          ? `0 0 8px ${activeAmmoModMeta.color}`
                          : undefined,
                    }}
                  />
                </div>
              )}

              {/* Middle Row: Oversized Ammo / Reserve (or Reloading Bar) | Compact Grenade Badge */}
              <div className="mt-2 flex items-end justify-between gap-2">
                {hud.reloading ? (
                  <div className="flex-1 min-w-0">
                    <div
                      className={`flex items-center justify-between text-xs font-mono-num font-bold tracking-[0.12em] uppercase mb-1 ${
                        isActivePap ? 'text-[#e879f9]' : 'text-[#f26419]'
                      }`}
                    >
                      <span>Reloading</span>
                      <span>{Math.round(hud.reloadProgress * 100)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#1a1310] border border-[#070505] overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${hud.reloadProgress * 100}%`,
                          backgroundColor: isActivePap ? '#d946ef' : '#f26419',
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex items-baseline gap-2">
                    <div className="flex items-baseline gap-1 font-mono-num">
                      <span
                        className={`text-4xl font-bold leading-none ${
                          ammoInMag === 0
                            ? 'text-[#ef4444]'
                            : isLowAmmo
                            ? 'text-[#f26419]'
                            : isActivePap
                            ? 'text-[#f5d0fe]'
                            : activeSpec.isPlasma
                            ? 'text-[#22e584]'
                            : 'text-[#f0e8dd]'
                        }`}
                      >
                        {ammoInMag}
                      </span>
                      <span className="text-xl font-bold text-[#f26419] leading-none">
                        / {ammoReserve}
                      </span>
                    </div>
                    {ammoInMag === 0 && (
                      <span className="text-[11px] font-bo2 font-bold tracking-[0.12em] uppercase text-[#ef4444]">
                        {ammoReserve > 0 ? (touchControlsActive ? 'TAP RELOAD' : 'Press R') : 'Empty'}
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5 shrink-0">
                  {monkeyBombsUnlocked && (
                    <div
                      className={`flex items-center gap-1 px-2 py-1 border border-[#070505] shrink-0 ${
                        monkeyBombs > 0
                          ? 'bg-[#21180d] ring-1 ring-[#f4b942]/75'
                          : 'bg-[#110c0b] ring-1 ring-[#261a15] opacity-55'
                      }`}
                      title="Monkey Bomb Decoy (Press Q)"
                    >
                      <span className="font-mono-num text-xs font-bold text-[#f4b942] leading-none">
                        {monkeyBombs}/{maxMonkeyBombs}
                      </span>
                      <span className="text-[10px] font-mono-num font-bold text-[#f26419] leading-none">
                        Q
                      </span>
                    </div>
                  )}

                  <div
                    className={`flex items-center gap-1 px-2 py-1 border border-[#070505] shrink-0 ${
                      cookRatio > 0
                        ? cookUrgent
                          ? 'bg-[#5c110f] ring-1 ring-[#ef4444]'
                          : 'bg-[#3b1c0e] ring-1 ring-[#f26419]'
                        : grenades > 0
                        ? 'bg-[#18120f] ring-1 ring-[#3b2820]'
                        : 'bg-[#110c0b] ring-1 ring-[#261a15] opacity-60'
                    }`}
                    title="Frag Grenades (Hold G to cook)"
                  >
                    <span className="font-mono-num text-xs font-bold text-[#f0e8dd] leading-none">
                      {grenades}/{maxGrenades}
                    </span>
                    <span className="text-[10px] font-mono-num font-bold text-[#e5a93c] leading-none">
                      G
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Clickable 1 / 2 Loadout Slots */}
              <div className="mt-2 pt-2 border-t border-[#2d221d]/90 grid grid-cols-2 gap-1.5 pointer-events-auto">
                {slotWeapons.map((id, idx) => {
                  const slotKey = idx + 1;
                  if (!id) {
                    return (
                      <div
                        key={`empty-slot-${slotKey}`}
                        className="px-2 py-1 text-xs font-bo2 font-bold uppercase tracking-[0.1em] text-left whitespace-nowrap truncate border bg-[#090706]/90 border-[#211713] text-[#6b5c52]"
                      >
                        <span className="opacity-70 mr-1">{slotKey}</span>
                        <span>EMPTY</span>
                      </div>
                    );
                  }

                  const spec = WEAPONS[id];
                  const st = hud.weapons[id];
                  const isActive = hud.activeWeaponId === id;
                  const slotPap = Boolean(st?.packAPunched);
                  const slotLabel = st?.unlocked ? st.displayName ?? spec.name : spec.name;

                  return (
                    <button
                      key={`${id}-${slotKey}`}
                      type="button"
                      disabled={!st?.unlocked}
                      onMouseEnter={() => {
                        if (st?.unlocked) onUiHover?.();
                      }}
                      onClick={() => {
                        onUiClick?.();
                        onSelectWeapon(id);
                      }}
                      className={`px-2 py-1 text-xs font-bo2 font-bold uppercase tracking-[0.1em] text-left transition-colors whitespace-nowrap truncate border border-l-[3px] ${
                        isActive
                          ? slotPap
                            ? 'bg-[#2a0e35] border-[#d946ef] border-l-[#e879f9] text-[#f5d0fe]'
                            : spec.isPlasma
                            ? 'bg-[#10261c] border-[#22e584]/85 border-l-[#22e584] text-[#22e584]'
                            : 'bg-[#24130d] border-[#f26419] border-l-[#f26419] text-[#f5efe6]'
                          : st?.unlocked
                          ? slotPap
                            ? 'bg-[#1c0c23] border-[#9333ea]/70 border-l-[#9333ea] text-[#e9d5ff] hover:text-white cursor-pointer'
                            : 'bg-[#140f0d] border-[#2d221d] border-l-[#5a3b2c] text-[#b3a498] hover:border-[#f26419]/60 hover:text-white cursor-pointer'
                          : 'bg-[#0d0908] border-[#211713] border-l-[#211713] text-[#4e423b] cursor-not-allowed'
                      }`}
                    >
                      <span className="opacity-65 mr-1">{slotKey}</span>
                      <span>{slotLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
