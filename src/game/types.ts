export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'VICTORY';

export type WeaponId =
  | 'M1911'
  | 'MP5'
  | 'REMINGTON_870'
  | 'AN_94'
  | 'HAMR'
  | 'RAY_GUN'
  | 'BLUNDERGAT';

export type ZombieArchetype = 'SHAMBLER' | 'RUNNER' | 'BRUTE' | 'HELLHOUND' | 'WARDEN' | 'ELECTRO_WARDEN';

export type WaveType = 'NORMAL' | 'DOG_ROUND';

export type CrateKind =
  | 'WEAPON_MP5'
  | 'WEAPON_REMINGTON_870'
  | 'WEAPON_AN_94'
  | 'WEAPON_HAMR'
  | 'WEAPON_RAY_GUN'
  | 'AMMO_SUPPLY'
  | 'MEDKIT_CRATE';

export type PerkId =
  | 'QUICK_REVIVE'
  | 'JUGGERNOG'
  | 'SPEED_COLA'
  | 'DOUBLE_TAP'
  | 'STAMIN_UP'
  | 'ELECTRIC_CHERRY'
  | 'PHD_FLOPPER';

export type PowerUpKind =
  | 'MAX_AMMO'
  | 'INSTA_KILL'
  | 'DOUBLE_POINTS'
  | 'NUKE'
  | 'CARPENTER'
  | 'FIRE_SALE'
  | 'EMPTY_PERK_BOTTLE';

export type ElementalAmmoMod =
  | 'DEAD_WIRE'
  | 'BLAST_FURNACE'
  | 'CRYO_FREEZE'
  | 'BRAIN_ROT';

export type ComicBurstMode = 'FULL' | 'PEAK' | 'OFF';

export type TacticalPingKind =
  | 'LOCATION'
  | 'DOOR'
  | 'FUSE'
  | 'BOX'
  | 'PERK'
  | 'PAP'
  | 'BOSS'
  | 'HELP';

export type InteractionKind =
  | 'CRATE'
  | 'BARRICADE'
  | 'PERK'
  | 'PACK_A_PUNCH'
  | 'MYSTERY_BOX'
  | 'DOOR'
  | 'POWER_SWITCH'
  | 'ELECTRIC_TRAP'
  | 'FUSE'
  | 'SECRET_STASH'
  | 'VAULT_DOOR'
  | 'OVERRIDE_CONSOLE'
  | 'MASTER_KEY'
  | 'SIGNAL_RELAY'
  | 'EXTRACTION_BEACON'
  | 'REVIVE';

export type BarricadeAudioKind = 'REPAIR_PLANK' | 'BREAK_PLANK' | 'FULL_REPAIR';

export type PackAPunchAudioPhase = 'INSERT' | 'JINGLE' | 'READY';

export interface AudioMixerSettings {
  master: number;
  music: number;
  sfx: number;
  vox: number;
  reverb: number;
}

export interface SpatialAudioPos {
  x: number;
  y: number;
  occluded?: boolean;
}

export type ZombieVocalKind =
  | 'AMB'
  | 'ATTACK'
  | 'BEHIND'
  | 'DEATH'
  | 'SPRINT'
  | 'TAUNT'
  | 'ELEC';

export interface WeaponSpec {
  id: WeaponId;
  slot: number;
  name: string;
  caliberLabel: string;
  roleLabel: string;
  magSize: number;
  maxReserve: number;
  damage: number;
  pelletCount?: number;
  splashRadius: number;
  splashDamage: number;
  projectileSpeed: number;
  /** Standard time between shots in seconds */
  fireInterval: number;
  /** Initial fast burst interval (AN-94 2-round hyperburst / HAMR 7-round rapid start) */
  burstInterval: number;
  /** Number of shots fired at burstInterval before settling to fireInterval */
  burstCount: number;
  automatic: boolean;
  spreadRad: number;
  reloadTime: number;
  /** Base positional recoil kick (world px) */
  shakeKick: number;
  /** High-frequency camera trauma injected per shot */
  shakeTrauma: number;
  /** Rotational jolt in radians */
  shakeRoll: number;
  /** HUD impulse multiplier */
  hudKickScale: number;
  /** Moving bullet light properties */
  bulletLightColor: string;
  bulletLightRgb: [number, number, number];
  bulletLightRadius: number;
  bulletLightIntensity: number;
  muzzleFlashRadius: number;
  muzzleFlashColor: string;
  tracerLength: number;
  tracerWidth: number;
  pelletColor: string;
  isPlasma: boolean;
  isExplosive?: boolean;
  boxEligible?: boolean;
  ejectsBrass: boolean;
  /** Relative caliber mass for gore splatter force */
  goreForce: number;
}

