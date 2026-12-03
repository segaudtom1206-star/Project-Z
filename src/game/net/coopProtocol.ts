import type {
  ActivePowerUp,
  CoOpLobbyState,
  ControlAction,
  ElectricTrapEntity,
  ElementalAmmoMod,
  EscapeQuestStage,
  ExplosiveBarrelEntity,
  ExtractionBeaconEntity,
  GamePhase,
  MonkeyBombEntity,
  MysteryBoxSpot,
  NapalmPoolEntity,
  NearbyCratePrompt,
  PackAPunchMachineEntity,
  PerkId,
  PowerUpKind,
  RoundAnimPhase,
  SignalRelayEntity,
  TacticalPingEntity,
  WaveType,
  WeaponId,
  WeaponRuntimeState,
  ZombieArchetype,
} from '../types';

export const COOP_MAX_PLAYERS = 4;

export const COOP_SLOT_COLORS: readonly string[] = [
  '#f4b942',
  '#f26419',
  '#ef4444',
  '#a3b18a',
];

export const COOP_PEER_PREFIX = 'lockdown-ironwood-v1-';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_PREFIX = 'IRON';
const ROOM_CODE_SUFFIX_LENGTH = 4;
const MAX_ROOM_SUFFIX_LENGTH = 12;

/**
 * Formats user-entered room code text into uppercase alphanumeric form,
 * automatically inserting the `IRON-` separator once 5+ characters are present
 * when starting with `IRON`.
 */
export function formatRoomCode(raw: string): string {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (cleaned.startsWith(ROOM_CODE_PREFIX) && cleaned.length >= ROOM_CODE_PREFIX.length + 1) {
    return `${ROOM_CODE_PREFIX}-${cleaned.slice(ROOM_CODE_PREFIX.length, ROOM_CODE_PREFIX.length + MAX_ROOM_SUFFIX_LENGTH)}`;
  }
  return cleaned.slice(0, ROOM_CODE_PREFIX.length + MAX_ROOM_SUFFIX_LENGTH);
}

/**
 * Generates an unambiguous 4-character `IRON-XXXX` room code.
 */
export function generateRoomCode(): string {
  let suffix = '';
  for (let i = 0; i < ROOM_CODE_SUFFIX_LENGTH; i++) {
    const idx = Math.floor(Math.random() * ROOM_CODE_ALPHABET.length);
    suffix += ROOM_CODE_ALPHABET.charAt(idx);
  }
  return `${ROOM_CODE_PREFIX}-${suffix}`;
}

/**
 * Normalizes a room code (either `IRON-XXXX` or custom `XXXX`) into a
 * deterministic PeerJS peer identifier.
 */
export function roomCodeToPeerId(code: string): string {
  const upper = code.trim().toUpperCase();
  const afterPrefix = upper.startsWith(`${ROOM_CODE_PREFIX}-`)
    ? upper.slice(ROOM_CODE_PREFIX.length + 1)
    : upper.startsWith(ROOM_CODE_PREFIX) && upper.length > ROOM_CODE_PREFIX.length
      ? upper.slice(ROOM_CODE_PREFIX.length)
      : upper;
  const suffix = afterPrefix.replace(/[^A-Z0-9]/g, '').slice(0, MAX_ROOM_SUFFIX_LENGTH);
  return `${COOP_PEER_PREFIX}${suffix}`;
}

export interface CoOpInputPacket {
  seq: number;
  moveX: number;
  moveY: number;
  angle: number;
  firing: boolean;
  autoFireSemi?: boolean;
  interactHeld: boolean;
  sprinting: boolean;
  grenadeCooking: boolean;
  actions: ControlAction[];
  pingWorldX?: number;
  pingWorldY?: number;
}

export interface CoOpSerializedPlayer {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  points: number;
  totalPointsEarned: number;
  kills: number;
  gibs: number;
  downs: number;
  revives: number;
  activeWeaponId: WeaponId;
  activeWeaponPackAPunched: boolean;
  loadout: WeaponId[];
  weapons: Record<WeaponId, WeaponRuntimeState>;
  reloading: boolean;
  reloadProgress: number;
  activePerks: PerkId[];
  maxPerkSlots?: number;
  grenades: number;
  monkeyBombs?: number;
  monkeyBombsUnlocked?: boolean;
  stamina: number;
  isSprinting: boolean;
  isDowned: boolean;
  bleedoutRatio: number;
  reviveProgress: number;
  isSpectating: boolean;
  spectateTargetSlot: number;
  hurtGrace: number;
  walkPhase: number;
  muzzleKick: number;
  sectorName: string;
  nearbyCrate: NearbyCratePrompt | null;
  damageFlash: number;
  statusBanner: string | null;
}

