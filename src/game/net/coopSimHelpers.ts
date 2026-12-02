import type { HorrorAudio } from '../audio';
import {
  CoOpAudioCue,
  CoOpInputPacket,
  CoOpNetEvent,
  CoOpSerializedPlayer,
} from './coopProtocol';
import { createStaminaState, createGrenadesState, GrenadesState, StaminaState } from '../systems/combatTools';
import { PerkId, SpatialAudioPos, WeaponId, WeaponRuntimeState } from '../types';
import { createInitialWeaponsState } from '../weapons';

export interface CoOpClientActor {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  hurtGrace: number;
  timeSinceHurt: number;
  flashlightFlicker: number;
  walkPhase: number;
  muzzleKick: number;
  damageFlash: number;
  points: number;
  totalPointsEarned: number;
  kills: number;
  gibs: number;
  downs: number;
  revives: number;
  activeWeaponId: WeaponId;
  loadout: WeaponId[];
  weapons: Record<WeaponId, WeaponRuntimeState>;
  fireCooldown: number;
  burstShotsFired: number;
  triggerReleasedSinceShot: boolean;
  fireHeat: number;
  reloading: boolean;
  reloadTimer: number;
  reloadDuration: number;
  knifeCooldown: number;
  perks: PerkId[];
  staminaState: StaminaState;
  isSprinting: boolean;
  grenadesState: GrenadesState;
  isDowned: boolean;
  bleedoutTimer: number;
  reviveProgress: number;
  isSpectating: boolean;
  spectateTargetSlot: number;
  downedSavedWeaponId: WeaponId;
  downedHadM1911: boolean;
  downedSavedM1911: WeaponRuntimeState | null;
  statusBanner: string | null;
  statusBannerTimer: number;
  lastInput: CoOpInputPacket;
  pendingActions: CoOpInputPacket['actions'];
}

export interface CoOpMirroredPlayer {
  state: CoOpSerializedPlayer;
  targetX: number;
  targetY: number;
  targetAngle: number;
  recoilDecay: number;
}

export function createDefaultInputPacket(): CoOpInputPacket {
  return {
    seq: 0,
    moveX: 0,
    moveY: 0,
    angle: -Math.PI / 2,
    firing: false,
    interactHeld: false,
    sprinting: false,
    grenadeCooking: false,
    actions: [],
  };
}

export function createFreshClientActor(
  peerId: string,
  slot: number,
  name: string,
  color: string,
  spawnX: number,
  spawnY: number
): CoOpClientActor {
  const offsetAngle = (slot * Math.PI) / 2;
  const dist = slot === 0 ? 0 : 34;
  return {
    peerId,
    slot,
    name,
    color,
    x: spawnX + Math.cos(offsetAngle) * dist,
    y: spawnY + Math.sin(offsetAngle) * dist,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: 15,
    hp: 100,
    maxHp: 100,
    hurtGrace: 0,
    timeSinceHurt: 10,
    flashlightFlicker: 1,
    walkPhase: 0,
    muzzleKick: 0,
    damageFlash: 0,
    points: 500,
    totalPointsEarned: 500,
    kills: 0,
    gibs: 0,
    downs: 0,
    revives: 0,
    activeWeaponId: 'M1911',
    loadout: ['M1911'],
    weapons: createInitialWeaponsState(),
    fireCooldown: 0,
    burstShotsFired: 0,
    triggerReleasedSinceShot: true,
    fireHeat: 0,
    reloading: false,
    reloadTimer: 0,
    reloadDuration: 1.5,
    knifeCooldown: 0,
    perks: [],
    staminaState: createStaminaState(),
    isSprinting: false,
    grenadesState: createGrenadesState(),
    isDowned: false,
    bleedoutTimer: 45,
    reviveProgress: 0,
    isSpectating: false,
    spectateTargetSlot: 0,
    downedSavedWeaponId: 'M1911',
    downedHadM1911: true,
    downedSavedM1911: null,
    statusBanner: null,
    statusBannerTimer: 0,
    lastInput: createDefaultInputPacket(),
    pendingActions: [],
  };
}

export function cloneWeaponsRecord(
  src: Record<WeaponId, WeaponRuntimeState>
): Record<WeaponId, WeaponRuntimeState> {
  return {
    M1911: { ...src.M1911 },
    MP5: { ...src.MP5 },
    REMINGTON_870: { ...src.REMINGTON_870 },
    AN_94: { ...src.AN_94 },
    HAMR: { ...src.HAMR },
    RAY_GUN: { ...src.RAY_GUN },
    BLUNDERGAT: { ...src.BLUNDERGAT },
  };
}

export function replayCoOpAudioCue(
  audio: HorrorAudio,
  cue: CoOpAudioCue,
  spatialPos: SpatialAudioPos | undefined,
  extra: string | undefined
): void {
  switch (cue) {
    case 'ROUND_START':
      audio.playRoundStart();
      break;
    case 'ROUND_END':
      audio.playRoundEnd();
      break;
    case 'DOG_START':
      audio.playDogRoundStart();
      break;
    case 'DOG_END':
      audio.playDogRoundEnd();
      break;
    case 'POWER_ON':
      audio.playPowerSwitch();
      break;
    case 'DOOR_OPEN':
      audio.playDoorOpen(spatialPos);
      break;
    case 'VAULT_OPEN':
      audio.playVaultUnlock(spatialPos);
      break;
    case 'FUSE_PICKUP':
      audio.playFusePickup(1, 3, spatialPos);
      break;
    case 'SECRET_WALL':
      audio.playSecretWallBreak(spatialPos);
      break;
    case 'POWERUP_SPAWN':
      audio.playPowerUpSpawn(spatialPos);
      break;
    case 'NUKE':
      audio.playPowerUp('NUKE', spatialPos);
      break;
    case 'BOSS_SPAWN':
      audio.playBossSpawn(extra === 'ELECTRO_WARDEN' ? 'ELECTRO_WARDEN' : 'WARDEN');
      break;
    case 'BOSS_SLAM':
      audio.playBossSlam(spatialPos);
      break;
    case 'KEY_PICKUP':
      audio.playKeyPickup(spatialPos);
      break;
    case 'SOUL_ABSORB':
      audio.playSoulAbsorb(spatialPos);
      break;
    case 'RELAY_COMPLETE':
      audio.playRelayComplete(spatialPos);
      break;
    case 'EXTRACTION_SIREN':
      audio.playExtractionSiren();
      break;
    case 'CHOPPER_ARRIVE':
      audio.playChopperApproach();
      break;
    case 'VICTORY':
      audio.playVictoryFanfare();
      break;
    case 'GAME_OVER':
      audio.stopActiveRoundAudio();
      audio.stopGameAmbience(0.5);
      audio.playGameOver();
      break;
    case 'REVIVE':
      audio.playRevive('REVIVE');
      break;
  }
}

export function isShotEvent(ev: CoOpNetEvent): ev is Extract<CoOpNetEvent, { type: 'FX_SHOT' }> {
  return ev.type === 'FX_SHOT';
}