export interface WeaponRuntimeState {
  id: WeaponId;
  unlocked: boolean;
  ammoInMag: number;
  ammoReserve: number;
  /** Whether this weapon has been upgraded at the Pack-a-Punch machine */
  packAPunched?: boolean;
  /** Optional override display name (e.g. "Porter's X2 Ray Gun") */
  displayName?: string;
  /** Double Pack-a-Punch Elemental Ammo Mod */
  ammoMod?: ElementalAmmoMod;
}

export interface Segment {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  isBar: boolean;
}

export interface CrateEntity {
  id: string;
  kind: CrateKind;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  sublabel: string;
  cost: number;
  accentColor: string;
  accentRgb: [number, number, number];
  weaponId?: WeaponId;
  purchased: boolean;
  cooldown: number;
}

export interface BarricadeEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'H' | 'V';
  planks: number;
  maxPlanks: number;
  repairProgress: number;
  attackProgress: number;
  sector: string;
}

export interface PerkMachineEntity {
  id: string;
  perkId: PerkId;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  cost: number;
  accentColor: string;
  accentRgb: [number, number, number];
  requiresPower?: boolean;
  usesRemaining?: number;
  lockedByBossId?: number | null;
}

export interface PackAPunchMachineEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  cost: number;
  accentColor: string;
  accentRgb: [number, number, number];
  state: 'IDLE' | 'UPGRADING' | 'READY';
  timer: number;
  weaponId: WeaponId | null;
  lockedByBossId?: number | null;
}

export interface PowerUpEntity {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  bobPhase: number;
}

export interface ActivePowerUp {
  kind: PowerUpKind;
  remaining: number;
  duration: number;
}

export interface PerkModifiers {
  maxHp: number;
  reloadTimeMult: number;
  fireIntervalMult: number;
  damageMult: number;
  moveSpeedMult: number;
  sprintSpeedMult: number;
  staminaDurationMult: number;
  hasQuickRevive: boolean;
  hasElectricCherry: boolean;
  hasPhdFlopper: boolean;
}

export type BarricadeEvent =
  | {
      type: 'PLANK_REPAIRED';
      barricadeId: string;
      x: number;
      y: number;
      pointsAwarded: number;
      full: boolean;
    }
  | {
      type: 'PLANK_BROKEN';
      barricadeId: string;
      x: number;
      y: number;
      remainingPlanks: number;
    };

export type PowerUpEvent =
  | { type: 'SPAWNED'; powerUp: PowerUpEntity }
  | { type: 'PICKED_UP'; kind: PowerUpKind; x: number; y: number; bannerText: string }
  | { type: 'EXPIRED'; kind: PowerUpKind };

export type PackAPunchEvent =
  | { type: 'INSERTED'; weaponId: WeaponId; cost: number }
  | { type: 'READY'; weaponId: WeaponId }
  | { type: 'COLLECTED'; weaponId: WeaponId; displayName: string }
  | { type: 'AUTO_RETURNED'; weaponId: WeaponId; displayName: string }
  | { type: 'REPACKED'; weaponId: WeaponId; ammoMod: ElementalAmmoMod; cost: number; displayName: string };

export interface BeaconLight {
  x: number;
  y: number;
  radius: number;
  rgb: [number, number, number];
  intensity: number;
  pulsePhase?: number;
}

export interface SectorZone {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  sector: string;
}

export interface SparkFixture {
  x: number;
  y: number;
  phase: number;
  intensity: number;
}

export interface FireSource {
  x: number;
  y: number;
  kind: 'BARREL' | 'FLOOR_FIRE';
  radius: number;
  solidRadius: number;
  lightRadius: number;
  phase: number;
  intensity: number;
}