export interface CoOpSerializedZombie {
  id: number;
  archetype: ZombieArchetype;
  x: number;
  y: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  walkPhase: number;
  attackWindup: number;
  attackWindupDuration: number;
  bloodied: boolean;
  isCrawler?: boolean;
  isBurning?: boolean;
  isBoss?: boolean;
  bossName?: string;
  helmetHp?: number;
  helmetMaxHp?: number;
  helmetBroken?: boolean;
  slamWindup?: number;
  isKeykeeper?: boolean;
  frozenTimer?: number;
  turnedTimer?: number;
  electricStunTimer?: number;
  burnTimer?: number;
}

export interface CoOpWorldSnapshot {
  tick: number;
  phase: GamePhase;
  wave: number;
  waveState: 'ACTIVE' | 'INTERMISSION';
  intermissionSeconds: number;
  roundAnimPhase: RoundAnimPhase;
  roundAnimProgress: number;
  waveType: WaveType;
  zombiesRemaining: number;
  powerOn: boolean;
  dogRoundFog: number;
  lightningFlash: number;
  nukeFlashAlpha: number;
  fireSaleActive: boolean;
  doublePointsActive: boolean;
  instaKillActive: boolean;
  activePowerUps: ActivePowerUp[];
  openedDoorIds: string[];
  destroyedSecretWallIds: string[];
  claimedStashIds: string[];
  collectedFuseIds: string[];
  vaultOpened: boolean;
  barricadePlanks: number[];
  activeBoxSpotId: string;
  boxState: MysteryBoxSpot['state'];
  boxDisplayWeaponId: WeaponId | null;
  boxOfferedMonkeyBomb?: boolean;
  papState: PackAPunchMachineEntity['state'];
  papWeaponId: WeaponId | null;
  lockedPerkIds: Array<[string, number | null]>;
  lockedBoxIds: Array<[string, number | null]>;
  papLockedByBossId: number | null;
  activeTrapStates: Array<{ id: string; state: ElectricTrapEntity['state']; timer: number }>;
  powerUps: Array<{ id: number; kind: PowerUpKind; x: number; y: number; bobPhase: number }>;
  bullets: Array<{
    id: number;
    x: number;
    y: number;
    angle: number;
    isPlasma: boolean;
    isPackAPunched: boolean;
    pelletColor: string;
  }>;
  bossProjectiles: Array<{ id: number; x: number; y: number; radius: number; color: string }>;
  grenades: Array<{ id: number; x: number; y: number; z: number; rotation: number }>;
  explosiveBarrels?: Array<{ id: string; state: ExplosiveBarrelEntity['state']; hp: number; fuseTimer: number }>;
  napalmPools?: NapalmPoolEntity[];
  monkeyBombs?: MonkeyBombEntity[];
  pings?: TacticalPingEntity[];
  brownout?: { active: boolean; remaining: number; intensity: number; warning: boolean; warningTimer: number };
  escapeQuest: {
    stage: EscapeQuestStage;
    overrideActivated: boolean;
    masterKeyDrop: { x: number; y: number; collected: boolean } | null;
    hasMasterKey: boolean;
    relays: Array<{ id: string; state: SignalRelayEntity['state']; kills: number; killsRequired: number }>;
    beaconState: ExtractionBeaconEntity['state'];
    holdoutRemaining: number;
    extractProgress: number;
    endlessRewardActive: boolean;
  };
  runElapsedSec: number;
  players: CoOpSerializedPlayer[];
  zombies: CoOpSerializedZombie[];
}

export type CoOpAudioCue =
  | 'ROUND_START'
  | 'ROUND_END'
  | 'DOG_START'
  | 'DOG_END'
  | 'POWER_ON'
  | 'DOOR_OPEN'
  | 'VAULT_OPEN'
  | 'FUSE_PICKUP'
  | 'SECRET_WALL'
  | 'POWERUP_SPAWN'
  | 'NUKE'
  | 'BOSS_SPAWN'
  | 'BOSS_SLAM'
  | 'KEY_PICKUP'
  | 'SOUL_ABSORB'
  | 'RELAY_COMPLETE'
  | 'EXTRACTION_SIREN'
  | 'CHOPPER_ARRIVE'
  | 'VICTORY'
  | 'GAME_OVER'
  | 'REVIVE'
  | 'TACTICAL_PING'
  | 'BARREL_EXPLODE'
  | 'ELECTRIC_CHERRY'
  | 'PHD_BOOM'
  | 'ELEMENTAL_PROC'
  | 'BROWNOUT_WARN'
  | 'BROWNOUT_START'
  | 'BROWNOUT_END'
  | 'MONKEY_THROW'
  | 'MONKEY_LAND'
  | 'MONKEY_SCREAM'
  | 'MONKEY_EXPLODE';