export interface Bullet {
  id: number;
  weaponId: WeaponId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  spawnX: number;
  spawnY: number;
  vx: number;
  vy: number;
  angle: number;
  damage: number;
  splashRadius: number;
  splashDamage: number;
  life: number;
  maxLife: number;
  lightRadius: number;
  lightRgb: [number, number, number];
  lightIntensity: number;
  tracerLength: number;
  tracerWidth: number;
  pelletColor: string;
  isPlasma: boolean;
  goreForce: number;
  isPackAPunched?: boolean;
  ownerPeerId?: string;
}

/** Short-lived visual beam produced by an instant raycast (hitscan) shot */
export interface HitscanTracer {
  id: number;
  weaponId: WeaponId;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  angle: number;
  color: string;
  lightRgb: [number, number, number];
  width: number;
  life: number;
  maxLife: number;
  isPackAPunched: boolean;
}

/** Short-lived directional comic muzzle flash rendered at the barrel tip */
export interface MuzzleFlashFx {
  x: number;
  y: number;
  angle: number;
  weaponId: WeaponId;
  radius: number;
  color: string;
  lightRgb: [number, number, number];
  isPlasma: boolean;
  isPackAPunched: boolean;
  life: number;
  maxLife: number;
  seed: number;
}

export interface RaycastImpact {
  kind: 'WALL' | 'BARREL' | 'EXPLOSIVE_BARREL' | 'ZOMBIE' | 'MAX_RANGE';
  x: number;
  y: number;
  distance: number;
  zombieId?: number;
  explosiveBarrelId?: string;
  isCritical?: boolean;
  damageApplied?: number;
}

export interface RaycastShotResult {
  originX: number;
  originY: number;
  endX: number;
  endY: number;
  angle: number;
  impacts: RaycastImpact[];
  tracer: HitscanTracer;
  muzzleFlash: MuzzleFlashFx;
}

export type TouchControlsMode = 'AUTO' | 'ON' | 'OFF';
export type PerformanceMode = 'AUTO' | 'HIGH' | 'MOBILE_PERF';

/** Pure input actions emitted by systems/controls.ts */
export type ControlAction =
  | 'RELOAD'
  | 'INTERACT'
  | 'KNIFE'
  | 'GRENADE_THROW'
  | 'MONKEY_THROW'
  | 'PING'
  | 'WEAPON_1'
  | 'WEAPON_2'
  | 'WEAPON_3'
  | 'WEAPON_NEXT'
  | 'WEAPON_PREV'
  | 'PAUSE'
  | 'TOGGLE_MAP'
  | 'MUTE';

export interface ControlInputState {
  moveX: number;
  moveY: number;
  firing: boolean;
  autoFireSemi: boolean;
  aimOverrideAngle: number | null;
  interactHeld: boolean;
  sprinting: boolean;
  grenadeCooking: boolean;
  mapOpen: boolean;
  mouseScreenX: number;
  mouseScreenY: number;
}

/** Camera & coupled HUD spring-damper state managed by render/cameraShake.ts */
export interface CameraShakeState {
  camShakeX: number;
  camShakeY: number;
  camShakeVelX: number;
  camShakeVelY: number;
  camRoll: number;
  camRollVel: number;
  trauma: number;
  hudOffX: number;
  hudOffY: number;
  hudVelX: number;
  hudVelY: number;
  hudRot: number;
  hudVelRot: number;
}

export interface CameraShakeOutput {
  renderCamX: number;
  renderCamY: number;
  rollAngle: number;
  hudOffX: number;
  hudOffY: number;
  hudRotDeg: number;
  trauma: number;
}

/** Read-only player snapshot consumed by render/entitiesRenderer.ts */
export interface PlayerRenderState {
  x: number;
  y: number;
  angle: number;
  radius: number;
  walkPhase: number;
  hurtGrace: number;
  muzzleKick: number;
  activeWeaponId: WeaponId;
  activeWeaponPackAPunched?: boolean;
  isDowned?: boolean;
  isSprinting?: boolean;
  knifeSwingTimer?: number;
  grenadeCookRatio?: number;
}

export interface RenderViewport {
  camX: number;
  camY: number;
  width: number;
  height: number;
}

export interface TransientLight {
  x: number;
  y: number;
  radius: number;
  rgb: [number, number, number];
  intensity: number;
  life: number;
  maxLife: number;
  castShadows: boolean;
  isExplosion?: boolean;
}

export interface Zombie {
  id: number;
  archetype: ZombieArchetype;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  damage: number;
  attackRange: number;
  attackWindup: number;
  attackWindupDuration: number;
  attackCooldown: number;
  hitFlash: number;
  stagger: number;
  walkPhase: number;
  groanTimer: number;
  bleedTrailTimer: number;
  bloodied: boolean;
  pointsOnKill: number;
  isCrawler?: boolean;
  isBurning?: boolean;
  isBoss?: boolean;
  bossName?: string;
  helmetHp?: number;
  helmetMaxHp?: number;
  helmetBroken?: boolean;
  slamWindup?: number;
  slamCooldown?: number;
  shockCooldown?: number;
  lockdownCooldown?: number;
  isKeykeeper?: boolean;
  /** Cryo Freeze slow timer (seconds) */
  frozenTimer?: number;
  /** Brain Rot allied duration (seconds) */
  turnedTimer?: number;
  /** Brain Rot attack cooldown */
  turnedAttackCooldown?: number;
  /** Dead Wire / Electric Cherry stun timer (seconds) */
  electricStunTimer?: number;
  /** Blast Furnace DOT remaining seconds */
  burnTimer?: number;
  /** Blast Furnace DOT tick accumulator */
  burnTickTimer?: number;
}

export type EscapeQuestStage =
  | 'LOCKED_VAULT'
  | 'READY_FOR_OVERRIDE'
  | 'HUNT_KEYKEEPER'
  | 'PICKUP_KEY'
  | 'CHARGE_RELAYS'
  | 'READY_FOR_EXTRACTION'
  | 'HOLDOUT'
  | 'EXTRACT_READY'
  | 'ESCAPED';

export interface OverrideConsoleEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sector: string;
  activated: boolean;
}

export interface MasterKeyDropEntity {
  x: number;
  y: number;
  collected: boolean;
  bobPhase: number;
}

export interface SignalRelayEntity {
  id: string;
  label: string;
  sector: string;
  x: number;
  y: number;
  radius: number;
  kills: number;
  killsRequired: number;
  state: 'LOCKED' | 'IDLE' | 'CHARGING' | 'COMPLETED';
}

export interface ExtractionBeaconEntity {
  id: string;
  label: string;
  sector: string;
  x: number;
  y: number;
  zoneRadius: number;
  holdoutDuration: number;
  holdoutRemaining: number;
  extractProgress: number;
  state: 'LOCKED' | 'READY' | 'HOLDOUT' | 'EXTRACT_READY' | 'ESCAPED';
}

export interface EscapeQuestHudState {
  stage: EscapeQuestStage;
  hasMasterKey: boolean;
  relaysCompleted: number;
  relaysTotal: number;
  holdoutRemaining: number;
  holdoutDuration: number;
  extractProgress: number;
  objectiveHeadline: string;
  endlessRewardActive: boolean;
}

export interface BossProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface BossHudState {
  id: number;
  name: string;
  variant: 'WARDEN' | 'ELECTRO_WARDEN';
  hp: number;
  maxHp: number;
  helmetBroken: boolean;
}

export interface FlickerLightFixture {
  id: string;
  x: number;
  y: number;
  kind: 'FLUORESCENT' | 'EMERGENCY_RED';
  radius: number;
  phase: number;
  sector: string;
}

export interface DoorEntity {
  id: string;
  label: string;
  cost: number;
  tiles: Array<{ c: number; r: number }>;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'H' | 'V';
  opened: boolean;
  unlockSector: string;
}

export interface PowerSwitchEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  activated: boolean;
  label: string;
}

export interface ElectricTrapEntity {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  switchX: number;
  switchY: number;
  cost: number;
  state: 'READY' | 'ACTIVE' | 'COOLDOWN';
  timer: number;
  duration: number;
  cooldownDuration: number;
  orientation: 'H' | 'V';
}