export type CoOpNetEvent =
  | {
      type: 'FX_SHOT';
      shooterSlot: number;
      weaponId: WeaponId;
      isPackAPunched: boolean;
      originX: number;
      originY: number;
      angle: number;
      isHitscan: boolean;
      endX?: number;
      endY?: number;
      muzzleColor: string;
      lightRgb: [number, number, number];
      tracerColor: string;
      tracerWidth: number;
      muzzleRadius: number;
      impacts: Array<{ x: number; y: number; hitZombie: boolean; isCritical?: boolean; angle: number }>;
    }
  | {
      type: 'FX_EXPLOSION';
      x: number;
      y: number;
      radius: number;
      isPlasma: boolean;
      isPackAPunched: boolean;
    }
  | {
      type: 'FX_KNIFE';
      x: number;
      y: number;
      angle: number;
      hit: boolean;
    }
  | {
      type: 'FX_AUDIO';
      cue: CoOpAudioCue;
      x?: number;
      y?: number;
      extra?: string;
    }
  | {
      type: 'FX_ELEMENTAL';
      kind: ElementalAmmoMod | 'ELECTRIC_CHERRY' | 'PHD_FLOPPER';
      x: number;
      y: number;
      radius: number;
      color: string;
      arcs?: Array<{ x0: number; y0: number; x1: number; y1: number }>;
    }
  | {
      type: 'MATCH_START';
    };

export type CoOpWireMessage =
  | { type: 'HELLO'; name: string }
  | { type: 'LOBBY_STATE'; state: CoOpLobbyState }
  | { type: 'START_MATCH'; state: CoOpLobbyState }
  | { type: 'INPUT'; packet: CoOpInputPacket }
  | { type: 'SNAPSHOT'; snapshot: CoOpWorldSnapshot }
  | { type: 'EVENT'; event: CoOpNetEvent }
  | { type: 'PING'; sentAt: number }
  | { type: 'PONG'; sentAt: number }
  | { type: 'KICK'; reason: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isLobbyStatePayload(value: unknown): value is CoOpLobbyState {
  if (!isRecord(value)) return false;
  return (
    typeof value.role === 'string' &&
    typeof value.status === 'string' &&
    typeof value.roomCode === 'string' &&
    typeof value.localPeerId === 'string' &&
    typeof value.localSlot === 'number' &&
    Array.isArray(value.players)
  );
}

function isInputPacketPayload(value: unknown): value is CoOpInputPacket {
  if (!isRecord(value)) return false;
  return (
    typeof value.seq === 'number' &&
    typeof value.moveX === 'number' &&
    typeof value.moveY === 'number' &&
    typeof value.angle === 'number' &&
    typeof value.firing === 'boolean' &&
    (value.autoFireSemi === undefined || typeof value.autoFireSemi === 'boolean') &&
    typeof value.interactHeld === 'boolean' &&
    typeof value.sprinting === 'boolean' &&
    typeof value.grenadeCooking === 'boolean' &&
    Array.isArray(value.actions)
  );
}

function isWorldSnapshotPayload(value: unknown): value is CoOpWorldSnapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.tick === 'number' &&
    typeof value.phase === 'string' &&
    typeof value.wave === 'number' &&
    Array.isArray(value.players) &&
    Array.isArray(value.zombies)
  );
}

function isNetEventPayload(value: unknown): value is CoOpNetEvent {
  if (!isRecord(value)) return false;
  return typeof value.type === 'string';
}

/**
 * Runtime type guard validating incoming JSON wire payloads against `CoOpWireMessage`.
 */
export function isCoOpWireMessage(raw: unknown): raw is CoOpWireMessage {
  if (!isRecord(raw) || typeof raw.type !== 'string') {
    return false;
  }

  switch (raw.type) {
    case 'HELLO':
      return typeof raw.name === 'string';
    case 'LOBBY_STATE':
    case 'START_MATCH':
      return isLobbyStatePayload(raw.state);
    case 'INPUT':
      return isInputPacketPayload(raw.packet);
    case 'SNAPSHOT':
      return isWorldSnapshotPayload(raw.snapshot);
    case 'EVENT':
      return isNetEventPayload(raw.event);
    case 'PING':
    case 'PONG':
      return typeof raw.sentAt === 'number';
    case 'KICK':
      return typeof raw.reason === 'string';
    default:
      return false;
  }
}