export interface MysteryBoxSpot {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  sector: string;
  active: boolean;
  state: 'IDLE' | 'ROLLING' | 'READY' | 'TEDDY';
  timer: number;
  offeredWeaponId: WeaponId | null;
  displayWeaponId: WeaponId | null;
  offeredMonkeyBomb?: boolean;
  lockedByBossId?: number | null;
}

export interface GrenadeEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  fuse: number;
  maxFuse: number;
  rotation: number;
}

export interface ExplosiveBarrelEntity {
  id: string;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  state: 'INTACT' | 'IGNITED' | 'EXPLODED';
  fuseTimer: number;
  sector: string;
}

export interface NapalmPoolEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface MonkeyBombEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  fuse: number;
  maxFuse: number;
  lureRadius: number;
  landed: boolean;
  cymbalPhase: number;
  upgraded: boolean;
  screamPlayed: boolean;
  ownerPeerId?: string;
}

export interface TacticalPingEntity {
  id: number;
  x: number;
  y: number;
  kind: TacticalPingKind;
  label: string;
  color: string;
  ownerName: string;
  ownerSlot: number;
  ownerPeerId?: string;
  life: number;
  maxLife: number;
}

export interface ComicBurstFx {
  id: number;
  x: number;
  y: number;
  text: string;
  fillColor: string;
  accentColor: string;
  angle: number;
  scale: number;
  life: number;
  maxLife: number;
  peak: boolean;
}

export interface ElementalArcFx {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  life: number;
  maxLife: number;
  width: number;
}

export interface ShockwaveRingFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface BrownoutState {
  active: boolean;
  remaining: number;
  duration: number;
  intensity: number;
  nextTriggerWave: number;
  warningTimer: number;
}

export interface KnifeSlashFx {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  hit: boolean;
}

export interface HitmarkerState {
  timer: number;
  maxTimer: number;
  isCritical: boolean;
  isKill: boolean;
}

export interface DamageIndicator {
  id: number;
  angleRad: number;
  alpha: number;
}

export interface SecretWallEntity {
  id: string;
  label: string;
  secretZoneName: string;
  tiles: Array<{ c: number; r: number }>;
  x: number;
  y: number;
  width: number;
  height: number;
  orientation: 'H' | 'V';
  destroyed: boolean;
}

export interface SecretStashEntity {
  id: string;
  secretWallId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  rewardKind: 'BLUNDERGAT_CACHE' | 'MUNITIONS_CACHE';
  bonusPoints: number;
  claimed: boolean;
  accentColor: string;
}

export interface FuseEntity {
  id: string;
  label: string;
  sector: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface VaultDoorEntity {
  id: string;
  label: string;
  tiles: Array<{ c: number; r: number }>;
  x: number;
  y: number;
  width: number;
  height: number;
  opened: boolean;
}

export type MapPropKind =
  | 'BUNK_BED'
  | 'TOILET_SINK'
  | 'WARDEN_DESK'
  | 'GUARD_CONSOLE'
  | 'HOSPITAL_BED'
  | 'MED_CART'
  | 'MESS_TABLE'
  | 'KITCHEN_STOVE'
  | 'WEIGHT_BENCH'
  | 'GENERATOR_TURBINE'
  | 'OIL_BARREL'
  | 'CONTRABAND_CRATE'
  | 'WEAPON_LOCKER'
  | 'CHAIR_FALLEN'
  | 'PAPERS_DEBRIS'
  | 'BASKETBALL_COURT'
  | 'SHOWER_DRAIN'
  | 'CABLE_RUN'
  | 'RUG_TORN';

export interface MapPropEntity {
  id: string;
  kind: MapPropKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  solid: boolean;
  sector: string;
}

export interface WallGraffitiEntity {
  id: string;
  text: string;
  x: number;
  y: number;
  rotation: number;
  color: string;
  style: 'CHALK' | 'BLOOD';
  sector: string;
}

export interface LockdownObjective {
  id: string;
  label: string;
  detail: string;
  done: boolean;
  progressText?: string;
}

export interface BlueprintIntelItem {
  id: string;
  kind: 'PERK' | 'WEAPON' | 'BOX' | 'TRAP' | 'SECRET' | 'PAP';
  label: string;
  sector: string;
  cost?: number;
  unlocked: boolean;
  accentColor: string;
  iconUrl?: string;
}

export interface SectorBannerState {
  name: string;
  subtitle: string;
  alpha: number;
}

export interface BlueprintMarker {
  id: string;
  kind: 'DOOR' | 'POWER' | 'BOX' | 'PERK' | 'PAP' | 'TRAP' | 'FUSE' | 'SECRET' | 'VAULT' | 'OVERRIDE' | 'KEY' | 'RELAY' | 'EXTRACT' | 'WEAPON';
  x: number;
  y: number;
  label: string;
  color: string;
  active?: boolean;
  cost?: number;
  sector?: string;
  detail?: string;
  iconUrl?: string;
  locked?: boolean;
}

export interface BlueprintRelayInfo {
  id: string;
  label: string;
  sector: string;
  x: number;
  y: number;
  radius: number;
  state: SignalRelayEntity['state'];
  kills: number;
  killsRequired: number;
}

export interface BlueprintExtractionInfo {
  x: number;
  y: number;
  zoneRadius: number;
  state: ExtractionBeaconEntity['state'];
}

export interface BlueprintPlayerMarker {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  isDowned: boolean;
  isSpectating: boolean;
  isLocal: boolean;
}

export interface BlueprintSnapshot {
  mapWidth: number;
  mapHeight: number;
  tileCols: number;
  tileRows: number;
  tileSize: number;
  tileGrid: number[];
  playerX: number;
  playerY: number;
  playerAngle: number;
  sectors: SectorZone[];
  markers: BlueprintMarker[];
  openedDoorIds: string[];
  revealedSecretIds: string[];
  unlockedSectors?: string[];
  objectives?: LockdownObjective[];
  intelItems?: BlueprintIntelItem[];
  activeRelayInfo?: BlueprintRelayInfo[];
  extractionPad?: BlueprintExtractionInfo;
  extraPlayers?: BlueprintPlayerMarker[];
  pings?: TacticalPingEntity[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  drag: number;
  kind: 'blood' | 'spark' | 'smoke' | 'plasma' | 'gib' | 'dust';
  rotation: number;
  vRot: number;
  glow?: boolean;
}

export interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  life: number;
  settled: boolean;
}

export interface FloatingCallout {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface NearbyCratePrompt {
  id: string;
  label: string;
  actionText: string;
  cost: number;
  canAfford: boolean;
  accentColor: string;
  /** Optional contextual key badge (defaults to "F / E" in UI) */
  keyHint?: string;
  /** Optional interaction type for styling (crate, barricade, perk, pack-a-punch) */
  kind?: InteractionKind;
  /** Optional hold-to-repair progress in [0..1] */
  progress?: number;
}

export type RoundAnimPhase = 'IDLE' | 'ENDING' | 'STARTING';

export interface ScoreTick {
  id: number;
  delta: number;
}

export type NetworkRole = 'SOLO' | 'COOP_HOST' | 'COOP_CLIENT';

export type CoOpConnectionStatus =
  | 'IDLE'
  | 'CREATING'
  | 'CONNECTING'
  | 'LOBBY'
  | 'IN_MATCH'
  | 'DISCONNECTED'
  | 'ERROR';

export interface CoOpLobbyPlayer {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  isHost: boolean;
  ready: boolean;
}

export interface CoOpLobbyState {
  role: NetworkRole;
  status: CoOpConnectionStatus;
  roomCode: string;
  localPeerId: string;
  localSlot: number;
  players: CoOpLobbyPlayer[];
  errorMessage: string | null;
  transportLabel?: string;
  warningMessage?: string | null;
}

export interface CoOpPlayerHud {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  points: number;
  totalPointsEarned: number;
  kills: number;
  gibs: number;
  downs: number;
  revives: number;
  hp: number;
  maxHp: number;
  isDowned: boolean;
  bleedoutRatio: number;
  isSpectating: boolean;
  isLocal: boolean;
  sectorName: string;
}

export interface CoOpTeammateRenderState {
  peerId: string;
  slot: number;
  name: string;
  color: string;
  x: number;
  y: number;
  angle: number;
  radius: number;
  walkPhase: number;
  hurtGrace: number;
  muzzleKick: number;
  activeWeaponId: WeaponId;
  activeWeaponPackAPunched: boolean;
  isDowned: boolean;
  bleedoutRatio: number;
  reviveProgress: number;
  isSpectating: boolean;
  isSprinting: boolean;
  knifeSwingTimer: number;
  grenadeCookRatio: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  hpStateLabel: 'STEADY' | 'BLOODIED' | 'CRITICAL';
  points: number;
  totalPointsEarned: number;
  scoreTicks: ScoreTick[];
  wave: number;
  waveState: 'ACTIVE' | 'INTERMISSION';
  intermissionSeconds: number;
  roundAnimPhase: RoundAnimPhase;
  roundAnimProgress: number;
  zombiesRemaining: number;
  kills: number;
  gibs: number;
  bestWave: number;
  sectorName: string;
  activeWeaponId: WeaponId;
  weapons: Record<WeaponId, WeaponRuntimeState>;
  reloading: boolean;
  reloadProgress: number;
  nearbyCrate: NearbyCratePrompt | null;
  statusBanner: string | null;
  muted: boolean;
  damageFlash: number;
  /** Active BO2 Perk-a-Cola badges owned by the player */
  activePerks?: PerkId[];
  /** Active timed Power-Ups (Insta-Kill, Double Points, etc.) */
  activePowerUps?: ActivePowerUp[];
  /** Convenience flags for UI highlights */
  doublePointsActive?: boolean;
  instaKillActive?: boolean;
  /** Audio mixer levels synchronized with Pause audio control panel */
  audioMixer?: AudioMixerSettings;
  /** Active 2-slot BO2 weapon loadout */
  loadout?: WeaponId[];
  waveType?: WaveType;
  powerOn?: boolean;
  grenades?: number;
  maxGrenades?: number;
  grenadeCookRatio?: number;
  stamina?: number;
  isSprinting?: boolean;
  isDowned?: boolean;
  reviveProgress?: number;
  quickReviveUsesLeft?: number;
  nukeFlashAlpha?: number;
  hitmarker?: HitmarkerState | null;
  damageIndicators?: DamageIndicator[];
  fireSaleActive?: boolean;
  dogRoundFog?: number;
  mapOpen?: boolean;
  fusesCollected?: number;
  fusesTotal?: number;
  vaultOpen?: boolean;
  secretsFound?: number;
  secretsTotal?: number;
  blueprint?: BlueprintSnapshot;
  sectorBanner?: SectorBannerState | null;
  activeBosses?: BossHudState[];
  lockedMachinesCount?: number;
  escapeQuest?: EscapeQuestHudState;
  runElapsedSec?: number;
  bestEscapeSec?: number | null;
  hasEscaped?: boolean;
  networkRole?: NetworkRole;
  roomCode?: string;
  coopPlayers?: CoOpPlayerHud[];
  isSpectating?: boolean;
  spectatingTargetName?: string | null;
  bleedoutRatio?: number;
  /** Perk cap (starts at 4, expandable up to 7 via Warden Empty Perk Bottles) */
  maxPerkSlots?: number;
  /** Monkey Bomb inventory (unlocked from Mystery Box) */
  monkeyBombs?: number;
  maxMonkeyBombs?: number;
  monkeyBombsUnlocked?: boolean;
  /** Active Double PaP Elemental Ammo Mod on current weapon */
  activeAmmoMod?: ElementalAmmoMod | null;
  /** Normalized readiness [0..1] for current weapon's elemental mod (1 = ready) */
  ammoModReadyRatio?: number;
  /** Generator Brownout event status */
  brownoutActive?: boolean;
  brownoutRemaining?: number;
  brownoutWarning?: boolean;
  /** Comic impact callout verbosity */
  comicBurstMode?: ComicBurstMode;
  /** Active squad pings for HUD feed */
  activePings?: TacticalPingEntity[];
}
