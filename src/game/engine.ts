import { HorrorAudio } from './audio';
import { GoreLayer } from './gore';
import { LightingEngine } from './lighting';
import { createIronwoodV2Layout } from './mapLayout';
import {
  computeFlowField,
  computeMultiSourceFlowField,
  createPrisonMap,
  getSectorAt,
  hasWallBetween,
  isSolidForBullets,
  loadLockdownMapTextures,
  MAP_COLS,
  MAP_HEIGHT,
  MAP_ROWS,
  MAP_WIDTH,
  patchMapCanvasTiles,
  PrisonMapData,
  rebakeMapCanvas,
  rebuildOccluderSegments,
  resolveMapCollision,
  TILE_SIZE,
  TileType,
} from './prisonMap';
import {
  addDamageShakeImpulse,
  addExplosionShakeImpulse,
  addReloadHudJolt,
  addWeaponRecoilImpulse,
  createCameraShakeState,
  resetCameraShakeState,
  stepCameraShake,
} from './render/cameraShake';
import {
  ComicRenderContext,
  createComicRenderContext,
  drawComicPanelVignette,
} from './render/comicStyle';
import {
  renderBossProjectilesComic,
  renderCasingsComic,
  renderCratesComic,
  renderFireFlamesComic,
  renderFirePropsComic,
  renderPlayerComic,
  renderTeammatesComic,
  renderZombieEyeGlintsComic,
  renderZombiesComic,
} from './render/entitiesRenderer';
import {
  renderMapGroundPropsComic,
  renderMapSolidPropsComic,
} from './render/mapPropsRenderer';
import {
  renderBarricadesComic,
  renderDoorsComic,
  renderElectricTrapsComic,
  renderExtractionBeaconComic,
  renderFusesComic,
  renderMachineEmissivesComic,
  renderMasterKeyDropComic,
  renderMysteryBoxComic,
  renderOverrideConsoleComic,
  renderPackAPunchComic,
  renderPerkMachinesComic,
  renderPowerSwitchComic,
  renderPowerUpsComic,
  renderSecretStashesComic,
  renderSecretWallsComic,
  renderSignalRelaysComic,
  renderVaultDoorComic,
} from './render/interactablesRenderer';
import {
  renderGrenadesComic,
  renderHitscanTracersComic,
  renderKnifeSlashesComic,
  renderMuzzleFlashesComic,
  renderProjectilesComic,
} from './render/weaponFx';
import {
  resolveHitscanShot,
  resolveMultiPelletHitscanShot,
  updateHitscanTracers,
  updateMuzzleFlashes,
} from './systems/ballistics';
import {
  BarricadesState,
  createBarricadesState,
  getBarricadePrompt,
  getNearestBarricade,
  repairAllBarricades,
  resetBarricadesForNewWave,
  resolveBarricadeCollisionForPlayer,
  resolveBarricadeCollisionForZombie,
  updateBarricades,
} from './systems/barricades';
import {
  createGrenadesState,
  createStaminaState,
  GRENADE_FUSE_SEC,
  GrenadeExplosionEvent,
  GrenadesState,
  KNIFE_COOLDOWN,
  KNIFE_DAMAGE,
  KNIFE_KILL_POINTS,
  MAX_GRENADES,
  performKnifeSlash,
  restockGrenadesForNewWave,
  shouldBecomeCrawler,
  StaminaState,
  startCookingGrenade,
  throwCookedGrenade,
  updateGrenadeCooking,
  updateGrenades,
  updateStamina,
} from './systems/combatTools';
import {
  clearControlsBuffer,
  ControlsBuffer,
  createControlsBuffer,
  drainControlActions,
  handleKeyDownCode,
  handleKeyUpCode,
  handleMouseButton,
  handleMousePosition,
  handleWheelDelta,
  releaseVirtualAim as releaseControlsVirtualAim,
  sampleControlInput,
  setVirtualAim as setControlsVirtualAim,
  setVirtualGrenadeHeld as setControlsVirtualGrenadeHeld,
  setVirtualInteractHeld as setControlsVirtualInteractHeld,
  setVirtualMove as setControlsVirtualMove,
  triggerVirtualAction as triggerControlsVirtualAction,
} from './systems/controls';
import {
  applyProgressionToGrid,
  createMapProgressionState,
  getDoorPrompt,
  getElectricTrapPrompt,
  getFusePrompt,
  getLockdownObjectives,
  getNearestClosedDoor,
  getNearestElectricTrapSwitch,
  getNearestFuse,
  getNearestSecretStash,
  getPowerSwitchPrompt,
  getSecretStashPrompt,
  getUnlockedSectors,
  getVaultDoorPrompt,
  isNearLockedVaultDoor,
  isNearPowerSwitch,
  MapProgressionState,
  resolvePropsCollision,
  tryActivateElectricTrap,
  tryActivatePowerSwitch,
  tryBlastSecretWalls,
  tryClaimSecretStash,
  tryCollectFuse,
  tryOpenDoor,
  updateElectricTraps,
} from './systems/mapProgression';
import {
  buildEscapeQuestHudState,
  createEscapeQuestState,
  EscapeQuestState,
  getExtractionBeaconPrompt,
  getMasterKeyPrompt,
  getNearestInteractableRelay,
  getOverrideConsolePrompt,
  getSignalRelayPrompt,
  isNearExtractionBeacon,
  isNearMasterKeyDrop,
  isNearOverrideConsole,
  recordSoulKillNearRelays,
  spawnMasterKeyDrop,
  syncEscapeQuestWithVault,
  tryActivateOverrideConsole,
  tryActivateSignalRelay,
  tryConfirmExtraction,
  tryPickupMasterKey,
  tryStartExtractionHoldout,
  updateExtractionHoldout,
} from './systems/escapeQuest';
import perkElectricCherryImg from '../assets/images/perk_electric_cherry_1796300045780.jpg';
import perkPhdFlopperImg from '../assets/images/perk_phd_flopper_1796300047202.jpg';
import {
  renderComicBurstsComic,
  renderDynamicReticleComic,
  renderElementalArcsAndRingsComic,
  renderExplosiveBarrelsComic,
  renderMonkeyBombsComic,
  renderNapalmPoolsComic,
  renderOffscreenPingArrows,
  renderTacticalPingsWorld,
} from './render/tacticalExtrasRenderer';
import {
  createMysteryBoxState,
  getMysteryBoxPrompt,
  getNearestMysteryBox,
  interactMysteryBox,
  MysteryBoxState,
  tryUnlockMysteryBoxSpot,
  updateMysteryBox,
} from './systems/mysteryBox';
import {
  createPackAPunchMachine,
  ELEMENTAL_MOD_META,
  getPackAPunchPrompt,
  interactPackAPunch,
  isNearPackAPunch,
  tryUnlockPackAPunch,
  updatePackAPunch,
} from './systems/packAPunch';
import {
  ABSOLUTE_MAX_PERK_SLOTS,
  computePerkModifiers,
  consumeQuickReviveOnDown,
  createPerksState,
  getNearestPerkMachine,
  getPerkPrompt,
  PerksState,
  tryPurchasePerk,
  tryUnlockPerkMachine,
} from './systems/perks';
import {
  createPowerUpsState,
  forceSpawnPowerUp,
  getActivePowerUpsSnapshot,
  getPointsMultiplier,
  isFireSaleActive,
  isInstaKillActive,
  PowerUpsState,
  resetPowerUpsForNewWave,
  trySpawnPowerUpOnKill,
  updatePowerUps,
} from './systems/powerups';
import {
  createBrownoutState,
  createExplosiveBarrels,
  createNapalmPool,
  damageExplosiveBarrel,
  MAX_MONKEY_BOMBS,
  maybeScheduleWaveBrownout,
  resetExplosiveBarrelsForWave,
  resolveContextualPing,
  spawnComicBurst,
  spawnMonkeyBomb,
  TACTICAL_PING_TTL,
  updateBrownoutState,
  updateComicAndElementalFx,
  updateExplosiveBarrels,
  updateMonkeyBombs,
  updateNapalmPools,
  updateTacticalPings,
} from './systems/tacticalExtras';
import {
  configureWave,
  createBossSpawnSpec,
  createWaveDirectorState,
  getBossSpawnsForWave,
  rollZombieSpawnSpec,
  WaveDirectorState,
} from './systems/waveDirector';
import {
  AudioMixerSettings,
  BeaconLight,
  BlueprintIntelItem,
  BlueprintMarker,
  BlueprintPlayerMarker,
  BlueprintSnapshot,
  BossHudState,
  BossProjectile,
  BrownoutState,
  Bullet,
  CameraShakeOutput,
  CameraShakeState,
  ComicBurstFx,
  ComicBurstMode,
  ControlAction,
  CoOpLobbyPlayer,
  CoOpLobbyState,
  CoOpPlayerHud,
  CoOpTeammateRenderState,
  CrateEntity,
  DamageIndicator,
  ElementalAmmoMod,
  ElementalArcFx,
  ExplosiveBarrelEntity,
  FlickerLightFixture,
  FloatingCallout,
  GamePhase,
  HitmarkerState,
  HitscanTracer,
  HudSnapshot,
  KnifeSlashFx,
  MapPropEntity,
  MonkeyBombEntity,
  MuzzleFlashFx,
  NapalmPoolEntity,
  NearbyCratePrompt,
  NetworkRole,
  PackAPunchMachineEntity,
  Particle,
  PerformanceMode,
  PerkId,
  PowerUpKind,
  RenderViewport,
  RoundAnimPhase,
  ScoreTick,
  SectorBannerState,
  ShellCasing,
  ShockwaveRingFx,
  SpatialAudioPos,
  TacticalPingEntity,
  TransientLight,
  WallGraffitiEntity,
  WaveType,
  WeaponId,
  WeaponRuntimeState,
  Zombie,
  ZombieVocalKind,
} from './types';
import {
  COOP_SLOT_COLORS,
  CoOpAudioCue,
  CoOpInputPacket,
  CoOpNetEvent,
  CoOpSerializedPlayer,
  CoOpSerializedZombie,
  CoOpWorldSnapshot,
} from './net/coopProtocol';
import { CoOpTransport } from './net/coopTransport';
import {
  cloneWeaponsRecord,
  CoOpClientActor,
  CoOpMirroredPlayer,
  createFreshClientActor,
  replayCoOpAudioCue,
} from './net/coopSimHelpers';
import {
  createInitialWeaponsState,
  getEffectiveWeaponSpec,
  WEAPON_ORDER,
  WEAPONS,
} from './weapons';

const BEST_WAVE_STORAGE_KEY = 'lockdown_best_wave_v1';
const LEGACY_BEST_WAVE_STORAGE_KEY = 'ironblock_best_wave_v1';
const ESCAPE_RECORD_STORAGE_KEY = 'lockdown_escape_record_v1';
const COMIC_BURST_MODE_STORAGE_KEY = 'lockdown_comic_burst_mode_v1';

const PERK_ICON_URL_MAP: Record<PerkId, string> = {
  QUICK_REVIVE: '/assets/lockdown/icons/perk_quick_revive.png',
  JUGGERNOG: '/assets/lockdown/icons/perk_juggernog.png',
  SPEED_COLA: '/assets/lockdown/icons/perk_speed_cola.png',
  DOUBLE_TAP: '/assets/lockdown/icons/perk_double_tap.png',
  STAMIN_UP: '/assets/lockdown/icons/perk_stamin_up.png',
  ELECTRIC_CHERRY: perkElectricCherryImg,
  PHD_FLOPPER: perkPhdFlopperImg,
};

const SECTOR_SUBTITLES: Record<string, string> = {
  'CENTRAL ROTUNDA': 'Penitentiary Core · Hub',
  'NORTH CELLBLOCK A': 'Detention Tier · Cellblock D',
  "WARDEN'S OFFICE & ARMORY": 'Administrative Security Wing',
  'INFIRMARY & SHOWERS': 'Medical & Decontamination Block',
  'EXERCISE COURTYARD': 'Nocturnal Exterior Compound',
  'MESS HALL & KITCHEN': 'Cafeteria & Service Wing',
  'GENERATOR SUBLEVEL': 'Main Power & Turbine Sublevel',
  'CONTAINMENT VAULT': 'Armored Pack-a-Punch Chamber',
  "WARDEN'S SAFE ROOM": 'Secret Armory Cache Discovered',
  "SMUGGLER'S TUNNEL": 'Secret Escape Passage Discovered',
};

const POWERUP_LIGHT_RGB: Record<PowerUpKind, [number, number, number]> = {
  MAX_AMMO: [34, 229, 132],
  INSTA_KILL: [239, 68, 68],
  DOUBLE_POINTS: [250, 204, 21],
  NUKE: [249, 115, 22],
  CARPENTER: [229, 169, 60],
  FIRE_SALE: [242, 100, 25],
  EMPTY_PERK_BOTTLE: [245, 158, 11],
};

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRecoilFrame: (x: number, y: number, rotDeg: number, trauma: number) => void;
  onLobbyUpdate?: (lobby: CoOpLobbyState) => void;
}

export class IronblockEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private map: PrisonMapData;
  private gore: GoreLayer;
  private lighting: LightingEngine;
  private comic: ComicRenderContext;
  private audio: HorrorAudio;
  private flowField: Int16Array;

  private rafId = 0;
  private lastTimestamp = 0;
  private elapsed = 0;
  private viewWidth = 1280;
  private viewHeight = 720;
  private dpr = 1;

  // Game state
  private phase: GamePhase = 'TITLE_MENU';
  private bestWave = 1;
  private mapOpen = false;
  private escapeQuest: EscapeQuestState = createEscapeQuestState();
  private runElapsedSec = 0;
  private hasEscaped = false;
  private bestEscapeSec: number | null = null;

  // Co-op Networking & Multi-Player State
  private transport!: CoOpTransport;
  private networkRole: NetworkRole = 'SOLO';
  private coopLobby: CoOpLobbyState = {
    role: 'SOLO',
    status: 'IDLE',
    roomCode: '',
    localPeerId: '',
    localSlot: 0,
    players: [],
    errorMessage: null,
  };
  private coopClients: Map<string, CoOpClientActor> = new Map();
  private hostDowns = 0;
  private hostRevives = 0;
  private hostBleedoutTimer = 45;
  private hostReviveProgress = 0;
  private hostIsSpectating = false;
  private hostSpectateSlot = 0;
  private netSnapshotTimer = 0;
  private netTick = 0;
  private netInputTimer = 0;
  private netInputSeq = 0;
  private clientOutgoingActions: ControlAction[] = [];
  private mirroredPlayers: Map<string, CoOpMirroredPlayer> = new Map();
  private lastClientSnapshot: CoOpWorldSnapshot | null = null;
  private clientLocalSlot = 0;
  private clientSpectateSlot = 0;
  private clientSyncedOpenedDoors = new Set<string>();
  private clientSyncedSecretWalls = new Set<string>();
  private clientSyncedVaultOpened = false;
  private papOwnerPeerId = 'HOST';

  // Player state
  private player = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    radius: 15,
    hp: 100,
    maxHp: 100,
    speed: 228,
    hurtGrace: 0,
    timeSinceHurt: 10,
    flashlightFlicker: 1,
    walkPhase: 0,
    muzzleKick: 0,
  };

  // Economy & Waves
  private points = 500;
  private totalPointsEarned = 500;
  private scoreTicks: Array<ScoreTick & { life: number }> = [];
  private nextScoreTickId = 1;
  private wave = 1;
  private waveState: 'ACTIVE' | 'INTERMISSION' = 'ACTIVE';
  private intermissionTimer = 0;
  private roundAnimPhase: RoundAnimPhase = 'IDLE';
  private roundAnimTimer = 0;
  private roundAnimDuration = 2.4;
  private waveToSpawn = 0;
  private spawnTimer = 0;
  private kills = 0;
  private gibs = 0;
  private statusBanner: { text: string; timer: number } | null = null;
  private sectorBanner: { name: string; subtitle: string; timer: number; duration: number } | null = null;
  private lastSectorName = 'CENTRAL ROTUNDA';
  private damageFlash = 0;
  private hitstopTimer = 0;
  private fireEmitTimer = 0;

  // Weapons (2-slot BO2 loadout)
  private activeWeaponId: WeaponId = 'M1911';
  private loadout: WeaponId[] = ['M1911'];
  private weapons!: Record<WeaponId, WeaponRuntimeState>;
  private fireCooldown = 0;
  private burstShotsFired = 0;
  private triggerReleasedSinceShot = true;
  private fireHeat = 0;
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1.5;

  // Sprint 2-4 BO2 Systems (barricades, power-ups, perks, PaP, box, progression, waves, combat)
  private barricadesState: BarricadesState = createBarricadesState(1);
  private powerUpsState: PowerUpsState = createPowerUpsState();
  private perksState: PerksState = createPerksState();
  private packAPunchMachine: PackAPunchMachineEntity = createPackAPunchMachine();
  private papJinglePlayed = false;
  private mysteryBoxState: MysteryBoxState = createMysteryBoxState();
  private mapProgression: MapProgressionState = createMapProgressionState();
  private waveDirector: WaveDirectorState = createWaveDirectorState();
  private waveType: WaveType = 'NORMAL';
  private currentMaxAlive = 15;
  private currentSpawnInterval = 1.25;
  private staminaState: StaminaState = createStaminaState();
  private isSprinting = false;
  private grenadesState: GrenadesState = createGrenadesState();
  private knifeCooldown = 0;
  private knifeSlashes: KnifeSlashFx[] = [];
  private nukeFlashAlpha = 0;
  private dogRoundFog = 0;
  private lightningFlash = 0;
  private nextLightningTimer = 4.0;
  private electricTrapZapTimer = 0;
  private hitmarker: HitmarkerState | null = null;
  private damageIndicators: DamageIndicator[] = [];
  private isDowned = false;
  private reviveTimer = 0;
  private readonly reviveDuration = 4.5;
  private downedSavedWeaponId: WeaponId = 'M1911';
  private downedHadM1911 = true;
  private downedSavedM1911: WeaponRuntimeState | null = null;
  private hasBlastedSecretWalls = false;
  private beaconBuffer: BeaconLight[] = [];
  private layoutProps: MapPropEntity[] = [];
  private layoutGraffiti: WallGraffitiEntity[] = [];
  private flickerLights: FlickerLightFixture[] = [];
  private bossProjectiles: BossProjectile[] = [];
  private pendingWaveBosses: Array<'WARDEN' | 'ELECTRO_WARDEN'> = [];
  private bossSpawnDelay = 0;

  // Sprint 11 "Neon Overdrive" Systems (Barrels, Napalm, Monkey Bombs, Pings, Double PaP, Brownout, Comic Juice)
  private explosiveBarrels: ExplosiveBarrelEntity[] = createExplosiveBarrels();
  private napalmPools: NapalmPoolEntity[] = [];
  private monkeyBombs: MonkeyBombEntity[] = [];
  private tacticalPings: TacticalPingEntity[] = [];
  private comicBursts: ComicBurstFx[] = [];
  private elementalArcs: ElementalArcFx[] = [];
  private shockwaveRings: ShockwaveRingFx[] = [];
  private brownoutState: BrownoutState = createBrownoutState();
  private monkeyBombsCount = 0;
  private monkeyBombsUnlocked = false;
  private ammoModCooldowns: Partial<Record<WeaponId, number>> = {};
  private reticleBloom = 0;
  private sprintHoldSec = 0;
  private wasSprintingLastFrame = false;
  private phdDiveCooldown = 0;
  private comicBurstMode: ComicBurstMode = this.loadComicBurstMode();
  private pendingClientPingCoords: { x: number; y: number } | null = null;
  private lastMouseMoveWasMouse = true;
  private critBurstCooldown = 0;
  private multikillWindowTimer = 0;
  private multikillCount = 0;
  private nextBurstId = 1;

  // Entities
  private nextEntityId = 1;
  private zombies: Zombie[] = [];
  private bullets: Bullet[] = [];
  private hitscanTracers: HitscanTracer[] = [];
  private muzzleFlashes: MuzzleFlashFx[] = [];
  private transientLights: TransientLight[] = [];
  private particles: Particle[] = [];
  private casings: ShellCasing[] = [];
  private callouts: FloatingCallout[] = [];
  private dustMotes: Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    a: number;
    isEmber: boolean;
    phase: number;
  }> = [];

  // Camera & Coupled Spring Recoil (delegated to render/cameraShake.ts)
  private camX = 0;
  private camY = 0;
  private shakeState: CameraShakeState = createCameraShakeState();
  private lastShakeOutput: CameraShakeOutput = {
    renderCamX: 0,
    renderCamY: 0,
    rollAngle: 0,
    hudOffX: 0,
    hudOffY: 0,
    hudRotDeg: 0,
    trauma: 0,
  };

  // Flow field refresh throttle
  private flowTimer = 0;
  private hudSyncTimer = 0;

  // Input buffer (delegated to systems/controls.ts)
  private controls: ControlsBuffer = createControlsBuffer();
  private performanceMode: PerformanceMode = 'AUTO';

  // Bound listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseUpBound: (e: MouseEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onBlurBound: () => void;
  private onResizeBound: () => void;
  private onVisibilityChangeBound: () => void;
  private onContextMenuBound: (e: MouseEvent) => void;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.callbacks = callbacks;

    this.map = createPrisonMap();
    const initialLayout = createIronwoodV2Layout();
    this.layoutProps = initialLayout.props;
    this.layoutGraffiti = initialLayout.graffiti;
    this.flickerLights = initialLayout.flickerLights;
    loadLockdownMapTextures(() => {
      rebakeMapCanvas(this.map.mapCanvas, this.map.grid);
    });
    this.gore = new GoreLayer();
    this.lighting = new LightingEngine();
    this.comic = createComicRenderContext(this.ctx);
    this.audio = new HorrorAudio();
    this.flowField = new Int16Array(MAP_COLS * MAP_ROWS);
    handleMousePosition(this.controls, 640, 360);

    this.transport = new CoOpTransport({
      onLobbyChange: (lobby) => {
        this.coopLobby = lobby;
        this.callbacks.onLobbyUpdate?.(lobby);
        if (this.networkRole !== lobby.role && lobby.role === 'SOLO') {
          this.networkRole = 'SOLO';
        }
      },
      onMatchStart: (lobby) => {
        this.coopLobby = lobby;
        this.callbacks.onLobbyUpdate?.(lobby);
        this.startCoOpMatch(lobby);
      },
      onClientInput: (peerId, packet) => {
        if (this.networkRole !== 'COOP_HOST') return;
        const actor = this.coopClients.get(peerId);
        if (!actor) return;
        actor.lastInput = packet;
        if (packet.actions.length > 0) {
          actor.pendingActions.push(...packet.actions);
        }
      },
      onSnapshot: (snapshot) => {
        if (this.networkRole !== 'COOP_CLIENT') return;
        this.handleIncomingSnapshot(snapshot);
      },
      onEvent: (ev) => {
        if (this.networkRole !== 'COOP_CLIENT') return;
        this.handleIncomingNetEvent(ev);
      },
      onClientJoinedMatch: (player: CoOpLobbyPlayer) => {
        if (this.networkRole !== 'COOP_HOST') return;
        if (this.coopClients.has(player.peerId)) return;
        const actor = createFreshClientActor(
          player.peerId,
          player.slot,
          player.name,
          player.color,
          this.map.playerStart.x,
          this.map.playerStart.y
        );
        if (this.phase === 'PLAYING' && this.waveState === 'ACTIVE') {
          actor.isSpectating = true;
          actor.hp = 0;
        }
        this.coopClients.set(player.peerId, actor);
        this.showStatusBanner(`${player.name} JOINED CO-OP`);
        this.pushHudSnapshot();
      },
      onClientLeft: (peerId) => {
        const dropped = this.coopClients.get(peerId);
        if (dropped) {
          this.coopClients.delete(peerId);
          this.showStatusBanner(`${dropped.name} DISCONNECTED`);
          this.checkAllPlayersDowned();
          this.pushHudSnapshot();
        }
      },
      onDisconnected: (reason) => {
        if (this.networkRole === 'COOP_CLIENT') {
          this.coopClients.clear();
          this.mirroredPlayers.clear();
          this.lastClientSnapshot = null;
          this.networkRole = 'SOLO';
          this.returnToTitleMenu();
          this.showStatusBanner(`DISCONNECTED: ${reason}`);
          this.pushHudSnapshot();
        }
      },
    });
    this.coopLobby = this.transport.getLobbyState();

    this.loadBestWave();
    this.loadEscapeRecord();
    this.initDustMotes();
    this.resetSimulationState();

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onMouseUpBound = this.handleMouseUp.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);
    this.onBlurBound = this.handleBlur.bind(this);
    this.onResizeBound = this.handleResize.bind(this);
    this.onVisibilityChangeBound = this.handleVisibilityChange.bind(this);
    this.onContextMenuBound = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    window.addEventListener('wheel', this.onWheelBound, { passive: true });
    window.addEventListener('blur', this.onBlurBound);
    window.addEventListener('resize', this.onResizeBound);
    document.addEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.canvas.addEventListener('contextmenu', this.onContextMenuBound);

    this.handleResize();
    this.audio.startMenuTheme();
    this.pushHudSnapshot();
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.transport.disconnect();
    this.audio.destroy();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    window.removeEventListener('wheel', this.onWheelBound);
    window.removeEventListener('blur', this.onBlurBound);
    window.removeEventListener('resize', this.onResizeBound);
    document.removeEventListener('visibilitychange', this.onVisibilityChangeBound);
    this.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
  }

  private loadBestWave(): void {
    try {
      const saved = localStorage.getItem(BEST_WAVE_STORAGE_KEY) ?? localStorage.getItem(LEGACY_BEST_WAVE_STORAGE_KEY);
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (!Number.isNaN(parsed) && parsed >= 1) this.bestWave = parsed;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveBestWave(w: number): void {
    if (w > this.bestWave) {
      this.bestWave = w;
      try {
        localStorage.setItem(BEST_WAVE_STORAGE_KEY, String(w));
      } catch {
        // ignore storage errors
      }
    }
  }

  private loadEscapeRecord(): void {
    try {
      const raw = localStorage.getItem(ESCAPE_RECORD_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        hasEscaped?: unknown;
        bestEscapeSec?: unknown;
      };
      if (parsed.hasEscaped === true) {
        this.hasEscaped = true;
      }
      if (typeof parsed.bestEscapeSec === 'number' && Number.isFinite(parsed.bestEscapeSec) && parsed.bestEscapeSec > 0) {
        this.bestEscapeSec = parsed.bestEscapeSec;
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveEscapeRecord(escapeTimeSec: number): void {
    this.hasEscaped = true;
    const validSec = Math.max(1, Math.round(escapeTimeSec));
    if (this.bestEscapeSec === null || validSec < this.bestEscapeSec) {
      this.bestEscapeSec = validSec;
    }
    try {
      localStorage.setItem(
        ESCAPE_RECORD_STORAGE_KEY,
        JSON.stringify({
          hasEscaped: this.hasEscaped,
          bestEscapeSec: this.bestEscapeSec,
        })
      );
    } catch {
      // ignore storage errors
    }
  }

  private initDustMotes(): void {
    this.dustMotes = [];
    for (let i = 0; i < 125; i++) {
      const isEmber = i % 3 !== 0; // 2/3 glowing TranZit lava embers, 1/3 floating ash
      this.dustMotes.push({
        x: Math.random() * MAP_WIDTH,
        y: Math.random() * MAP_HEIGHT,
        vx: (Math.random() - 0.35) * (isEmber ? 22 : 12),
        vy: isEmber ? -(10 + Math.random() * 24) : (Math.random() - 0.5) * 14,
        r: isEmber ? 1.1 + Math.random() * 1.9 : 1.0 + Math.random() * 1.5,
        a: isEmber ? 0.45 + Math.random() * 0.45 : 0.16 + Math.random() * 0.22,
        isEmber,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private addPoints(delta: number): void {
    this.points = Math.max(0, this.points + delta);
    if (delta > 0) this.totalPointsEarned += delta;
    this.scoreTicks.push({
      id: this.nextScoreTickId++,
      delta,
      life: 0.9,
    });
    if (this.scoreTicks.length > 6) {
      this.scoreTicks.shift();
    }
  }

  private resetSimulationState(): void {
    this.player.x = this.map.playerStart.x;
    this.player.y = this.map.playerStart.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.angle = -Math.PI / 2;
    this.player.hp = 100;
    this.player.maxHp = 100;
    this.player.hurtGrace = 0;
    this.player.timeSinceHurt = 10;
    this.player.flashlightFlicker = 1;
    this.player.muzzleKick = 0;

    this.points = 500;
    this.totalPointsEarned = 500;
    this.scoreTicks = [];
    this.wave = 1;
    this.waveState = 'ACTIVE';
    this.intermissionTimer = 0;
    this.roundAnimPhase = 'IDLE';
    this.roundAnimTimer = 0;
    this.kills = 0;
    this.gibs = 0;
    this.damageFlash = 0;
    this.hitstopTimer = 0;
    this.statusBanner = null;
    this.sectorBanner = null;
    this.lastSectorName = 'CENTRAL ROTUNDA';

    this.activeWeaponId = 'M1911';
    this.loadout = ['M1911'];
    this.weapons = createInitialWeaponsState();
    this.fireCooldown = 0;
    this.burstShotsFired = 0;
    this.triggerReleasedSinceShot = true;
    this.fireHeat = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.audio.stopElectricTrapAudio();

    for (const c of this.map.crates) {
      c.purchased = false;
      c.cooldown = 0;
    }

    this.barricadesState = createBarricadesState(1);
    this.powerUpsState = createPowerUpsState();
    this.perksState = createPerksState();
    this.packAPunchMachine = createPackAPunchMachine();
    this.papJinglePlayed = false;
    this.mysteryBoxState = createMysteryBoxState();
    if (this.hasBlastedSecretWalls) {
      this.map = createPrisonMap();
      this.hasBlastedSecretWalls = false;
    }
    this.mapProgression = createMapProgressionState();
    applyProgressionToGrid(this.map.grid, this.mapProgression);
    this.map.segments = rebuildOccluderSegments(this.map.grid);
    this.mapOpen = false;
    this.escapeQuest = createEscapeQuestState();
    this.runElapsedSec = 0;
    this.waveDirector = createWaveDirectorState();
    this.waveType = 'NORMAL';
    this.currentMaxAlive = 15;
    this.currentSpawnInterval = 1.25;
    this.staminaState = createStaminaState();
    this.isSprinting = false;
    this.grenadesState = createGrenadesState();
    this.knifeCooldown = 0;
    this.knifeSlashes = [];
    this.nukeFlashAlpha = 0;
    this.dogRoundFog = 0;
    this.lightningFlash = 0;
    this.nextLightningTimer = 4.0;
    this.electricTrapZapTimer = 0;
    this.hitmarker = null;
    this.damageIndicators = [];
    this.isDowned = false;
    this.reviveTimer = 0;
    this.downedSavedWeaponId = 'M1911';
    this.downedHadM1911 = true;
    this.downedSavedM1911 = null;
    this.beaconBuffer.length = 0;

    this.bossProjectiles = [];
    this.pendingWaveBosses = [];
    this.bossSpawnDelay = 0;

    this.explosiveBarrels = createExplosiveBarrels();
    this.napalmPools = [];
    this.monkeyBombs = [];
    this.tacticalPings = [];
    this.comicBursts = [];
    this.elementalArcs = [];
    this.shockwaveRings = [];
    this.brownoutState = createBrownoutState();
    this.monkeyBombsCount = 0;
    this.monkeyBombsUnlocked = false;
    this.ammoModCooldowns = {};
    this.reticleBloom = 0;
    this.sprintHoldSec = 0;
    this.wasSprintingLastFrame = false;
    this.phdDiveCooldown = 0;
    this.pendingClientPingCoords = null;
    this.critBurstCooldown = 0;
    this.multikillWindowTimer = 0;
    this.multikillCount = 0;
    this.audio.setBrownoutLoop(false);
    this.audio.stopAllMonkeyAudio();

    this.zombies = [];
    this.bullets = [];
    this.hitscanTracers = [];
    this.muzzleFlashes = [];
    this.transientLights = [];
    this.particles = [];
    this.casings = [];
    this.callouts = [];

    resetCameraShakeState(this.shakeState);

    this.gore.reset();
    this.camX = this.player.x - this.viewWidth / 2;
    this.camY = this.player.y - this.viewHeight / 2;
    this.lastShakeOutput = stepCameraShake(this.shakeState, this.camX, this.camY, 0);
    computeFlowField(this.map.grid, this.player.x, this.player.y, this.flowField);
  }

  private isCoOp(): boolean {
    return this.networkRole !== 'SOLO';
  }

  private emitCoOpAudio(cue: CoOpAudioCue, x?: number, y?: number, extra?: string): void {
    if (this.networkRole !== 'COOP_HOST') return;
    this.transport.broadcastEvent({
      type: 'FX_AUDIO',
      cue,
      x,
      y,
      extra,
    });
  }

  public getCoOpLobbyState(): CoOpLobbyState {
    return this.coopLobby;
  }

  public async hostCoOpRoom(name: string): Promise<string> {
    this.audio.unlock();
    return this.transport.hostRoom(name);
  }

  public async joinCoOpRoom(roomCode: string, name: string): Promise<void> {
    this.audio.unlock();
    return this.transport.joinRoom(roomCode, name);
  }

  public launchCoOpMatch(): void {
    if (this.coopLobby.role !== 'COOP_HOST') return;
    this.audio.unlock();
    this.transport.launchMatch();
  }

  public kickCoOpPlayer(peerId: string): void {
    this.transport.kickPlayer(peerId);
  }

  public leaveCoOpLobby(): void {
    this.transport.disconnect();
    this.networkRole = 'SOLO';
    this.coopClients.clear();
    this.mirroredPlayers.clear();
    this.lastClientSnapshot = null;
    this.coopLobby = this.transport.getLobbyState();
    this.callbacks.onLobbyUpdate?.(this.coopLobby);
  }

  public leaveCoOpMatch(): void {
    this.transport.disconnect();
    this.networkRole = 'SOLO';
    this.coopClients.clear();
    this.mirroredPlayers.clear();
    this.lastClientSnapshot = null;
    this.coopLobby = this.transport.getLobbyState();
    this.callbacks.onLobbyUpdate?.(this.coopLobby);
    this.returnToTitleMenu();
  }

  private startCoOpMatch(lobby: CoOpLobbyState): void {
    this.networkRole = lobby.role;
    this.coopLobby = lobby;
    this.audio.unlock();
    this.audio.stopMenuTheme(0.85);
    this.audio.stopActiveRoundAudio();
    this.audio.setPaused(false);
    this.resetSimulationState();

    this.hostDowns = 0;
    this.hostRevives = 0;
    this.hostBleedoutTimer = 45;
    this.hostReviveProgress = 0;
    this.hostIsSpectating = false;
    this.hostSpectateSlot = 0;
    this.coopClients.clear();
    this.mirroredPlayers.clear();
    this.lastClientSnapshot = null;
    this.clientSyncedOpenedDoors.clear();
    this.clientSyncedSecretWalls.clear();
    this.clientSyncedVaultOpened = false;
    this.clientLocalSlot = lobby.localSlot;
    this.clientSpectateSlot = 0;

    if (lobby.role === 'COOP_HOST') {
      for (const lp of lobby.players) {
        if (lp.isHost || lp.peerId === lobby.localPeerId) continue;
        this.coopClients.set(
          lp.peerId,
          createFreshClientActor(
            lp.peerId,
            lp.slot,
            lp.name,
            lp.color,
            this.map.playerStart.x,
            this.map.playerStart.y
          )
        );
      }
      this.phase = 'PLAYING';
      this.audio.startGameAmbience();
      this.beginWave(1);
      this.netSnapshotTimer = 0;
      this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
    } else {
      this.phase = 'PLAYING';
      this.audio.startGameAmbience();
      const myLobbyPlayer = lobby.players.find((p) => p.slot === lobby.localSlot);
      if (myLobbyPlayer) {
        const offsetAngle = (myLobbyPlayer.slot * Math.PI) / 2;
        const dist = myLobbyPlayer.slot === 0 ? 0 : 34;
        this.player.x = this.map.playerStart.x + Math.cos(offsetAngle) * dist;
        this.player.y = this.map.playerStart.y + Math.sin(offsetAngle) * dist;
        this.camX = this.player.x - this.viewWidth / 2;
        this.camY = this.player.y - this.viewHeight / 2;
      }
      this.showStatusBanner('CONNECTED TO CO-OP HOST — STAND BY!');
    }
    this.pushHudSnapshot();
  }

  public startNewGame(): void {
    if (this.networkRole === 'COOP_HOST') {
      const clientsBefore = Array.from(this.coopClients.values());
      this.audio.unlock();
      this.audio.stopMenuTheme(0.85);
      this.audio.stopActiveRoundAudio();
      this.audio.setPaused(false);
      this.resetSimulationState();
      this.hostDowns = 0;
      this.hostRevives = 0;
      this.hostBleedoutTimer = 45;
      this.hostReviveProgress = 0;
      this.hostIsSpectating = false;
      this.hostSpectateSlot = 0;
      this.coopClients.clear();
      for (const prev of clientsBefore) {
        this.coopClients.set(
          prev.peerId,
          createFreshClientActor(
            prev.peerId,
            prev.slot,
            prev.name,
            prev.color,
            this.map.playerStart.x,
            this.map.playerStart.y
          )
        );
      }
      this.phase = 'PLAYING';
      this.audio.startGameAmbience();
      this.beginWave(1);
      this.transport.broadcastEvent({ type: 'MATCH_START' });
      this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
      this.pushHudSnapshot();
      return;
    }

    this.networkRole = 'SOLO';
    this.coopClients.clear();
    this.mirroredPlayers.clear();
    this.lastClientSnapshot = null;
    this.audio.unlock();
    this.audio.stopMenuTheme(0.85);
    this.audio.stopActiveRoundAudio();
    this.audio.setPaused(false);
    this.resetSimulationState();
    this.phase = 'PLAYING';
    this.audio.startGameAmbience();
    this.beginWave(1);
    this.pushHudSnapshot();
  }

  public resumeGame(): void {
    if (this.phase === 'PAUSED') {
      this.audio.unlock();
      if (!this.isCoOp()) {
        this.audio.setPaused(false);
      }
      this.phase = 'PLAYING';
      clearControlsBuffer(this.controls);
      this.pushHudSnapshot();
    }
  }

  public pauseGame(): void {
    if (this.phase === 'PLAYING') {
      this.mapOpen = false;
      this.phase = 'PAUSED';
      if (!this.isCoOp()) {
        this.audio.setPaused(true);
      }
      clearControlsBuffer(this.controls);
      this.pushHudSnapshot();
    }
  }

  public togglePause(): void {
    if (this.phase === 'PLAYING') this.pauseGame();
    else if (this.phase === 'PAUSED') this.resumeGame();
  }

  public toggleMap(): void {
    if (this.phase !== 'PLAYING') return;
    this.mapOpen = !this.mapOpen;
    clearControlsBuffer(this.controls);
    if (!this.isCoOp()) {
      this.audio.setPaused(this.mapOpen);
    }
    this.audio.playUiClick();
    this.pushHudSnapshot();
  }

  public closeMap(): void {
    if (!this.mapOpen) return;
    this.mapOpen = false;
    clearControlsBuffer(this.controls);
    if (this.phase === 'PLAYING' && !this.isCoOp()) {
      this.audio.setPaused(false);
    }
    this.audio.playUiClick();
    this.pushHudSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.pushHudSnapshot();
  }

  public setAudioMixer(partial: Partial<AudioMixerSettings>): void {
    this.audio.unlock();
    this.audio.setMixerSettings(partial);
    this.pushHudSnapshot();
  }

  public resetAudioMixer(): void {
    this.audio.unlock();
    this.audio.resetMixerSettings();
    this.pushHudSnapshot();
  }

  public returnToTitleMenu(): void {
    if (this.isCoOp()) {
      this.transport.disconnect();
      this.networkRole = 'SOLO';
      this.coopClients.clear();
      this.mirroredPlayers.clear();
      this.lastClientSnapshot = null;
      this.coopLobby = this.transport.getLobbyState();
      this.callbacks.onLobbyUpdate?.(this.coopLobby);
    }
    this.audio.stopActiveRoundAudio();
    this.audio.stopElectricTrapAudio();
    this.audio.setBrownoutLoop(false);
    this.audio.stopAllMonkeyAudio();
    this.audio.setPaused(false);
    this.resetSimulationState();
    this.phase = 'TITLE_MENU';
    clearControlsBuffer(this.controls);
    this.audio.startMenuTheme();
    this.pushHudSnapshot();
  }

  public getComicBurstMode(): ComicBurstMode {
    return this.comicBurstMode;
  }

  public setComicBurstMode(mode: ComicBurstMode): void {
    this.comicBurstMode = mode;
    try {
      window.localStorage.setItem(COMIC_BURST_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
    this.pushHudSnapshot();
  }

  private loadComicBurstMode(): ComicBurstMode {
    try {
      const raw = window.localStorage.getItem(COMIC_BURST_MODE_STORAGE_KEY);
      if (raw === 'FULL' || raw === 'PEAK' || raw === 'OFF') return raw;
    } catch {
      // ignore
    }
    return 'FULL';
  }

  public playUiHover(): void {
    this.audio.playUiHover();
  }

  public playUiClick(): void {
    this.audio.unlock();
    this.audio.playUiClick();
  }

  private triggerEscapeVictory(): void {
    if (this.phase === 'VICTORY') return;
    this.mapOpen = false;
    this.escapeQuest.escapeTimeSec = this.runElapsedSec;
    this.saveEscapeRecord(this.runElapsedSec);
    this.saveBestWave(this.wave);
    this.phase = 'VICTORY';
    this.audio.stopElectricTrapAudio();
    this.audio.setBrownoutLoop(false);
    this.audio.stopAllMonkeyAudio();
    clearControlsBuffer(this.controls);
    this.audio.playVictoryFanfare();
    this.emitCoOpAudio('VICTORY');
    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
    }
    this.pushHudSnapshot();
  }

  public continueEndlessAfterEscape(): void {
    if (this.phase !== 'VICTORY') return;
    if (this.networkRole === 'COOP_CLIENT') return;

    const allPerks: PerkId[] = [
      'QUICK_REVIVE',
      'JUGGERNOG',
      'SPEED_COLA',
      'DOUBLE_TAP',
      'STAMIN_UP',
      'ELECTRIC_CHERRY',
      'PHD_FLOPPER',
    ];
    this.perksState.maxSlots = ABSOLUTE_MAX_PERK_SLOTS;
    for (let i = 0; i < allPerks.length; i++) {
      const pid = allPerks[i];
      if (!this.perksState.owned.includes(pid)) {
        this.perksState.owned.push(pid);
      }
    }
    for (let i = 0; i < this.perksState.machines.length; i++) {
      this.perksState.machines[i].lockedByBossId = null;
    }
    for (let i = 0; i < this.mysteryBoxState.spots.length; i++) {
      this.mysteryBoxState.spots[i].lockedByBossId = null;
    }
    this.packAPunchMachine.lockedByBossId = null;

    const mods = computePerkModifiers(this.perksState.owned);
    this.player.maxHp = mods.maxHp;
    this.player.hp = mods.maxHp;

    for (let i = 0; i < this.loadout.length; i++) {
      const wId = this.loadout[i];
      const wState = this.weapons[wId];
      const spec = getEffectiveWeaponSpec(wId, wState.packAPunched);
      wState.ammoInMag = spec.magSize;
      wState.ammoReserve = spec.maxReserve;
    }
    this.grenadesState.count = MAX_GRENADES;
    if (this.monkeyBombsUnlocked) {
      this.monkeyBombsCount = MAX_MONKEY_BOMBS;
    }
    this.reloading = false;
    this.reloadTimer = 0;

    this.addPoints(5000);
    for (const actor of this.coopClients.values()) {
      actor.maxPerkSlots = ABSOLUTE_MAX_PERK_SLOTS;
      actor.perks = [...allPerks];
      actor.maxHp = mods.maxHp;
      actor.hp = mods.maxHp;
      actor.isDowned = false;
      actor.isSpectating = false;
      if (actor.monkeyBombsUnlocked) {
        actor.monkeyBombs = MAX_MONKEY_BOMBS;
      }
      for (const wId of actor.loadout) {
        const w = actor.weapons[wId];
        const sp = getEffectiveWeaponSpec(wId, w.packAPunched);
        w.ammoInMag = sp.magSize;
        w.ammoReserve = sp.maxReserve;
      }
      actor.grenadesState.count = MAX_GRENADES;
      actor.points += 5000;
      actor.totalPointsEarned += 5000;
    }
    this.escapeQuest.endlessRewardActive = true;
    this.escapeQuest.stage = 'ESCAPED';

    this.phase = 'PLAYING';
    this.audio.unlock();
    this.audio.stopActiveRoundAudio();
    this.audio.startGameAmbience();
    this.audio.setPaused(false);
    clearControlsBuffer(this.controls);
    this.audio.playPerkJingle('JUGGERNOG');
    this.showStatusBanner('LOCKDOWN BROKEN · ALL 7 PERKS + MAX AMMO + 5,000 PTS GRANTED!');
    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
    }
    this.pushHudSnapshot();
  }

  public selectWeapon(id: WeaponId): void {
    if (this.phase !== 'PLAYING' || this.isDowned) return;
    if (!this.loadout.includes(id) || !this.weapons[id].unlocked || this.activeWeaponId === id) {
      return;
    }
    this.activeWeaponId = id;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0.14;
    this.burstShotsFired = 0;
    this.audio.playReloadStart(id);
    this.pushHudSnapshot();
  }

  private selectLoadoutSlot(slotIndex: number): void {
    if (this.isDowned || slotIndex < 0 || slotIndex >= this.loadout.length) return;
    this.selectWeapon(this.loadout[slotIndex]);
  }

  private getStandingTargets(): Array<{
    peerId: string;
    slot: number;
    name: string;
    x: number;
    y: number;
    radius: number;
    isHost: boolean;
  }> {
    const list: Array<{
      peerId: string;
      slot: number;
      name: string;
      x: number;
      y: number;
      radius: number;
      isHost: boolean;
    }> = [];
    if (!this.isDowned && !this.hostIsSpectating) {
      const hostLobby = this.coopLobby.players.find((p) => p.slot === 0);
      list.push({
        peerId: this.coopLobby.localPeerId || 'HOST',
        slot: 0,
        name: hostLobby?.name ?? 'PLAYER 1',
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius,
        isHost: true,
      });
    }
    if (this.networkRole === 'COOP_HOST') {
      for (const actor of this.coopClients.values()) {
        if (!actor.isDowned && !actor.isSpectating) {
          list.push({
            peerId: actor.peerId,
            slot: actor.slot,
            name: actor.name,
            x: actor.x,
            y: actor.y,
            radius: actor.radius,
            isHost: false,
          });
        }
      }
    }
    return list;
  }

  private getNearestStandingTarget(x: number, y: number): {
    peerId: string;
    slot: number;
    name: string;
    x: number;
    y: number;
    radius: number;
    isHost: boolean;
    dist: number;
  } {
    const targets = this.getStandingTargets();
    if (targets.length === 0) {
      return {
        peerId: 'HOST',
        slot: 0,
        name: 'PLAYER 1',
        x: this.player.x,
        y: this.player.y,
        radius: this.player.radius,
        isHost: true,
        dist: Math.hypot(this.player.x - x, this.player.y - y),
      };
    }
    let best = targets[0];
    let bestDist = Math.hypot(best.x - x, best.y - y);
    for (let i = 1; i < targets.length; i++) {
      const t = targets[i];
      const d = Math.hypot(t.x - x, t.y - y);
      if (d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    return { ...best, dist: bestDist };
  }

  private isLocalClientSpectating(): boolean {
    if (this.networkRole !== 'COOP_CLIENT' || !this.lastClientSnapshot) return false;
    const localP = this.lastClientSnapshot.players.find((p) => p.slot === this.clientLocalSlot);
    return Boolean(localP?.isSpectating);
  }

  private getSpectatingTargetPlayer(): CoOpSerializedPlayer | null {
    if (this.networkRole === 'COOP_CLIENT' && this.lastClientSnapshot) {
      const living = this.lastClientSnapshot.players.filter(
        (p) => !p.isSpectating && !p.isDowned && p.hp > 0
      );
      if (living.length === 0) return null;
      return living.find((p) => p.slot === this.clientSpectateSlot) ?? living[0];
    }
    return null;
  }

  public cycleSpectateTarget(): void {
    if (this.networkRole === 'COOP_HOST' && this.hostIsSpectating) {
      const livingSlots = Array.from(this.coopClients.values())
        .filter((a) => !a.isSpectating && !a.isDowned)
        .map((a) => a.slot)
        .sort((a, b) => a - b);
      if (livingSlots.length === 0) return;
      const idx = livingSlots.indexOf(this.hostSpectateSlot);
      this.hostSpectateSlot = livingSlots[(idx + 1) % livingSlots.length];
      this.pushHudSnapshot();
    } else if (this.networkRole === 'COOP_CLIENT' && this.lastClientSnapshot) {
      const livingSlots = this.lastClientSnapshot.players
        .filter((p) => !p.isSpectating && !p.isDowned && p.slot !== this.clientLocalSlot)
        .map((p) => p.slot)
        .sort((a, b) => a - b);
      if (livingSlots.length === 0) return;
      const idx = livingSlots.indexOf(this.clientSpectateSlot);
      this.clientSpectateSlot = livingSlots[(idx + 1) % livingSlots.length];
      this.pushHudSnapshot();
    }
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    this.saveBestWave(waveNum);
    resetBarricadesForNewWave(this.barricadesState, waveNum);
    resetPowerUpsForNewWave(this.powerUpsState);
    restockGrenadesForNewWave(this.grenadesState);
    resetExplosiveBarrelsForWave(this.explosiveBarrels);

    if (this.networkRole === 'COOP_HOST') {
      if (this.hostIsSpectating) {
        this.hostIsSpectating = false;
        this.isDowned = false;
        this.player.x = this.map.playerStart.x;
        this.player.y = this.map.playerStart.y;
        this.player.maxHp = 100;
        this.player.hp = 100;
        this.player.hurtGrace = 2.0;
        this.points = Math.max(this.points, 500);
        this.loadout = ['M1911'];
        this.weapons = createInitialWeaponsState();
        this.activeWeaponId = 'M1911';
        this.perksState.owned = [];
      }
      for (const actor of this.coopClients.values()) {
        actor.grenadesState.count = MAX_GRENADES;
        if (actor.isSpectating) {
          const offA = (actor.slot * Math.PI) / 2;
          actor.isSpectating = false;
          actor.isDowned = false;
          actor.x = this.map.playerStart.x + Math.cos(offA) * 34;
          actor.y = this.map.playerStart.y + Math.sin(offA) * 34;
          actor.maxHp = 100;
          actor.hp = 100;
          actor.hurtGrace = 2.0;
          actor.points = Math.max(actor.points, 500);
          actor.loadout = ['M1911'];
          actor.weapons = createInitialWeaponsState();
          actor.activeWeaponId = 'M1911';
          actor.perks = [];
          actor.reloading = false;
          actor.reloadTimer = 0;
        }
      }
    }

    const playerCount = this.networkRole === 'COOP_HOST' ? 1 + this.coopClients.size : 1;
    const cfg = configureWave(this.waveDirector, waveNum, playerCount);
    this.waveType = cfg.waveType;
    this.waveState = 'ACTIVE';
    this.waveToSpawn = cfg.totalToSpawn;
    this.currentMaxAlive = cfg.maxAlive;
    this.currentSpawnInterval = cfg.baseSpawnInterval;
    // Delay first spawns ~2.25s so enemies emerge right as the round-start slam hits
    this.spawnTimer = 2.25;

    const roundStartDur = this.audio.getRoundStartDuration();
    this.roundAnimPhase = 'STARTING';
    this.roundAnimDuration = roundStartDur;
    this.roundAnimTimer = roundStartDur;

    this.pendingWaveBosses = getBossSpawnsForWave(waveNum, cfg.waveType);
    this.bossSpawnDelay = this.pendingWaveBosses.length > 0 ? 4.2 : 0;

    const brownoutEv = maybeScheduleWaveBrownout(
      this.brownoutState,
      waveNum,
      this.mapProgression.powerOn,
      cfg.waveType === 'DOG_ROUND'
    );
    if (brownoutEv === 'WARNING') {
      this.audio.playBrownoutWarning();
      this.emitCoOpAudio('BROWNOUT_WARN');
      this.showStatusBanner('WARNING · GENERATOR OVERLOAD IMMINENT!');
    }

    if (cfg.waveType === 'DOG_ROUND') {
      this.nextLightningTimer = 2.0;
      this.audio.playDogRoundStart();
      this.emitCoOpAudio('DOG_START');
      this.showStatusBanner('HELLHOUNDS · FETCH ME THEIR SOULS!');
    } else {
      this.audio.playRoundStart();
      this.emitCoOpAudio('ROUND_START');
    }
  }

  private isMobilePerfActive(): boolean {
    if (this.performanceMode === 'MOBILE_PERF') return true;
    if (this.performanceMode === 'HIGH') return false;
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches &&
      Math.min(window.innerWidth, window.innerHeight) <= 560
    );
  }

  public setPerformanceMode(mode: PerformanceMode): void {
    this.performanceMode = mode;
    this.handleResize();
  }

  public unlockAudioFromGesture(): void {
    this.audio.unlock();
    if (this.phase === 'TITLE_MENU') {
      this.audio.startMenuTheme();
    }
  }

  public setVirtualMove(x: number, y: number, sprinting: boolean): void {
    setControlsVirtualMove(this.controls, x, y, sprinting);
  }

  public setVirtualAim(x: number, y: number, autoFire: boolean): void {
    setControlsVirtualAim(this.controls, x, y, autoFire);
    if (!autoFire) {
      this.triggerReleasedSinceShot = true;
      this.burstShotsFired = 0;
    }
  }

  public releaseVirtualAim(): void {
    releaseControlsVirtualAim(this.controls);
    this.triggerReleasedSinceShot = true;
    this.burstShotsFired = 0;
  }

  public setVirtualInteractHeld(held: boolean): void {
    if (held) {
      this.audio.unlock();
    }
    setControlsVirtualInteractHeld(this.controls, held, this.phase);
    this.dispatchControlActions();
  }

  public setVirtualGrenadeHeld(held: boolean): void {
    if (held) {
      this.audio.unlock();
    }
    setControlsVirtualGrenadeHeld(this.controls, held, this.phase);
    this.dispatchControlActions();
  }

  public triggerVirtualAction(action: ControlAction): void {
    this.audio.unlock();
    triggerControlsVirtualAction(this.controls, action, this.phase);
    this.dispatchControlActions();
  }

  private handleResize(): void {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.viewWidth = Math.max(320, w);
    this.viewHeight = Math.max(240, h);
    const mobilePerf = this.isMobilePerfActive();
    const maxDpr = mobilePerf ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.canvas.style.width = `${this.viewWidth}px`;
    this.canvas.style.height = `${this.viewHeight}px`;
    this.lighting.setQualityScale(mobilePerf ? 0.45 : 0.65, mobilePerf ? 0.6 : 1.0);
    this.lighting.resize(this.viewWidth, this.viewHeight);
  }

  private handleBlur(): void {
    clearControlsBuffer(this.controls);
  }

  private handleVisibilityChange(): void {
    if (document.hidden) {
      clearControlsBuffer(this.controls);
      if (this.phase === 'PLAYING' && this.networkRole === 'SOLO') {
        this.togglePause();
      }
    }
  }

  private cycleWeapon(dir: 1 | -1): void {
    if (this.phase !== 'PLAYING' || this.isDowned) return;
    const unlocked = this.loadout.filter((id) => this.weapons[id].unlocked);
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(this.activeWeaponId);
    const next = unlocked[(idx + dir + unlocked.length) % unlocked.length];
    this.selectWeapon(next);
  }

  private dispatchControlActions(): void {
    const actions: ControlAction[] = drainControlActions(this.controls);
    if (this.networkRole === 'COOP_CLIENT') {
      const sample = sampleControlInput(this.controls);
      for (let i = 0; i < actions.length; i++) {
        const act = actions[i];
        if (act === 'MUTE') {
          this.toggleMute();
        } else if (act === 'PAUSE') {
          if (this.mapOpen) this.closeMap();
          else this.togglePause();
        } else if (act === 'TOGGLE_MAP') {
          this.toggleMap();
        } else {
          if (act === 'PING') {
            const worldX =
              sample.aimOverrideAngle !== null
                ? this.player.x + Math.cos(this.player.angle) * 180
                : this.camX + sample.mouseScreenX;
            const worldY =
              sample.aimOverrideAngle !== null
                ? this.player.y + Math.sin(this.player.angle) * 180
                : this.camY + sample.mouseScreenY;
            this.pendingClientPingCoords = { x: worldX, y: worldY };
          }
          this.clientOutgoingActions.push(act);
        }
      }
      return;
    }

    for (let i = 0; i < actions.length; i++) {
      switch (actions[i]) {
        case 'MUTE':
          this.toggleMute();
          break;
        case 'PAUSE':
          if (this.mapOpen) this.closeMap();
          else this.togglePause();
          break;
        case 'TOGGLE_MAP':
          this.toggleMap();
          break;
        case 'RELOAD':
          if (!this.hostIsSpectating) this.tryStartReload();
          break;
        case 'INTERACT':
          if (!this.hostIsSpectating) this.tryInteractNearest();
          break;
        case 'KNIFE':
          if (!this.hostIsSpectating) this.tryKnifeMelee();
          break;
        case 'MONKEY_THROW':
          if (!this.isDowned && !this.hostIsSpectating) {
            this.tryThrowMonkeyBomb();
          }
          break;
        case 'PING': {
          const sample = sampleControlInput(this.controls);
          const worldX =
            sample.aimOverrideAngle !== null
              ? this.player.x + Math.cos(this.player.angle) * 180
              : this.camX + sample.mouseScreenX;
          const worldY =
            sample.aimOverrideAngle !== null
              ? this.player.y + Math.sin(this.player.angle) * 180
              : this.camY + sample.mouseScreenY;
          const hostLobby = this.coopLobby.players.find((p) => p.slot === 0);
          this.triggerTacticalPing(
            'HOST',
            hostLobby?.name ?? 'PLAYER 1',
            COOP_SLOT_COLORS[0],
            worldX,
            worldY
          );
          break;
        }
        case 'GRENADE_THROW':
          if (!this.isDowned && !this.hostIsSpectating) {
            const threw = throwCookedGrenade(
              this.grenadesState,
              this.player.x + Math.cos(this.player.angle) * 16,
              this.player.y + Math.sin(this.player.angle) * 16,
              this.player.angle
            );
            if (threw) {
              this.audio.playGrenadePin();
              this.pushHudSnapshot();
            }
          }
          break;
        case 'WEAPON_1':
          this.selectLoadoutSlot(0);
          break;
        case 'WEAPON_2':
          this.selectLoadoutSlot(1);
          break;
        case 'WEAPON_3':
          this.selectLoadoutSlot(2);
          break;
        case 'WEAPON_NEXT':
          this.cycleWeapon(1);
          break;
        case 'WEAPON_PREV':
          this.cycleWeapon(-1);
          break;
      }
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    const code = e.code;

    if (this.phase === 'TITLE_MENU') {
      if (this.coopLobby.status !== 'IDLE') {
        return;
      }
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
      } else if (code === 'KeyM') {
        this.toggleMute();
      } else {
        this.audio.startMenuTheme();
      }
      return;
    }

    if (code === 'Escape' || code === 'Tab') {
      e.preventDefault();
    }

    if (this.phase === 'PLAYING' && code === 'Tab') {
      if (!e.repeat) {
        this.toggleMap();
      }
      return;
    }

    if (this.phase === 'PLAYING' && this.mapOpen) {
      if (code === 'Escape' && !e.repeat) {
        this.closeMap();
      } else if (code === 'KeyM' && !e.repeat) {
        this.toggleMute();
      }
      return;
    }

    handleKeyDownCode(this.controls, code, this.phase);
    this.dispatchControlActions();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    handleKeyUpCode(this.controls, e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    this.lastMouseMoveWasMouse = true;
    const rect = this.canvas.getBoundingClientRect();
    handleMousePosition(this.controls, e.clientX - rect.left, e.clientY - rect.top);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase === 'TITLE_MENU') {
      // Unlock browser autoplay for the Main Menu Theme on first click
      this.audio.startMenuTheme();
      return;
    }
    if (this.phase !== 'PLAYING' || this.mapOpen) return;
    this.audio.unlock();
    if (e.button === 0) {
      if (
        (this.networkRole === 'COOP_HOST' && this.hostIsSpectating) ||
        (this.networkRole === 'COOP_CLIENT' && this.isLocalClientSpectating())
      ) {
        this.cycleSpectateTarget();
        return;
      }
      handleMouseButton(this.controls, e.button, true, this.phase);
      this.burstShotsFired = 0;
    } else if (e.button === 1) {
      e.preventDefault();
      handleMouseButton(this.controls, e.button, true, this.phase);
      this.dispatchControlActions();
    } else if (e.button === 2) {
      e.preventDefault();
      handleMouseButton(this.controls, e.button, true, this.phase);
      if (this.networkRole !== 'COOP_CLIENT') {
        this.dispatchControlActions();
      }
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button !== 0) return;
    handleMouseButton(this.controls, e.button, false, this.phase);
    this.triggerReleasedSinceShot = true;
    this.burstShotsFired = 0;
  }

  private handleWheel(e: WheelEvent): void {
    if (this.mapOpen) return;
    handleWheelDelta(this.controls, e.deltaY, this.phase);
    this.dispatchControlActions();
  }

  private tryStartReload(): void {
    if (this.reloading) return;
    const wState = this.weapons[this.activeWeaponId];
    const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
    if (wState.ammoInMag >= spec.magSize || wState.ammoReserve <= 0) return;

    const perkMods = computePerkModifiers(this.perksState.owned);
    const reloadDur = spec.reloadTime * perkMods.reloadTimeMult;
    const emptyRatio = Math.max(0.35, Math.min(1, 1 - wState.ammoInMag / Math.max(1, spec.magSize)));
    this.reloading = true;
    this.reloadDuration = reloadDur;
    this.reloadTimer = reloadDur;
    this.audio.playReloadStart(this.activeWeaponId);
    // Subtle reload mechanical tug on HUD
    addReloadHudJolt(this.shakeState, 'START');

    if (perkMods.hasElectricCherry && !this.isDowned) {
      this.triggerElectricCherryBurst(this.player.x, this.player.y, emptyRatio, 'HOST');
    }
    this.pushHudSnapshot();
  }

  private finishReload(): void {
    const wState = this.weapons[this.activeWeaponId];
    const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
    const needed = spec.magSize - wState.ammoInMag;
    const taken = Math.min(needed, wState.ammoReserve);
    wState.ammoInMag += taken;
    wState.ammoReserve -= taken;
    this.reloading = false;
    this.reloadTimer = 0;
    this.audio.playReloadComplete(this.activeWeaponId);
    // Crisp bolt-rack clack jolt on HUD
    addReloadHudJolt(this.shakeState, 'COMPLETE');
    this.pushHudSnapshot();
  }

  private getNearestCrate(): CrateEntity | null {
    return this.getNearestCrateAt(this.player.x, this.player.y);
  }

  private getNearestCrateAt(x: number, y: number): CrateEntity | null {
    let best: CrateEntity | null = null;
    let bestDistSq = 98 * 98;
    for (const c of this.map.crates) {
      const dx = c.x - x;
      const dy = c.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = c;
      }
    }
    return best;
  }

  private getCratePrompt(crate: CrateEntity | null): NearbyCratePrompt | null {
    if (!crate) return null;
    if (crate.weaponId) {
      const wState = this.weapons[crate.weaponId];
      const spec = getEffectiveWeaponSpec(crate.weaponId, wState.packAPunched);
      if (wState.unlocked) {
        const refillCost = crate.weaponId === 'RAY_GUN' ? 750 : 500;
        return {
          id: crate.id,
          label: crate.label,
          actionText: `Refill ${spec.name} Ammo`,
          cost: refillCost,
          canAfford: this.points >= refillCost,
          accentColor: crate.accentColor,
          keyHint: 'F / E',
          kind: 'CRATE',
        };
      }
      return {
        id: crate.id,
        label: crate.label,
        actionText: `Unlock ${spec.name}`,
        cost: crate.cost,
        canAfford: this.points >= crate.cost,
        accentColor: crate.accentColor,
        keyHint: 'F / E',
        kind: 'CRATE',
      };
    }

    if (crate.kind === 'AMMO_SUPPLY') {
      const wState = this.weapons[this.activeWeaponId];
      const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
      return {
        id: crate.id,
        label: crate.label,
        actionText: `Refill ${spec.name}`,
        cost: crate.cost,
        canAfford: this.points >= crate.cost,
        accentColor: crate.accentColor,
        keyHint: 'F / E',
        kind: 'CRATE',
      };
    }

    return {
      id: crate.id,
      label: crate.label,
      actionText: this.player.hp >= this.player.maxHp ? 'Health Full' : 'Restore Full Health',
      cost: crate.cost,
      canAfford: this.points >= crate.cost && this.player.hp < this.player.maxHp,
      accentColor: crate.accentColor,
      keyHint: 'F / E',
      kind: 'CRATE',
    };
  }

  private getNearestDownedTeammateFor(
    x: number,
    y: number,
    excludePeerId: string
  ): { isHost: boolean; peerId: string; name: string; reviveProgress: number } | null {
    if (this.networkRole !== 'COOP_HOST') return null;
    let best: { isHost: boolean; peerId: string; name: string; reviveProgress: number; dist: number } | null = null;
    if (excludePeerId !== 'HOST' && this.isDowned && !this.hostIsSpectating) {
      const d = Math.hypot(this.player.x - x, this.player.y - y);
      if (d <= 78) {
        const hostName = this.coopLobby.players.find((p) => p.slot === 0)?.name ?? 'PLAYER 1';
        best = {
          isHost: true,
          peerId: 'HOST',
          name: hostName,
          reviveProgress: this.hostReviveProgress,
          dist: d,
        };
      }
    }
    for (const actor of this.coopClients.values()) {
      if (actor.peerId === excludePeerId || !actor.isDowned || actor.isSpectating) continue;
      const d = Math.hypot(actor.x - x, actor.y - y);
      if (d <= 78 && (!best || d < best.dist)) {
        best = {
          isHost: false,
          peerId: actor.peerId,
          name: actor.name,
          reviveProgress: actor.reviveProgress,
          dist: d,
        };
      }
    }
    return best;
  }

  private getActiveInteractionPrompt(): NearbyCratePrompt | null {
    if ((this.phase !== 'PLAYING' && !(this.isCoOp() && this.phase === 'PAUSED')) || this.isDowned || this.hostIsSpectating) {
      return null;
    }

    const downedTeammate = this.getNearestDownedTeammateFor(this.player.x, this.player.y, 'HOST');
    if (downedTeammate) {
      return {
        id: `REVIVE_${downedTeammate.peerId}`,
        label: `TEAMMATE DOWN · ${downedTeammate.name}`,
        actionText: `HOLD [F] TO REVIVE ${downedTeammate.name}`,
        cost: 0,
        canAfford: true,
        accentColor: '#ef4444',
        keyHint: 'HOLD F / E',
        kind: 'REVIVE',
        progress: downedTeammate.reviveProgress,
      };
    }

    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);

    if (isNearMasterKeyDrop(this.escapeQuest, this.player.x, this.player.y)) {
      const keyPrompt = getMasterKeyPrompt(this.escapeQuest);
      if (keyPrompt) return keyPrompt;
    }

    if (isNearPackAPunch(this.packAPunchMachine, this.player.x, this.player.y)) {
      return getPackAPunchPrompt(
        this.packAPunchMachine,
        this.weapons[this.activeWeaponId],
        this.points,
        powerOn
      );
    }

    if (isNearPowerSwitch(this.mapProgression, this.player.x, this.player.y)) {
      const swPrompt = getPowerSwitchPrompt(this.mapProgression);
      if (swPrompt) return swPrompt;
    }

    const fuse = getNearestFuse(this.mapProgression, this.player.x, this.player.y);
    if (fuse) {
      return getFusePrompt(fuse);
    }

    const stash = getNearestSecretStash(this.mapProgression, this.player.x, this.player.y);
    if (stash) {
      return getSecretStashPrompt(stash);
    }

    if (isNearOverrideConsole(this.escapeQuest, this.player.x, this.player.y)) {
      const overridePrompt = getOverrideConsolePrompt(this.escapeQuest);
      if (overridePrompt) return overridePrompt;
    }

    const relay = getNearestInteractableRelay(this.escapeQuest, this.player.x, this.player.y);
    if (relay) {
      const relayPrompt = getSignalRelayPrompt(this.escapeQuest, relay);
      if (relayPrompt) return relayPrompt;
    }

    if (isNearExtractionBeacon(this.escapeQuest, this.player.x, this.player.y)) {
      const extractPrompt = getExtractionBeaconPrompt(this.escapeQuest);
      if (extractPrompt) return extractPrompt;
    }

    const box = getNearestMysteryBox(
      this.mysteryBoxState,
      this.player.x,
      this.player.y,
      fireSale
    );
    if (box) {
      const boxPrompt = getMysteryBoxPrompt(box, this.points, fireSale);
      if (boxPrompt) return boxPrompt;
    }

    const perk = getNearestPerkMachine(this.perksState, this.player.x, this.player.y);
    if (perk) {
      return getPerkPrompt(this.perksState, perk, this.points, powerOn);
    }

    const trapSwitch = getNearestElectricTrapSwitch(
      this.mapProgression,
      this.player.x,
      this.player.y
    );
    if (trapSwitch) {
      return getElectricTrapPrompt(trapSwitch, this.points, powerOn);
    }

    if (isNearLockedVaultDoor(this.mapProgression, this.player.x, this.player.y)) {
      const vaultPrompt = getVaultDoorPrompt(this.mapProgression);
      if (vaultPrompt) return vaultPrompt;
    }

    const door = getNearestClosedDoor(this.mapProgression, this.player.x, this.player.y);
    if (door) {
      return getDoorPrompt(door, this.points);
    }

    const crate = this.getNearestCrate();
    if (crate) {
      return this.getCratePrompt(crate);
    }

    const barricade = getNearestBarricade(this.barricadesState, this.player.x, this.player.y);
    const remainingRepairPts = Math.max(
      0,
      this.barricadesState.repairCapThisWave - this.barricadesState.repairPointsThisWave
    );
    return getBarricadePrompt(barricade, remainingRepairPts);
  }

  private giveWeaponToLoadout(weaponId: WeaponId): void {
    const existing = this.weapons[weaponId];
    const spec = getEffectiveWeaponSpec(weaponId, existing.packAPunched);
    if (this.loadout.includes(weaponId)) {
      existing.unlocked = true;
      existing.ammoInMag = spec.magSize;
      existing.ammoReserve = spec.maxReserve;
      this.activeWeaponId = weaponId;
      this.reloading = false;
      this.reloadTimer = 0;
      return;
    }

    if (this.loadout.length < 2) {
      this.loadout.push(weaponId);
    } else {
      const replaceId =
        this.packAPunchMachine.weaponId === this.activeWeaponId &&
        this.loadout.length > 1
          ? this.loadout.find((id) => id !== this.activeWeaponId) ?? this.activeWeaponId
          : this.activeWeaponId;
      const replaceIdx = this.loadout.indexOf(replaceId);
      const oldState = this.weapons[replaceId];
      oldState.unlocked = false;
      oldState.packAPunched = false;
      delete oldState.displayName;
      if (replaceIdx !== -1) {
        this.loadout[replaceIdx] = weaponId;
      } else {
        this.loadout[0] = weaponId;
      }
    }

    const baseSpec = WEAPONS[weaponId];
    existing.unlocked = true;
    existing.packAPunched = false;
    existing.displayName = baseSpec.name;
    existing.ammoInMag = baseSpec.magSize;
    existing.ammoReserve = baseSpec.maxReserve;
    this.activeWeaponId = weaponId;
    this.reloading = false;
    this.reloadTimer = 0;
  }

  private tryInteractNearest(): void {
    if (this.phase !== 'PLAYING' || this.isDowned) return;

    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);

    if (isNearMasterKeyDrop(this.escapeQuest, this.player.x, this.player.y)) {
      if (tryPickupMasterKey(this.escapeQuest)) {
        this.audio.playKeyPickup(this.getSpatialPos(this.player.x, this.player.y));
        this.emitCoOpAudio('KEY_PICKUP', this.player.x, this.player.y);
        this.showStatusBanner("WARDEN'S MASTER KEY ACQUIRED — CHARGE 3 SIGNAL RELAYS!");
        this.transientLights.push({
          x: this.player.x,
          y: this.player.y,
          radius: 300,
          rgb: [244, 185, 66],
          intensity: 1.25,
          life: 0.6,
          maxLife: 0.6,
          castShadows: false,
        });
        this.pushHudSnapshot();
        return;
      }
    }

    if (isNearPackAPunch(this.packAPunchMachine, this.player.x, this.player.y)) {
      const papPos = this.getSpatialPos(
        this.packAPunchMachine.x,
        this.packAPunchMachine.y
      );
      if (this.packAPunchMachine.lockedByBossId) {
        const unlockRes = tryUnlockPackAPunch(this.packAPunchMachine, this.points);
        if (!unlockRes.ok) {
          this.showStatusBanner(unlockRes.message);
          this.audio.playPurchaseDeny();
          return;
        }
        this.addPoints(-unlockRes.cost);
        this.audio.playMachineLockdown(false, papPos);
        this.showStatusBanner('PACK-A-PUNCH LOCKDOWN CLEARED!');
        this.pushHudSnapshot();
        return;
      }
      const res = interactPackAPunch(
        this.packAPunchMachine,
        this.weapons[this.activeWeaponId],
        this.points,
        powerOn
      );
      if (!res.ok) {
        this.showStatusBanner(res.message);
        this.audio.playPackAPunchDeny();
        return;
      }

      if (res.event.type === 'INSERTED') {
        this.papOwnerPeerId = 'HOST';
        this.addPoints(-res.event.cost);
        this.papJinglePlayed = false;
        this.audio.playPackAPunch('INSERT', papPos);
        this.showStatusBanner(
          `FORGING ${getEffectiveWeaponSpec(res.event.weaponId, true).name}...`
        );
        this.pushHudSnapshot();
        return;
      }

      if (res.event.type === 'REPACKED') {
        this.addPoints(-res.event.cost);
        const modMeta = ELEMENTAL_MOD_META[res.event.ammoMod];
        this.ammoModCooldowns[res.event.weaponId] = 0;
        this.audio.playPackAPunch('READY', papPos);
        this.audio.playElementalModProc(res.event.ammoMod, papPos);
        this.showStatusBanner(`${res.event.displayName} INFUSED · ${modMeta.name}!`);
        this.spawnBurst(this.packAPunchMachine.x, this.packAPunchMachine.y - 24, `${modMeta.name}!`, modMeta.color, '#070505', true, 1.05);
        this.transientLights.push({
          x: this.packAPunchMachine.x,
          y: this.packAPunchMachine.y,
          radius: 290,
          rgb: modMeta.rgb,
          intensity: 1.25,
          life: 0.55,
          maxLife: 0.55,
          castShadows: true,
        });
        this.pushHudSnapshot();
        return;
      }

      if (res.event.type === 'COLLECTED') {
        const upgSpec = getEffectiveWeaponSpec(res.event.weaponId, true);
        const target = this.weapons[res.event.weaponId];
        if (!this.loadout.includes(res.event.weaponId)) {
          this.giveWeaponToLoadout(res.event.weaponId);
        }
        target.unlocked = true;
        target.packAPunched = true;
        target.displayName = upgSpec.name;
        target.ammoInMag = upgSpec.magSize;
        target.ammoReserve = upgSpec.maxReserve;
        this.activeWeaponId = res.event.weaponId;
        this.reloading = false;
        this.reloadTimer = 0;
        this.audio.playPackAPunch('READY', papPos);
        this.showStatusBanner(`${res.event.displayName} EQUIPPED`);
        this.transientLights.push({
          x: this.packAPunchMachine.x,
          y: this.packAPunchMachine.y,
          radius: 260,
          rgb: this.packAPunchMachine.accentRgb,
          intensity: 1.0,
          life: 0.45,
          maxLife: 0.45,
          castShadows: true,
        });
        this.pushHudSnapshot();
        return;
      }
      return;
    }

    if (isNearPowerSwitch(this.mapProgression, this.player.x, this.player.y)) {
      const swPrompt = getPowerSwitchPrompt(this.mapProgression);
      if (swPrompt) {
        const res = tryActivatePowerSwitch(this.mapProgression);
        if (res.ok) {
          this.audio.playPowerSwitch();
          this.emitCoOpAudio('POWER_ON');
          this.showStatusBanner(
            `${res.bannerText} · FIND 3 FUSES FOR PAP VAULT`
          );
          this.transientLights.push({
            x: this.mapProgression.powerSwitch.x,
            y: this.mapProgression.powerSwitch.y,
            radius: 380,
            rgb: [244, 185, 66],
            intensity: 1.3,
            life: 0.55,
            maxLife: 0.55,
            castShadows: false,
          });
          this.pushHudSnapshot();
        }
        return;
      }
    }

    const fuse = getNearestFuse(this.mapProgression, this.player.x, this.player.y);
    if (fuse) {
      const fusePos = this.getSpatialPos(fuse.x, fuse.y);
      const res = tryCollectFuse(this.mapProgression, fuse, this.map.grid);
      if (!res.ok) {
        this.showStatusBanner(res.message);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(250);
      this.audio.playFusePickup(res.collectedCount, res.total, fusePos);
      this.emitCoOpAudio('FUSE_PICKUP', fuse.x, fuse.y);
      this.showStatusBanner(res.bannerText);
      this.transientLights.push({
        x: fuse.x,
        y: fuse.y,
        radius: 260,
        rgb: [244, 185, 66],
        intensity: 1.1,
        life: 0.45,
        maxLife: 0.45,
        castShadows: false,
      });
      if (res.vaultJustOpened) {
        this.map.segments = rebuildOccluderSegments(this.map.grid);
        computeFlowField(this.map.grid, this.player.x, this.player.y, this.flowField);
        syncEscapeQuestWithVault(this.escapeQuest, true);
        const vDoor = this.mapProgression.vaultDoor;
        this.audio.playVaultUnlock(this.getSpatialPos(vDoor.x, vDoor.y));
        this.emitCoOpAudio('VAULT_OPEN', vDoor.x, vDoor.y);
        this.showStatusBanner("PAP VAULT UNLOCKED! OVERRIDE READY IN WARDEN'S OFFICE");
        this.transientLights.push({
          x: vDoor.x,
          y: vDoor.y,
          radius: 420,
          rgb: [217, 70, 239],
          intensity: 1.35,
          life: 0.85,
          maxLife: 0.85,
          castShadows: false,
        });
      }
      this.pushHudSnapshot();
      return;
    }

    const stash = getNearestSecretStash(this.mapProgression, this.player.x, this.player.y);
    if (stash) {
      const res = tryClaimSecretStash(this.mapProgression, stash);
      if (!res.ok) {
        this.showStatusBanner(res.message);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(res.bonusPoints);
      if (res.rewardKind === 'BLUNDERGAT_CACHE') {
        this.giveWeaponToLoadout('BLUNDERGAT');
        forceSpawnPowerUp(this.powerUpsState, 'DOUBLE_POINTS', stash.x, stash.y + 34);
      } else {
        const wState = this.weapons[this.activeWeaponId];
        const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
        wState.ammoInMag = spec.magSize;
        wState.ammoReserve = spec.maxReserve;
        this.grenadesState.count = MAX_GRENADES;
        this.reloading = false;
        this.reloadTimer = 0;
      }
      this.audio.playSecretStash();
      this.showStatusBanner(res.bannerText);
      this.transientLights.push({
        x: stash.x,
        y: stash.y,
        radius: 300,
        rgb: [250, 204, 21],
        intensity: 1.2,
        life: 0.65,
        maxLife: 0.65,
        castShadows: false,
      });
      this.pushHudSnapshot();
      return;
    }

    if (isNearOverrideConsole(this.escapeQuest, this.player.x, this.player.y)) {
      if (getOverrideConsolePrompt(this.escapeQuest)) {
        const overrideRes = tryActivateOverrideConsole(this.escapeQuest);
        if (!overrideRes.ok) {
          this.showStatusBanner(overrideRes.message);
          this.audio.playPurchaseDeny();
          return;
        }
        this.spawnBoss('WARDEN', true);
        this.audio.playExtractionSiren();
        this.emitCoOpAudio('EXTRACTION_SIREN');
        this.showStatusBanner('SECURITY OVERRIDE ACTIVE — DEFEAT THE KEYKEEPER WARDEN!');
        this.transientLights.push({
          x: this.escapeQuest.overrideConsole.x,
          y: this.escapeQuest.overrideConsole.y,
          radius: 340,
          rgb: [242, 100, 25],
          intensity: 1.3,
          life: 0.75,
          maxLife: 0.75,
          castShadows: false,
        });
        this.pushHudSnapshot();
        return;
      }
    }

    const relay = getNearestInteractableRelay(this.escapeQuest, this.player.x, this.player.y);
    if (relay) {
      if (!this.escapeQuest.hasMasterKey || relay.state === 'LOCKED') {
        this.showStatusBanner("NEEDS WARDEN'S MASTER KEY");
        this.audio.playPurchaseDeny();
        return;
      }
      if (relay.state === 'IDLE' && tryActivateSignalRelay(this.escapeQuest, relay)) {
        this.audio.playPowerSwitch();
        this.showStatusBanner(
          `${relay.label} ACTIVE — KILL ${relay.killsRequired} ZOMBIES INSIDE CIRCLE!`
        );
        this.transientLights.push({
          x: relay.x,
          y: relay.y,
          radius: 280,
          rgb: [242, 100, 25],
          intensity: 1.15,
          life: 0.55,
          maxLife: 0.55,
          castShadows: false,
        });
        this.pushHudSnapshot();
        return;
      }
      if (relay.state === 'CHARGING') {
        this.showStatusBanner(
          `${relay.label}: ${relay.kills}/${relay.killsRequired} SOULS CHARGED`
        );
        return;
      }
    }

    if (isNearExtractionBeacon(this.escapeQuest, this.player.x, this.player.y)) {
      const beacon = this.escapeQuest.extractionBeacon;
      if (beacon.state === 'READY' && tryStartExtractionHoldout(this.escapeQuest)) {
        this.audio.playExtractionSiren();
        this.emitCoOpAudio('EXTRACTION_SIREN');
        this.showStatusBanner('EXTRACTION CHOPPER INBOUND — HOLD COURTYARD FOR 75s!');
        addExplosionShakeImpulse(this.shakeState, 0, 420, 0.7);
        this.transientLights.push({
          x: beacon.x,
          y: beacon.y,
          radius: 400,
          rgb: [242, 100, 25],
          intensity: 1.4,
          life: 0.9,
          maxLife: 0.9,
          castShadows: false,
        });
        this.pushHudSnapshot();
        return;
      }
      if (beacon.state === 'EXTRACT_READY' && tryConfirmExtraction(this.escapeQuest)) {
        this.triggerEscapeVictory();
        return;
      }
      if (beacon.state === 'LOCKED') {
        this.showStatusBanner('CHARGE ALL 3 SIGNAL RELAYS TO CALL EXTRACTION!');
        this.audio.playPurchaseDeny();
        return;
      }
    }

    const box = getNearestMysteryBox(
      this.mysteryBoxState,
      this.player.x,
      this.player.y,
      fireSale
    );
    if (box) {
      const boxPos = this.getSpatialPos(box.x, box.y);
      if (box.lockedByBossId) {
        const unlockRes = tryUnlockMysteryBoxSpot(this.mysteryBoxState, box, this.points);
        if (!unlockRes.ok) {
          this.showStatusBanner(unlockRes.message);
          this.audio.playPurchaseDeny();
          return;
        }
        this.addPoints(-unlockRes.cost);
        this.audio.playMachineLockdown(false, boxPos);
        this.showStatusBanner('MYSTERY BOX LOCKDOWN CLEARED!');
        this.pushHudSnapshot();
        return;
      }
      const canOfferMonkey = !this.monkeyBombsUnlocked || this.monkeyBombsCount < MAX_MONKEY_BOMBS;
      const res = interactMysteryBox(
        this.mysteryBoxState,
        box,
        this.points,
        this.loadout,
        fireSale,
        Math.random,
        canOfferMonkey
      );
      if (!res.ok) {
        this.showStatusBanner(res.message);
        this.audio.playPurchaseDeny();
        return;
      }

      if (res.event.type === 'ROLLED') {
        this.addPoints(-res.event.cost);
        this.audio.playMysteryBox(boxPos);
        this.showStatusBanner(fireSale ? 'FIRE SALE · ROLLING BOX!' : 'MYSTERY BOX ROLLING...');
        this.pushHudSnapshot();
        return;
      }

      if (res.event.type === 'MONKEY_TAKEN') {
        this.monkeyBombsUnlocked = true;
        this.monkeyBombsCount = MAX_MONKEY_BOMBS;
        this.audio.playCratePurchase(true);
        this.audio.playMonkeyThrow(false, boxPos);
        this.showStatusBanner('MONKEY BOMBS ACQUIRED (x3) · PRESS [Q] TO THROW!');
        this.transientLights.push({
          x: box.x,
          y: box.y,
          radius: 280,
          rgb: [245, 158, 11],
          intensity: 1.15,
          life: 0.5,
          maxLife: 0.5,
          castShadows: true,
        });
        this.pushHudSnapshot();
        return;
      }

      if (res.event.type === 'TAKEN') {
        const wId = res.event.weaponId;
        this.giveWeaponToLoadout(wId);
        const spec = WEAPONS[wId];
        this.audio.playCratePurchase(wId === 'RAY_GUN' || wId === 'BLUNDERGAT');
        this.showStatusBanner(`${spec.name} ACQUIRED!`);
        this.transientLights.push({
          x: box.x,
          y: box.y,
          radius: 260,
          rgb: [244, 185, 66],
          intensity: 1.0,
          life: 0.45,
          maxLife: 0.45,
          castShadows: true,
        });
        this.pushHudSnapshot();
        return;
      }
      return;
    }

    const perk = getNearestPerkMachine(this.perksState, this.player.x, this.player.y);
    if (perk) {
      if (perk.lockedByBossId) {
        const unlockRes = tryUnlockPerkMachine(this.perksState, perk, this.points);
        if (!unlockRes.ok) {
          this.showStatusBanner(unlockRes.message);
          this.audio.playPurchaseDeny();
          return;
        }
        this.addPoints(-unlockRes.cost);
        this.audio.playMachineLockdown(false, this.getSpatialPos(perk.x, perk.y));
        this.showStatusBanner(`${unlockRes.label} LOCKDOWN CLEARED!`);
        this.pushHudSnapshot();
        return;
      }
      const res = tryPurchasePerk(this.perksState, perk, this.points, powerOn);
      if (!res.ok) {
        this.showStatusBanner(res.message);
        this.audio.playPurchaseDeny();
        return;
      }

      this.addPoints(-res.cost);
      const mods = computePerkModifiers(this.perksState.owned);
      this.player.maxHp = mods.maxHp;
      if (res.perkId === 'JUGGERNOG') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 150);
      }
      this.audio.playPerkJingle(res.perkId);
      this.showStatusBanner(res.bannerText);
      this.transientLights.push({
        x: perk.x,
        y: perk.y,
        radius: 240,
        rgb: perk.accentRgb,
        intensity: 0.95,
        life: 0.45,
        maxLife: 0.45,
        castShadows: true,
      });
      this.pushHudSnapshot();
      return;
    }

    const trapSwitch = getNearestElectricTrapSwitch(
      this.mapProgression,
      this.player.x,
      this.player.y
    );
    if (trapSwitch) {
      const trapRes = tryActivateElectricTrap(
        this.mapProgression,
        trapSwitch,
        this.points,
        powerOn
      );
      if (!trapRes.ok) {
        this.showStatusBanner(trapRes.message);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(-trapRes.cost);
      this.electricTrapZapTimer = 0;
      const trapPos = this.getSpatialPos(trapSwitch.x, trapSwitch.y);
      this.audio.playElectricTrap('START', trapPos);
      this.showStatusBanner(trapRes.bannerText);
      this.pushHudSnapshot();
      return;
    }

    if (isNearLockedVaultDoor(this.mapProgression, this.player.x, this.player.y)) {
      const vaultPrompt = getVaultDoorPrompt(this.mapProgression);
      if (vaultPrompt) {
        this.showStatusBanner(vaultPrompt.actionText);
        this.audio.playPackAPunchDeny();
        return;
      }
    }

    const door = getNearestClosedDoor(this.mapProgression, this.player.x, this.player.y);
    if (door) {
      const doorRes = tryOpenDoor(this.mapProgression, door, this.points, this.map.grid);
      if (!doorRes.ok) {
        this.showStatusBanner(doorRes.message);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(-doorRes.cost);
      this.map.segments = rebuildOccluderSegments(this.map.grid);
      computeFlowField(this.map.grid, this.player.x, this.player.y, this.flowField);
      this.audio.playDoorOpen(this.getSpatialPos(door.x, door.y));
      this.emitCoOpAudio('DOOR_OPEN', door.x, door.y);
      this.showStatusBanner(doorRes.bannerText);
      this.transientLights.push({
        x: door.x,
        y: door.y,
        radius: 280,
        rgb: [245, 158, 11],
        intensity: 1.0,
        life: 0.42,
        maxLife: 0.42,
        castShadows: false,
      });
      this.pushHudSnapshot();
      return;
    }

    this.tryInteractNearestCrate();
  }

  private tryInteractNearestCrate(): void {
    const crate = this.getNearestCrate();
    if (!crate) return;

    if (crate.weaponId) {
      const wId = crate.weaponId;
      const wState = this.weapons[wId];
      const spec = getEffectiveWeaponSpec(wId, wState.packAPunched);
      if (!this.loadout.includes(wId)) {
        if (this.points < crate.cost) {
          this.showStatusBanner(`NEED ${crate.cost} PTS FOR ${spec.name}`);
          this.audio.playPurchaseDeny();
          return;
        }
        this.addPoints(-crate.cost);
        this.giveWeaponToLoadout(wId);
        crate.purchased = true;
        this.audio.playCratePurchase(wId === 'RAY_GUN' || wId === 'BLUNDERGAT');
        this.showStatusBanner(`${spec.name} ACQUIRED — EQUIPPED`);
        this.transientLights.push({
          x: crate.x,
          y: crate.y,
          radius: 260,
          rgb: crate.accentRgb,
          intensity: 1.0,
          life: 0.45,
          maxLife: 0.45,
          castShadows: true,
        });
        this.pushHudSnapshot();
      } else {
        const refillCost = wId === 'RAY_GUN' || wId === 'BLUNDERGAT' ? 750 : 500;
        if (this.points < refillCost) {
          this.showStatusBanner(`NEED ${refillCost} PTS TO REFILL ${spec.name}`);
          this.audio.playPurchaseDeny();
          return;
        }
        this.addPoints(-refillCost);
        wState.ammoInMag = spec.magSize;
        wState.ammoReserve = spec.maxReserve;
        this.reloading = false;
        this.audio.playCratePurchase(false);
        this.showStatusBanner(`${spec.name} AMMO MAXED`);
        this.pushHudSnapshot();
      }
      return;
    }

    if (crate.kind === 'AMMO_SUPPLY') {
      const wState = this.weapons[this.activeWeaponId];
      const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
      if (wState.ammoInMag === spec.magSize && wState.ammoReserve === spec.maxReserve) {
        this.showStatusBanner(`${spec.name} AMMO ALREADY FULL`);
        return;
      }
      if (this.points < crate.cost) {
        this.showStatusBanner(`NEED ${crate.cost} PTS FOR MUNITIONS`);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(-crate.cost);
      wState.ammoInMag = spec.magSize;
      wState.ammoReserve = spec.maxReserve;
      this.reloading = false;
      this.audio.playCratePurchase(false);
      this.showStatusBanner(`${spec.name} RESUPPLIED`);
      this.pushHudSnapshot();
      return;
    }

    if (crate.kind === 'MEDKIT_CRATE') {
      if (this.player.hp >= this.player.maxHp) {
        this.showStatusBanner('HEALTH ALREADY FULL');
        return;
      }
      if (this.points < crate.cost) {
        this.showStatusBanner(`NEED ${crate.cost} PTS FOR MEDKIT`);
        this.audio.playPurchaseDeny();
        return;
      }
      this.addPoints(-crate.cost);
      this.player.hp = this.player.maxHp;
      this.audio.playCratePurchase(false);
      this.showStatusBanner(`FIELD BANDAGE APPLIED · ${this.player.maxHp} HP`);
      this.pushHudSnapshot();
    }
  }

  private showStatusBanner(text: string): void {
    this.statusBanner = { text, timer: 2.2 };
  }

  private fireActiveWeapon(): void {
    const wState = this.weapons[this.activeWeaponId];
    const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);

    if (this.reloading) return;
    if (wState.ammoInMag <= 0) {
      this.audio.playDryFire(this.activeWeaponId);
      this.fireCooldown = 0.22;
      if (wState.ammoReserve > 0) {
        this.tryStartReload();
      }
      return;
    }

    const isPackAPunched = Boolean(wState.packAPunched);
    const perkMods = computePerkModifiers(this.perksState.owned);
    const instaKill = isInstaKillActive(this.powerUpsState);
    const damageMultiplier = instaKill ? 9999 : perkMods.damageMult;

    wState.ammoInMag -= 1;
    this.burstShotsFired += 1;
    this.triggerReleasedSinceShot = false;

    // Determine authentic BO2 cadence: AN-94 2-round hyperburst, HAMR 7-round rapid start (scaled by Double Tap II)
    const inBurst = this.burstShotsFired < spec.burstCount;
    const interval = (inBurst ? spec.burstInterval : spec.fireInterval) * perkMods.fireIntervalMult;
    this.fireCooldown = interval;

    // Higher fire rate amplifies sustained tremor & heat!
    const rateIntensity = Math.min(1.2, 0.08 / Math.max(0.035, interval));
    this.fireHeat = Math.min(1.0, this.fireHeat + (spec.id === 'HAMR' ? 0.16 : 0.11));

    // Spread increases slightly during sustained fire
    const spread = spec.spreadRad * (1 + this.fireHeat * 0.65);
    const shotAngle = this.player.angle + (Math.random() - 0.5) * spread * 2;

    // Gun barrel tip origin
    const muzzleDist = 24;
    const sideOffset = 5;
    const mx =
      this.player.x +
      Math.cos(this.player.angle) * muzzleDist -
      Math.sin(this.player.angle) * sideOffset;
    const my =
      this.player.y +
      Math.sin(this.player.angle) * muzzleDist +
      Math.cos(this.player.angle) * sideOffset;

    let flashX = mx;
    let flashY = my;
    let flashRgb: [number, number, number] = spec.bulletLightRgb;

    if (spec.isPlasma || spec.isExplosive) {
      // Gliding Ray Gun plasma bolt OR Mustang & Sally explosive grenade round
      const muzzleHit = this.findWallOrBarrelAlongSegment(this.player.x, this.player.y, mx, my);
      flashX = muzzleHit ? muzzleHit.x : mx;
      flashY = muzzleHit ? muzzleHit.y : my;

      const shotId = this.nextEntityId++;
      const bullet: Bullet = {
        id: shotId,
        ownerPeerId: 'HOST',
        weaponId: spec.id,
        x: flashX,
        y: flashY,
        prevX: this.player.x,
        prevY: this.player.y,
        spawnX: flashX,
        spawnY: flashY,
        vx: Math.cos(shotAngle) * spec.projectileSpeed,
        vy: Math.sin(shotAngle) * spec.projectileSpeed,
        angle: shotAngle,
        damage: spec.damage * damageMultiplier,
        splashRadius: spec.splashRadius,
        splashDamage: spec.splashDamage * damageMultiplier,
        life: 1.8,
        maxLife: 1.8,
        lightRadius: spec.bulletLightRadius,
        lightRgb: flashRgb,
        lightIntensity: spec.bulletLightIntensity,
        tracerLength: spec.tracerLength,
        tracerWidth: spec.tracerWidth,
        pelletColor: spec.pelletColor,
        isPlasma: spec.isPlasma,
        goreForce: spec.goreForce,
        isPackAPunched,
      };

      this.muzzleFlashes.push({
        x: flashX,
        y: flashY,
        angle: shotAngle,
        weaponId: spec.id,
        radius: spec.muzzleFlashRadius,
        color: isPackAPunched ? '#e879f9' : spec.muzzleFlashColor,
        lightRgb: flashRgb,
        isPlasma: spec.isPlasma,
        isPackAPunched,
        life: 0.065,
        maxLife: 0.065,
        seed: shotId,
      });

      if (muzzleHit) {
        this.triggerBulletWallImpact(bullet);
      } else {
        this.bullets.push(bullet);
      }
      if (this.networkRole === 'COOP_HOST') {
        this.transport.broadcastEvent({
          type: 'FX_SHOT',
          shooterSlot: 0,
          weaponId: spec.id,
          isPackAPunched,
          originX: flashX,
          originY: flashY,
          angle: shotAngle,
          isHitscan: false,
          muzzleColor: isPackAPunched ? '#e879f9' : spec.muzzleFlashColor,
          lightRgb: flashRgb,
          tracerColor: isPackAPunched ? '#e879f9' : spec.pelletColor,
          tracerWidth: spec.tracerWidth,
          muzzleRadius: spec.muzzleFlashRadius,
          impacts: [],
        });
      }
    } else {
      // Instant raycasting (hitscan): single ray or multi-pellet shotgun blast (Remington / Blundergat)
      const shotId = this.nextEntityId++;
      const pelletCount = Math.max(1, spec.pelletCount ?? 1);
      const results =
        pelletCount > 1
          ? resolveMultiPelletHitscanShot(
              {
                grid: this.map.grid,
                fires: this.map.fires,
                zombies: this.zombies,
                explosiveBarrels: this.explosiveBarrels,
              },
              {
                shotId,
                playerX: this.player.x,
                playerY: this.player.y,
                muzzleX: mx,
                muzzleY: my,
                angle: this.player.angle,
                spec,
                isPackAPunched,
                damageMultiplier,
                pelletCount,
                spreadRad: spread,
                seed: shotId,
              }
            )
          : [
              resolveHitscanShot(
                {
                  grid: this.map.grid,
                  fires: this.map.fires,
                  zombies: this.zombies,
                  explosiveBarrels: this.explosiveBarrels,
                },
                {
                  shotId,
                  playerX: this.player.x,
                  playerY: this.player.y,
                  muzzleX: mx,
                  muzzleY: my,
                  angle: shotAngle,
                  spec,
                  isPackAPunched,
                  damageMultiplier,
                  seed: shotId,
                }
              ),
            ];

      flashX = results[0].originX;
      flashY = results[0].originY;
      flashRgb = results[0].muzzleFlash.lightRgb;

      for (let r = 0; r < results.length; r++) {
        const result = results[r];
        this.hitscanTracers.push(result.tracer);
        if (result.muzzleFlash.life > 0) {
          this.muzzleFlashes.push(result.muzzleFlash);
        }

        if (r === 0 || r % 3 === 0) {
          const midX = (result.originX + result.endX) * 0.5;
          const midY = (result.originY + result.endY) * 0.5;
          this.transientLights.push({
            x: midX,
            y: midY,
            radius: spec.bulletLightRadius * 0.85,
            rgb: flashRgb,
            intensity: spec.bulletLightIntensity * 0.52,
            life: 0.06,
            maxLife: 0.06,
            castShadows: false,
          });
        }

        const fxImpacts: Array<{ x: number; y: number; hitZombie: boolean; isCritical?: boolean; angle: number }> = [];
        for (let i = 0; i < result.impacts.length; i++) {
          const impact = result.impacts[i];
          if (impact.kind === 'ZOMBIE' && impact.zombieId !== undefined) {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: true, isCritical: impact.isCritical, angle: result.angle });
            const zIdx = this.zombies.findIndex((candidate) => candidate.id === impact.zombieId);
            if (zIdx !== -1) {
              const z = this.zombies[zIdx];
              if (wState.ammoMod) {
                this.tryProcElementalAmmoMod(wState.ammoMod, spec.id, z, 'HOST');
              }
              const goreMult = impact.isCritical ? 1.25 : 1.0;
              const killed = this.damageZombie(
                z,
                impact.damageApplied ?? spec.damage * damageMultiplier,
                result.angle,
                spec.goreForce * goreMult,
                false,
                Boolean(impact.isCritical),
                undefined,
                'HOST'
              );
              if (killed) {
                const stillIdx = this.zombies.findIndex((candidate) => candidate.id === z.id);
                if (stillIdx !== -1) this.zombies.splice(stillIdx, 1);
              }
            }
          } else if (impact.kind === 'EXPLOSIVE_BARREL' && impact.explosiveBarrelId) {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: false, angle: result.angle });
            this.spawnBallisticWallImpactFx(impact.x, impact.y, result.angle, [255, 165, 52], true);
            const b = this.explosiveBarrels.find((eb) => eb.id === impact.explosiveBarrelId);
            if (b && b.state !== 'EXPLODED') {
              const res = damageExplosiveBarrel(b, spec.damage * (pelletCount > 1 ? 0.55 : 1));
              if (res === 'IGNITED') {
                this.spawnBurst(b.x, b.y - 18, 'HISS!', '#fde047', '#f97316', false, 0.85);
              } else if (res === 'DETONATED') {
                this.detonateExplosiveBarrel(b, 'HOST');
              }
            }
          } else if (impact.kind === 'WALL' || impact.kind === 'BARREL') {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: false, angle: result.angle });
            this.spawnBallisticWallImpactFx(
              impact.x,
              impact.y,
              result.angle,
              flashRgb,
              impact.kind === 'BARREL'
            );
          }
        }
        if (this.networkRole === 'COOP_HOST') {
          this.transport.broadcastEvent({
            type: 'FX_SHOT',
            shooterSlot: 0,
            weaponId: spec.id,
            isPackAPunched,
            originX: result.originX,
            originY: result.originY,
            angle: result.angle,
            isHitscan: true,
            endX: result.endX,
            endY: result.endY,
            muzzleColor: result.muzzleFlash.color,
            lightRgb: flashRgb,
            tracerColor: result.tracer.color,
            tracerWidth: result.tracer.width,
            muzzleRadius: result.muzzleFlash.radius,
            impacts: fxImpacts,
          });
        }
      }
    }

    // Intense short-lived raycasted muzzle flash light illuminating the corridor
    this.transientLights.push({
      x: flashX,
      y: flashY,
      radius: spec.muzzleFlashRadius * (0.92 + Math.random() * 0.18),
      rgb: flashRgb,
      intensity: spec.isPlasma ? 1.15 : 1.05,
      life: spec.id === 'HAMR' ? 0.085 : 0.068,
      maxLife: spec.id === 'HAMR' ? 0.085 : 0.068,
      castShadows: true,
    });

    // Gun barrel visual recoil kick & dynamic canvas crosshair bloom
    this.player.muzzleKick = spec.isPlasma ? 7.5 : spec.id === 'HAMR' ? 6.0 : 4.2;
    this.reticleBloom = Math.min(22, this.reticleBloom + (spec.id === 'REMINGTON_870' || spec.id === 'BLUNDERGAT' ? 10 : spec.id === 'HAMR' ? 5.5 : 4.2));

    // Muzzle spark & gunsmoke particles
    const sparkCount = spec.isPlasma ? 7 : spec.id === 'HAMR' ? 8 : 5;
    for (let i = 0; i < sparkCount; i++) {
      const a = shotAngle + (Math.random() - 0.5) * 0.65;
      const spd = 120 + Math.random() * 240;
      this.particles.push({
        x: flashX,
        y: flashY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: spec.isPlasma ? 2.8 + Math.random() * 2.5 : 1.8 + Math.random() * 2,
        color: isPackAPunched ? '#e879f9' : spec.isPlasma ? '#48ff9e' : '#ffcf73',
        alpha: 0.95,
        life: 0.08 + Math.random() * 0.1,
        maxLife: 0.18,
        drag: 6,
        kind: spec.isPlasma ? 'plasma' : 'spark',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }

    // Gunsmoke puff
    this.particles.push({
      x: flashX,
      y: flashY,
      vx: Math.cos(shotAngle) * 42 + (Math.random() - 0.5) * 18,
      vy: Math.sin(shotAngle) * 42 + (Math.random() - 0.5) * 18,
      size: spec.id === 'HAMR' ? 8 : 5.5,
      color: isPackAPunched
        ? 'rgba(217, 70, 239, 0.32)'
        : spec.isPlasma
        ? 'rgba(82, 235, 155, 0.32)'
        : 'rgba(170, 178, 186, 0.26)',
      alpha: 0.45,
      life: 0.42,
      maxLife: 0.42,
      drag: 3.2,
      kind: 'smoke',
      rotation: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 1.5,
    });

    // Brass shell casing ejection for AN-94 and HAMR
    if (spec.ejectsBrass) {
      const ejAngle = this.player.angle + Math.PI * 0.52 + (Math.random() - 0.5) * 0.4;
      const ejSpd = 65 + Math.random() * 55;
      this.casings.push({
        x: this.player.x + Math.cos(this.player.angle) * 8,
        y: this.player.y + Math.sin(this.player.angle) * 8,
        vx: Math.cos(ejAngle) * ejSpd,
        vy: Math.sin(ejAngle) * ejSpd,
        angle: Math.random() * Math.PI * 2,
        vAngle: (Math.random() - 0.5) * 18,
        life: 0.55 + Math.random() * 0.25,
        settled: false,
      });
    }

    // Caliber- & Fire-rate-scaled screen shake + coupled HUD motion (render/cameraShake.ts)
    addWeaponRecoilImpulse(
      this.shakeState,
      this.player.angle,
      spec.shakeKick,
      spec.shakeTrauma,
      spec.shakeRoll,
      spec.hudKickScale,
      this.fireHeat,
      rateIntensity
    );
    this.audio.playGunshot(spec.id, isPackAPunched);

    // Auto-trigger reload when mag hits 0 and reserve remains
    if (wState.ammoInMag === 0 && wState.ammoReserve > 0) {
      this.tryStartReload();
    }
    this.pushHudSnapshot();
  }

  private pickReachableSpawnPoint(minDist = 270, maxDist = 960): { x: number; y: number } {
    const reachable = this.map.spawns.filter((sp) => {
      const sc = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(sp.x / TILE_SIZE)));
      const sr = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(sp.y / TILE_SIZE)));
      return this.flowField[sr * MAP_COLS + sc] < 32000;
    });
    const basePool = reachable.length > 0 ? reachable : this.map.spawns;
    const tight = basePool.filter((sp) => {
      const d = Math.hypot(sp.x - this.player.x, sp.y - this.player.y);
      return d >= minDist && d <= maxDist;
    });
    const wide =
      tight.length > 0
        ? tight
        : basePool.filter((sp) => {
            const d = Math.hypot(sp.x - this.player.x, sp.y - this.player.y);
            return d >= 240 && d <= 1450;
          });
    const pool = wide.length > 0 ? wide : basePool;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  private spawnBoss(variant: 'WARDEN' | 'ELECTRO_WARDEN', isKeykeeper = false): void {
    const sp = this.pickReachableSpawnPoint(320, 1050);
    const spec = createBossSpawnSpec(this.wave, variant);
    const bossName = isKeykeeper ? 'KEYKEEPER WARDEN' : spec.bossName;
    this.zombies.push({
      id: this.nextEntityId++,
      archetype: spec.archetype,
      x: sp.x,
      y: sp.y,
      vx: 0,
      vy: 0,
      angle: Math.atan2(this.player.y - sp.y, this.player.x - sp.x),
      radius: spec.radius,
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed,
      damage: spec.damage,
      attackRange: spec.radius + this.player.radius + 18,
      attackWindup: 0,
      attackWindupDuration: spec.attackWindupDuration,
      attackCooldown: 0,
      hitFlash: 0,
      stagger: 0,
      walkPhase: 0,
      groanTimer: 2.0,
      bleedTrailTimer: 0.5,
      bloodied: false,
      pointsOnKill: spec.pointsOnKill,
      isBoss: true,
      isKeykeeper: isKeykeeper || undefined,
      bossName,
      helmetHp: spec.helmetMaxHp,
      helmetMaxHp: spec.helmetMaxHp,
      helmetBroken: false,
      slamWindup: 0,
      slamCooldown: 2.5,
      shockCooldown: 3.0,
      lockdownCooldown: 7.5,
    });
    this.audio.playBossSpawn(variant);
    this.emitCoOpAudio('BOSS_SPAWN', sp.x, sp.y, variant);
    addExplosionShakeImpulse(this.shakeState, 0, 520, 0.9);
    this.showStatusBanner(
      isKeykeeper
        ? 'SECURITY OVERRIDE BREACH — KEYKEEPER WARDEN DEPLOYED!'
        : variant === 'ELECTRO_WARDEN'
        ? 'ELECTRO-WARDEN HAS BREACHED THE PRISON!'
        : 'THE WARDEN HAS ARRIVED!'
    );
    this.transientLights.push({
      x: sp.x,
      y: sp.y,
      radius: 300,
      rgb: variant === 'ELECTRO_WARDEN' ? [245, 158, 11] : [220, 38, 38],
      intensity: 1.35,
      life: 0.7,
      maxLife: 0.7,
      castShadows: false,
    });
    this.pushHudSnapshot();
  }

  private unlockMachinesLockedByBoss(bossId: number): void {
    let unlockedAny = false;
    for (let i = 0; i < this.perksState.machines.length; i++) {
      const m = this.perksState.machines[i];
      if (m.lockedByBossId === bossId) {
        m.lockedByBossId = null;
        unlockedAny = true;
      }
    }
    for (let i = 0; i < this.mysteryBoxState.spots.length; i++) {
      const s = this.mysteryBoxState.spots[i];
      if (s.lockedByBossId === bossId) {
        s.lockedByBossId = null;
        unlockedAny = true;
      }
    }
    if (this.packAPunchMachine.lockedByBossId === bossId) {
      this.packAPunchMachine.lockedByBossId = null;
      unlockedAny = true;
    }
    if (unlockedAny) {
      this.audio.playMachineLockdown(false);
    }
  }

  private spawnZombie(): void {
    const sp = this.pickReachableSpawnPoint(270, 960);

    const spec = rollZombieSpawnSpec(this.wave, this.waveType);
    const sx = sp.x + (Math.random() - 0.5) * 24;
    const sy = sp.y + (Math.random() - 0.5) * 24;

    this.zombies.push({
      id: this.nextEntityId++,
      archetype: spec.archetype,
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      angle: Math.atan2(this.player.y - sp.y, this.player.x - sp.x),
      radius: spec.radius,
      hp: spec.hp,
      maxHp: spec.hp,
      speed: spec.speed,
      damage: spec.damage,
      attackRange: spec.radius + this.player.radius + 13,
      attackWindup: 0,
      attackWindupDuration: spec.attackWindupDuration,
      attackCooldown: 0,
      hitFlash: 0,
      stagger: 0,
      walkPhase: Math.random() * Math.PI * 2,
      groanTimer: 2 + Math.random() * 5,
      bleedTrailTimer: 0.4,
      bloodied: false,
      pointsOnKill: spec.pointsOnKill,
    });

    if (spec.archetype === 'HELLHOUND') {
      this.audio.playHellhound('SPAWN', this.getSpatialPos(sx, sy));
      this.transientLights.push({
        x: sx,
        y: sy,
        radius: 170,
        rgb: [255, 110, 28],
        intensity: 1.05,
        life: 0.35,
        maxLife: 0.35,
        castShadows: false,
      });
    }
  }

  private triggerHitmarker(isCritical: boolean, isKill: boolean): void {
    this.hitmarker = {
      timer: 0.16,
      maxTimer: 0.16,
      isCritical: isCritical || Boolean(this.hitmarker?.isCritical && this.hitmarker.timer > 0),
      isKill: isKill || Boolean(this.hitmarker?.isKill && this.hitmarker.timer > 0),
    };
  }

  private awardActorPoints(actorPeerId: string | undefined, delta: number): void {
    if (!actorPeerId || actorPeerId === 'HOST') {
      this.addPoints(delta);
      return;
    }
    const actor = this.coopClients.get(actorPeerId);
    if (!actor) return;
    actor.points = Math.max(0, actor.points + delta);
    if (delta > 0) actor.totalPointsEarned += delta;
  }

  private damageZombie(
    z: Zombie,
    dmg: number,
    hitAngle: number,
    goreForce: number,
    isPlasma: boolean,
    isCritical = false,
    overrideKillPoints?: number,
    attackerPeerId?: string
  ): boolean {
    const cryoMult = z.frozenTimer && z.frozenTimer > 0 ? 1.25 : 1.0;
    const effectiveDmg = isInstaKillActive(this.powerUpsState)
      ? z.isBoss
        ? Math.max(dmg * 3.2, 420)
        : Math.max(dmg, z.hp + 40)
      : dmg * cryoMult;

    let appliedHpDmg = effectiveDmg;
    if (z.isBoss) {
      if (!z.helmetBroken && z.helmetHp !== undefined) {
        z.helmetHp -= effectiveDmg;
        appliedHpDmg = effectiveDmg * 0.72;
        if (z.helmetHp <= 0) {
          z.helmetBroken = true;
          z.helmetHp = 0;
          z.stagger = Math.max(z.stagger, 0.55);
          this.audio.playBossHelmetBreak(this.getSpatialPos(z.x, z.y));
          this.showStatusBanner(`${z.bossName ?? 'THE WARDEN'}'S HELMET SHATTERED!`);
          this.spawnBurst(z.x, z.y - 26, 'SHATTER!', '#fef08a', '#f26419', true, 1.25);
          if (this.networkRole === 'SOLO') {
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.036);
          }
          for (let sp = 0; sp < 14; sp++) {
            const sa = Math.random() * Math.PI * 2;
            const ss = 90 + Math.random() * 190;
            this.particles.push({
              x: z.x,
              y: z.y,
              vx: Math.cos(sa) * ss,
              vy: Math.sin(sa) * ss,
              size: 2.4 + Math.random() * 2.5,
              color: sp % 2 === 0 ? '#facc15' : '#cbd5e1',
              alpha: 0.95,
              life: 0.25 + Math.random() * 0.2,
              maxLife: 0.45,
              drag: 4.8,
              kind: 'spark',
              rotation: sa,
              vRot: 0,
              glow: true,
            });
          }
        }
      } else {
        appliedHpDmg = effectiveDmg * 1.35;
      }
    }

    z.hp -= appliedHpDmg;
    z.hitFlash = 0.11;
    z.stagger = Math.max(
      z.stagger,
      z.isBoss ? (isPlasma ? 0.08 : 0.03) : isPlasma ? 0.18 : 0.08
    );
    z.vx += Math.cos(hitAngle) * 90 * goreForce;
    z.vy += Math.sin(hitAngle) * 90 * goreForce;
    if (z.hp < z.maxHp * 0.65) z.bloodied = true;

    const ptsMult = getPointsMultiplier(this.powerUpsState);
    if (attackerPeerId !== 'TRAP') {
      this.awardActorPoints(attackerPeerId, 10 * ptsMult);
    }
    if (!attackerPeerId || attackerPeerId === 'HOST') {
      this.triggerHitmarker(isCritical, z.hp <= 0);
    }

    // Directional arterial splatter on persistent gore layer
    this.gore.stampBloodSplatter(z.x, z.y, hitAngle, goreForce);

    // Spray blood particles
    const sprayCount = Math.round(5 + goreForce * 4);
    for (let i = 0; i < sprayCount; i++) {
      const a = hitAngle + (Math.random() - 0.5) * 1.1;
      const spd = (80 + Math.random() * 190) * Math.min(goreForce, 2);
      this.particles.push({
        x: z.x,
        y: z.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.2 + Math.random() * 3.0,
        color: Math.random() < 0.4 ? '#7f1113' : '#b81a1c',
        alpha: 0.92,
        life: 0.24 + Math.random() * 0.22,
        maxLife: 0.46,
        drag: 5.5,
        kind: 'blood',
        rotation: a,
        vRot: 0,
      });
    }

    if (z.hp <= 0) {
      const gibbed = isPlasma || goreForce >= 1.55 || z.hp < -35;
      const clientOwner =
        attackerPeerId && attackerPeerId !== 'HOST' && attackerPeerId !== 'TRAP'
          ? this.coopClients.get(attackerPeerId)
          : undefined;
      if (clientOwner) {
        clientOwner.kills += 1;
        if (gibbed) clientOwner.gibs += 1;
      } else {
        this.kills += 1;
        if (gibbed) this.gibs += 1;
      }
      const baseKill = overrideKillPoints ?? z.pointsOnKill;
      const killPts = (baseKill + (gibbed && overrideKillPoints === undefined ? 20 : 0)) * ptsMult;
      if (attackerPeerId !== 'TRAP') {
        this.awardActorPoints(attackerPeerId, killPts);
      }

      const zPos = this.getSpatialPos(z.x, z.y);
      this.gore.stampCorpseGore(z.x, z.y, hitAngle, gibbed, isPlasma);
      this.audio.playFleshHit(gibbed, isCritical, zPos);
      if (z.archetype === 'HELLHOUND') {
        this.audio.playHellhound('DEATH', zPos);
        for (let k = 0; k < 14; k++) {
          const fa = Math.random() * Math.PI * 2;
          const fs = 80 + Math.random() * 180;
          this.particles.push({
            x: z.x,
            y: z.y,
            vx: Math.cos(fa) * fs,
            vy: Math.sin(fa) * fs,
            size: 2.6 + Math.random() * 3.2,
            color: k % 2 === 0 ? '#ff7b1c' : '#fde047',
            alpha: 0.95,
            life: 0.25 + Math.random() * 0.22,
            maxLife: 0.47,
            drag: 4.5,
            kind: 'spark',
            rotation: fa,
            vRot: 0,
            glow: true,
          });
        }
      } else {
        this.audio.playZombieVocal(
          isPlasma ? 'ELEC' : 'DEATH',
          zPos,
          z.archetype === 'BRUTE'
        );
      }

      if (isCritical && this.critBurstCooldown <= 0) {
        this.critBurstCooldown = 0.26;
        this.spawnBurst(z.x, z.y - 16, 'CRIT!', '#facc15', '#f26419', false, 0.9);
      }
      if (!attackerPeerId || attackerPeerId === 'HOST') {
        this.multikillWindowTimer = 0.75;
        this.multikillCount += 1;
        if (this.multikillCount === 3) {
          this.spawnBurst(z.x, z.y - 26, 'TRIPLE!', '#f0e8dd', '#cc1f1a', true, 1.05);
        } else if (this.multikillCount === 5) {
          this.spawnBurst(z.x, z.y - 30, 'CARNAGE!', '#fde047', '#dc2626', true, 1.22);
          if (this.networkRole === 'SOLO') {
            this.hitstopTimer = Math.max(this.hitstopTimer, 0.03);
          }
        }
      }

      if (z.isBoss) {
        this.unlockMachinesLockedByBoss(z.id);
        addExplosionShakeImpulse(this.shakeState, 0, 560, 0.95);
        this.spawnBurst(z.x, z.y - 28, 'WARDEN SLAIN!', '#fde047', '#dc2626', true, 1.25);
        if (this.networkRole === 'SOLO') {
          this.hitstopTimer = Math.max(this.hitstopTimer, 0.038);
        }
        if (z.isKeykeeper && !this.escapeQuest.hasMasterKey && !this.escapeQuest.masterKeyDrop) {
          spawnMasterKeyDrop(this.escapeQuest, z.x, z.y);
          this.audio.playKeyPickup(zPos);
          this.emitCoOpAudio('KEY_PICKUP', z.x, z.y);
          this.showStatusBanner("KEYKEEPER SLAIN — PICK UP WARDEN'S MASTER KEY!");
          this.transientLights.push({
            x: z.x,
            y: z.y,
            radius: 280,
            rgb: [244, 185, 66],
            intensity: 1.3,
            life: 0.8,
            maxLife: 0.8,
            castShadows: false,
          });
        } else {
          this.showStatusBanner(`${z.bossName ?? 'THE WARDEN'} DEFEATED! +${killPts} PTS`);
        }
        const bossDropPool: PowerUpKind[] = ['MAX_AMMO', 'DOUBLE_POINTS', 'CARPENTER', 'NUKE'];
        const chosenDrop = bossDropPool[Math.floor(Math.random() * bossDropPool.length)];
        const bossPu = forceSpawnPowerUp(this.powerUpsState, chosenDrop, z.x, z.y);
        if (bossPu.type === 'SPAWNED') {
          this.audio.playPowerUpSpawn(this.getSpatialPos(bossPu.powerUp.x, bossPu.powerUp.y));
          this.emitCoOpAudio('POWERUP_SPAWN', bossPu.powerUp.x, bossPu.powerUp.y);
        }
        // Guaranteed Empty Perk Bottle drop from every defeated Warden (+1 Perk Slot cap up to 7)
        const bottlePu = forceSpawnPowerUp(this.powerUpsState, 'EMPTY_PERK_BOTTLE', z.x + 30, z.y + 8);
        if (bottlePu.type === 'SPAWNED') {
          this.audio.playPowerUpSpawn(this.getSpatialPos(bottlePu.powerUp.x, bottlePu.powerUp.y));
          this.emitCoOpAudio('POWERUP_SPAWN', bottlePu.powerUp.x, bottlePu.powerUp.y);
        }
      } else if (this.waveType === 'NORMAL') {
        const puEv = trySpawnPowerUpOnKill(this.powerUpsState, z.x, z.y, this.wave);
        if (puEv && puEv.type === 'SPAWNED') {
          this.audio.playPowerUpSpawn(
            this.getSpatialPos(puEv.powerUp.x, puEv.powerUp.y)
          );
          this.emitCoOpAudio('POWERUP_SPAWN', puEv.powerUp.x, puEv.powerUp.y);
        }
      }

      if (this.escapeQuest.stage === 'CHARGE_RELAYS') {
        const soulRes = recordSoulKillNearRelays(this.escapeQuest, z.x, z.y);
        if (soulRes.absorbedRelay) {
          const relayTarget = soulRes.absorbedRelay;
          const relayDist = Math.max(1, Math.hypot(relayTarget.x - z.x, relayTarget.y - z.y));
          const dirX = (relayTarget.x - z.x) / relayDist;
          const dirY = (relayTarget.y - z.y) / relayDist;
          for (let sp = 0; sp < 10; sp++) {
            const spd = 140 + Math.random() * 140;
            this.particles.push({
              x: z.x + (Math.random() - 0.5) * 14,
              y: z.y + (Math.random() - 0.5) * 14,
              vx: dirX * spd + (Math.random() - 0.5) * 45,
              vy: dirY * spd + (Math.random() - 0.5) * 45,
              size: 3.0 + Math.random() * 2.4,
              color: sp % 2 === 0 ? '#f4b942' : '#f26419',
              alpha: 0.96,
              life: 0.34 + Math.random() * 0.2,
              maxLife: 0.54,
              drag: 1.6,
              kind: 'spark',
              rotation: 0,
              vRot: 0,
              glow: true,
            });
          }
          this.audio.playSoulAbsorb(this.getSpatialPos(relayTarget.x, relayTarget.y));
          this.emitCoOpAudio('SOUL_ABSORB', relayTarget.x, relayTarget.y);

          if (soulRes.completedRelay) {
            this.addPoints(soulRes.bonusPoints);
            for (const actor of this.coopClients.values()) {
              actor.points += soulRes.bonusPoints;
              actor.totalPointsEarned += soulRes.bonusPoints;
            }
            this.audio.playRelayComplete(
              this.getSpatialPos(soulRes.completedRelay.x, soulRes.completedRelay.y)
            );
            this.emitCoOpAudio('RELAY_COMPLETE', soulRes.completedRelay.x, soulRes.completedRelay.y);
            this.transientLights.push({
              x: soulRes.completedRelay.x,
              y: soulRes.completedRelay.y,
              radius: 340,
              rgb: [244, 185, 66],
              intensity: 1.35,
              life: 0.75,
              maxLife: 0.75,
              castShadows: false,
            });
            if (soulRes.allCompleted) {
              this.showStatusBanner(
                'ALL 3 RELAYS CHARGED! HEAD TO COURTYARD HELIPAD TO EXTRACT! (+500 PTS)'
              );
            } else {
              this.showStatusBanner(
                `${soulRes.completedRelay.label} ONLINE! +${soulRes.bonusPoints} PTS`
              );
            }
          }
        }
      }

      // Flying chunky gore gibs!
      const gibCount = gibbed ? 14 : 6;
      for (let i = 0; i < gibCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * (gibbed ? 250 : 120);
        const isBone = gibbed && i % 4 === 0;
        this.particles.push({
          x: z.x,
          y: z.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: isBone ? 4.2 : 3.2 + Math.random() * 3.5,
          color: isBone ? '#d6cbb8' : i % 2 === 0 ? '#8c1215' : '#570a0d',
          alpha: 0.96,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          drag: 4.5,
          kind: 'gib',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
        });
      }

      if (z.archetype === 'BRUTE' || isPlasma) {
        this.hitstopTimer = Math.max(this.hitstopTimer, isPlasma ? 0.036 : 0.048);
      }

      this.callouts.push({
        x: z.x,
        y: z.y - 12,
        text: `+${killPts}`,
        color: isPlasma ? '#48ff9e' : '#e5b25d',
        life: 0.85,
        maxLife: 0.85,
      });

      return true;
    }

    this.audio.playFleshHit(false, isCritical, this.getSpatialPos(z.x, z.y));
    return false;
  }

  private detonatePlasmaBolt(b: Bullet): void {
    const pos = this.getSpatialPos(b.x, b.y);
    if (b.isPlasma) {
      this.audio.playPlasmaExplosion(pos);
    } else {
      this.audio.playGrenadeExplosion(pos);
    }
    this.gore.stampImpactMark(b.x, b.y, b.isPlasma);

    const isPap = Boolean(b.isPackAPunched);
    const blastRgb: [number, number, number] = !b.isPlasma
      ? [255, 165, 65]
      : isPap
      ? [232, 70, 210]
      : [45, 255, 148];

    // Raycasted blast illumination
    this.transientLights.push({
      x: b.x,
      y: b.y,
      radius: 420,
      rgb: blastRgb,
      intensity: 1.35,
      life: 0.36,
      maxLife: 0.36,
      castShadows: true,
      isExplosion: true,
    });

    // Shockwave particles
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.2;
      const spd = 110 + Math.random() * 240;
      this.particles.push({
        x: b.x,
        y: b.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4.5,
        color: !b.isPlasma
          ? i % 2 === 0
            ? '#ff9d3b'
            : '#facc15'
          : isPap
          ? i % 2 === 0
            ? '#f472b6'
            : '#d946ef'
          : i % 2 === 0
          ? '#5cffad'
          : '#18c96e',
        alpha: 0.95,
        life: 0.24 + Math.random() * 0.22,
        maxLife: 0.46,
        drag: 5.2,
        kind: b.isPlasma ? 'plasma' : 'spark',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }

    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastEvent({
        type: 'FX_EXPLOSION',
        x: b.x,
        y: b.y,
        radius: b.splashRadius,
        isPlasma: b.isPlasma,
        isPackAPunched: isPap,
      });
    }

    // Secondary concussive shockwave shake scaled by proximity
    const distToPlayer = Math.hypot(b.x - this.player.x, b.y - this.player.y);
    addExplosionShakeImpulse(this.shakeState, distToPlayer, 560, 1.15);

    // Close-range self-splash danger (blocked by walls; PhD Flopper grants full immunity!)
    const hostHasPhd = computePerkModifiers(this.perksState.owned).hasPhdFlopper;
    if (
      !hostHasPhd &&
      distToPlayer < b.splashRadius * 0.65 &&
      this.player.hurtGrace <= 0 &&
      !hasWallBetween(this.map.grid, b.x, b.y, this.player.x, this.player.y)
    ) {
      this.hurtPlayer(12, b.x, b.y);
    }

    // Splash damage to all zombies in blast radius with unobstructed line-of-sight
    let plasmaKills = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - b.x;
      const dy = z.y - b.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= b.splashRadius + z.radius &&
        !hasWallBetween(this.map.grid, b.x, b.y, z.x, z.y)
      ) {
        const falloff = 1 - (dist / (b.splashRadius + z.radius)) * 0.45;
        const killed = this.damageZombie(
          z,
          b.splashDamage * falloff,
          Math.atan2(dy, dx),
          b.goreForce,
          b.isPlasma,
          false,
          undefined,
          b.ownerPeerId
        );
        if (killed) {
          plasmaKills += 1;
          this.zombies.splice(i, 1);
        }
      }
    }
    if (plasmaKills >= 2) {
      this.spawnBurst(b.x, b.y - 20, b.isPlasma ? 'ZAP-BOOM!' : 'KRA-KOOM!', '#fef08a', b.isPlasma ? '#18c96e' : '#f26419', true, 1.12);
    }

    this.damageBarrelsInRadius(b.x, b.y, b.splashRadius, b.ownerPeerId);
    this.handleSecretWallBlastAt(b.x, b.y, b.splashRadius);
  }

  private handleSecretWallBlastAt(x: number, y: number, radius: number): void {
    const broken = tryBlastSecretWalls(
      this.mapProgression,
      x,
      y,
      radius,
      this.map.grid
    );
    if (broken.length === 0) return;

    this.hasBlastedSecretWalls = true;
    for (let i = 0; i < broken.length; i++) {
      const wall = broken[i];
      patchMapCanvasTiles(this.map.mapCanvas, this.map.grid, wall.tiles);
      this.audio.playSecretWallBreak(this.getSpatialPos(wall.x, wall.y));
      this.emitCoOpAudio('SECRET_WALL', wall.x, wall.y);
      this.showStatusBanner(`SECRET DISCOVERED · ${wall.secretZoneName}`);
      this.transientLights.push({
        x: wall.x,
        y: wall.y,
        radius: 340,
        rgb: [250, 204, 21],
        intensity: 1.25,
        life: 0.7,
        maxLife: 0.7,
        castShadows: false,
      });
      for (let p = 0; p < 22; p++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 190;
        this.particles.push({
          x: wall.x + (Math.random() - 0.5) * wall.width * 0.7,
          y: wall.y + (Math.random() - 0.5) * wall.height * 0.7,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3.5 + Math.random() * 5,
          color: p % 2 === 0 ? '#646d75' : '#3d4248',
          alpha: 0.9,
          life: 0.45 + Math.random() * 0.4,
          maxLife: 0.85,
          drag: 4.2,
          kind: 'gib',
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 10,
        });
      }
    }
    this.map.segments = rebuildOccluderSegments(this.map.grid);
    computeFlowField(this.map.grid, this.player.x, this.player.y, this.flowField);
    this.pushHudSnapshot();
  }

  private isBlockedForBulletPoint(x: number, y: number): boolean {
    const tc = Math.floor(x / TILE_SIZE);
    const tr = Math.floor(y / TILE_SIZE);
    if (
      tc < 0 ||
      tc >= MAP_COLS ||
      tr < 0 ||
      tr >= MAP_ROWS ||
      isSolidForBullets(this.map.grid[tr][tc])
    ) {
      return true;
    }
    for (let i = 0; i < this.map.fires.length; i++) {
      const f = this.map.fires[i];
      if (f.solidRadius <= 0) continue;
      const dx = x - f.x;
      const dy = y - f.y;
      if (dx * dx + dy * dy <= f.solidRadius * f.solidRadius) {
        return true;
      }
    }
    return false;
  }

  private findWallOrBarrelAlongSegment(
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ): { x: number; y: number } | null {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 3));
    let lastSafeX = x0;
    let lastSafeY = y0;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = x0 + dx * t;
      const py = y0 + dy * t;
      if (this.isBlockedForBulletPoint(px, py)) {
        return { x: lastSafeX, y: lastSafeY };
      }
      lastSafeX = px;
      lastSafeY = py;
    }
    return null;
  }

  private spawnBallisticWallImpactFx(
    x: number,
    y: number,
    shotAngle: number,
    rgb: [number, number, number] = [255, 196, 110],
    isMetal = false
  ): void {
    this.audio.playWallImpact(isMetal, this.getSpatialPos(x, y));
    this.gore.stampImpactMark(x, y, false);
    this.transientLights.push({
      x: x - Math.cos(shotAngle) * 5,
      y: y - Math.sin(shotAngle) * 5,
      radius: 115,
      rgb,
      intensity: 0.78,
      life: 0.08,
      maxLife: 0.08,
      castShadows: false,
    });
    for (let k = 0; k < 6; k++) {
      const ra = shotAngle + Math.PI + (Math.random() - 0.5) * 1.45;
      const spd = 75 + Math.random() * 150;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ra) * spd,
        vy: Math.sin(ra) * spd,
        size: 1.8 + Math.random() * 1.6,
        color: '#ffd280',
        alpha: 0.92,
        life: 0.14 + Math.random() * 0.1,
        maxLife: 0.24,
        drag: 7,
        kind: 'spark',
        rotation: ra,
        vRot: 0,
        glow: true,
      });
    }
  }

  private triggerBulletWallImpact(b: Bullet): void {
    if (b.isPlasma || b.splashRadius > 0) {
      this.detonatePlasmaBolt(b);
      return;
    }
    this.spawnBallisticWallImpactFx(b.x, b.y, b.angle, b.lightRgb);
  }

  private tryKnifeMelee(): void {
    if (this.phase !== 'PLAYING' || this.isDowned || this.hostIsSpectating || this.knifeCooldown > 0) return;
    this.reloading = false;
    this.reloadTimer = 0;
    this.knifeCooldown = KNIFE_COOLDOWN;

    const { hits, fx } = performKnifeSlash(
      this.player.x,
      this.player.y,
      this.player.angle,
      this.zombies,
      this.map.grid
    );
    this.knifeSlashes.push(fx);
    this.audio.playKnifeSlash(hits.length > 0);
    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastEvent({
        type: 'FX_KNIFE',
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
        hit: hits.length > 0,
      });
    }
    if (hits.length > 0) {
      addDamageShakeImpulse(this.shakeState, 0.35);
      for (let i = 0; i < hits.length; i++) {
        const h = hits[i];
        const zIdx = this.zombies.findIndex((cand) => cand.id === h.zombieId);
        if (zIdx === -1) continue;
        const z = this.zombies[zIdx];
        const killed = this.damageZombie(
          z,
          KNIFE_DAMAGE,
          h.angle,
          1.4,
          false,
          true,
          Math.max(KNIFE_KILL_POINTS, z.pointsOnKill),
          'HOST'
        );
        if (killed) {
          this.zombies.splice(zIdx, 1);
        }
      }
    }
    this.pushHudSnapshot();
  }

  private handleGrenadeExplosion(
    ev: GrenadeExplosionEvent,
    cookedInHand: boolean,
    attackerPeerId?: string
  ): void {
    const pos = this.getSpatialPos(ev.x, ev.y);
    this.audio.playGrenadeExplosion(pos);
    this.gore.stampImpactMark(ev.x, ev.y, false);
    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastEvent({
        type: 'FX_EXPLOSION',
        x: ev.x,
        y: ev.y,
        radius: ev.radius,
        isPlasma: false,
        isPackAPunched: false,
      });
    }

    this.transientLights.push({
      x: ev.x,
      y: ev.y,
      radius: 440,
      rgb: [255, 160, 56],
      intensity: 1.45,
      life: 0.42,
      maxLife: 0.42,
      castShadows: true,
      isExplosion: true,
    });

    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * 2 * i) / 28 + (Math.random() - 0.5) * 0.25;
      const spd = 120 + Math.random() * 260;
      this.particles.push({
        x: ev.x,
        y: ev.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#ff9d3b' : '#fde047',
        alpha: 0.95,
        life: 0.26 + Math.random() * 0.25,
        maxLife: 0.51,
        drag: 5.0,
        kind: 'spark',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }

    const distToPlayer = cookedInHand ? 0 : Math.hypot(ev.x - this.player.x, ev.y - this.player.y);
    addExplosionShakeImpulse(this.shakeState, distToPlayer, 620, 1.35);

    const hostHasPhd = computePerkModifiers(this.perksState.owned).hasPhdFlopper;
    if (
      !hostHasPhd &&
      (!attackerPeerId || attackerPeerId === 'HOST') &&
      (cookedInHand || distToPlayer < ev.radius * 0.72) &&
      !hasWallBetween(this.map.grid, ev.x, ev.y, this.player.x, this.player.y)
    ) {
      const selfDmg = cookedInHand
        ? 65
        : Math.round(35 * Math.max(0.2, 1 - distToPlayer / ev.radius));
      this.hurtPlayer(selfDmg, ev.x, ev.y);
    }
    if (attackerPeerId && attackerPeerId !== 'HOST') {
      const thrower = this.coopClients.get(attackerPeerId);
      const clientHasPhd = thrower ? computePerkModifiers(thrower.perks).hasPhdFlopper : false;
      if (thrower && !clientHasPhd && !thrower.isDowned && !thrower.isSpectating) {
        const dClient = cookedInHand ? 0 : Math.hypot(ev.x - thrower.x, ev.y - thrower.y);
        if (
          (cookedInHand || dClient < ev.radius * 0.72) &&
          !hasWallBetween(this.map.grid, ev.x, ev.y, thrower.x, thrower.y)
        ) {
          const selfDmg = cookedInHand
            ? 65
            : Math.round(35 * Math.max(0.2, 1 - dClient / ev.radius));
          this.hurtClientActor(thrower, selfDmg, ev.x, ev.y);
        }
      }
    }

    let grenadeKills = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - ev.x;
      const dy = z.y - ev.y;
      const dist = Math.hypot(dx, dy);
      if (
        dist <= ev.radius + z.radius &&
        !hasWallBetween(this.map.grid, ev.x, ev.y, z.x, z.y)
      ) {
        const falloff = 1 - (dist / (ev.radius + z.radius)) * 0.55;
        const dmg = ev.maxDamage * falloff;
        const killed = this.damageZombie(
          z,
          dmg,
          Math.atan2(dy, dx),
          2.1,
          false,
          false,
          undefined,
          attackerPeerId
        );
        if (killed) {
          grenadeKills += 1;
          this.zombies.splice(i, 1);
        } else if (shouldBecomeCrawler(z, dmg, this.wave)) {
          z.isCrawler = true;
          z.speed *= 0.38;
        }
      }
    }
    this.spawnBurst(
      ev.x,
      ev.y - 20,
      grenadeKills >= 3 ? 'KRA-KOOM!' : 'BOOM!',
      '#fef08a',
      '#f26419',
      grenadeKills >= 2,
      grenadeKills >= 3 ? 1.2 : 0.95
    );
    if (grenadeKills >= 3 && this.networkRole === 'SOLO') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
    }

    this.damageBarrelsInRadius(ev.x, ev.y, ev.radius, attackerPeerId);
    this.handleSecretWallBlastAt(ev.x, ev.y, ev.radius);
  }

  // =========================================================================
  // SPRINT 11 "NEON OVERDRIVE" HELPERS
  // =========================================================================

  private spawnBurst(
    x: number,
    y: number,
    text: string,
    fillColor: string,
    accentColor: string,
    peak: boolean,
    scale?: number
  ): void {
    this.nextBurstId = spawnComicBurst(this.comicBursts, this.nextBurstId, this.comicBurstMode, {
      x,
      y,
      text,
      fillColor,
      accentColor,
      peak,
      scale,
    });
  }

  private emitElementalFx(
    kind: 'DEAD_WIRE' | 'BLAST_FURNACE' | 'CRYO_FREEZE' | 'BRAIN_ROT' | 'ELECTRIC_CHERRY' | 'PHD_FLOPPER',
    x: number,
    y: number,
    radius: number,
    color: string,
    arcs?: Array<{ x0: number; y0: number; x1: number; y1: number }>
  ): void {
    this.shockwaveRings.push({
      x,
      y,
      radius: radius * 0.18,
      maxRadius: radius,
      color,
      life: 0.34,
      maxLife: 0.34,
    });
    if (arcs) {
      for (let i = 0; i < arcs.length; i++) {
        const a = arcs[i];
        this.elementalArcs.push({
          x0: a.x0,
          y0: a.y0,
          x1: a.x1,
          y1: a.y1,
          color,
          width: 2.6,
          life: 0.22,
          maxLife: 0.22,
        });
      }
    }
    if (this.networkRole === 'COOP_HOST') {
      this.transport.broadcastEvent({
        type: 'FX_ELEMENTAL',
        kind,
        x,
        y,
        radius,
        color,
        arcs,
      });
    }
  }

  private damageBarrelsInRadius(
    x: number,
    y: number,
    radius: number,
    attackerPeerId?: string,
    excludeBarrelId?: string
  ): void {
    for (let i = 0; i < this.explosiveBarrels.length; i++) {
      const b = this.explosiveBarrels[i];
      if (b.state === 'EXPLODED' || b.id === excludeBarrelId) continue;
      if (Math.hypot(b.x - x, b.y - y) <= radius + b.radius) {
        const res = damageExplosiveBarrel(b, 999, true);
        if (res === 'DETONATED') {
          this.detonateExplosiveBarrel(b, attackerPeerId);
        }
      }
    }
  }

  private detonateExplosiveBarrel(
    barrel: ExplosiveBarrelEntity,
    attackerPeerId?: string
  ): void {
    const pos = this.getSpatialPos(barrel.x, barrel.y);
    this.audio.playCustomExplosion(pos, 1.0);
    this.emitCoOpAudio('BARREL_EXPLODE', barrel.x, barrel.y);
    this.gore.stampImpactMark(barrel.x, barrel.y, false);
    this.napalmPools.push(createNapalmPool(this.nextEntityId++, barrel.x, barrel.y));

    this.transientLights.push({
      x: barrel.x,
      y: barrel.y,
      radius: 440,
      rgb: [255, 130, 38],
      intensity: 1.5,
      life: 0.45,
      maxLife: 0.45,
      castShadows: true,
      isExplosion: true,
    });
    for (let i = 0; i < 26; i++) {
      const a = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.25;
      const spd = 110 + Math.random() * 260;
      this.particles.push({
        x: barrel.x,
        y: barrel.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.2 + Math.random() * 4.5,
        color: i % 2 === 0 ? '#f97316' : '#fde047',
        alpha: 0.95,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        drag: 4.8,
        kind: 'spark',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }
    this.emitElementalFx('BLAST_FURNACE', barrel.x, barrel.y, 175, '#f97316');

    const distToPlayer = Math.hypot(barrel.x - this.player.x, barrel.y - this.player.y);
    addExplosionShakeImpulse(this.shakeState, distToPlayer, 640, 1.35);

    const hostHasPhd = computePerkModifiers(this.perksState.owned).hasPhdFlopper;
    if (
      !hostHasPhd &&
      distToPlayer < 125 &&
      !hasWallBetween(this.map.grid, barrel.x, barrel.y, this.player.x, this.player.y)
    ) {
      this.hurtPlayer(28, barrel.x, barrel.y);
    }

    let barrelKills = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - barrel.x;
      const dy = z.y - barrel.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 175 + z.radius && !hasWallBetween(this.map.grid, barrel.x, barrel.y, z.x, z.y)) {
        const falloff = 1 - (dist / (175 + z.radius)) * 0.45;
        const killed = this.damageZombie(
          z,
          420 * falloff,
          Math.atan2(dy, dx),
          2.2,
          false,
          false,
          undefined,
          attackerPeerId
        );
        if (killed) {
          barrelKills += 1;
          this.zombies.splice(i, 1);
        }
      }
    }

    this.spawnBurst(
      barrel.x,
      barrel.y - 22,
      barrelKills >= 2 ? 'KRA-KOOM!' : 'KABOOM!',
      '#fef08a',
      '#dc2626',
      true,
      1.2
    );
    if (barrelKills >= 2 && this.networkRole === 'SOLO') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.034);
    }

    this.damageBarrelsInRadius(barrel.x, barrel.y, 175, attackerPeerId, barrel.id);
    this.handleSecretWallBlastAt(barrel.x, barrel.y, 175);
  }

  private triggerElectricCherryBurst(
    x: number,
    y: number,
    emptyRatio: number,
    ownerPeerId: string
  ): void {
    const radius = 115 + emptyRatio * 85;
    const damage = 110 + emptyRatio * 185;
    const pos = this.getSpatialPos(x, y);
    this.audio.playElectricCherryBurst(pos);
    this.emitCoOpAudio('ELECTRIC_CHERRY', x, y);

    const arcs: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
    let hitCount = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dist = Math.hypot(z.x - x, z.y - y);
      if (dist > radius + z.radius) continue;
      if (hasWallBetween(this.map.grid, x, y, z.x, z.y)) continue;
      hitCount += 1;
      z.electricStunTimer = Math.max(z.electricStunTimer ?? 0, z.isBoss ? 1.1 : 2.8);
      arcs.push({ x0: x, y0: y, x1: z.x, y1: z.y });
      const killed = this.damageZombie(
        z,
        damage,
        Math.atan2(z.y - y, z.x - x),
        1.25,
        true,
        false,
        undefined,
        ownerPeerId
      );
      if (killed) {
        this.zombies.splice(i, 1);
      }
    }

    this.emitElementalFx('ELECTRIC_CHERRY', x, y, radius, '#38bdf8', arcs);
    this.transientLights.push({
      x,
      y,
      radius: radius * 1.4,
      rgb: [56, 189, 248],
      intensity: 1.35,
      life: 0.3,
      maxLife: 0.3,
      castShadows: false,
    });
    if (hitCount > 0) {
      this.spawnBurst(x, y - 24, 'ZAP!', '#e0f2fe', '#0284c7', hitCount >= 3, 1.05);
    }
  }

  private triggerPhdFlopperDiveBoom(
    x: number,
    y: number,
    ownerPeerId: string
  ): void {
    const radius = 175;
    const pos = this.getSpatialPos(x, y);
    this.audio.playPhdFlopperBoom(pos);
    this.emitCoOpAudio('PHD_BOOM', x, y);
    this.emitElementalFx('PHD_FLOPPER', x, y, radius, '#a855f7');
    addExplosionShakeImpulse(this.shakeState, Math.hypot(x - this.player.x, y - this.player.y), 560, 1.2);

    this.transientLights.push({
      x,
      y,
      radius: 360,
      rgb: [168, 85, 247],
      intensity: 1.45,
      life: 0.42,
      maxLife: 0.42,
      castShadows: false,
      isExplosion: true,
    });
    for (let i = 0; i < 22; i++) {
      const a = (Math.PI * 2 * i) / 22;
      const spd = 120 + Math.random() * 210;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? '#c084fc' : '#f472b6',
        alpha: 0.95,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
        drag: 5.0,
        kind: 'plasma',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }

    let diveKills = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - x;
      const dy = z.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + z.radius && !hasWallBetween(this.map.grid, x, y, z.x, z.y)) {
        const falloff = 1 - (dist / (radius + z.radius)) * 0.4;
        const killed = this.damageZombie(
          z,
          550 * falloff,
          Math.atan2(dy, dx),
          2.2,
          true,
          false,
          undefined,
          ownerPeerId
        );
        if (killed) {
          diveKills += 1;
          this.zombies.splice(i, 1);
        }
      }
    }

    this.spawnBurst(x, y - 26, 'KRA-KOOM!', '#f5d0fe', '#9333ea', true, 1.24);
    if (diveKills >= 2 && this.networkRole === 'SOLO') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.034);
    }
    this.damageBarrelsInRadius(x, y, radius, ownerPeerId);
    this.handleSecretWallBlastAt(x, y, radius);
  }

  private tryProcElementalAmmoMod(
    mod: ElementalAmmoMod,
    weaponId: WeaponId,
    target: Zombie,
    ownerPeerId: string
  ): void {
    const cooldowns =
      ownerPeerId === 'HOST'
        ? this.ammoModCooldowns
        : this.coopClients.get(ownerPeerId)?.ammoModCooldowns;
    if (!cooldowns) return;
    if ((cooldowns[weaponId] ?? 0) > 0) return;

    const meta = ELEMENTAL_MOD_META[mod];
    cooldowns[weaponId] = meta.cooldownSec;

    const pos = this.getSpatialPos(target.x, target.y);
    this.audio.playElementalModProc(mod, pos);
    this.emitCoOpAudio('ELEMENTAL_PROC', target.x, target.y, mod);
    this.spawnBurst(target.x, target.y - 24, meta.burstWord, '#ffffff', meta.color, true, 1.12);

    this.transientLights.push({
      x: target.x,
      y: target.y,
      radius: 260,
      rgb: meta.rgb,
      intensity: 1.3,
      life: 0.36,
      maxLife: 0.36,
      castShadows: false,
    });

    if (mod === 'DEAD_WIRE') {
      const chainTargets: Zombie[] = [target];
      let prev = target;
      const arcs: Array<{ x0: number; y0: number; x1: number; y1: number }> = [];
      for (let hop = 0; hop < 3; hop++) {
        let best: Zombie | null = null;
        let bestDist = 215;
        for (let i = 0; i < this.zombies.length; i++) {
          const cand = this.zombies[i];
          if (cand.hp <= 0 || chainTargets.includes(cand)) continue;
          const d = Math.hypot(cand.x - prev.x, cand.y - prev.y);
          if (d < bestDist) {
            bestDist = d;
            best = cand;
          }
        }
        if (!best) break;
        arcs.push({ x0: prev.x, y0: prev.y, x1: best.x, y1: best.y });
        chainTargets.push(best);
        prev = best;
      }
      this.emitElementalFx('DEAD_WIRE', target.x, target.y, 160, meta.color, arcs);
      for (let i = 0; i < chainTargets.length; i++) {
        const cz = chainTargets[i];
        cz.electricStunTimer = Math.max(cz.electricStunTimer ?? 0, cz.isBoss ? 1.2 : 3.2);
        const dmg = cz.isBoss ? 220 : Math.max(420, cz.maxHp * 0.9);
        const killed = this.damageZombie(cz, dmg, 0, 1.5, true, true, undefined, ownerPeerId);
        if (killed) {
          const idx = this.zombies.findIndex((c) => c.id === cz.id);
          if (idx !== -1) this.zombies.splice(idx, 1);
        }
      }
    } else if (mod === 'BLAST_FURNACE') {
      this.emitElementalFx('BLAST_FURNACE', target.x, target.y, 165, meta.color);
      for (let i = 0; i < this.zombies.length; i++) {
        const cz = this.zombies[i];
        if (Math.hypot(cz.x - target.x, cz.y - target.y) <= 165 + cz.radius) {
          cz.burnTimer = Math.max(cz.burnTimer ?? 0, 4.5);
          cz.burnTickTimer = 0.2;
          cz.isBurning = true;
        }
      }
    } else if (mod === 'CRYO_FREEZE') {
      this.emitElementalFx('CRYO_FREEZE', target.x, target.y, 155, meta.color);
      for (let i = 0; i < this.zombies.length; i++) {
        const cz = this.zombies[i];
        if (Math.hypot(cz.x - target.x, cz.y - target.y) <= 155 + cz.radius) {
          cz.frozenTimer = Math.max(cz.frozenTimer ?? 0, cz.isBoss ? 2.6 : 5.2);
        }
      }
    } else if (mod === 'BRAIN_ROT') {
      this.emitElementalFx('BRAIN_ROT', target.x, target.y, 125, meta.color);
      if (!target.isBoss) {
        target.turnedTimer = 12.0;
        target.hp = Math.max(target.hp, target.maxHp * 1.5);
      } else {
        this.damageZombie(target, 320, 0, 1.4, true, true, undefined, ownerPeerId);
      }
    }
  }

  private tryThrowMonkeyBomb(): void {
    if (!this.monkeyBombsUnlocked || this.monkeyBombsCount <= 0) {
      if (this.monkeyBombsUnlocked) {
        this.showStatusBanner('NO MONKEY BOMBS LEFT — FIND MAX AMMO');
      }
      return;
    }
    this.monkeyBombsCount -= 1;
    const upgraded = Boolean(this.weapons[this.activeWeaponId]?.packAPunched);
    const monkey = spawnMonkeyBomb(
      this.nextEntityId++,
      this.player.x + Math.cos(this.player.angle) * 18,
      this.player.y + Math.sin(this.player.angle) * 18,
      this.player.angle,
      upgraded,
      'HOST'
    );
    this.monkeyBombs.push(monkey);
    const pos = this.getSpatialPos(monkey.x, monkey.y);
    this.audio.playMonkeyThrow(upgraded, pos);
    this.emitCoOpAudio('MONKEY_THROW', monkey.x, monkey.y, upgraded ? 'UPG' : '');
    this.pushHudSnapshot();
  }

  private tryThrowMonkeyBombForClient(actor: CoOpClientActor): void {
    if (!actor.monkeyBombsUnlocked || actor.monkeyBombs <= 0) return;
    actor.monkeyBombs -= 1;
    const upgraded = Boolean(actor.weapons[actor.activeWeaponId]?.packAPunched);
    const monkey = spawnMonkeyBomb(
      this.nextEntityId++,
      actor.x + Math.cos(actor.angle) * 18,
      actor.y + Math.sin(actor.angle) * 18,
      actor.angle,
      upgraded,
      actor.peerId
    );
    this.monkeyBombs.push(monkey);
    const pos = this.getSpatialPos(monkey.x, monkey.y);
    this.audio.playMonkeyThrow(upgraded, pos);
    this.emitCoOpAudio('MONKEY_THROW', monkey.x, monkey.y, upgraded ? 'UPG' : '');
  }

  private handleMonkeyBombExplosion(exp: {
    id: number;
    x: number;
    y: number;
    radius: number;
    maxDamage: number;
    upgraded: boolean;
    ownerPeerId?: string;
  }): void {
    const pos = this.getSpatialPos(exp.x, exp.y);
    this.audio.playMonkeyExplode(exp.id, exp.upgraded, pos);
    this.emitCoOpAudio('MONKEY_EXPLODE', exp.x, exp.y, `${exp.id}:${exp.upgraded ? '1' : '0'}`);
    this.gore.stampImpactMark(exp.x, exp.y, exp.upgraded);

    this.transientLights.push({
      x: exp.x,
      y: exp.y,
      radius: 520,
      rgb: exp.upgraded ? [192, 132, 252] : [255, 165, 56],
      intensity: 1.65,
      life: 0.52,
      maxLife: 0.52,
      castShadows: true,
      isExplosion: true,
    });
    for (let i = 0; i < 34; i++) {
      const a = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.2;
      const spd = 130 + Math.random() * 290;
      this.particles.push({
        x: exp.x,
        y: exp.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 3.4 + Math.random() * 4.8,
        color: exp.upgraded
          ? i % 2 === 0
            ? '#c084fc'
            : '#f0abfc'
          : i % 2 === 0
            ? '#f97316'
            : '#fef08a',
        alpha: 0.96,
        life: 0.3 + Math.random() * 0.26,
        maxLife: 0.56,
        drag: 4.5,
        kind: exp.upgraded ? 'plasma' : 'spark',
        rotation: a,
        vRot: 0,
        glow: true,
      });
    }
    this.emitElementalFx(
      exp.upgraded ? 'PHD_FLOPPER' : 'BLAST_FURNACE',
      exp.x,
      exp.y,
      exp.radius,
      exp.upgraded ? '#c084fc' : '#f59e0b'
    );

    const distToPlayer = Math.hypot(exp.x - this.player.x, exp.y - this.player.y);
    addExplosionShakeImpulse(this.shakeState, distToPlayer, 720, 1.5);

    let monkeyKills = 0;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      const dx = z.x - exp.x;
      const dy = z.y - exp.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= exp.radius + z.radius && !hasWallBetween(this.map.grid, exp.x, exp.y, z.x, z.y)) {
        const falloff = 1 - (dist / (exp.radius + z.radius)) * 0.35;
        const killed = this.damageZombie(
          z,
          exp.maxDamage * falloff,
          Math.atan2(dy, dx),
          2.6,
          exp.upgraded,
          false,
          undefined,
          exp.ownerPeerId
        );
        if (killed) {
          monkeyKills += 1;
          this.zombies.splice(i, 1);
        }
      }
    }

    this.spawnBurst(
      exp.x,
      exp.y - 26,
      monkeyKills >= 4 ? 'MEGA-BOOM!' : 'KRA-KOOM!',
      '#fef08a',
      exp.upgraded ? '#9333ea' : '#dc2626',
      true,
      1.3
    );
    if (monkeyKills >= 2 && this.networkRole === 'SOLO') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.038);
    }

    this.damageBarrelsInRadius(exp.x, exp.y, exp.radius, exp.ownerPeerId);
    this.handleSecretWallBlastAt(exp.x, exp.y, exp.radius);
  }

  private triggerTacticalPing(
    ownerPeerId: string,
    ownerName: string,
    color: string,
    worldX: number,
    worldY: number
  ): void {
    const resolved = resolveContextualPing(worldX, worldY, {
      doors: this.mapProgression.doors,
      fuses: this.mapProgression.fuses,
      perks: this.perksState.machines,
      mysteryBoxSpots: this.mysteryBoxState.spots,
      packAPunch: this.packAPunchMachine,
      zombies: this.zombies,
    });
    // Replace any existing ping from the same player so each player owns 1 crisp ping
    for (let i = this.tacticalPings.length - 1; i >= 0; i--) {
      if (this.tacticalPings[i].ownerPeerId === ownerPeerId) {
        this.tacticalPings.splice(i, 1);
      }
    }
    const ownerSlot =
      ownerPeerId === 'HOST' ? 0 : (this.coopClients.get(ownerPeerId)?.slot ?? 0);
    this.tacticalPings.push({
      id: this.nextEntityId++,
      x: resolved.x,
      y: resolved.y,
      kind: resolved.kind,
      label: resolved.label,
      ownerName,
      ownerSlot,
      ownerPeerId,
      color: resolved.kind === 'BOSS' ? '#ef4444' : color,
      life: TACTICAL_PING_TTL,
      maxLife: TACTICAL_PING_TTL,
    });
    this.audio.playTacticalPing(this.getSpatialPos(resolved.x, resolved.y));
    this.emitCoOpAudio('TACTICAL_PING', resolved.x, resolved.y);
    this.pushHudSnapshot();
  }

  private hurtPlayer(amount: number, sourceX?: number, sourceY?: number): void {
    if (
      this.player.hurtGrace > 0 ||
      (this.phase !== 'PLAYING' && !(this.isCoOp() && this.phase === 'PAUSED')) ||
      this.isDowned ||
      this.hostIsSpectating
    ) {
      return;
    }
    this.player.hp = Math.max(0, this.player.hp - amount);
    this.player.hurtGrace = 0.58;
    this.player.timeSinceHurt = 0;
    this.damageFlash = 1.0;
    this.player.flashlightFlicker = 0.25;
    this.audio.playPlayerHurt();

    if (sourceX !== undefined && sourceY !== undefined) {
      this.damageIndicators.push({
        id: this.nextEntityId++,
        angleRad: Math.atan2(sourceY - this.player.y, sourceX - this.player.x),
        alpha: 1.0,
      });
      if (this.damageIndicators.length > 6) {
        this.damageIndicators.shift();
      }
    }

    // Heavy damage camera & HUD slam
    addDamageShakeImpulse(this.shakeState, 1.0);

    if (this.player.hp <= 0) {
      if (this.networkRole === 'COOP_HOST') {
        this.isDowned = true;
        this.hostDowns += 1;
        this.hostBleedoutTimer = 45;
        this.hostReviveProgress = 0;
        this.perksState.owned = [];
        this.player.hp = 1;
        this.player.maxHp = 100;
        this.player.hurtGrace = 1.5;
        this.reloading = false;
        this.reloadTimer = 0;
        this.grenadesState.cooking = false;
        this.grenadesState.cookTimer = 0;
        this.downedSavedWeaponId = this.activeWeaponId;
        this.downedHadM1911 = this.loadout.includes('M1911');
        this.downedSavedM1911 = { ...this.weapons.M1911 };
        this.weapons.M1911.unlocked = true;
        this.weapons.M1911.ammoInMag = Math.max(
          this.weapons.M1911.ammoInMag,
          WEAPONS.M1911.magSize
        );
        this.activeWeaponId = 'M1911';
        this.audio.playRevive('DOWN');
        this.emitCoOpAudio('REVIVE', this.player.x, this.player.y, 'DOWN');
        this.showStatusBanner('DOWNED — 45s BLEEDOUT! HOLD F NEAR A TEAMMATE!');
        this.checkAllPlayersDowned();
      } else if (consumeQuickReviveOnDown(this.perksState)) {
        this.isDowned = true;
        this.reviveTimer = this.reviveDuration;
        this.player.hp = 1;
        this.player.maxHp = 100;
        this.player.hurtGrace = this.reviveDuration + 0.5;
        this.reloading = false;
        this.reloadTimer = 0;
        this.grenadesState.cooking = false;
        this.grenadesState.cookTimer = 0;
        this.downedSavedWeaponId = this.activeWeaponId;
        this.downedHadM1911 = this.loadout.includes('M1911');
        this.downedSavedM1911 = { ...this.weapons.M1911 };
        this.weapons.M1911.unlocked = true;
        this.weapons.M1911.ammoInMag = Math.max(
          this.weapons.M1911.ammoInMag,
          WEAPONS.M1911.magSize
        );
        this.activeWeaponId = 'M1911';
        this.audio.playRevive('DOWN');
        this.showStatusBanner('DOWNED · QUICK REVIVE ACTIVE!');
      } else {
        this.mapOpen = false;
        this.phase = 'GAME_OVER';
        this.saveBestWave(this.wave);
        clearControlsBuffer(this.controls);
        this.audio.setBrownoutLoop(false);
        this.audio.stopAllMonkeyAudio();
        this.audio.playGameOver();
      }
    }
    this.pushHudSnapshot();
  }

  private hurtClientActor(
    actor: CoOpClientActor,
    amount: number,
    _sourceX?: number,
    _sourceY?: number
  ): void {
    if (actor.hurtGrace > 0 || actor.isDowned || actor.isSpectating) return;
    actor.hp = Math.max(0, actor.hp - amount);
    actor.hurtGrace = 0.58;
    actor.timeSinceHurt = 0;
    actor.damageFlash = 1.0;
    actor.flashlightFlicker = 0.25;
    if (actor.hp <= 0) {
      actor.isDowned = true;
      actor.downs += 1;
      actor.bleedoutTimer = 45;
      actor.reviveProgress = 0;
      actor.perks = [];
      actor.hp = 1;
      actor.maxHp = 100;
      actor.hurtGrace = 1.5;
      actor.reloading = false;
      actor.reloadTimer = 0;
      actor.grenadesState.cooking = false;
      actor.grenadesState.cookTimer = 0;
      actor.downedSavedWeaponId = actor.activeWeaponId;
      actor.downedHadM1911 = actor.loadout.includes('M1911');
      actor.downedSavedM1911 = { ...actor.weapons.M1911 };
      actor.weapons.M1911.unlocked = true;
      actor.weapons.M1911.ammoInMag = Math.max(
        actor.weapons.M1911.ammoInMag,
        WEAPONS.M1911.magSize
      );
      actor.activeWeaponId = 'M1911';
      actor.statusBanner = 'DOWNED — AWAITING REVIVE!';
      actor.statusBannerTimer = 2.6;
      this.audio.playRevive('DOWN');
      this.emitCoOpAudio('REVIVE', actor.x, actor.y, 'DOWN');
      this.showStatusBanner(`${actor.name} IS DOWN!`);
      this.checkAllPlayersDowned();
    }
  }

  private checkAllPlayersDowned(): void {
    if (this.networkRole !== 'COOP_HOST') return;
    if (this.phase === 'GAME_OVER' || this.phase === 'VICTORY') return;
    const standing = this.getStandingTargets();
    if (standing.length === 0) {
      this.mapOpen = false;
      this.phase = 'GAME_OVER';
      this.saveBestWave(this.wave);
      clearControlsBuffer(this.controls);
      this.audio.setBrownoutLoop(false);
      this.audio.stopAllMonkeyAudio();
      this.audio.playGameOver();
      this.emitCoOpAudio('GAME_OVER');
      this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
    }
  }

  private pushRadialZombieKnockback(x: number, y: number, radius: number): void {
    for (let zi = 0; zi < this.zombies.length; zi++) {
      const z = this.zombies[zi];
      const dx = z.x - x;
      const dy = z.y - y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 0.1) {
        z.vx += (dx / d) * 320;
        z.vy += (dy / d) * 320;
        z.stagger = Math.max(z.stagger, 0.85);
      }
    }
  }

  private completeHostRevive(): void {
    this.isDowned = false;
    this.hostBleedoutTimer = 45;
    this.hostReviveProgress = 0;
    this.player.hp = 100;
    this.player.maxHp = 100;
    this.player.hurtGrace = 2.6;
    if (!this.downedHadM1911 && this.downedSavedM1911) {
      this.weapons.M1911 = this.downedSavedM1911;
    }
    this.activeWeaponId = this.loadout.includes(this.downedSavedWeaponId)
      ? this.downedSavedWeaponId
      : this.loadout[0] ?? 'M1911';
    this.reloading = false;
    this.reloadTimer = 0;
    this.pushRadialZombieKnockback(this.player.x, this.player.y, 160);
    this.audio.playRevive('REVIVE');
    this.emitCoOpAudio('REVIVE', this.player.x, this.player.y, 'REVIVE');
    this.showStatusBanner('REVIVED!');
  }

  private completeClientRevive(actor: CoOpClientActor): void {
    actor.isDowned = false;
    actor.bleedoutTimer = 45;
    actor.reviveProgress = 0;
    actor.hp = 100;
    actor.maxHp = 100;
    actor.hurtGrace = 2.6;
    if (!actor.downedHadM1911 && actor.downedSavedM1911) {
      actor.weapons.M1911 = actor.downedSavedM1911;
    }
    actor.activeWeaponId = actor.loadout.includes(actor.downedSavedWeaponId)
      ? actor.downedSavedWeaponId
      : actor.loadout[0] ?? 'M1911';
    actor.reloading = false;
    actor.reloadTimer = 0;
    this.pushRadialZombieKnockback(actor.x, actor.y, 160);
    this.audio.playRevive('REVIVE');
    this.emitCoOpAudio('REVIVE', actor.x, actor.y, 'REVIVE');
  }

  private updateCoOpDownedAndRevives(dt: number): void {
    if (this.networkRole !== 'COOP_HOST') return;

    const hostHoldingInteract =
      (this.controls.keysHeld.has('KeyF') || this.controls.keysHeld.has('KeyE')) &&
      !this.mapOpen &&
      this.phase === 'PLAYING';

    const revivers: Array<{
      peerId: string;
      name: string;
      x: number;
      y: number;
      hasQuickRevive: boolean;
      isHost: boolean;
      actor?: CoOpClientActor;
    }> = [];

    if (!this.isDowned && !this.hostIsSpectating && hostHoldingInteract) {
      revivers.push({
        peerId: 'HOST',
        name: this.coopLobby.players.find((p) => p.slot === 0)?.name ?? 'PLAYER 1',
        x: this.player.x,
        y: this.player.y,
        hasQuickRevive: this.perksState.owned.includes('QUICK_REVIVE'),
        isHost: true,
      });
    }
    for (const actor of this.coopClients.values()) {
      if (!actor.isDowned && !actor.isSpectating && actor.lastInput.interactHeld) {
        revivers.push({
          peerId: actor.peerId,
          name: actor.name,
          x: actor.x,
          y: actor.y,
          hasQuickRevive: actor.perks.includes('QUICK_REVIVE'),
          isHost: false,
          actor,
        });
      }
    }

    if (this.isDowned && !this.hostIsSpectating) {
      const activeReviver = revivers.find(
        (r) => !r.isHost && Math.hypot(r.x - this.player.x, r.y - this.player.y) <= 78
      );
      if (activeReviver) {
        const revTime = activeReviver.hasQuickRevive ? 1.8 : 3.5;
        this.hostReviveProgress = Math.min(1, this.hostReviveProgress + dt / revTime);
        if (this.hostReviveProgress >= 1) {
          this.completeHostRevive();
          if (activeReviver.actor) {
            activeReviver.actor.revives += 1;
            activeReviver.actor.points += 100;
            activeReviver.actor.totalPointsEarned += 100;
            activeReviver.actor.statusBanner = 'REVIVED TEAMMATE! +100 PTS';
            activeReviver.actor.statusBannerTimer = 2.0;
          }
        }
      } else {
        this.hostReviveProgress = Math.max(0, this.hostReviveProgress - dt * 0.5);
        this.hostBleedoutTimer -= dt;
        if (this.hostBleedoutTimer <= 0) {
          this.isDowned = false;
          this.hostIsSpectating = true;
          this.player.hp = 0;
          this.showStatusBanner('BLED OUT — SPECTATING TEAMMATES (RESPAWN NEXT ROUND)');
          this.checkAllPlayersDowned();
        }
      }
    }

    for (const target of this.coopClients.values()) {
      if (!target.isDowned || target.isSpectating) continue;
      const activeReviver = revivers.find(
        (r) => r.peerId !== target.peerId && Math.hypot(r.x - target.x, r.y - target.y) <= 78
      );
      if (activeReviver) {
        const revTime = activeReviver.hasQuickRevive ? 1.8 : 3.5;
        target.reviveProgress = Math.min(1, target.reviveProgress + dt / revTime);
        if (target.reviveProgress >= 1) {
          this.completeClientRevive(target);
          if (activeReviver.isHost) {
            this.hostRevives += 1;
            this.addPoints(100);
            this.showStatusBanner(`REVIVED ${target.name}! +100 PTS`);
          } else if (activeReviver.actor) {
            activeReviver.actor.revives += 1;
            activeReviver.actor.points += 100;
            activeReviver.actor.totalPointsEarned += 100;
            activeReviver.actor.statusBanner = `REVIVED ${target.name}! +100 PTS`;
            activeReviver.actor.statusBannerTimer = 2.0;
          }
        }
      } else {
        target.reviveProgress = Math.max(0, target.reviveProgress - dt * 0.5);
        target.bleedoutTimer -= dt;
        if (target.bleedoutTimer <= 0) {
          target.isDowned = false;
          target.isSpectating = true;
          target.hp = 0;
          target.statusBanner = 'BLED OUT — SPECTATING';
          target.statusBannerTimer = 3.0;
          this.showStatusBanner(`${target.name} BLED OUT`);
          this.checkAllPlayersDowned();
        }
      }
    }
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = Math.min(Math.max(rawDt, 0.0001), 0.05);
    this.elapsed += dt;

    if (this.phase === 'TITLE_MENU') {
      this.updateTitleBackdrop(dt);
      this.render();
    } else if (this.networkRole === 'COOP_CLIENT') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        this.updateClientPlaying(dt);
      } else {
        this.updateRecoilSprings(dt);
      }
      this.render();
    } else if (
      (this.phase === 'PLAYING' && (!this.mapOpen || this.isCoOp())) ||
      (this.phase === 'PAUSED' && this.isCoOp())
    ) {
      if (this.hitstopTimer > 0 && !this.isCoOp()) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.updateRecoilSprings(dt);
      } else {
        this.hitstopTimer = 0;
        this.updatePlaying(dt);
      }
      this.render();
    } else {
      // PAUSED or GAME_OVER: keep rendering frozen frame smoothly
      this.updateRecoilSprings(dt);
      this.render();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  private updateTitleBackdrop(dt: number): void {
    // Slow brooding pan around Cellblock D rotunda & North cellbars
    const cx = this.map.playerStart.x + Math.sin(this.elapsed * 0.22) * 190;
    const cy = this.map.playerStart.y - 95 + Math.cos(this.elapsed * 0.16) * 115;
    this.camX = cx - this.viewWidth / 2;
    this.camY = cy - this.viewHeight / 2;
    this.updateDust(dt);
  }

  private updateDust(dt: number): void {
    for (let i = 0; i < this.dustMotes.length; i++) {
      const m = this.dustMotes[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.x < 0) m.x += MAP_WIDTH;
      else if (m.x > MAP_WIDTH) m.x -= MAP_WIDTH;
      if (m.y < 0) m.y += MAP_HEIGHT;
      else if (m.y > MAP_HEIGHT) m.y -= MAP_HEIGHT;
    }
  }

  private updateRecoilSprings(dt: number): void {
    const out = stepCameraShake(this.shakeState, this.camX, this.camY, dt);
    this.lastShakeOutput = out;
    // Direct 60fps DOM transform callback (zero React re-renders!)
    this.callbacks.onRecoilFrame(out.hudOffX, out.hudOffY, out.hudRotDeg, out.trauma);
  }

  private updatePlaying(dt: number): void {
    this.runElapsedSec += dt;
    this.audio.setListenerPosition(this.player.x, this.player.y);
    this.audio.updateAmbience(dt, true);
    this.audio.updateLowHealthHeartbeat(
      dt,
      this.hostIsSpectating ? 1 : this.player.hp / this.player.maxHp,
      true
    );
    this.updateDust(dt);
    this.dispatchControlActions();

    if (this.networkRole === 'COOP_HOST') {
      this.updateCoOpHostClients(dt);
      this.updateCoOpDownedAndRevives(dt);
    }

    const beacon = this.escapeQuest.extractionBeacon;
    let holdoutX = this.player.x;
    let holdoutY = this.player.y;
    if (this.networkRole === 'COOP_HOST') {
      const targets = this.getStandingTargets();
      if (targets.length > 0) {
        let bestD = Number.POSITIVE_INFINITY;
        for (const t of targets) {
          const d = Math.hypot(t.x - beacon.x, t.y - beacon.y);
          if (d < bestD) {
            bestD = d;
            holdoutX = t.x;
            holdoutY = t.y;
          }
        }
      }
    }
    const holdoutEv = updateExtractionHoldout(
      this.escapeQuest,
      holdoutX,
      holdoutY,
      dt
    );
    if (holdoutEv.spawnBoss) {
      this.spawnBoss(holdoutEv.spawnBoss);
    }
    if (holdoutEv.chopperArrived) {
      this.audio.playChopperApproach();
      this.emitCoOpAudio('CHOPPER_ARRIVE');
      addExplosionShakeImpulse(this.shakeState, 0, 480, 0.75);
      this.showStatusBanner('RESCUE CHOPPER ON STATION — BOARD COURTYARD HELIPAD NOW!');
      this.pushHudSnapshot();
    }
    if (holdoutEv.extracted) {
      this.triggerEscapeVictory();
      return;
    }

    if (this.knifeCooldown > 0) this.knifeCooldown = Math.max(0, this.knifeCooldown - dt);
    if (this.nukeFlashAlpha > 0) this.nukeFlashAlpha = Math.max(0, this.nukeFlashAlpha - dt / 1.55);
    if (this.lightningFlash > 0) this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.8);
    if (this.hitmarker) {
      this.hitmarker.timer -= dt;
      if (this.hitmarker.timer <= 0) this.hitmarker = null;
    }
    for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
      this.damageIndicators[i].alpha -= dt * 0.85;
      if (this.damageIndicators[i].alpha <= 0) this.damageIndicators.splice(i, 1);
    }
    for (let i = this.knifeSlashes.length - 1; i >= 0; i--) {
      this.knifeSlashes[i].life -= dt;
      if (this.knifeSlashes[i].life <= 0) this.knifeSlashes.splice(i, 1);
    }

    const targetFog = this.waveType === 'DOG_ROUND' && this.waveState === 'ACTIVE' ? 0.85 : 0;
    this.dogRoundFog += (targetFog - this.dogRoundFog) * Math.min(1, dt * 1.4);
    if (this.waveType === 'DOG_ROUND' && this.waveState === 'ACTIVE') {
      this.nextLightningTimer -= dt;
      if (this.nextLightningTimer <= 0) {
        this.nextLightningTimer = 2.8 + Math.random() * 4.5;
        this.lightningFlash = 0.85 + Math.random() * 0.15;
      }
    }

    if (this.isDowned && this.networkRole === 'SOLO') {
      this.reviveTimer -= dt;
      if (this.reviveTimer <= 0) {
        this.isDowned = false;
        this.reviveTimer = 0;
        this.player.hp = 100;
        this.player.maxHp = 100;
        this.player.hurtGrace = 2.6;
        if (!this.downedHadM1911 && this.downedSavedM1911) {
          this.weapons.M1911 = this.downedSavedM1911;
        }
        this.activeWeaponId = this.loadout.includes(this.downedSavedWeaponId)
          ? this.downedSavedWeaponId
          : this.loadout[0] ?? 'M1911';
        this.reloading = false;
        this.reloadTimer = 0;
        addExplosionShakeImpulse(this.shakeState, 0, 500, 0.85);
        for (let zi = 0; zi < this.zombies.length; zi++) {
          const z = this.zombies[zi];
          const dx = z.x - this.player.x;
          const dy = z.y - this.player.y;
          const d = Math.hypot(dx, dy);
          if (d < 160 && d > 0.1) {
            z.vx += (dx / d) * 320;
            z.vy += (dy / d) * 320;
            z.stagger = Math.max(z.stagger, 0.85);
          }
        }
        this.audio.playRevive('REVIVE');
        this.showStatusBanner('REVIVED BY QUICK REVIVE!');
        this.pushHudSnapshot();
      }
    }

    // 1. Player movement + Sprint stamina (delegated to systems/controls.ts & combatTools.ts)
    const rawInput = sampleControlInput(this.controls);
    const suppressLocalInput = this.hostIsSpectating || this.mapOpen || this.phase === 'PAUSED';
    const input = suppressLocalInput
      ? {
          ...rawInput,
          moveX: 0,
          moveY: 0,
          firing: false,
          autoFireSemi: false,
          interactHeld: false,
          sprinting: false,
          grenadeCooking: false,
        }
      : rawInput;
    const moveX = input.moveX;
    const moveY = input.moveY;
    const isMoving = moveX !== 0 || moveY !== 0;

    const perkMods = computePerkModifiers(this.perksState.owned);
    const wantsSprint =
      input.sprinting &&
      !input.firing &&
      !this.reloading &&
      !this.isDowned &&
      !this.grenadesState.cooking;
    this.isSprinting = updateStamina(
      this.staminaState,
      wantsSprint,
      isMoving,
      dt,
      perkMods.staminaDurationMult
    );

    // Sprint 11 timers: reticle bloom decay, elemental mod cooldowns, PhD dive boom, multikill window
    this.reticleBloom = Math.max(0, this.reticleBloom - dt * 28);
    if (this.critBurstCooldown > 0) this.critBurstCooldown = Math.max(0, this.critBurstCooldown - dt);
    if (this.phdDiveCooldown > 0) this.phdDiveCooldown = Math.max(0, this.phdDiveCooldown - dt);
    if (this.multikillWindowTimer > 0) {
      this.multikillWindowTimer -= dt;
      if (this.multikillWindowTimer <= 0) this.multikillCount = 0;
    }
    for (let wi = 0; wi < WEAPON_ORDER.length; wi++) {
      const wid = WEAPON_ORDER[wi];
      const cd = this.ammoModCooldowns[wid] ?? 0;
      if (cd > 0) this.ammoModCooldowns[wid] = Math.max(0, cd - dt);
    }

    if (this.isSprinting && isMoving) {
      this.sprintHoldSec += dt;
    } else {
      if (
        this.wasSprintingLastFrame &&
        this.sprintHoldSec >= 0.72 &&
        perkMods.hasPhdFlopper &&
        this.phdDiveCooldown <= 0 &&
        !this.isDowned &&
        !this.hostIsSpectating
      ) {
        this.phdDiveCooldown = 3.5;
        this.triggerPhdFlopperDiveBoom(this.player.x, this.player.y, 'HOST');
      }
      this.sprintHoldSec = 0;
    }
    this.wasSprintingLastFrame = this.isSprinting && isMoving;

    const prevPlayerStep = Math.floor(this.player.walkPhase / Math.PI);
    if (isMoving) {
      this.player.walkPhase += dt * (this.isSprinting ? 15 : 11);
      if (Math.floor(this.player.walkPhase / Math.PI) !== prevPlayerStep) {
        this.audio.playPlayerStep();
      }
    }

    // Heavy HAMR slightly weights movement speed; Stamin-Up + Sprint boost speed; Downed slows movement
    const weightMult = this.activeWeaponId === 'HAMR' ? 0.89 : 1.0;
    const sprintMult = this.isDowned ? 0.35 : this.isSprinting ? 1.38 * perkMods.sprintSpeedMult : 1.0;
    const moveSpeed = this.player.speed * weightMult * perkMods.moveSpeedMult * sprintMult;
    const targetVx = moveX * moveSpeed;
    const targetVy = moveY * moveSpeed;
    const accel = 16;
    this.player.vx += (targetVx - this.player.vx) * Math.min(1, accel * dt);
    this.player.vy += (targetVy - this.player.vy) * Math.min(1, accel * dt);

    // Handle frag grenade cooking & bounced grenades
    if (
      input.grenadeCooking &&
      !this.isDowned &&
      !this.grenadesState.cooking &&
      this.grenadesState.count > 0
    ) {
      if (startCookingGrenade(this.grenadesState)) {
        this.audio.playGrenadePin();
      }
    }
    const inHandExp = updateGrenadeCooking(
      this.grenadesState,
      dt,
      this.player.x,
      this.player.y
    );
    if (inHandExp) {
      this.handleGrenadeExplosion(inHandExp, true, 'HOST');
    }
    const grenRes = updateGrenades(this.grenadesState, dt, this.map.grid);
    for (let bi = 0; bi < grenRes.bounces.length; bi++) {
      const b = grenRes.bounces[bi];
      this.audio.playGrenadeBounce(this.getSpatialPos(b.x, b.y));
    }
    for (let ei = 0; ei < grenRes.explosions.length; ei++) {
      this.handleGrenadeExplosion(grenRes.explosions[ei], false, 'HOST');
    }

    if (!this.hostIsSpectating) {
      const resolved = resolveMapCollision(
        this.map.grid,
        this.player.x + this.player.vx * dt,
        this.player.y + this.player.vy * dt,
        this.player.radius
      );
      const barrelResolved = this.resolveBarrelCollision(resolved.x, resolved.y, this.player.radius);
      this.player.x = barrelResolved.x;
      this.player.y = barrelResolved.y;
      resolvePropsCollision(this.layoutProps, this.player);
      resolveBarricadeCollisionForPlayer(this.barricadesState.barricades, this.player);
      const postSolidPlayer = resolveMapCollision(
        this.map.grid,
        this.player.x,
        this.player.y,
        this.player.radius
      );
      this.player.x = postSolidPlayer.x;
      this.player.y = postSolidPlayer.y;

      // 2. Player aim angle toward stick override (+ touch aim assist) or cursor in world space
      if (input.aimOverrideAngle !== null) {
        this.player.angle = this.applyTouchAimAssist(input.aimOverrideAngle, input.firing);
      } else {
        const mouseWorldX = this.camX + input.mouseScreenX;
        const mouseWorldY = this.camY + input.mouseScreenY;
        this.player.angle = Math.atan2(mouseWorldY - this.player.y, mouseWorldX - this.player.x);
      }
    }

    // 3. Player health regen (classic COD2/Zombies slow recovery after 5.5s out of danger)
    if (this.player.hurtGrace > 0) this.player.hurtGrace = Math.max(0, this.player.hurtGrace - dt);
    this.player.timeSinceHurt += dt;
    if (!this.isDowned && !this.hostIsSpectating && this.player.timeSinceHurt > 5.5 && this.player.hp < this.player.maxHp) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 12 * dt);
    }
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);

    // Flashlight subtle horror flicker when low HP or recently struck
    let targetFlicker = 1.0;
    if (this.player.hp < 35) {
      targetFlicker = Math.sin(this.elapsed * 34) > 0.72 ? 0.52 : 0.94;
    }
    this.player.flashlightFlicker += (targetFlicker - this.player.flashlightFlicker) * Math.min(1, dt * 12);
    this.player.muzzleKick = Math.max(0, this.player.muzzleKick - dt * 38);

    // 4. Firing & reloading
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.fireHeat = Math.max(0, this.fireHeat - dt * 1.45);
    if (this.reloading && !this.hostIsSpectating) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.finishReload();
      }
    } else if (input.firing && this.fireCooldown <= 0 && !this.hostIsSpectating) {
      const wState = this.weapons[this.activeWeaponId];
      const spec = getEffectiveWeaponSpec(this.activeWeaponId, wState.packAPunched);
      if (spec.automatic || input.autoFireSemi || this.triggerReleasedSinceShot) {
        this.fireActiveWeapon();
      }
    }

    // 5. Camera smooth follow with enhanced flashlight aim-lead peeking into the dark
    let camFocusX = this.player.x;
    let camFocusY = this.player.y;
    const lookAheadDist = input.aimOverrideAngle !== null && !input.firing ? 56 : 102;
    let camLeadX = Math.cos(this.player.angle) * lookAheadDist;
    let camLeadY = Math.sin(this.player.angle) * lookAheadDist;
    if (this.hostIsSpectating) {
      const livingClients = Array.from(this.coopClients.values()).filter(
        (a) => !a.isSpectating && !a.isDowned
      );
      const spectated =
        livingClients.find((a) => a.slot === this.hostSpectateSlot) ?? livingClients[0];
      if (spectated) {
        this.hostSpectateSlot = spectated.slot;
        camFocusX = spectated.x;
        camFocusY = spectated.y;
        camLeadX = Math.cos(spectated.angle) * 62;
        camLeadY = Math.sin(spectated.angle) * 62;
      }
    }
    const desiredCamX = camFocusX + camLeadX - this.viewWidth / 2;
    const desiredCamY = camFocusY + camLeadY - this.viewHeight / 2;
    this.camX += (desiredCamX - this.camX) * Math.min(1, dt * 6.8);
    this.camY += (desiredCamY - this.camY) * Math.min(1, dt * 6.8);
    this.camX = Math.max(-80, Math.min(MAP_WIDTH - this.viewWidth + 80, this.camX));
    this.camY = Math.max(-80, Math.min(MAP_HEIGHT - this.viewHeight + 80, this.camY));

    this.updateRecoilSprings(dt);

    // 6. Update flow field periodically so zombies navigate around prison corridors cleanly
    //    Active landed Monkey Bombs hijack zombie navigation flow!
    this.flowTimer -= dt;
    if (this.flowTimer <= 0) {
      this.flowTimer = 0.16;
      const landedMonkeys = this.monkeyBombs.filter((m) => m.landed);
      if (landedMonkeys.length > 0) {
        computeMultiSourceFlowField(
          this.map.grid,
          landedMonkeys.map((m) => ({ x: m.x, y: m.y })),
          this.flowField
        );
      } else if (this.networkRole === 'COOP_HOST') {
        const targets = this.getStandingTargets();
        if (targets.length > 0) {
          computeMultiSourceFlowField(this.map.grid, targets, this.flowField);
        }
      } else {
        computeFlowField(this.map.grid, this.player.x, this.player.y, this.flowField);
      }
    }

    // 7. Wave Director (Normal Waves + Hellhounds Dog Rounds + Round 20+ Bosses + Holdout Pressure)
    if (this.escapeQuest.stage === 'HOLDOUT') {
      if (this.waveState === 'ACTIVE') {
        if (this.zombies.length < Math.max(16, this.currentMaxAlive) && this.waveToSpawn < 6) {
          this.waveToSpawn = 6;
        }
        this.spawnTimer = Math.min(this.spawnTimer, 0.72);
      } else {
        this.intermissionTimer = Math.min(this.intermissionTimer, 1.2);
      }
    }

    if (this.waveState === 'ACTIVE') {
      if (this.pendingWaveBosses.length > 0) {
        this.bossSpawnDelay -= dt;
        if (this.bossSpawnDelay <= 0) {
          const nextVariant = this.pendingWaveBosses.shift();
          if (nextVariant) {
            this.spawnBoss(nextVariant);
            this.bossSpawnDelay = this.pendingWaveBosses.length > 0 ? 6.5 : 0;
          }
        }
      }

      if (this.waveToSpawn > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0 && this.zombies.length < this.currentMaxAlive) {
          this.spawnZombie();
          this.waveToSpawn -= 1;
          this.spawnTimer = this.currentSpawnInterval;
        }
      } else if (this.zombies.length === 0 && this.pendingWaveBosses.length === 0) {
        const isDog = this.waveType === 'DOG_ROUND';
        const clearBonus = (isDog ? 250 : 150) + this.wave * 50;
        this.waveState = 'INTERMISSION';
        const roundEndWindow = isDog
          ? 6.2
          : Math.max(4.5, this.audio.getRoundEndDuration() + 0.6);
        this.intermissionTimer = roundEndWindow;
        this.roundAnimPhase = 'ENDING';
        this.roundAnimDuration = roundEndWindow;
        this.roundAnimTimer = roundEndWindow;
        this.addPoints(clearBonus);
        if (isDog) {
          this.audio.playDogRoundEnd();
          this.emitCoOpAudio('DOG_END');
          const dropEv = forceSpawnPowerUp(
            this.powerUpsState,
            'MAX_AMMO',
            this.player.x + 36,
            this.player.y
          );
          if (dropEv.type === 'SPAWNED') {
            this.audio.playPowerUpSpawn(
              this.getSpatialPos(dropEv.powerUp.x, dropEv.powerUp.y)
            );
            this.emitCoOpAudio('POWERUP_SPAWN', dropEv.powerUp.x, dropEv.powerUp.y);
          }
          this.showStatusBanner(`HELLHOUNDS DEFEATED · MAX AMMO! (+${clearBonus} PTS)`);
        } else {
          this.audio.playRoundEnd();
          this.emitCoOpAudio('ROUND_END');
          this.showStatusBanner(`ROUND ${this.wave} SURVIVED · +${clearBonus} PTS`);
        }
        for (const actor of this.coopClients.values()) {
          actor.points += clearBonus;
          actor.totalPointsEarned += clearBonus;
        }
        this.pushHudSnapshot();
      }
    } else {
      this.intermissionTimer -= dt;
      if (this.intermissionTimer <= 0) {
        this.beginWave(this.wave + 1);
        this.pushHudSnapshot();
      }
    }

    if (this.roundAnimTimer > 0) {
      this.roundAnimTimer = Math.max(0, this.roundAnimTimer - dt);
      if (this.roundAnimTimer <= 0 && this.waveState === 'ACTIVE') {
        this.roundAnimPhase = 'IDLE';
      }
    }

    for (let i = this.scoreTicks.length - 1; i >= 0; i--) {
      this.scoreTicks[i].life -= dt;
      if (this.scoreTicks[i].life <= 0) {
        this.scoreTicks.splice(i, 1);
      }
    }

    // 8. Update Bullets (sub-stepped for crisp hit detection even at high speeds)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.prevX = b.x;
      b.prevY = b.y;
      b.life -= dt;
      if (b.life <= 0) {
        this.bullets.splice(i, 1);
        continue;
      }

      const frameDist = Math.hypot(b.vx * dt, b.vy * dt);
      const subSteps = Math.max(4, Math.ceil(frameDist / 5));
      const stepDt = dt / subSteps;
      let hit = false;

      for (let s = 0; s < subSteps && !hit; s++) {
        const nextX = b.x + b.vx * stepDt;
        const nextY = b.y + b.vy * stepDt;

        // Solid prison wall, pillar, iron bar wall & burning barrel collision (<= 5px step prevents tunneling)
        if (this.isBlockedForBulletPoint(nextX, nextY)) {
          hit = true;
          this.triggerBulletWallImpact(b);
          break;
        }

        b.x = nextX;
        b.y = nextY;

        // Zombie collision check
        for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
          const z = this.zombies[zi];
          const dx = b.x - z.x;
          const dy = b.y - z.y;
          const hitR = z.radius + (b.isPlasma || b.splashRadius > 0 ? 7 : 3);
          if (dx * dx + dy * dy <= hitR * hitR) {
            hit = true;
            if (b.isPlasma || b.splashRadius > 0) {
              const directKilled = this.damageZombie(
                z,
                b.damage,
                b.angle,
                b.goreForce,
                b.isPlasma,
                false,
                undefined,
                b.ownerPeerId
              );
              if (directKilled) {
                this.zombies.splice(zi, 1);
              }
              this.detonatePlasmaBolt(b);
            } else {
              const killed = this.damageZombie(
                z,
                b.damage,
                b.angle,
                b.goreForce,
                false,
                false,
                undefined,
                b.ownerPeerId
              );
              if (killed) {
                this.zombies.splice(zi, 1);
              }
            }
            break;
          }
        }
      }

      if (hit) {
        this.bullets.splice(i, 1);
      }
    }

    // 9. Update Zombies & Bosses (flow-field pathing + separation + elemental effects + Monkey lure + Brain Rot)
    const landedMonkeysNow = this.monkeyBombs.filter((m) => m.landed);
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (!z) continue;
      if (z.hitFlash > 0) z.hitFlash = Math.max(0, z.hitFlash - dt);
      if (z.stagger > 0) z.stagger = Math.max(0, z.stagger - dt);
      if (z.attackCooldown > 0) z.attackCooldown = Math.max(0, z.attackCooldown - dt);
      if (z.slamCooldown !== undefined && z.slamCooldown > 0) z.slamCooldown = Math.max(0, z.slamCooldown - dt);
      if (z.shockCooldown !== undefined && z.shockCooldown > 0) z.shockCooldown = Math.max(0, z.shockCooldown - dt);
      if (z.lockdownCooldown !== undefined && z.lockdownCooldown > 0) z.lockdownCooldown = Math.max(0, z.lockdownCooldown - dt);

      // Elemental status timers (Cryo Freeze, Electric Stun, Blast Furnace Burn, Brain Rot)
      if (z.frozenTimer && z.frozenTimer > 0) {
        z.frozenTimer = Math.max(0, z.frozenTimer - dt);
      }
      if (z.electricStunTimer && z.electricStunTimer > 0) {
        z.electricStunTimer = Math.max(0, z.electricStunTimer - dt);
      }
      if (z.burnTimer && z.burnTimer > 0) {
        z.burnTimer = Math.max(0, z.burnTimer - dt);
        z.burnTickTimer = (z.burnTickTimer ?? 0.35) - dt;
        if (z.burnTickTimer <= 0) {
          z.burnTickTimer = 0.35;
          const killedByBurn = this.damageZombie(z, 34, z.angle, 0.5, false, false, undefined, 'HOST');
          if (killedByBurn) {
            this.zombies.splice(i, 1);
            continue;
          }
        }
        if (z.burnTimer <= 0) z.isBurning = false;
      }

      // Brain Rot berserk ally behavior: hunt nearest non-turned zombie and explode on expiry!
      if (z.turnedTimer && z.turnedTimer > 0) {
        z.turnedTimer -= dt;
        if (z.turnedTimer <= 0) {
          z.turnedTimer = 0;
          this.emitElementalFx('BRAIN_ROT', z.x, z.y, 130, '#a3e635');
          this.audio.playElementalModProc('BRAIN_ROT', this.getSpatialPos(z.x, z.y));
          for (let oi = this.zombies.length - 1; oi >= 0; oi--) {
            const oz = this.zombies[oi];
            if (oz.id === z.id) continue;
            if (Math.hypot(oz.x - z.x, oz.y - z.y) <= 130 + oz.radius) {
              const k = this.damageZombie(oz, 420, Math.atan2(oz.y - z.y, oz.x - z.x), 1.8, true, false, undefined, 'HOST');
              if (k) {
                this.zombies.splice(oi, 1);
                if (oi < i) i -= 1;
              }
            }
          }
          const selfKilled = this.damageZombie(z, z.hp + 50, z.angle, 1.8, true, false, undefined, 'HOST');
          if (selfKilled) {
            const curIdx = this.zombies.findIndex((c) => c.id === z.id);
            if (curIdx !== -1) this.zombies.splice(curIdx, 1);
          }
          continue;
        }
        // Steer turned zombie toward nearest enemy zombie
        let prey: Zombie | null = null;
        let bestPreyD = 480;
        for (let pi = 0; pi < this.zombies.length; pi++) {
          const cand = this.zombies[pi];
          if (cand.id === z.id || (cand.turnedTimer && cand.turnedTimer > 0)) continue;
          const d = Math.hypot(cand.x - z.x, cand.y - z.y);
          if (d < bestPreyD) {
            bestPreyD = d;
            prey = cand;
          }
        }
        if (prey) {
          const dxPrey = prey.x - z.x;
          const dyPrey = prey.y - z.y;
          const ang = Math.atan2(dyPrey, dxPrey);
          z.angle = ang;
          if (bestPreyD <= z.radius + prey.radius + 16) {
            if (z.attackCooldown <= 0) {
              z.attackCooldown = 0.65;
              const k = this.damageZombie(prey, 280, ang, 1.6, true, true, undefined, 'HOST');
              if (k) {
                const pIdx = this.zombies.findIndex((c) => c.id === prey!.id);
                if (pIdx !== -1) {
                  this.zombies.splice(pIdx, 1);
                  if (pIdx < i) i -= 1;
                }
              }
            }
          } else {
            const sp = z.speed * 1.25;
            z.vx = Math.cos(ang) * sp;
            z.vy = Math.sin(ang) * sp;
            const res = resolveMapCollision(this.map.grid, z.x + z.vx * dt, z.y + z.vy * dt, z.radius);
            z.x = res.x;
            z.y = res.y;
            z.walkPhase += dt * (sp / 14);
          }
        }
        continue;
      }

      // Check if lured by a landed Monkey Bomb (overrides player target!)
      let lureMonkey: MonkeyBombEntity | null = null;
      let lureDist = Number.POSITIVE_INFINITY;
      for (let mi = 0; mi < landedMonkeysNow.length; mi++) {
        const m = landedMonkeysNow[mi];
        const md = Math.hypot(m.x - z.x, m.y - z.y);
        if (md <= m.lureRadius && md < lureDist) {
          lureDist = md;
          lureMonkey = m;
        }
      }

      const target = this.getNearestStandingTarget(z.x, z.y);
      const dxP = lureMonkey ? lureMonkey.x - z.x : target.x - z.x;
      const dyP = lureMonkey ? lureMonkey.y - z.y : target.y - z.y;
      const distP = lureMonkey ? lureDist : target.dist;

      // Boss Machine Lockdown ability when passing Perk/Box/PaP
      if (z.isBoss && (z.lockdownCooldown ?? 0) <= 0) {
        let lockedLabel: string | null = null;
        let lockedPos: { x: number; y: number } | null = null;
        for (let pi = 0; pi < this.perksState.machines.length; pi++) {
          const m = this.perksState.machines[pi];
          if (!m.lockedByBossId && Math.hypot(m.x - z.x, m.y - z.y) <= 92) {
            m.lockedByBossId = z.id;
            lockedLabel = m.label;
            lockedPos = { x: m.x, y: m.y };
            break;
          }
        }
        if (!lockedLabel) {
          for (let bi = 0; bi < this.mysteryBoxState.spots.length; bi++) {
            const s = this.mysteryBoxState.spots[bi];
            if (s.active && !s.lockedByBossId && Math.hypot(s.x - z.x, s.y - z.y) <= 92) {
              s.lockedByBossId = z.id;
              lockedLabel = 'MYSTERY BOX';
              lockedPos = { x: s.x, y: s.y };
              break;
            }
          }
        }
        if (!lockedLabel && !this.packAPunchMachine.lockedByBossId && Math.hypot(this.packAPunchMachine.x - z.x, this.packAPunchMachine.y - z.y) <= 92) {
          this.packAPunchMachine.lockedByBossId = z.id;
          lockedLabel = 'PACK-A-PUNCH';
          lockedPos = { x: this.packAPunchMachine.x, y: this.packAPunchMachine.y };
        }
        if (lockedLabel && lockedPos) {
          z.lockdownCooldown = 14.0;
          z.stagger = Math.max(z.stagger, 0.4);
          this.audio.playMachineLockdown(true, this.getSpatialPos(lockedPos.x, lockedPos.y));
          this.showStatusBanner(`${z.bossName ?? 'THE WARDEN'} LOCKED DOWN ${lockedLabel}!`);
          this.pushHudSnapshot();
        }
      }

      // Electro-Warden ranged shock bolt
      if (
        z.archetype === 'ELECTRO_WARDEN' &&
        (z.shockCooldown ?? 0) <= 0 &&
        (z.slamWindup ?? 0) <= 0 &&
        distP > 135 &&
        distP < 470 &&
        !hasWallBetween(this.map.grid, z.x, z.y, target.x, target.y)
      ) {
        const boltAngle = Math.atan2(dyP, dxP);
        const boltSpeed = 385;
        this.bossProjectiles.push({
          id: this.nextEntityId++,
          x: z.x + Math.cos(boltAngle) * (z.radius + 8),
          y: z.y + Math.sin(boltAngle) * (z.radius + 8),
          vx: Math.cos(boltAngle) * boltSpeed,
          vy: Math.sin(boltAngle) * boltSpeed,
          radius: 9,
          damage: 32,
          life: 1.6,
          maxLife: 1.6,
          color: '#f59e0b',
        });
        z.shockCooldown = 3.4;
        this.audio.playBossShockBolt(this.getSpatialPos(z.x, z.y));
      }

      // Ambient zombie/hellhound vocals when closing in (spatialized + occluded + behind awareness)
      z.groanTimer -= dt;
      if (z.groanTimer <= 0 && distP < 660) {
        z.groanTimer = z.archetype === 'HELLHOUND' ? 2.4 + Math.random() * 3.0 : 3.8 + Math.random() * 5.0;
        const pos = this.getSpatialPos(z.x, z.y);
        if (z.archetype === 'HELLHOUND') {
          this.audio.playHellhound('BARK', pos);
        } else {
          const facingDot =
            (z.x - this.player.x) * Math.cos(this.player.angle) +
            (z.y - this.player.y) * Math.sin(this.player.angle);
          const isBehind = distP > 10 && distP < 240 && facingDot < -0.25 * distP;
          const kind: ZombieVocalKind = isBehind
            ? 'BEHIND'
            : z.archetype === 'RUNNER'
            ? 'SPRINT'
            : Math.random() < 0.32
            ? 'TAUNT'
            : 'AMB';
          this.audio.playZombieVocal(kind, pos, z.archetype === 'BRUTE');
        }
      }

      // Wounded zombies leave dragging blood drops behind them
      if (z.bloodied) {
        z.bleedTrailTimer -= dt;
        if (z.bleedTrailTimer <= 0) {
          z.bleedTrailTimer = 0.28 + Math.random() * 0.22;
          this.gore.stampBloodDrip(z.x, z.y);
        }
      }

      // Telegraphed melee attack windup (blocked if an intact barricade separates zombie & target)
      const blockedFromPlayer = this.isSegmentBlockedByBarricade(
        z.x,
        z.y,
        target.x,
        target.y
      );
      const applyTargetDamage = (dmgAmt: number): void => {
        if (target.isHost) {
          this.hurtPlayer(dmgAmt, z.x, z.y);
        } else {
          const clientTarget = this.coopClients.get(target.peerId);
          if (clientTarget) {
            this.hurtClientActor(clientTarget, dmgAmt, z.x, z.y);
          }
        }
      };
      if (z.isBoss && z.slamWindup && z.slamWindup > 0) {
        z.slamWindup -= dt;
        z.angle = Math.atan2(dyP, dxP);
        if (z.slamWindup <= 0) {
          z.slamWindup = 0;
          z.slamCooldown = 4.2;
          this.audio.playBossSlam(this.getSpatialPos(z.x, z.y));
          this.emitCoOpAudio('BOSS_SLAM', z.x, z.y);
          addExplosionShakeImpulse(this.shakeState, distP, 520, 1.1);
          for (let sk = 0; sk < 18; sk++) {
            const sa = (Math.PI * 2 * sk) / 18;
            const ss = 100 + Math.random() * 140;
            this.particles.push({
              x: z.x,
              y: z.y,
              vx: Math.cos(sa) * ss,
              vy: Math.sin(sa) * ss,
              size: 3.0 + Math.random() * 2.5,
              color: z.archetype === 'ELECTRO_WARDEN' ? '#f59e0b' : '#ef4444',
              alpha: 0.92,
              life: 0.28,
              maxLife: 0.28,
              drag: 4.5,
              kind: 'spark',
              rotation: sa,
              vRot: 0,
              glow: true,
            });
          }
          if (distP <= 104 && !blockedFromPlayer) {
            applyTargetDamage(z.damage);
          }
        }
      } else if (
        z.isBoss &&
        distP <= z.attackRange + 30 &&
        (z.slamCooldown ?? 0) <= 0 &&
        !blockedFromPlayer
      ) {
        z.slamWindup = 0.65;
      } else if (z.attackWindup > 0) {
        z.attackWindup -= dt;
        z.angle = Math.atan2(dyP, dxP);
        if (z.attackWindup <= 0) {
          if (distP <= z.attackRange + 14 && !blockedFromPlayer) {
            applyTargetDamage(z.damage);
          }
          z.attackCooldown = z.archetype === 'RUNNER' ? 0.65 : 0.95;
        }
      } else if (!lureMonkey && distP <= z.attackRange && z.attackCooldown <= 0 && !blockedFromPlayer) {
        z.attackWindup = z.attackWindupDuration;
        const atkPos = this.getSpatialPos(z.x, z.y);
        if (z.archetype === 'HELLHOUND') {
          this.audio.playHellhound('BARK', atkPos);
        } else {
          this.audio.playZombieVocal('ATTACK', atkPos, z.archetype === 'BRUTE');
          this.audio.playZombieMeleeSwing(atkPos);
        }
      } else {
        // Steer via flow field when far, direct chase when close
        let steerX = dxP / (distP || 1);
        let steerY = dyP / (distP || 1);
        if (lureMonkey && distP <= 30) {
          // Zombies swarm and dance impatiently around the ringing Monkey Bomb!
          steerX = -dyP / (distP || 1) * 0.4;
          steerY = dxP / (distP || 1) * 0.4;
        } else if (distP > 130) {
          const zc = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(z.x / TILE_SIZE)));
          const zr = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(z.y / TILE_SIZE)));
          let bestDist = this.flowField[zr * MAP_COLS + zc];
          let bestC = zc;
          let bestR = zr;
          const neighbors = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
            [1, 1],
            [-1, 1],
            [1, -1],
            [-1, -1],
          ];
          for (let n = 0; n < neighbors.length; n++) {
            const nc = zc + neighbors[n][0];
            const nr = zr + neighbors[n][1];
            if (nc < 0 || nc >= MAP_COLS || nr < 0 || nr >= MAP_ROWS) continue;
            const d = this.flowField[nr * MAP_COLS + nc];
            if (d < bestDist) {
              bestDist = d;
              bestC = nc;
              bestR = nr;
            }
          }
          if (bestC !== zc || bestR !== zr) {
            const tx = (bestC + 0.5) * TILE_SIZE;
            const ty = (bestR + 0.5) * TILE_SIZE;
            const dtx = tx - z.x;
            const dty = ty - z.y;
            const dtLen = Math.hypot(dtx, dty) || 1;
            steerX = dtx / dtLen;
            steerY = dty / dtLen;
          }
        }

        // Soft zombie-to-zombie separation
        for (let j = 0; j < this.zombies.length; j++) {
          if (i === j) continue;
          const o = this.zombies[j];
          const sdx = z.x - o.x;
          const sdy = z.y - o.y;
          const minD = z.radius + o.radius + 4;
          const dSq = sdx * sdx + sdy * sdy;
          if (dSq > 0.01 && dSq < minD * minD) {
            const d = Math.sqrt(dSq);
            const push = (minD - d) / minD;
            steerX += (sdx / d) * push * 1.4;
            steerY += (sdy / d) * push * 1.4;
          }
        }

        const sLen = Math.hypot(steerX, steerY) || 1;
        const speedMult =
          (z.electricStunTimer && z.electricStunTimer > 0)
            ? 0.08
            : (z.frozenTimer && z.frozenTimer > 0)
              ? 0.4
              : z.stagger > 0
                ? 0.3
                : 1.0;
        const desiredVx = (steerX / sLen) * z.speed * speedMult;
        const desiredVy = (steerY / sLen) * z.speed * speedMult;
        z.vx += (desiredVx - z.vx) * Math.min(1, dt * 8);
        z.vy += (desiredVy - z.vy) * Math.min(1, dt * 8);

        const targetA = Math.atan2(z.vy, z.vx);
        let diff = targetA - z.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        z.angle += diff * Math.min(1, dt * 9);
        const prevZStep = Math.floor(z.walkPhase / Math.PI);
        z.walkPhase += dt * (z.speed / 15);
        if (Math.floor(z.walkPhase / Math.PI) !== prevZStep && distP < 780) {
          this.audio.playZombieStep(z.archetype, this.getSpatialPos(z.x, z.y));
        }
      }

      const zRes = resolveMapCollision(
        this.map.grid,
        z.x + z.vx * dt,
        z.y + z.vy * dt,
        z.radius
      );
      const zBarrelRes = this.resolveBarrelCollision(zRes.x, zRes.y, z.radius);
      z.x = zBarrelRes.x;
      z.y = zBarrelRes.y;
      resolvePropsCollision(this.layoutProps, z);
      if (resolveBarricadeCollisionForZombie(this.barricadesState.barricades, z)) {
        const postBar = resolveMapCollision(this.map.grid, z.x, z.y, z.radius);
        z.x = postBar.x;
        z.y = postBar.y;
      }
    }

    // 9b. Update Barricades (player hold-to-rebuild & zombie plank tearing)
    let repairerPeerId = 'HOST';
    let repairX = !this.isDowned && !this.hostIsSpectating ? this.player.x : -99999;
    let repairY = !this.isDowned && !this.hostIsSpectating ? this.player.y : -99999;
    let repairHeld = input.interactHeld;
    if (this.networkRole === 'COOP_HOST') {
      let bestRepairDistSq = Number.POSITIVE_INFINITY;
      const considerRepairer = (pid: string, px: number, py: number, held: boolean): void => {
        if (!held) return;
        for (const bar of this.barricadesState.barricades) {
          if (bar.planks >= bar.maxPlanks) continue;
          const dx = bar.x - px;
          const dy = bar.y - py;
          const dSq = dx * dx + dy * dy;
          if (dSq < bestRepairDistSq) {
            bestRepairDistSq = dSq;
            repairerPeerId = pid;
            repairX = px;
            repairY = py;
            repairHeld = true;
          }
        }
      };
      if (!this.isDowned && !this.hostIsSpectating && input.interactHeld) {
        considerRepairer('HOST', this.player.x, this.player.y, true);
      }
      for (const actor of this.coopClients.values()) {
        if (!actor.isDowned && !actor.isSpectating && actor.lastInput.interactHeld) {
          considerRepairer(actor.peerId, actor.x, actor.y, true);
        }
      }
    }
    const barricadeEvents = updateBarricades(
      this.barricadesState,
      repairX,
      repairY,
      repairHeld,
      this.zombies,
      dt
    );
    const ptsMult = getPointsMultiplier(this.powerUpsState);
    for (let i = 0; i < barricadeEvents.length; i++) {
      const ev = barricadeEvents[i];
      if (ev.type === 'PLANK_REPAIRED') {
        if (ev.pointsAwarded > 0) {
          const pts = ev.pointsAwarded * ptsMult;
          this.awardActorPoints(repairerPeerId, pts);
          this.callouts.push({
            x: ev.x,
            y: ev.y - 12,
            text: `+${pts}`,
            color: '#f4b942',
            life: 0.75,
            maxLife: 0.75,
          });
        }
        this.audio.playBarricadePlank(
          ev.full ? 'FULL_REPAIR' : 'REPAIR_PLANK',
          this.getSpatialPos(ev.x, ev.y)
        );
        this.pushHudSnapshot();
      } else {
        this.audio.playBarricadePlank(
          'BREAK_PLANK',
          this.getSpatialPos(ev.x, ev.y)
        );
      }
    }

    // 9c. Update Power-Ups (timed durations, ground drops, pickup effects across all standing players)
    const hostPickupX = !this.isDowned && !this.hostIsSpectating ? this.player.x : -99999;
    const hostPickupY = !this.isDowned && !this.hostIsSpectating ? this.player.y : -99999;
    const allPowerUpEvents: Array<{ ev: ReturnType<typeof updatePowerUps>[number]; collectorPeerId: string }> = [];
    for (const ev of updatePowerUps(this.powerUpsState, hostPickupX, hostPickupY, dt)) {
      allPowerUpEvents.push({ ev, collectorPeerId: 'HOST' });
    }
    if (this.networkRole === 'COOP_HOST') {
      for (const actor of this.coopClients.values()) {
        if (actor.isDowned || actor.isSpectating) continue;
        for (const ev of updatePowerUps(this.powerUpsState, actor.x, actor.y, 0)) {
          allPowerUpEvents.push({ ev, collectorPeerId: actor.peerId });
        }
      }
    }
    for (let i = 0; i < allPowerUpEvents.length; i++) {
      const { ev, collectorPeerId } = allPowerUpEvents[i];
      if (ev.type === 'PICKED_UP') {
        this.audio.playPowerUp(ev.kind, this.getSpatialPos(ev.x, ev.y));
        this.showStatusBanner(ev.bannerText);
        const mult = getPointsMultiplier(this.powerUpsState);
        if (ev.kind === 'MAX_AMMO') {
          for (const id of WEAPON_ORDER) {
            const w = this.weapons[id];
            if (!w.unlocked) continue;
            const spec = getEffectiveWeaponSpec(id, w.packAPunched);
            w.ammoInMag = spec.magSize;
            w.ammoReserve = spec.maxReserve;
          }
          if (this.monkeyBombsUnlocked) {
            this.monkeyBombsCount = MAX_MONKEY_BOMBS;
          }
          this.reloading = false;
          this.reloadTimer = 0;
          for (const actor of this.coopClients.values()) {
            for (const id of WEAPON_ORDER) {
              const w = actor.weapons[id];
              if (!w.unlocked) continue;
              const spec = getEffectiveWeaponSpec(id, w.packAPunched);
              w.ammoInMag = spec.magSize;
              w.ammoReserve = spec.maxReserve;
            }
            if (actor.monkeyBombsUnlocked) {
              actor.monkeyBombs = MAX_MONKEY_BOMBS;
            }
            actor.reloading = false;
            actor.reloadTimer = 0;
          }
        } else if (ev.kind === 'EMPTY_PERK_BOTTLE') {
          this.perksState.maxSlots = Math.min(ABSOLUTE_MAX_PERK_SLOTS, this.perksState.maxSlots + 1);
          for (const actor of this.coopClients.values()) {
            actor.maxPerkSlots = Math.min(ABSOLUTE_MAX_PERK_SLOTS, actor.maxPerkSlots + 1);
          }
          this.spawnBurst(ev.x, ev.y - 20, '+1 PERK SLOT!', '#fde047', '#f59e0b', true, 1.15);
        } else if (ev.kind === 'NUKE') {
          this.nukeFlashAlpha = 1.0;
          this.addPoints(400 * mult);
          for (const actor of this.coopClients.values()) {
            actor.points += 400 * mult;
            actor.totalPointsEarned += 400 * mult;
          }
          addExplosionShakeImpulse(this.shakeState, 0, 900, 1.45);
          this.emitCoOpAudio('NUKE');
          this.transientLights.push({
            x: ev.x,
            y: ev.y,
            radius: 780,
            rgb: [255, 240, 185],
            intensity: 1.65,
            life: 0.65,
            maxLife: 0.65,
            castShadows: false,
            isExplosion: true,
          });
          const nukeOwner =
            collectorPeerId !== 'HOST' ? this.coopClients.get(collectorPeerId) : undefined;
          for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
            const z = this.zombies[zi];
            z.isBurning = true;
            if (nukeOwner) {
              nukeOwner.kills += 1;
              nukeOwner.gibs += 1;
            } else {
              this.kills += 1;
              this.gibs += 1;
            }
            this.gore.stampCorpseGore(z.x, z.y, z.angle, true, false);
            for (let k = 0; k < 8; k++) {
              const fa = Math.random() * Math.PI * 2;
              const fs = 55 + Math.random() * 140;
              this.particles.push({
                x: z.x,
                y: z.y,
                vx: Math.cos(fa) * fs,
                vy: Math.sin(fa) * fs,
                size: 2.8 + Math.random() * 3.0,
                color: k % 2 === 0 ? '#fffbeb' : '#fb923c',
                alpha: 0.95,
                life: 0.35 + Math.random() * 0.25,
                maxLife: 0.6,
                drag: 3.6,
                kind: 'spark',
                rotation: fa,
                vRot: 0,
                glow: true,
              });
            }
          }
          this.zombies.length = 0;
        } else if (ev.kind === 'CARPENTER') {
          this.addPoints(200 * mult);
          for (const actor of this.coopClients.values()) {
            actor.points += 200 * mult;
            actor.totalPointsEarned += 200 * mult;
          }
          const repaired = repairAllBarricades(this.barricadesState);
          if (repaired.length > 0) {
            this.audio.playBarricadePlank('FULL_REPAIR');
          }
        }
        this.pushHudSnapshot();
      } else if (ev.type === 'EXPIRED') {
        this.pushHudSnapshot();
      }
    }

    // 9d. Update Pack-a-Punch forging cycle & auto-return safeguard
    const papSpatial = this.getSpatialPos(
      this.packAPunchMachine.x,
      this.packAPunchMachine.y
    );
    if (
      this.packAPunchMachine.state === 'UPGRADING' &&
      !this.papJinglePlayed &&
      this.packAPunchMachine.timer <= 2.7
    ) {
      this.papJinglePlayed = true;
      this.audio.playPackAPunch('JINGLE', papSpatial);
    }
    const papOwnerClient =
      this.papOwnerPeerId !== 'HOST' ? this.coopClients.get(this.papOwnerPeerId) : undefined;
    const papWeaponsMap = papOwnerClient ? papOwnerClient.weapons : this.weapons;
    const papEvents = updatePackAPunch(this.packAPunchMachine, papWeaponsMap, dt);
    for (let i = 0; i < papEvents.length; i++) {
      const ev = papEvents[i];
      if (ev.type === 'READY') {
        this.audio.playPackAPunch('READY', papSpatial);
        const name = getEffectiveWeaponSpec(ev.weaponId, true).name;
        this.showStatusBanner(`${name} READY AT PACK-A-PUNCH`);
        this.pushHudSnapshot();
      } else if (ev.type === 'AUTO_RETURNED') {
        if (papOwnerClient) {
          if (!papOwnerClient.loadout.includes(ev.weaponId)) {
            this.giveWeaponToClientLoadout(papOwnerClient, ev.weaponId);
            const target = papOwnerClient.weapons[ev.weaponId];
            const upgSpec = getEffectiveWeaponSpec(ev.weaponId, true);
            target.packAPunched = true;
            target.displayName = upgSpec.name;
            target.ammoInMag = upgSpec.magSize;
            target.ammoReserve = upgSpec.maxReserve;
          }
          if (papOwnerClient.activeWeaponId === ev.weaponId) {
            papOwnerClient.reloading = false;
            papOwnerClient.reloadTimer = 0;
          }
          papOwnerClient.statusBanner = `${ev.displayName} AUTO-RETURNED`;
          papOwnerClient.statusBannerTimer = 2.2;
        } else {
          if (!this.loadout.includes(ev.weaponId)) {
            this.giveWeaponToLoadout(ev.weaponId);
            const target = this.weapons[ev.weaponId];
            const upgSpec = getEffectiveWeaponSpec(ev.weaponId, true);
            target.packAPunched = true;
            target.displayName = upgSpec.name;
            target.ammoInMag = upgSpec.magSize;
            target.ammoReserve = upgSpec.maxReserve;
          }
          if (this.activeWeaponId === ev.weaponId) {
            this.reloading = false;
            this.reloadTimer = 0;
          }
          this.showStatusBanner(`${ev.displayName} AUTO-RETURNED`);
        }
        this.audio.playPackAPunch('READY', papSpatial);
        this.pushHudSnapshot();
      }
    }

    // 9e. Update Mystery Box roulette & Teddy Bear relocation
    const fireSaleNow = isFireSaleActive(this.powerUpsState);
    const boxEvents = updateMysteryBox(this.mysteryBoxState, dt, fireSaleNow);
    for (let i = 0; i < boxEvents.length; i++) {
      const ev = boxEvents[i];
      if (ev.type === 'TEDDY') {
        const spot = this.mysteryBoxState.spots.find((s) => s.id === ev.spotId);
        const pos = spot ? this.getSpatialPos(spot.x, spot.y) : undefined;
        this.addPoints(ev.refund);
        this.audio.playMysteryBoxTeddy(pos);
        this.showStatusBanner(`TEDDY BEAR! +${ev.refund} PTS REFUNDED`);
        this.pushHudSnapshot();
      } else if (ev.type === 'READY' || ev.type === 'EXPIRED') {
        this.pushHudSnapshot();
      }
    }

    // 9e2. Sprint 11 Updates: Explosive Barrels, Napalm Pools, Monkey Bombs, Tactical Pings, Comic/Elemental FX, Brownout
    const barrelDetonations = updateExplosiveBarrels(this.explosiveBarrels, dt);
    for (let bi = 0; bi < barrelDetonations.length; bi++) {
      const bd = barrelDetonations[bi];
      const barrel = this.explosiveBarrels.find((b) => b.id === bd.id);
      if (barrel) {
        this.detonateExplosiveBarrel(barrel, 'HOST');
      }
    }

    const napalmTicks = updateNapalmPools(this.napalmPools, dt);
    for (let ni = 0; ni < napalmTicks.length; ni++) {
      const nt = napalmTicks[ni];
      for (let zi = this.zombies.length - 1; zi >= 0; zi--) {
        const z = this.zombies[zi];
        if (Math.hypot(z.x - nt.x, z.y - nt.y) <= nt.radius + z.radius) {
          z.isBurning = true;
          const killed = this.damageZombie(z, nt.damage, z.angle, 0.5, false, false, undefined, 'HOST');
          if (killed) this.zombies.splice(zi, 1);
        }
      }
      if (
        !perkMods.hasPhdFlopper &&
        !this.isDowned &&
        !this.hostIsSpectating &&
        Math.hypot(this.player.x - nt.x, this.player.y - nt.y) <= nt.radius
      ) {
        this.hurtPlayer(6, nt.x, nt.y);
      }
      for (const actor of this.coopClients.values()) {
        if (
          !computePerkModifiers(actor.perks).hasPhdFlopper &&
          !actor.isDowned &&
          !actor.isSpectating &&
          Math.hypot(actor.x - nt.x, actor.y - nt.y) <= nt.radius
        ) {
          this.hurtClientActor(actor, 6, nt.x, nt.y);
        }
      }
    }

    const monkeyRes = updateMonkeyBombs(this.monkeyBombs, dt, this.map.grid);
    for (let mi = 0; mi < monkeyRes.landed.length; mi++) {
      const m = monkeyRes.landed[mi];
      this.audio.playMonkeyLandAndLure(m.id, m.upgraded, this.getSpatialPos(m.x, m.y));
      this.emitCoOpAudio('MONKEY_LAND', m.x, m.y, `${m.id}:${m.upgraded ? '1' : '0'}`);
    }
    for (let mi = 0; mi < monkeyRes.screams.length; mi++) {
      const m = monkeyRes.screams[mi];
      this.audio.playMonkeyScream(m.upgraded, this.getSpatialPos(m.x, m.y));
      this.emitCoOpAudio('MONKEY_SCREAM', m.x, m.y, m.upgraded ? '1' : '0');
    }
    for (let mi = 0; mi < monkeyRes.explosions.length; mi++) {
      this.handleMonkeyBombExplosion(monkeyRes.explosions[mi]);
    }

    updateTacticalPings(this.tacticalPings, dt);
    updateComicAndElementalFx(this.comicBursts, this.elementalArcs, this.shockwaveRings, dt);

    const brownoutEv = updateBrownoutState(this.brownoutState, dt);
    if (brownoutEv === 'STARTED') {
      this.audio.playBrownoutStart();
      this.audio.setBrownoutLoop(true);
      this.emitCoOpAudio('BROWNOUT_START');
      this.showStatusBanner('GENERATOR BROWNOUT · EMERGENCY POWER ONLY (20s)!');
      this.pushHudSnapshot();
    } else if (brownoutEv === 'ENDED') {
      this.audio.setBrownoutLoop(false);
      this.audio.playBrownoutRestore();
      this.emitCoOpAudio('BROWNOUT_END');
      this.showStatusBanner('GENERATOR ONLINE · LIGHTS RESTORED!');
      this.pushHudSnapshot();
    }

    // 9f. Update Electric Traps arcs & zombie/player zapping
    const trapRes = updateElectricTraps(
      this.mapProgression,
      dt,
      this.zombies,
      this.isDowned || this.hostIsSpectating ? -99999 : this.player.x,
      this.isDowned || this.hostIsSpectating ? -99999 : this.player.y
    );
    let nearestActiveTrap = null;
    let bestTrapDistSq = Number.POSITIVE_INFINITY;
    for (let ti = 0; ti < this.mapProgression.electricTraps.length; ti++) {
      const t = this.mapProgression.electricTraps[ti];
      if (t.state !== 'ACTIVE') continue;
      const dx = t.x - this.player.x;
      const dy = t.y - this.player.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestTrapDistSq) {
        bestTrapDistSq = dSq;
        nearestActiveTrap = t;
      }
    }
    const activeTrapSpatial = nearestActiveTrap
      ? this.getSpatialPos(nearestActiveTrap.x, nearestActiveTrap.y)
      : undefined;
    this.audio.updateElectricTrapAudio(nearestActiveTrap !== null, activeTrapSpatial, dt);

    if (this.electricTrapZapTimer > 0) {
      this.electricTrapZapTimer -= dt;
    }
    if (trapRes.zapZombieIds.length > 0) {
      if (this.electricTrapZapTimer <= 0) {
        this.electricTrapZapTimer = 0.24;
        this.audio.playElectricTrap('ZAP', activeTrapSpatial);
      }
      for (let zi = 0; zi < trapRes.zapZombieIds.length; zi++) {
        const id = trapRes.zapZombieIds[zi];
        const idx = this.zombies.findIndex((c) => c.id === id);
        if (idx === -1) continue;
        const z = this.zombies[idx];
        const killed = this.damageZombie(z, z.maxHp + 80, z.angle + Math.PI, 1.8, true, false, undefined, 'TRAP');
        if (killed) {
          this.zombies.splice(idx, 1);
        }
      }
    }
    if (trapRes.hurtPlayer) {
      this.hurtPlayer(
        25,
        nearestActiveTrap?.x ?? this.player.x,
        nearestActiveTrap?.y ?? this.player.y
      );
    }
    if (this.networkRole === 'COOP_HOST') {
      for (const trap of trapRes.activeTraps) {
        for (const actor of this.coopClients.values()) {
          if (actor.isDowned || actor.isSpectating || actor.hurtGrace > 0) continue;
          if (
            Math.abs(actor.x - trap.x) <= trap.width * 0.5 &&
            Math.abs(actor.y - trap.y) <= trap.height * 0.5
          ) {
            this.hurtClientActor(actor, 25, trap.x, trap.y);
          }
        }
      }
    }
    for (let ei = 0; ei < trapRes.endedTraps.length; ei++) {
      const ended = trapRes.endedTraps[ei];
      this.audio.playElectricTrap('END', this.getSpatialPos(ended.x, ended.y));
    }
    if (trapRes.endedTraps.length > 0) {
      this.pushHudSnapshot();
    }

    // Emit rising atmospheric embers & drifting smoke from visible burning barrels and floor fires
    this.fireEmitTimer -= dt;
    if (this.fireEmitTimer <= 0 && this.particles.length < 240) {
      this.fireEmitTimer = 0.085;
      for (const f of this.map.fires) {
        if (
          f.x < this.camX - 180 ||
          f.x > this.camX + this.viewWidth + 180 ||
          f.y < this.camY - 180 ||
          f.y > this.camY + this.viewHeight + 180
        ) {
          continue;
        }
        // Soft billowing smoke plume drifting diagonally across prison air
        if (Math.random() < 0.62) {
          this.particles.push({
            x: f.x + (Math.random() - 0.5) * f.radius * 0.9,
            y: f.y + (Math.random() - 0.5) * f.radius * 0.9,
            vx: -10 + Math.random() * 24,
            vy: -24 - Math.random() * 22,
            size: 7 + Math.random() * 7,
            color: '#2c2523',
            alpha: 0.24,
            life: 1.5 + Math.random() * 1.1,
            maxLife: 2.6,
            drag: 0.45,
            kind: 'smoke',
            rotation: Math.random() * Math.PI * 2,
            vRot: (Math.random() - 0.5) * 0.6,
            glow: false,
          });
        }
        // Bright glowing ember spark shooting upward from flames
        if (Math.random() < 0.45) {
          this.particles.push({
            x: f.x + (Math.random() - 0.5) * f.radius * 0.85,
            y: f.y + (Math.random() - 0.5) * f.radius * 0.85,
            vx: (Math.random() - 0.5) * 42,
            vy: -38 - Math.random() * 44,
            size: 1.5 + Math.random() * 1.8,
            color: Math.random() < 0.5 ? '#ff9d3b' : '#ff5a1f',
            alpha: 0.92,
            life: 0.55 + Math.random() * 0.55,
            maxLife: 1.1,
            drag: 1.4,
            kind: 'spark',
            rotation: 0,
            vRot: 0,
            glow: true,
          });
        }
      }
    }

    // 9g. Update Electro-Warden Boss Projectiles
    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const p = this.bossProjectiles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.bossProjectiles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (this.isBlockedForBulletPoint(p.x, p.y)) {
        this.spawnBallisticWallImpactFx(p.x, p.y, Math.atan2(p.vy, p.vx), [245, 158, 11]);
        this.bossProjectiles.splice(i, 1);
        continue;
      }
      let struckTarget = false;
      if (
        !this.isDowned &&
        !this.hostIsSpectating &&
        Math.hypot(p.x - this.player.x, p.y - this.player.y) <= p.radius + this.player.radius
      ) {
        this.hurtPlayer(p.damage, p.x, p.y);
        struckTarget = true;
      } else if (this.networkRole === 'COOP_HOST') {
        for (const actor of this.coopClients.values()) {
          if (actor.isDowned || actor.isSpectating) continue;
          if (Math.hypot(p.x - actor.x, p.y - actor.y) <= p.radius + actor.radius) {
            this.hurtClientActor(actor, p.damage, p.x, p.y);
            struckTarget = true;
            break;
          }
        }
      }
      if (struckTarget) {
        this.spawnBallisticWallImpactFx(p.x, p.y, Math.atan2(p.vy, p.vx), [245, 158, 11]);
        this.bossProjectiles.splice(i, 1);
      }
    }

    // 10. Update Hitscan FX, Transient Lights, Particles, Shell Casings, Callouts
    updateHitscanTracers(this.hitscanTracers, dt);
    updateMuzzleFlashes(this.muzzleFlashes, dt);

    for (let i = this.transientLights.length - 1; i >= 0; i--) {
      this.transientLights[i].life -= dt;
      if (this.transientLights[i].life <= 0) this.transientLights.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.rotation += p.vRot * dt;
    }

    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      const damp = Math.exp(-5.5 * dt);
      c.vx *= damp;
      c.vy *= damp;
      c.angle += c.vAngle * dt;
      c.vAngle *= damp;
      if (c.life <= 0) {
        this.gore.stampShellCasing(c.x, c.y, c.angle);
        this.audio.playShellBounce(this.getSpatialPos(c.x, c.y));
        this.casings.splice(i, 1);
      }
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const co = this.callouts[i];
      co.life -= dt;
      co.y -= 26 * dt;
      if (co.life <= 0) this.callouts.splice(i, 1);
    }

    if (this.statusBanner) {
      this.statusBanner.timer -= dt;
      if (this.statusBanner.timer <= 0) this.statusBanner = null;
    }

    const activeSector = getSectorAt(this.map.sectors, this.player.x, this.player.y);
    if (activeSector !== this.lastSectorName) {
      this.lastSectorName = activeSector;
      this.sectorBanner = {
        name: activeSector,
        subtitle: SECTOR_SUBTITLES[activeSector] ?? 'Ironwood Penitentiary',
        timer: 2.3,
        duration: 2.3,
      };
      this.pushHudSnapshot();
    }
    if (this.sectorBanner) {
      this.sectorBanner.timer -= dt;
      if (this.sectorBanner.timer <= 0) this.sectorBanner = null;
    }

    // 11. Broadcast 20 Hz Authoritative WorldSnapshot when hosting Co-op
    if (this.networkRole === 'COOP_HOST') {
      this.netSnapshotTimer -= dt;
      if (this.netSnapshotTimer <= 0) {
        this.netSnapshotTimer = 0.05;
        this.transport.broadcastSnapshot(this.buildCoOpWorldSnapshot());
      }
    }

    // Throttled HUD snapshot (~15Hz) so React stays whisper-quiet while recoil runs at 60fps!
    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.065;
      this.pushHudSnapshot();
    }
  }

  // =========================================================================
  // CO-OP HOST SIMULATION & SNAPSHOT BUILDER
  // =========================================================================

  private giveWeaponToClientLoadout(actor: CoOpClientActor, weaponId: WeaponId): void {
    const spec = WEAPONS[weaponId];
    const wState = actor.weapons[weaponId];
    wState.unlocked = true;
    wState.packAPunched = false;
    wState.displayName = spec.name;
    wState.ammoInMag = spec.magSize;
    wState.ammoReserve = spec.maxReserve;

    if (!actor.loadout.includes(weaponId)) {
      if (actor.loadout.length < 2) {
        actor.loadout.push(weaponId);
      } else {
        const replaceIdx = Math.max(0, actor.loadout.indexOf(actor.activeWeaponId));
        const droppedId = actor.loadout[replaceIdx];
        if (droppedId) {
          actor.weapons[droppedId].unlocked = false;
          actor.weapons[droppedId].packAPunched = false;
          actor.weapons[droppedId].displayName = WEAPONS[droppedId].name;
        }
        actor.loadout[replaceIdx] = weaponId;
      }
    }
    actor.activeWeaponId = weaponId;
    actor.reloading = false;
    actor.reloadTimer = 0;
  }

  private updateCoOpHostClients(dt: number): void {
    for (const actor of this.coopClients.values()) {
      if (actor.statusBannerTimer > 0) {
        actor.statusBannerTimer -= dt;
        if (actor.statusBannerTimer <= 0) actor.statusBanner = null;
      }
      if (actor.knifeCooldown > 0) actor.knifeCooldown = Math.max(0, actor.knifeCooldown - dt);
      if (actor.hurtGrace > 0) actor.hurtGrace = Math.max(0, actor.hurtGrace - dt);
      if (actor.damageFlash > 0) actor.damageFlash = Math.max(0, actor.damageFlash - dt * 2.2);
      actor.muzzleKick = Math.max(0, actor.muzzleKick - dt * 38);
      actor.fireCooldown = Math.max(0, actor.fireCooldown - dt);
      actor.fireHeat = Math.max(0, actor.fireHeat - dt * 1.45);
      if (actor.phdDiveCooldown > 0) actor.phdDiveCooldown = Math.max(0, actor.phdDiveCooldown - dt);
      for (let wi = 0; wi < WEAPON_ORDER.length; wi++) {
        const wid = WEAPON_ORDER[wi];
        const cd = actor.ammoModCooldowns[wid] ?? 0;
        if (cd > 0) actor.ammoModCooldowns[wid] = Math.max(0, cd - dt);
      }

      const actions = actor.pendingActions.splice(0, actor.pendingActions.length);
      for (const act of actions) {
        if (actor.isSpectating) continue;
        switch (act) {
          case 'RELOAD': {
            if (!actor.reloading) {
              const w = actor.weapons[actor.activeWeaponId];
              const sp = getEffectiveWeaponSpec(actor.activeWeaponId, w.packAPunched);
              if (w.ammoInMag < sp.magSize && w.ammoReserve > 0) {
                const perkMods = computePerkModifiers(actor.perks);
                const emptyRatio = Math.max(0.35, Math.min(1, 1 - w.ammoInMag / Math.max(1, sp.magSize)));
                actor.reloadDuration = Math.max(0.35, sp.reloadTime * perkMods.reloadTimeMult);
                actor.reloading = true;
                actor.reloadTimer = actor.reloadDuration;
                if (perkMods.hasElectricCherry && !actor.isDowned) {
                  this.triggerElectricCherryBurst(actor.x, actor.y, emptyRatio, actor.peerId);
                }
              }
            }
            break;
          }
          case 'INTERACT':
            if (!actor.isDowned) this.tryInteractForClientActor(actor);
            break;
          case 'KNIFE':
            if (!actor.isDowned) this.tryKnifeMeleeForClient(actor);
            break;
          case 'MONKEY_THROW':
            if (!actor.isDowned) this.tryThrowMonkeyBombForClient(actor);
            break;
          case 'PING': {
            const px =
              typeof actor.lastInput.pingWorldX === 'number'
                ? actor.lastInput.pingWorldX
                : actor.x + Math.cos(actor.angle) * 160;
            const py =
              typeof actor.lastInput.pingWorldY === 'number'
                ? actor.lastInput.pingWorldY
                : actor.y + Math.sin(actor.angle) * 160;
            this.triggerTacticalPing(actor.peerId, actor.name, actor.color, px, py);
            break;
          }
          case 'GRENADE_THROW':
            if (!actor.isDowned) {
              throwCookedGrenade(
                actor.grenadesState,
                actor.x + Math.cos(actor.angle) * 16,
                actor.y + Math.sin(actor.angle) * 16,
                actor.angle
              );
            }
            break;
          case 'WEAPON_1':
          case 'WEAPON_2':
          case 'WEAPON_3': {
            if (actor.isDowned) break;
            const slotIdx = act === 'WEAPON_1' ? 0 : act === 'WEAPON_2' ? 1 : 2;
            const targetId = actor.loadout[slotIdx];
            if (targetId && actor.weapons[targetId].unlocked && targetId !== actor.activeWeaponId) {
              actor.activeWeaponId = targetId;
              actor.reloading = false;
              actor.reloadTimer = 0;
              actor.fireCooldown = 0.14;
              actor.burstShotsFired = 0;
            }
            break;
          }
          case 'WEAPON_NEXT':
          case 'WEAPON_PREV': {
            if (actor.isDowned || actor.loadout.length < 2) break;
            const curIdx = Math.max(0, actor.loadout.indexOf(actor.activeWeaponId));
            const dir = act === 'WEAPON_NEXT' ? 1 : -1;
            const nextId = actor.loadout[(curIdx + dir + actor.loadout.length) % actor.loadout.length];
            if (nextId && nextId !== actor.activeWeaponId) {
              actor.activeWeaponId = nextId;
              actor.reloading = false;
              actor.reloadTimer = 0;
              actor.fireCooldown = 0.14;
              actor.burstShotsFired = 0;
            }
            break;
          }
        }
      }

      if (actor.isSpectating) {
        actor.vx = 0;
        actor.vy = 0;
        continue;
      }

      const inp = actor.lastInput;
      const moveLen = Math.hypot(inp.moveX, inp.moveY);
      const mx = moveLen > 1 ? inp.moveX / moveLen : inp.moveX;
      const my = moveLen > 1 ? inp.moveY / moveLen : inp.moveY;
      const isMoving = Math.abs(mx) > 0.02 || Math.abs(my) > 0.02;

      const perkMods = computePerkModifiers(actor.perks);
      const wasClientSprinting = actor.isSprinting;
      const wantsSprint =
        inp.sprinting &&
        !inp.firing &&
        !actor.reloading &&
        !actor.isDowned &&
        !actor.grenadesState.cooking;
      actor.isSprinting = updateStamina(
        actor.staminaState,
        wantsSprint,
        isMoving,
        dt,
        perkMods.staminaDurationMult
      );
      if (actor.isSprinting && isMoving) {
        actor.sprintHoldSec += dt;
      } else {
        if (
          wasClientSprinting &&
          actor.sprintHoldSec >= 0.72 &&
          perkMods.hasPhdFlopper &&
          actor.phdDiveCooldown <= 0 &&
          !actor.isDowned
        ) {
          actor.phdDiveCooldown = 3.5;
          this.triggerPhdFlopperDiveBoom(actor.x, actor.y, actor.peerId);
        }
        actor.sprintHoldSec = 0;
      }

      if (isMoving) {
        actor.walkPhase += dt * (actor.isSprinting ? 15 : 11);
      }

      const weightMult = actor.activeWeaponId === 'HAMR' ? 0.89 : 1.0;
      const sprintMult = actor.isDowned ? 0.35 : actor.isSprinting ? 1.38 * perkMods.sprintSpeedMult : 1.0;
      const moveSpeed = 228 * weightMult * perkMods.moveSpeedMult * sprintMult;
      const accel = 16;
      actor.vx += (mx * moveSpeed - actor.vx) * Math.min(1, accel * dt);
      actor.vy += (my * moveSpeed - actor.vy) * Math.min(1, accel * dt);

      if (
        inp.grenadeCooking &&
        !actor.isDowned &&
        !actor.grenadesState.cooking &&
        actor.grenadesState.count > 0
      ) {
        startCookingGrenade(actor.grenadesState);
      }
      const inHand = updateGrenadeCooking(actor.grenadesState, dt, actor.x, actor.y);
      if (inHand) {
        this.handleGrenadeExplosion(inHand, true, actor.peerId);
      }
      const gRes = updateGrenades(actor.grenadesState, dt, this.map.grid);
      for (const bounce of gRes.bounces) {
        this.audio.playGrenadeBounce(this.getSpatialPos(bounce.x, bounce.y));
      }
      for (const exp of gRes.explosions) {
        this.handleGrenadeExplosion(exp, false, actor.peerId);
      }

      const resolved = resolveMapCollision(
        this.map.grid,
        actor.x + actor.vx * dt,
        actor.y + actor.vy * dt,
        actor.radius
      );
      const barrelRes = this.resolveBarrelCollision(resolved.x, resolved.y, actor.radius);
      actor.x = barrelRes.x;
      actor.y = barrelRes.y;
      resolvePropsCollision(this.layoutProps, actor);
      resolveBarricadeCollisionForPlayer(this.barricadesState.barricades, actor);
      const postSolid = resolveMapCollision(this.map.grid, actor.x, actor.y, actor.radius);
      actor.x = postSolid.x;
      actor.y = postSolid.y;
      actor.angle = Number.isFinite(inp.angle) ? inp.angle : actor.angle;

      actor.timeSinceHurt += dt;
      if (!actor.isDowned && actor.timeSinceHurt > 5.5 && actor.hp < actor.maxHp) {
        actor.hp = Math.min(actor.maxHp, actor.hp + 12 * dt);
      }

      if (actor.reloading) {
        actor.reloadTimer -= dt;
        if (actor.reloadTimer <= 0) {
          const w = actor.weapons[actor.activeWeaponId];
          const sp = getEffectiveWeaponSpec(actor.activeWeaponId, w.packAPunched);
          const needed = Math.max(0, sp.magSize - w.ammoInMag);
          const taken = Math.min(needed, w.ammoReserve);
          w.ammoInMag += taken;
          w.ammoReserve -= taken;
          actor.reloading = false;
          actor.reloadTimer = 0;
        }
      } else if (inp.firing) {
        if (actor.fireCooldown <= 0) {
          const w = actor.weapons[actor.activeWeaponId];
          const sp = getEffectiveWeaponSpec(actor.activeWeaponId, w.packAPunched);
          if (sp.automatic || Boolean(inp.autoFireSemi) || actor.triggerReleasedSinceShot) {
            this.fireWeaponForClient(actor);
          }
        }
      } else {
        actor.triggerReleasedSinceShot = true;
        actor.burstShotsFired = 0;
      }
    }
  }

  private fireWeaponForClient(actor: CoOpClientActor): void {
    const wState = actor.weapons[actor.activeWeaponId];
    const spec = getEffectiveWeaponSpec(actor.activeWeaponId, wState.packAPunched);
    if (actor.reloading) return;
    if (wState.ammoInMag <= 0) {
      actor.fireCooldown = 0.22;
      if (wState.ammoReserve > 0) {
        const mods = computePerkModifiers(actor.perks);
        actor.reloadDuration = Math.max(0.35, spec.reloadTime * mods.reloadTimeMult);
        actor.reloading = true;
        actor.reloadTimer = actor.reloadDuration;
      }
      return;
    }

    const isPackAPunched = Boolean(wState.packAPunched);
    const perkMods = computePerkModifiers(actor.perks);
    const instaKill = isInstaKillActive(this.powerUpsState);
    const damageMultiplier = instaKill ? 9999 : perkMods.damageMult;

    wState.ammoInMag -= 1;
    actor.burstShotsFired += 1;
    actor.triggerReleasedSinceShot = false;
    const inBurst = actor.burstShotsFired < spec.burstCount;
    actor.fireCooldown =
      (inBurst ? spec.burstInterval : spec.fireInterval) * perkMods.fireIntervalMult;
    actor.fireHeat = Math.min(1.0, actor.fireHeat + (spec.id === 'HAMR' ? 0.16 : 0.11));

    const spread = spec.spreadRad * (1 + actor.fireHeat * 0.65);
    const shotAngle = actor.angle + (Math.random() - 0.5) * spread * 2;
    const muzzleDist = 24;
    const sideOffset = 5;
    const mx =
      actor.x + Math.cos(actor.angle) * muzzleDist - Math.sin(actor.angle) * sideOffset;
    const my =
      actor.y + Math.sin(actor.angle) * muzzleDist + Math.cos(actor.angle) * sideOffset;
    let flashX = mx;
    let flashY = my;
    let flashRgb: [number, number, number] = spec.bulletLightRgb;

    if (spec.isPlasma || spec.isExplosive) {
      const muzzleHit = this.findWallOrBarrelAlongSegment(actor.x, actor.y, mx, my);
      flashX = muzzleHit ? muzzleHit.x : mx;
      flashY = muzzleHit ? muzzleHit.y : my;
      const shotId = this.nextEntityId++;
      const bullet: Bullet = {
        id: shotId,
        ownerPeerId: actor.peerId,
        weaponId: spec.id,
        x: flashX,
        y: flashY,
        prevX: actor.x,
        prevY: actor.y,
        spawnX: flashX,
        spawnY: flashY,
        vx: Math.cos(shotAngle) * spec.projectileSpeed,
        vy: Math.sin(shotAngle) * spec.projectileSpeed,
        angle: shotAngle,
        damage: spec.damage * damageMultiplier,
        splashRadius: spec.splashRadius,
        splashDamage: spec.splashDamage * damageMultiplier,
        life: 1.8,
        maxLife: 1.8,
        lightRadius: spec.bulletLightRadius,
        lightRgb: flashRgb,
        lightIntensity: spec.bulletLightIntensity,
        tracerLength: spec.tracerLength,
        tracerWidth: spec.tracerWidth,
        pelletColor: spec.pelletColor,
        isPlasma: spec.isPlasma,
        goreForce: spec.goreForce,
        isPackAPunched,
      };
      this.muzzleFlashes.push({
        x: flashX,
        y: flashY,
        angle: shotAngle,
        weaponId: spec.id,
        radius: spec.muzzleFlashRadius,
        color: isPackAPunched ? '#e879f9' : spec.muzzleFlashColor,
        lightRgb: flashRgb,
        isPlasma: spec.isPlasma,
        isPackAPunched,
        life: 0.065,
        maxLife: 0.065,
        seed: shotId,
      });
      if (muzzleHit) {
        this.triggerBulletWallImpact(bullet);
      } else {
        this.bullets.push(bullet);
      }
      this.transport.broadcastEvent({
        type: 'FX_SHOT',
        shooterSlot: actor.slot,
        weaponId: spec.id,
        isPackAPunched,
        originX: flashX,
        originY: flashY,
        angle: shotAngle,
        isHitscan: false,
        muzzleColor: isPackAPunched ? '#e879f9' : spec.muzzleFlashColor,
        lightRgb: flashRgb,
        tracerColor: isPackAPunched ? '#e879f9' : spec.pelletColor,
        tracerWidth: spec.tracerWidth,
        muzzleRadius: spec.muzzleFlashRadius,
        impacts: [],
      });
    } else {
      const shotId = this.nextEntityId++;
      const pelletCount = Math.max(1, spec.pelletCount ?? 1);
      const results =
        pelletCount > 1
          ? resolveMultiPelletHitscanShot(
              {
                grid: this.map.grid,
                fires: this.map.fires,
                zombies: this.zombies,
                explosiveBarrels: this.explosiveBarrels,
              },
              {
                shotId,
                playerX: actor.x,
                playerY: actor.y,
                muzzleX: mx,
                muzzleY: my,
                angle: actor.angle,
                spec,
                isPackAPunched,
                damageMultiplier,
                pelletCount,
                spreadRad: spread,
                seed: shotId,
              }
            )
          : [
              resolveHitscanShot(
                {
                  grid: this.map.grid,
                  fires: this.map.fires,
                  zombies: this.zombies,
                  explosiveBarrels: this.explosiveBarrels,
                },
                {
                  shotId,
                  playerX: actor.x,
                  playerY: actor.y,
                  muzzleX: mx,
                  muzzleY: my,
                  angle: shotAngle,
                  spec,
                  isPackAPunched,
                  damageMultiplier,
                  seed: shotId,
                }
              ),
            ];
      flashX = results[0].originX;
      flashY = results[0].originY;
      flashRgb = results[0].muzzleFlash.lightRgb;
      for (let r = 0; r < results.length; r++) {
        const result = results[r];
        this.hitscanTracers.push(result.tracer);
        if (result.muzzleFlash.life > 0) this.muzzleFlashes.push(result.muzzleFlash);
        const fxImpacts: Array<{ x: number; y: number; hitZombie: boolean; isCritical?: boolean; angle: number }> = [];
        for (const impact of result.impacts) {
          if (impact.kind === 'ZOMBIE' && impact.zombieId !== undefined) {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: true, isCritical: impact.isCritical, angle: result.angle });
            const zIdx = this.zombies.findIndex((c) => c.id === impact.zombieId);
            if (zIdx !== -1) {
              const z = this.zombies[zIdx];
              if (wState.ammoMod) {
                this.tryProcElementalAmmoMod(wState.ammoMod, spec.id, z, actor.peerId);
              }
              const goreMult = impact.isCritical ? 1.25 : 1.0;
              const killed = this.damageZombie(
                z,
                impact.damageApplied ?? spec.damage * damageMultiplier,
                result.angle,
                spec.goreForce * goreMult,
                false,
                Boolean(impact.isCritical),
                undefined,
                actor.peerId
              );
              if (killed) {
                const stillIdx = this.zombies.findIndex((c) => c.id === z.id);
                if (stillIdx !== -1) this.zombies.splice(stillIdx, 1);
              }
            }
          } else if (impact.kind === 'EXPLOSIVE_BARREL' && impact.explosiveBarrelId) {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: false, angle: result.angle });
            this.spawnBallisticWallImpactFx(impact.x, impact.y, result.angle, [255, 165, 52], true);
            const b = this.explosiveBarrels.find((eb) => eb.id === impact.explosiveBarrelId);
            if (b && b.state !== 'EXPLODED') {
              const res = damageExplosiveBarrel(b, spec.damage * (pelletCount > 1 ? 0.55 : 1));
              if (res === 'DETONATED') {
                this.detonateExplosiveBarrel(b, actor.peerId);
              }
            }
          } else if (impact.kind === 'WALL' || impact.kind === 'BARREL') {
            fxImpacts.push({ x: impact.x, y: impact.y, hitZombie: false, angle: result.angle });
            this.spawnBallisticWallImpactFx(impact.x, impact.y, result.angle, flashRgb, impact.kind === 'BARREL');
          }
        }
        this.transport.broadcastEvent({
          type: 'FX_SHOT',
          shooterSlot: actor.slot,
          weaponId: spec.id,
          isPackAPunched,
          originX: result.originX,
          originY: result.originY,
          angle: result.angle,
          isHitscan: true,
          endX: result.endX,
          endY: result.endY,
          muzzleColor: result.muzzleFlash.color,
          lightRgb: flashRgb,
          tracerColor: result.tracer.color,
          tracerWidth: result.tracer.width,
          muzzleRadius: result.muzzleFlash.radius,
          impacts: fxImpacts,
        });
      }
    }

    actor.muzzleKick = spec.isPlasma ? 7.5 : spec.id === 'HAMR' ? 6.0 : 4.2;
    this.transientLights.push({
      x: flashX,
      y: flashY,
      radius: spec.muzzleFlashRadius * 0.9,
      rgb: flashRgb,
      intensity: 1.0,
      life: 0.068,
      maxLife: 0.068,
      castShadows: true,
    });
    this.audio.playGunshot(spec.id, isPackAPunched);
    if (wState.ammoInMag === 0 && wState.ammoReserve > 0) {
      const mods = computePerkModifiers(actor.perks);
      actor.reloadDuration = Math.max(0.35, spec.reloadTime * mods.reloadTimeMult);
      actor.reloading = true;
      actor.reloadTimer = actor.reloadDuration;
    }
  }

  private tryKnifeMeleeForClient(actor: CoOpClientActor): void {
    if (actor.isDowned || actor.isSpectating || actor.knifeCooldown > 0) return;
    actor.reloading = false;
    actor.reloadTimer = 0;
    actor.knifeCooldown = KNIFE_COOLDOWN;
    const { hits, fx } = performKnifeSlash(actor.x, actor.y, actor.angle, this.zombies, this.map.grid);
    this.knifeSlashes.push(fx);
    this.audio.playKnifeSlash(hits.length > 0);
    this.transport.broadcastEvent({
      type: 'FX_KNIFE',
      x: actor.x,
      y: actor.y,
      angle: actor.angle,
      hit: hits.length > 0,
    });
    for (const h of hits) {
      const zIdx = this.zombies.findIndex((c) => c.id === h.zombieId);
      if (zIdx === -1) continue;
      const z = this.zombies[zIdx];
      const killed = this.damageZombie(
        z,
        KNIFE_DAMAGE,
        h.angle,
        1.4,
        false,
        true,
        Math.max(KNIFE_KILL_POINTS, z.pointsOnKill),
        actor.peerId
      );
      if (killed) this.zombies.splice(zIdx, 1);
    }
  }

  private getInteractionPromptForClientActor(actor: CoOpClientActor): NearbyCratePrompt | null {
    if (this.phase !== 'PLAYING' && this.phase !== 'PAUSED') return null;
    if (actor.isDowned || actor.isSpectating) return null;

    const downed = this.getNearestDownedTeammateFor(actor.x, actor.y, actor.peerId);
    if (downed) {
      return {
        id: `REVIVE_${downed.peerId}`,
        label: `TEAMMATE DOWN · ${downed.name}`,
        actionText: `HOLD [F] TO REVIVE ${downed.name}`,
        cost: 0,
        canAfford: true,
        accentColor: '#ef4444',
        keyHint: 'HOLD F / E',
        kind: 'REVIVE',
        progress: downed.reviveProgress,
      };
    }

    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);
    if (isNearMasterKeyDrop(this.escapeQuest, actor.x, actor.y)) {
      const p = getMasterKeyPrompt(this.escapeQuest);
      if (p) return p;
    }
    if (isNearPackAPunch(this.packAPunchMachine, actor.x, actor.y)) {
      return getPackAPunchPrompt(this.packAPunchMachine, actor.weapons[actor.activeWeaponId], actor.points, powerOn);
    }
    if (isNearPowerSwitch(this.mapProgression, actor.x, actor.y)) {
      const p = getPowerSwitchPrompt(this.mapProgression);
      if (p) return p;
    }
    const fuse = getNearestFuse(this.mapProgression, actor.x, actor.y);
    if (fuse) return getFusePrompt(fuse);
    const stash = getNearestSecretStash(this.mapProgression, actor.x, actor.y);
    if (stash) return getSecretStashPrompt(stash);
    if (isNearOverrideConsole(this.escapeQuest, actor.x, actor.y)) {
      const p = getOverrideConsolePrompt(this.escapeQuest);
      if (p) return p;
    }
    const relay = getNearestInteractableRelay(this.escapeQuest, actor.x, actor.y);
    if (relay) {
      const p = getSignalRelayPrompt(this.escapeQuest, relay);
      if (p) return p;
    }
    if (isNearExtractionBeacon(this.escapeQuest, actor.x, actor.y)) {
      const p = getExtractionBeaconPrompt(this.escapeQuest);
      if (p) return p;
    }
    const box = getNearestMysteryBox(this.mysteryBoxState, actor.x, actor.y, fireSale);
    if (box) {
      const p = getMysteryBoxPrompt(box, actor.points, fireSale);
      if (p) return p;
    }
    const perk = getNearestPerkMachine(this.perksState, actor.x, actor.y);
    if (perk) {
      const clientPerksState: PerksState = {
        owned: actor.perks,
        machines: this.perksState.machines,
        maxSlots: actor.maxPerkSlots,
      };
      return getPerkPrompt(clientPerksState, perk, actor.points, powerOn);
    }
    const trap = getNearestElectricTrapSwitch(this.mapProgression, actor.x, actor.y);
    if (trap) return getElectricTrapPrompt(trap, actor.points, powerOn);
    if (isNearLockedVaultDoor(this.mapProgression, actor.x, actor.y)) {
      const p = getVaultDoorPrompt(this.mapProgression);
      if (p) return p;
    }
    const door = getNearestClosedDoor(this.mapProgression, actor.x, actor.y);
    if (door) return getDoorPrompt(door, actor.points);
    const crate = this.getNearestCrateAt(actor.x, actor.y);
    if (crate) {
      if (crate.weaponId) {
        const wState = actor.weapons[crate.weaponId];
        const spec = getEffectiveWeaponSpec(crate.weaponId, wState.packAPunched);
        if (wState.unlocked) {
          const refillCost = crate.weaponId === 'RAY_GUN' ? 750 : 500;
          return {
            id: crate.id,
            label: crate.label,
            actionText: `Refill ${spec.name} Ammo`,
            cost: refillCost,
            canAfford: actor.points >= refillCost,
            accentColor: crate.accentColor,
            keyHint: 'F / E',
            kind: 'CRATE',
          };
        }
        return {
          id: crate.id,
          label: crate.label,
          actionText: `Unlock ${spec.name}`,
          cost: crate.cost,
          canAfford: actor.points >= crate.cost,
          accentColor: crate.accentColor,
          keyHint: 'F / E',
          kind: 'CRATE',
        };
      }
      if (crate.kind === 'AMMO_SUPPLY') {
        const wState = actor.weapons[actor.activeWeaponId];
        const spec = getEffectiveWeaponSpec(actor.activeWeaponId, wState.packAPunched);
        return {
          id: crate.id,
          label: crate.label,
          actionText: `Refill ${spec.name}`,
          cost: crate.cost,
          canAfford: actor.points >= crate.cost,
          accentColor: crate.accentColor,
          keyHint: 'F / E',
          kind: 'CRATE',
        };
      }
      return {
        id: crate.id,
        label: crate.label,
        actionText: actor.hp >= actor.maxHp ? 'Health Full' : 'Restore Full Health',
        cost: crate.cost,
        canAfford: actor.points >= crate.cost && actor.hp < actor.maxHp,
        accentColor: crate.accentColor,
        keyHint: 'F / E',
        kind: 'CRATE',
      };
    }
    const barricade = getNearestBarricade(this.barricadesState, actor.x, actor.y);
    const remPts = Math.max(0, this.barricadesState.repairCapThisWave - this.barricadesState.repairPointsThisWave);
    return getBarricadePrompt(barricade, remPts);
  }

  private tryInteractForClientActor(actor: CoOpClientActor): void {
    if (actor.isDowned || actor.isSpectating) return;
    const setBanner = (msg: string): void => {
      actor.statusBanner = msg;
      actor.statusBannerTimer = 2.2;
    };
    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);

    if (isNearMasterKeyDrop(this.escapeQuest, actor.x, actor.y) && tryPickupMasterKey(this.escapeQuest)) {
      this.audio.playKeyPickup(this.getSpatialPos(actor.x, actor.y));
      this.emitCoOpAudio('KEY_PICKUP', actor.x, actor.y);
      this.showStatusBanner(`${actor.name} ACQUIRED WARDEN'S MASTER KEY!`);
      setBanner("MASTER KEY ACQUIRED — CHARGE 3 RELAYS!");
      return;
    }

    if (isNearPackAPunch(this.packAPunchMachine, actor.x, actor.y)) {
      const papPos = this.getSpatialPos(this.packAPunchMachine.x, this.packAPunchMachine.y);
      if (this.packAPunchMachine.lockedByBossId) {
        const unlockRes = tryUnlockPackAPunch(this.packAPunchMachine, actor.points);
        if (!unlockRes.ok) {
          setBanner(unlockRes.message);
          return;
        }
        actor.points -= unlockRes.cost;
        this.audio.playMachineLockdown(false, papPos);
        this.showStatusBanner(`${actor.name} CLEARED PACK-A-PUNCH LOCKDOWN!`);
        return;
      }
      const res = interactPackAPunch(
        this.packAPunchMachine,
        actor.weapons[actor.activeWeaponId],
        actor.points,
        powerOn
      );
      if (!res.ok) {
        setBanner(res.message);
        return;
      }
      if (res.event.type === 'INSERTED') {
        this.papOwnerPeerId = actor.peerId;
        actor.points -= res.event.cost;
        this.papJinglePlayed = false;
        this.audio.playPackAPunch('INSERT', papPos);
        setBanner(`FORGING ${getEffectiveWeaponSpec(res.event.weaponId, true).name}...`);
      } else if (res.event.type === 'REPACKED') {
        actor.points -= res.event.cost;
        const modMeta = ELEMENTAL_MOD_META[res.event.ammoMod];
        actor.ammoModCooldowns[res.event.weaponId] = 0;
        this.audio.playPackAPunch('READY', papPos);
        this.audio.playElementalModProc(res.event.ammoMod, papPos);
        this.emitCoOpAudio('ELEMENTAL_PROC', this.packAPunchMachine.x, this.packAPunchMachine.y, res.event.ammoMod);
        setBanner(`${res.event.displayName} INFUSED · ${modMeta.name}!`);
      } else if (res.event.type === 'COLLECTED') {
        const upgSpec = getEffectiveWeaponSpec(res.event.weaponId, true);
        const target = actor.weapons[res.event.weaponId];
        if (!actor.loadout.includes(res.event.weaponId)) {
          this.giveWeaponToClientLoadout(actor, res.event.weaponId);
        }
        target.unlocked = true;
        target.packAPunched = true;
        target.displayName = upgSpec.name;
        target.ammoInMag = upgSpec.magSize;
        target.ammoReserve = upgSpec.maxReserve;
        actor.activeWeaponId = res.event.weaponId;
        actor.reloading = false;
        actor.reloadTimer = 0;
        this.audio.playPackAPunch('READY', papPos);
        setBanner(`${res.event.displayName} EQUIPPED`);
      }
      return;
    }

    if (isNearPowerSwitch(this.mapProgression, actor.x, actor.y) && getPowerSwitchPrompt(this.mapProgression)) {
      const res = tryActivatePowerSwitch(this.mapProgression);
      if (res.ok) {
        this.audio.playPowerSwitch();
        this.emitCoOpAudio('POWER_ON');
        this.showStatusBanner(`${actor.name} RESTORED MAIN POWER!`);
      }
      return;
    }

    const fuse = getNearestFuse(this.mapProgression, actor.x, actor.y);
    if (fuse) {
      const res = tryCollectFuse(this.mapProgression, fuse, this.map.grid);
      if (!res.ok) {
        setBanner(res.message);
        return;
      }
      actor.points += 250;
      actor.totalPointsEarned += 250;
      this.audio.playFusePickup(res.collectedCount, res.total, this.getSpatialPos(fuse.x, fuse.y));
      this.emitCoOpAudio('FUSE_PICKUP', fuse.x, fuse.y);
      this.showStatusBanner(res.bannerText);
      if (res.vaultJustOpened) {
        this.map.segments = rebuildOccluderSegments(this.map.grid);
        computeMultiSourceFlowField(this.map.grid, this.getStandingTargets(), this.flowField);
        syncEscapeQuestWithVault(this.escapeQuest, true);
        const vDoor = this.mapProgression.vaultDoor;
        this.audio.playVaultUnlock(this.getSpatialPos(vDoor.x, vDoor.y));
        this.emitCoOpAudio('VAULT_OPEN', vDoor.x, vDoor.y);
        this.showStatusBanner("PAP VAULT UNLOCKED! OVERRIDE READY IN WARDEN'S OFFICE");
      }
      return;
    }

    const stash = getNearestSecretStash(this.mapProgression, actor.x, actor.y);
    if (stash) {
      const res = tryClaimSecretStash(this.mapProgression, stash);
      if (!res.ok) {
        setBanner(res.message);
        return;
      }
      actor.points += res.bonusPoints;
      actor.totalPointsEarned += res.bonusPoints;
      if (res.rewardKind === 'BLUNDERGAT_CACHE') {
        this.giveWeaponToClientLoadout(actor, 'BLUNDERGAT');
        forceSpawnPowerUp(this.powerUpsState, 'DOUBLE_POINTS', stash.x, stash.y + 34);
      } else {
        const w = actor.weapons[actor.activeWeaponId];
        const sp = getEffectiveWeaponSpec(actor.activeWeaponId, w.packAPunched);
        w.ammoInMag = sp.magSize;
        w.ammoReserve = sp.maxReserve;
        actor.grenadesState.count = MAX_GRENADES;
        actor.reloading = false;
        actor.reloadTimer = 0;
      }
      this.audio.playSecretStash();
      this.showStatusBanner(`${actor.name}: ${res.bannerText}`);
      return;
    }

    if (isNearOverrideConsole(this.escapeQuest, actor.x, actor.y) && getOverrideConsolePrompt(this.escapeQuest)) {
      const overrideRes = tryActivateOverrideConsole(this.escapeQuest);
      if (!overrideRes.ok) {
        setBanner(overrideRes.message);
        return;
      }
      this.spawnBoss('WARDEN', true);
      this.audio.playExtractionSiren();
      this.emitCoOpAudio('EXTRACTION_SIREN');
      this.showStatusBanner('SECURITY OVERRIDE ACTIVE — DEFEAT THE KEYKEEPER WARDEN!');
      return;
    }

    const relay = getNearestInteractableRelay(this.escapeQuest, actor.x, actor.y);
    if (relay) {
      if (!this.escapeQuest.hasMasterKey || relay.state === 'LOCKED') {
        setBanner("NEEDS WARDEN'S MASTER KEY");
        return;
      }
      if (relay.state === 'IDLE' && tryActivateSignalRelay(this.escapeQuest, relay)) {
        this.audio.playPowerSwitch();
        this.emitCoOpAudio('POWER_ON');
        this.showStatusBanner(`${relay.label} ACTIVE — KILL ${relay.killsRequired} ZOMBIES INSIDE CIRCLE!`);
      }
      return;
    }

    if (isNearExtractionBeacon(this.escapeQuest, actor.x, actor.y)) {
      const beacon = this.escapeQuest.extractionBeacon;
      if (beacon.state === 'READY' && tryStartExtractionHoldout(this.escapeQuest)) {
        this.audio.playExtractionSiren();
        this.emitCoOpAudio('EXTRACTION_SIREN');
        this.showStatusBanner('EXTRACTION CHOPPER INBOUND — HOLD COURTYARD FOR 75s!');
        return;
      }
      if (beacon.state === 'EXTRACT_READY' && tryConfirmExtraction(this.escapeQuest)) {
        this.triggerEscapeVictory();
        return;
      }
      setBanner('CHARGE ALL 3 SIGNAL RELAYS TO CALL EXTRACTION!');
      return;
    }

    const box = getNearestMysteryBox(this.mysteryBoxState, actor.x, actor.y, fireSale);
    if (box) {
      const boxPos = this.getSpatialPos(box.x, box.y);
      if (box.lockedByBossId) {
        const unlockRes = tryUnlockMysteryBoxSpot(this.mysteryBoxState, box, actor.points);
        if (!unlockRes.ok) {
          setBanner(unlockRes.message);
          return;
        }
        actor.points -= unlockRes.cost;
        this.audio.playMachineLockdown(false, boxPos);
        this.showStatusBanner(`${actor.name} CLEARED MYSTERY BOX LOCKDOWN!`);
        return;
      }
      const canOfferMonkey = !actor.monkeyBombsUnlocked || actor.monkeyBombs < MAX_MONKEY_BOMBS;
      const res = interactMysteryBox(
        this.mysteryBoxState,
        box,
        actor.points,
        actor.loadout,
        fireSale,
        Math.random,
        canOfferMonkey
      );
      if (!res.ok) {
        setBanner(res.message);
        return;
      }
      if (res.event.type === 'ROLLED') {
        actor.points -= res.event.cost;
        this.audio.playMysteryBox(boxPos);
        setBanner(fireSale ? 'FIRE SALE · ROLLING BOX!' : 'MYSTERY BOX ROLLING...');
      } else if (res.event.type === 'MONKEY_TAKEN') {
        actor.monkeyBombsUnlocked = true;
        actor.monkeyBombs = MAX_MONKEY_BOMBS;
        this.audio.playCratePurchase(true);
        this.audio.playMonkeyThrow(false, boxPos);
        setBanner('MONKEY BOMBS ACQUIRED (x3) · PRESS [Q]!');
      } else if (res.event.type === 'TAKEN') {
        const wId = res.event.weaponId;
        this.giveWeaponToClientLoadout(actor, wId);
        this.audio.playCratePurchase(wId === 'RAY_GUN' || wId === 'BLUNDERGAT');
        setBanner(`${WEAPONS[wId].name} ACQUIRED!`);
      }
      return;
    }

    const perk = getNearestPerkMachine(this.perksState, actor.x, actor.y);
    if (perk) {
      if (perk.lockedByBossId) {
        const unlockRes = tryUnlockPerkMachine(this.perksState, perk, actor.points);
        if (!unlockRes.ok) {
          setBanner(unlockRes.message);
          return;
        }
        actor.points -= unlockRes.cost;
        this.audio.playMachineLockdown(false, this.getSpatialPos(perk.x, perk.y));
        this.showStatusBanner(`${actor.name} CLEARED ${unlockRes.label} LOCKDOWN!`);
        return;
      }
      const clientPerksState: PerksState = {
        owned: actor.perks,
        machines: this.perksState.machines,
        maxSlots: actor.maxPerkSlots,
      };
      const res = tryPurchasePerk(clientPerksState, perk, actor.points, powerOn);
      if (!res.ok) {
        setBanner(res.message);
        return;
      }
      actor.points -= res.cost;
      const mods = computePerkModifiers(actor.perks);
      actor.maxHp = mods.maxHp;
      if (res.perkId === 'JUGGERNOG') {
        actor.hp = Math.min(actor.maxHp, actor.hp + 150);
      }
      this.audio.playPerkJingle(res.perkId);
      setBanner(res.bannerText);
      return;
    }

    const trapSwitch = getNearestElectricTrapSwitch(this.mapProgression, actor.x, actor.y);
    if (trapSwitch) {
      const trapRes = tryActivateElectricTrap(this.mapProgression, trapSwitch, actor.points, powerOn);
      if (!trapRes.ok) {
        setBanner(trapRes.message);
        return;
      }
      actor.points -= trapRes.cost;
      this.electricTrapZapTimer = 0;
      this.audio.playElectricTrap('START', this.getSpatialPos(trapSwitch.x, trapSwitch.y));
      this.showStatusBanner(`${actor.name}: ${trapRes.bannerText}`);
      return;
    }

    const door = getNearestClosedDoor(this.mapProgression, actor.x, actor.y);
    if (door) {
      const doorRes = tryOpenDoor(this.mapProgression, door, actor.points, this.map.grid);
      if (!doorRes.ok) {
        setBanner(doorRes.message);
        return;
      }
      actor.points -= doorRes.cost;
      this.map.segments = rebuildOccluderSegments(this.map.grid);
      computeMultiSourceFlowField(this.map.grid, this.getStandingTargets(), this.flowField);
      this.audio.playDoorOpen(this.getSpatialPos(door.x, door.y));
      this.emitCoOpAudio('DOOR_OPEN', door.x, door.y);
      this.showStatusBanner(`${actor.name} OPENED ${door.label}!`);
      return;
    }

    const crate = this.getNearestCrateAt(actor.x, actor.y);
    if (!crate) return;
    if (crate.weaponId) {
      const wId = crate.weaponId;
      const wState = actor.weapons[wId];
      const spec = getEffectiveWeaponSpec(wId, wState.packAPunched);
      if (!actor.loadout.includes(wId)) {
        if (actor.points < crate.cost) {
          setBanner(`NEED ${crate.cost} PTS FOR ${spec.name}`);
          return;
        }
        actor.points -= crate.cost;
        this.giveWeaponToClientLoadout(actor, wId);
        this.audio.playCratePurchase(wId === 'RAY_GUN' || wId === 'BLUNDERGAT');
        setBanner(`${spec.name} ACQUIRED`);
      } else {
        const refillCost = wId === 'RAY_GUN' || wId === 'BLUNDERGAT' ? 750 : 500;
        if (actor.points < refillCost) {
          setBanner(`NEED ${refillCost} PTS TO REFILL ${spec.name}`);
          return;
        }
        actor.points -= refillCost;
        wState.ammoInMag = spec.magSize;
        wState.ammoReserve = spec.maxReserve;
        actor.reloading = false;
        this.audio.playCratePurchase(false);
        setBanner(`${spec.name} AMMO MAXED`);
      }
    } else if (crate.kind === 'AMMO_SUPPLY') {
      const wState = actor.weapons[actor.activeWeaponId];
      const spec = getEffectiveWeaponSpec(actor.activeWeaponId, wState.packAPunched);
      if (actor.points < crate.cost) {
        setBanner(`NEED ${crate.cost} PTS FOR MUNITIONS`);
        return;
      }
      actor.points -= crate.cost;
      wState.ammoInMag = spec.magSize;
      wState.ammoReserve = spec.maxReserve;
      actor.reloading = false;
      this.audio.playCratePurchase(false);
      setBanner(`${spec.name} RESUPPLIED`);
    } else if (crate.kind === 'MEDKIT_CRATE') {
      if (actor.hp >= actor.maxHp || actor.points < crate.cost) return;
      actor.points -= crate.cost;
      actor.hp = actor.maxHp;
      this.audio.playCratePurchase(false);
      setBanner(`FIELD BANDAGE APPLIED · ${actor.maxHp} HP`);
    }
  }

  private buildCoOpWorldSnapshot(): CoOpWorldSnapshot {
    const activeSpot = this.mysteryBoxState.spots.find((s) => s.active) ?? this.mysteryBoxState.spots[0];
    const hostLobby = this.coopLobby.players.find((p) => p.slot === 0);
    const players: CoOpSerializedPlayer[] = [
      {
        peerId: this.coopLobby.localPeerId || 'HOST',
        slot: 0,
        name: hostLobby?.name ?? 'PLAYER 1',
        color: COOP_SLOT_COLORS[0],
        x: this.player.x,
        y: this.player.y,
        angle: this.player.angle,
        hp: this.player.hp,
        maxHp: this.player.maxHp,
        points: this.points,
        totalPointsEarned: this.totalPointsEarned,
        kills: this.kills,
        gibs: this.gibs,
        downs: this.hostDowns,
        revives: this.hostRevives,
        activeWeaponId: this.activeWeaponId,
        activeWeaponPackAPunched: Boolean(this.weapons[this.activeWeaponId].packAPunched),
        loadout: [...this.loadout],
        weapons: cloneWeaponsRecord(this.weapons),
        reloading: this.reloading,
        reloadProgress: this.reloading
          ? Math.max(0, Math.min(1, 1 - this.reloadTimer / this.reloadDuration))
          : 0,
        activePerks: [...this.perksState.owned],
        maxPerkSlots: this.perksState.maxSlots,
        grenades: this.grenadesState.count,
        monkeyBombs: this.monkeyBombsCount,
        monkeyBombsUnlocked: this.monkeyBombsUnlocked,
        stamina: this.staminaState.stamina,
        isSprinting: this.isSprinting,
        isDowned: this.isDowned,
        bleedoutRatio: this.isDowned ? Math.max(0, Math.min(1, this.hostBleedoutTimer / 45)) : 1,
        reviveProgress: this.hostReviveProgress,
        isSpectating: this.hostIsSpectating,
        spectateTargetSlot: this.hostSpectateSlot,
        hurtGrace: this.player.hurtGrace,
        walkPhase: this.player.walkPhase,
        muzzleKick: this.player.muzzleKick,
        sectorName: getSectorAt(this.map.sectors, this.player.x, this.player.y),
        nearbyCrate: this.getActiveInteractionPrompt(),
        damageFlash: this.damageFlash,
        statusBanner: this.statusBanner ? this.statusBanner.text : null,
      },
    ];
    for (const actor of this.coopClients.values()) {
      players.push({
        peerId: actor.peerId,
        slot: actor.slot,
        name: actor.name,
        color: actor.color,
        x: actor.x,
        y: actor.y,
        angle: actor.angle,
        hp: actor.hp,
        maxHp: actor.maxHp,
        points: actor.points,
        totalPointsEarned: actor.totalPointsEarned,
        kills: actor.kills,
        gibs: actor.gibs,
        downs: actor.downs,
        revives: actor.revives,
        activeWeaponId: actor.activeWeaponId,
        activeWeaponPackAPunched: Boolean(actor.weapons[actor.activeWeaponId].packAPunched),
        loadout: [...actor.loadout],
        weapons: cloneWeaponsRecord(actor.weapons),
        reloading: actor.reloading,
        reloadProgress: actor.reloading
          ? Math.max(0, Math.min(1, 1 - actor.reloadTimer / actor.reloadDuration))
          : 0,
        activePerks: [...actor.perks],
        maxPerkSlots: actor.maxPerkSlots,
        grenades: actor.grenadesState.count,
        monkeyBombs: actor.monkeyBombs,
        monkeyBombsUnlocked: actor.monkeyBombsUnlocked,
        stamina: actor.staminaState.stamina,
        isSprinting: actor.isSprinting,
        isDowned: actor.isDowned,
        bleedoutRatio: actor.isDowned ? Math.max(0, Math.min(1, actor.bleedoutTimer / 45)) : 1,
        reviveProgress: actor.reviveProgress,
        isSpectating: actor.isSpectating,
        spectateTargetSlot: actor.spectateTargetSlot,
        hurtGrace: actor.hurtGrace,
        walkPhase: actor.walkPhase,
        muzzleKick: actor.muzzleKick,
        sectorName: getSectorAt(this.map.sectors, actor.x, actor.y),
        nearbyCrate: this.getInteractionPromptForClientActor(actor),
        damageFlash: actor.damageFlash,
        statusBanner: actor.statusBanner,
      });
    }
    players.sort((a, b) => a.slot - b.slot);

    const zombies: CoOpSerializedZombie[] = this.zombies.map((z) => ({
      id: z.id,
      archetype: z.archetype,
      x: Math.round(z.x * 10) / 10,
      y: Math.round(z.y * 10) / 10,
      angle: Math.round(z.angle * 100) / 100,
      radius: z.radius,
      hp: z.hp,
      maxHp: z.maxHp,
      hitFlash: z.hitFlash,
      walkPhase: z.walkPhase,
      attackWindup: z.attackWindup,
      attackWindupDuration: z.attackWindupDuration,
      bloodied: z.bloodied,
      isCrawler: z.isCrawler,
      isBurning: z.isBurning,
      isBoss: z.isBoss,
      bossName: z.bossName,
      helmetHp: z.helmetHp,
      helmetMaxHp: z.helmetMaxHp,
      helmetBroken: z.helmetBroken,
      slamWindup: z.slamWindup,
      isKeykeeper: z.isKeykeeper,
      frozenTimer: z.frozenTimer,
      turnedTimer: z.turnedTimer,
      electricStunTimer: z.electricStunTimer,
      burnTimer: z.burnTimer,
    }));

    return {
      tick: ++this.netTick,
      phase: this.phase,
      wave: this.wave,
      waveState: this.waveState,
      intermissionSeconds: Math.ceil(this.intermissionTimer),
      roundAnimPhase: this.roundAnimPhase,
      roundAnimProgress:
        this.roundAnimDuration > 0
          ? Math.max(0, Math.min(1, 1 - this.roundAnimTimer / this.roundAnimDuration))
          : 1,
      waveType: this.waveType,
      zombiesRemaining: this.zombies.length + this.waveToSpawn,
      powerOn: this.mapProgression.powerOn,
      dogRoundFog: this.dogRoundFog,
      lightningFlash: this.lightningFlash,
      nukeFlashAlpha: this.nukeFlashAlpha,
      fireSaleActive: isFireSaleActive(this.powerUpsState),
      doublePointsActive: getPointsMultiplier(this.powerUpsState) === 2,
      instaKillActive: isInstaKillActive(this.powerUpsState),
      activePowerUps: getActivePowerUpsSnapshot(this.powerUpsState),
      openedDoorIds: this.mapProgression.doors.filter((d) => d.opened).map((d) => d.id),
      destroyedSecretWallIds: this.mapProgression.secretWalls.filter((w) => w.destroyed).map((w) => w.id),
      claimedStashIds: this.mapProgression.secretStashes.filter((s) => s.claimed).map((s) => s.id),
      collectedFuseIds: this.mapProgression.fuses.filter((f) => f.collected).map((f) => f.id),
      vaultOpened: this.mapProgression.vaultDoor.opened,
      barricadePlanks: this.barricadesState.barricades.map((b) => b.planks),
      activeBoxSpotId: activeSpot ? activeSpot.id : '',
      boxState: activeSpot ? activeSpot.state : 'IDLE',
      boxDisplayWeaponId: activeSpot ? activeSpot.displayWeaponId : null,
      boxOfferedMonkeyBomb: activeSpot ? Boolean(activeSpot.offeredMonkeyBomb) : false,
      papState: this.packAPunchMachine.state,
      papWeaponId: this.packAPunchMachine.weaponId,
      lockedPerkIds: this.perksState.machines.map((m) => [m.id, m.lockedByBossId ?? null]),
      lockedBoxIds: this.mysteryBoxState.spots.map((s) => [s.id, s.lockedByBossId ?? null]),
      papLockedByBossId: this.packAPunchMachine.lockedByBossId ?? null,
      activeTrapStates: this.mapProgression.electricTraps.map((t) => ({
        id: t.id,
        state: t.state,
        timer: t.timer,
      })),
      powerUps: this.powerUpsState.drops.map((p) => ({
        id: p.id,
        kind: p.kind,
        x: p.x,
        y: p.y,
        bobPhase: p.bobPhase,
      })),
      bullets: this.bullets.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        angle: b.angle,
        isPlasma: b.isPlasma,
        isPackAPunched: Boolean(b.isPackAPunched),
        pelletColor: b.pelletColor,
      })),
      bossProjectiles: this.bossProjectiles.map((bp) => ({
        id: bp.id,
        x: bp.x,
        y: bp.y,
        radius: bp.radius,
        color: bp.color,
      })),
      grenades: this.grenadesState.grenades.map((g) => ({
        id: g.id,
        x: g.x,
        y: g.y,
        z: g.z,
        rotation: g.rotation,
      })),
      explosiveBarrels: this.explosiveBarrels.map((b) => ({
        id: b.id,
        state: b.state,
        hp: b.hp,
        fuseTimer: b.fuseTimer,
      })),
      napalmPools: this.napalmPools.map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        radius: p.radius,
        life: p.life,
        maxLife: p.maxLife,
        tickTimer: p.tickTimer,
      })),
      monkeyBombs: this.monkeyBombs.map((m) => ({
        id: m.id,
        x: m.x,
        y: m.y,
        vx: m.vx,
        vy: m.vy,
        z: m.z,
        vz: m.vz,
        fuse: m.fuse,
        maxFuse: m.maxFuse,
        lureRadius: m.lureRadius,
        landed: m.landed,
        cymbalPhase: m.cymbalPhase,
        upgraded: m.upgraded,
        screamPlayed: m.screamPlayed,
      })),
      pings: this.tacticalPings.map((p) => ({ ...p })),
      brownout: {
        active: this.brownoutState.active,
        remaining: this.brownoutState.remaining,
        intensity: this.brownoutState.intensity,
        warning: this.brownoutState.warningTimer > 0,
        warningTimer: this.brownoutState.warningTimer,
      },
      escapeQuest: {
        stage: this.escapeQuest.stage,
        overrideActivated: this.escapeQuest.overrideConsole.activated,
        masterKeyDrop: this.escapeQuest.masterKeyDrop
          ? {
              x: this.escapeQuest.masterKeyDrop.x,
              y: this.escapeQuest.masterKeyDrop.y,
              collected: this.escapeQuest.masterKeyDrop.collected,
            }
          : null,
        hasMasterKey: this.escapeQuest.hasMasterKey,
        relays: this.escapeQuest.signalRelays.map((r) => ({
          id: r.id,
          state: r.state,
          kills: r.kills,
          killsRequired: r.killsRequired,
        })),
        beaconState: this.escapeQuest.extractionBeacon.state,
        holdoutRemaining: this.escapeQuest.extractionBeacon.holdoutRemaining,
        extractProgress: this.escapeQuest.extractionBeacon.extractProgress,
        endlessRewardActive: this.escapeQuest.endlessRewardActive,
      },
      runElapsedSec: this.runElapsedSec,
      players,
      zombies,
    };
  }

  private getCoOpTeammateRenderStates(): CoOpTeammateRenderState[] {
    const out: CoOpTeammateRenderState[] = [];
    if (this.networkRole === 'COOP_HOST') {
      for (const actor of this.coopClients.values()) {
        out.push({
          peerId: actor.peerId,
          slot: actor.slot,
          name: actor.name,
          color: actor.color,
          x: actor.x,
          y: actor.y,
          angle: actor.angle,
          radius: actor.radius,
          walkPhase: actor.walkPhase,
          hurtGrace: actor.hurtGrace,
          muzzleKick: actor.muzzleKick,
          activeWeaponId: actor.activeWeaponId,
          activeWeaponPackAPunched: Boolean(actor.weapons[actor.activeWeaponId].packAPunched),
          isDowned: actor.isDowned,
          bleedoutRatio: actor.isDowned ? Math.max(0, Math.min(1, actor.bleedoutTimer / 45)) : 1,
          reviveProgress: actor.reviveProgress,
          isSpectating: actor.isSpectating,
          isSprinting: actor.isSprinting,
          knifeSwingTimer: actor.knifeCooldown > KNIFE_COOLDOWN - 0.18 ? actor.knifeCooldown : 0,
          grenadeCookRatio: actor.grenadesState.cooking
            ? Math.max(0, Math.min(1, 1 - actor.grenadesState.cookTimer / GRENADE_FUSE_SEC))
            : 0,
        });
      }
    } else if (this.networkRole === 'COOP_CLIENT') {
      for (const mirrored of this.mirroredPlayers.values()) {
        const sp = mirrored.state;
        if (sp.slot === this.clientLocalSlot) continue;
        out.push({
          peerId: sp.peerId,
          slot: sp.slot,
          name: sp.name,
          color: sp.color,
          x: sp.x,
          y: sp.y,
          angle: sp.angle,
          radius: 15,
          walkPhase: sp.walkPhase,
          hurtGrace: sp.hurtGrace,
          muzzleKick: Math.max(sp.muzzleKick, mirrored.recoilDecay),
          activeWeaponId: sp.activeWeaponId,
          activeWeaponPackAPunched: sp.activeWeaponPackAPunched,
          isDowned: sp.isDowned,
          bleedoutRatio: sp.bleedoutRatio,
          reviveProgress: sp.reviveProgress,
          isSpectating: sp.isSpectating,
          isSprinting: sp.isSprinting,
          knifeSwingTimer: 0,
          grenadeCookRatio: 0,
        });
      }
    }
    return out.sort((a, b) => a.slot - b.slot);
  }

  // =========================================================================
  // CO-OP CLIENT MIRRORING, INTERPOLATION & FX REPLAY
  // =========================================================================

  private handleIncomingSnapshot(snap: CoOpWorldSnapshot): void {
    const prevPhase = this.phase;
    this.lastClientSnapshot = snap;
    if (snap.phase === 'GAME_OVER' || snap.phase === 'VICTORY') {
      this.mapOpen = false;
      this.phase = snap.phase;
    } else if (snap.phase === 'PLAYING') {
      if (prevPhase === 'VICTORY') {
        this.audio.stopActiveRoundAudio();
        this.audio.startGameAmbience();
        this.audio.playPerkJingle('JUGGERNOG');
      }
      if (prevPhase !== 'PAUSED') {
        this.phase = 'PLAYING';
      }
    }
    this.wave = snap.wave;
    this.saveBestWave(snap.wave);
    this.waveState = snap.waveState;
    this.intermissionTimer = snap.intermissionSeconds;
    this.roundAnimPhase = snap.roundAnimPhase;
    this.roundAnimDuration = 1;
    this.roundAnimTimer = 1 - snap.roundAnimProgress;
    this.waveType = snap.waveType;
    this.dogRoundFog = snap.dogRoundFog;
    this.lightningFlash = snap.lightningFlash;
    this.nukeFlashAlpha = snap.nukeFlashAlpha;
    this.runElapsedSec = snap.runElapsedSec;

    this.applySharedWorldSnapshot(snap);

    const activePeerIds = new Set<string>();
    for (const sp of snap.players) {
      activePeerIds.add(sp.peerId);
      const existing = this.mirroredPlayers.get(sp.peerId);
      if (existing) {
        existing.state = { ...sp, x: existing.state.x, y: existing.state.y, angle: existing.state.angle };
        existing.targetX = sp.x;
        existing.targetY = sp.y;
        existing.targetAngle = sp.angle;
      } else {
        this.mirroredPlayers.set(sp.peerId, {
          state: { ...sp },
          targetX: sp.x,
          targetY: sp.y,
          targetAngle: sp.angle,
          recoilDecay: 0,
        });
      }
    }
    for (const key of this.mirroredPlayers.keys()) {
      if (!activePeerIds.has(key)) this.mirroredPlayers.delete(key);
    }

    const oldZombieMap = new Map<number, Zombie>();
    for (const oz of this.zombies) oldZombieMap.set(oz.id, oz);
    this.zombies = snap.zombies.map((sz) => {
      const prevZ = oldZombieMap.get(sz.id);
      return {
        id: sz.id,
        archetype: sz.archetype,
        x: prevZ ? prevZ.x + (sz.x - prevZ.x) * 0.45 : sz.x,
        y: prevZ ? prevZ.y + (sz.y - prevZ.y) * 0.45 : sz.y,
        vx: 0,
        vy: 0,
        angle: sz.angle,
        radius: sz.radius,
        hp: sz.hp,
        maxHp: sz.maxHp,
        speed: 100,
        damage: 25,
        attackRange: 30,
        attackWindup: sz.attackWindup,
        attackWindupDuration: sz.attackWindupDuration,
        attackCooldown: 0,
        hitFlash: sz.hitFlash,
        stagger: 0,
        walkPhase: sz.walkPhase,
        groanTimer: 5,
        bleedTrailTimer: 1,
        bloodied: sz.bloodied,
        pointsOnKill: 60,
        isCrawler: sz.isCrawler,
        isBurning: sz.isBurning,
        isBoss: sz.isBoss,
        bossName: sz.bossName,
        helmetHp: sz.helmetHp,
        helmetMaxHp: sz.helmetMaxHp,
        helmetBroken: sz.helmetBroken,
        slamWindup: sz.slamWindup,
        isKeykeeper: sz.isKeykeeper,
        frozenTimer: sz.frozenTimer,
        turnedTimer: sz.turnedTimer,
        electricStunTimer: sz.electricStunTimer,
        burnTimer: sz.burnTimer,
      };
    });

    if (prevPhase !== this.phase && (this.phase === 'GAME_OVER' || this.phase === 'VICTORY')) {
      this.pushHudSnapshot();
    }
  }

  private applySharedWorldSnapshot(snap: CoOpWorldSnapshot): void {
    this.mapProgression.powerOn = snap.powerOn;
    this.mapProgression.powerSwitch.activated = snap.powerOn;
    let mapTilesDirty = false;

    for (const door of this.mapProgression.doors) {
      const shouldOpen = snap.openedDoorIds.includes(door.id);
      if (shouldOpen && !this.clientSyncedOpenedDoors.has(door.id)) {
        door.opened = true;
        this.clientSyncedOpenedDoors.add(door.id);
        mapTilesDirty = true;
      }
    }
    for (const wall of this.mapProgression.secretWalls) {
      const shouldDestroy = snap.destroyedSecretWallIds.includes(wall.id);
      if (shouldDestroy && !this.clientSyncedSecretWalls.has(wall.id)) {
        wall.destroyed = true;
        this.clientSyncedSecretWalls.add(wall.id);
        this.hasBlastedSecretWalls = true;
        mapTilesDirty = true;
      }
    }
    if (snap.vaultOpened && !this.clientSyncedVaultOpened) {
      this.mapProgression.vaultDoor.opened = true;
      this.clientSyncedVaultOpened = true;
      mapTilesDirty = true;
    }
    if (mapTilesDirty) {
      applyProgressionToGrid(this.map.grid, this.mapProgression);
      this.map.segments = rebuildOccluderSegments(this.map.grid);
      rebakeMapCanvas(this.map.mapCanvas, this.map.grid);
    }

    for (const s of this.mapProgression.secretStashes) {
      s.claimed = snap.claimedStashIds.includes(s.id);
    }
    for (const f of this.mapProgression.fuses) {
      f.collected = snap.collectedFuseIds.includes(f.id);
    }
    for (let i = 0; i < this.barricadesState.barricades.length; i++) {
      if (i < snap.barricadePlanks.length) {
        this.barricadesState.barricades[i].planks = snap.barricadePlanks[i];
      }
    }
    for (const spot of this.mysteryBoxState.spots) {
      const isActive = spot.id === snap.activeBoxSpotId;
      spot.active = isActive;
      spot.state = isActive ? snap.boxState : 'IDLE';
      spot.displayWeaponId = isActive ? snap.boxDisplayWeaponId : null;
      spot.offeredMonkeyBomb = isActive ? Boolean(snap.boxOfferedMonkeyBomb) : false;
      const lockedEntry = snap.lockedBoxIds.find(([id]) => id === spot.id);
      spot.lockedByBossId = lockedEntry ? lockedEntry[1] : null;
    }
    this.packAPunchMachine.state = snap.papState;
    this.packAPunchMachine.weaponId = snap.papWeaponId;
    this.packAPunchMachine.lockedByBossId = snap.papLockedByBossId;
    for (const m of this.perksState.machines) {
      const entry = snap.lockedPerkIds.find(([id]) => id === m.id);
      m.lockedByBossId = entry ? entry[1] : null;
    }
    for (const ts of snap.activeTrapStates) {
      const localTrap = this.mapProgression.electricTraps.find((t) => t.id === ts.id);
      if (localTrap) {
        localTrap.state = ts.state;
        localTrap.timer = ts.timer;
      }
    }

    this.powerUpsState.active = snap.activePowerUps.map((p) => ({ ...p }));
    this.powerUpsState.drops = snap.powerUps.map((p) => ({
      id: p.id,
      kind: p.kind,
      x: p.x,
      y: p.y,
      life: 25,
      maxLife: 25,
      bobPhase: p.bobPhase,
    }));

    this.bullets = snap.bullets.map((b) => ({
      id: b.id,
      weaponId: b.isPlasma ? 'RAY_GUN' : 'M1911',
      x: b.x,
      y: b.y,
      prevX: b.x,
      prevY: b.y,
      spawnX: b.x,
      spawnY: b.y,
      vx: 0,
      vy: 0,
      angle: b.angle,
      damage: 0,
      splashRadius: 0,
      splashDamage: 0,
      life: 0.25,
      maxLife: 0.25,
      lightRadius: b.isPlasma ? 140 : 110,
      lightRgb: b.isPackAPunched ? [232, 70, 210] : b.isPlasma ? [45, 255, 148] : [255, 175, 72],
      lightIntensity: 0.9,
      tracerLength: 26,
      tracerWidth: 3.5,
      pelletColor: b.pelletColor,
      isPlasma: b.isPlasma,
      goreForce: 1,
      isPackAPunched: b.isPackAPunched,
    }));
    this.bossProjectiles = snap.bossProjectiles.map((bp) => ({
      id: bp.id,
      x: bp.x,
      y: bp.y,
      vx: 0,
      vy: 0,
      radius: bp.radius,
      damage: 0,
      life: 0.5,
      maxLife: 0.5,
      color: bp.color,
    }));
    this.grenadesState.grenades = snap.grenades.map((g) => ({
      id: g.id,
      x: g.x,
      y: g.y,
      vx: 0,
      vy: 0,
      z: g.z,
      vz: 0,
      fuse: 1.5,
      maxFuse: 3.0,
      rotation: g.rotation,
    }));

    this.escapeQuest.stage = snap.escapeQuest.stage;
    this.escapeQuest.overrideConsole.activated = snap.escapeQuest.overrideActivated;
    this.escapeQuest.hasMasterKey = snap.escapeQuest.hasMasterKey;
    if (snap.escapeQuest.masterKeyDrop) {
      this.escapeQuest.masterKeyDrop = {
        x: snap.escapeQuest.masterKeyDrop.x,
        y: snap.escapeQuest.masterKeyDrop.y,
        collected: snap.escapeQuest.masterKeyDrop.collected,
        bobPhase: this.elapsed * 3,
      };
    } else {
      this.escapeQuest.masterKeyDrop = null;
    }
    for (const sr of snap.escapeQuest.relays) {
      const localRelay = this.escapeQuest.signalRelays.find((r) => r.id === sr.id);
      if (localRelay) {
        localRelay.state = sr.state;
        localRelay.kills = sr.kills;
      }
    }
    this.escapeQuest.extractionBeacon.state = snap.escapeQuest.beaconState;
    this.escapeQuest.extractionBeacon.holdoutRemaining = snap.escapeQuest.holdoutRemaining;
    this.escapeQuest.extractionBeacon.extractProgress = snap.escapeQuest.extractProgress;
    this.escapeQuest.endlessRewardActive = snap.escapeQuest.endlessRewardActive;

    if (snap.explosiveBarrels) {
      for (const sb of snap.explosiveBarrels) {
        const local = this.explosiveBarrels.find((b) => b.id === sb.id);
        if (local) {
          local.state = sb.state;
          local.hp = sb.hp;
          local.fuseTimer = sb.fuseTimer;
        }
      }
    }
    if (snap.napalmPools) {
      this.napalmPools = snap.napalmPools.map((p) => ({
        ...p,
        tickTimer: 0.2,
      }));
    }
    if (snap.monkeyBombs) {
      this.monkeyBombs = snap.monkeyBombs.map((m) => ({
        ...m,
        vx: 0,
        vy: 0,
        vz: 0,
        lureRadius: 720,
        screamPlayed: false,
      }));
    }
    if (snap.pings) {
      this.tacticalPings = snap.pings.map((p) => ({ ...p }));
    }
    if (snap.brownout) {
      this.brownoutState.active = snap.brownout.active;
      this.brownoutState.remaining = snap.brownout.remaining;
      this.brownoutState.intensity = snap.brownout.intensity;
      this.brownoutState.warningTimer = snap.brownout.warningTimer;
      this.audio.setBrownoutLoop(snap.brownout.active);
    }
  }

  /** Subtle magnetic aim-assist for touch twin-stick play; never invoked for PC mouse input. */
  private applyTouchAimAssist(
    baseAngle: number,
    isFiring: boolean,
    maxRange = 540,
    maxConeRad = 0.25
  ): number {
    if (this.zombies.length === 0) return baseAngle;
    const px = this.player.x;
    const py = this.player.y;
    const maxRangeSq = maxRange * maxRange;

    let bestScore = Infinity;
    let bestDelta = 0;
    let found = false;

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.hp <= 0) continue;
      const dx = z.x - px;
      const dy = z.y - py;
      const distSq = dx * dx + dy * dy;
      if (distSq > maxRangeSq || distSq < 1) continue;

      const targetAngle = Math.atan2(dy, dx);
      let delta = targetAngle - baseAngle;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;

      const absDelta = Math.abs(delta);
      if (absDelta > maxConeRad) continue;
      if (hasWallBetween(this.map.grid, px, py, z.x, z.y)) continue;

      const distNorm = Math.sqrt(distSq) / maxRange;
      const score = absDelta * 1.45 + distNorm * 0.45;
      if (score < bestScore) {
        bestScore = score;
        bestDelta = delta;
        found = true;
      }
    }

    if (!found) return baseAngle;
    const pull = isFiring ? 0.78 : 0.45;
    return baseAngle + bestDelta * pull;
  }

  private updateClientPlaying(dt: number): void {
    this.dispatchControlActions();
    this.updateDust(dt);

    const rawInput = sampleControlInput(this.controls);
    const suppress = this.mapOpen || this.phase === 'PAUSED' || this.isLocalClientSpectating();
    const mouseWorldX = this.camX + rawInput.mouseScreenX;
    const mouseWorldY = this.camY + rawInput.mouseScreenY;
    const aimAngle =
      rawInput.aimOverrideAngle !== null
        ? this.applyTouchAimAssist(rawInput.aimOverrideAngle, rawInput.firing)
        : Math.atan2(mouseWorldY - this.player.y, mouseWorldX - this.player.x);

    this.netInputTimer -= dt;
    if (this.netInputTimer <= 0 || this.clientOutgoingActions.length > 0) {
      this.netInputTimer = 0.033;
      const pingCoords = this.pendingClientPingCoords;
      this.pendingClientPingCoords = null;
      const packet: CoOpInputPacket = {
        seq: ++this.netInputSeq,
        moveX: suppress ? 0 : rawInput.moveX,
        moveY: suppress ? 0 : rawInput.moveY,
        angle: aimAngle,
        firing: suppress ? false : rawInput.firing,
        autoFireSemi: suppress ? false : rawInput.autoFireSemi,
        interactHeld: suppress ? false : rawInput.interactHeld,
        sprinting: suppress ? false : rawInput.sprinting,
        grenadeCooking: suppress ? false : rawInput.grenadeCooking,
        actions: this.clientOutgoingActions.splice(0, this.clientOutgoingActions.length),
        pingWorldX: pingCoords?.x,
        pingWorldY: pingCoords?.y,
      };
      this.transport.sendInput(packet);
    }

    const lerpAlpha = Math.min(1, dt * 18);
    let localMirrored: CoOpMirroredPlayer | undefined;
    for (const mirrored of this.mirroredPlayers.values()) {
      mirrored.state.x += (mirrored.targetX - mirrored.state.x) * lerpAlpha;
      mirrored.state.y += (mirrored.targetY - mirrored.state.y) * lerpAlpha;
      mirrored.state.angle = mirrored.targetAngle;
      mirrored.recoilDecay = Math.max(0, mirrored.recoilDecay - dt * 36);
      if (mirrored.state.slot === this.clientLocalSlot) {
        localMirrored = mirrored;
      }
    }

    if (localMirrored) {
      const sp = localMirrored.state;
      this.player.x = sp.x;
      this.player.y = sp.y;
      this.player.angle = suppress ? sp.angle : aimAngle;
      this.player.hp = sp.hp;
      this.player.maxHp = sp.maxHp;
      this.player.hurtGrace = sp.hurtGrace;
      this.player.walkPhase = sp.walkPhase;
      this.player.muzzleKick = Math.max(sp.muzzleKick, localMirrored.recoilDecay);
      this.activeWeaponId = sp.activeWeaponId;
      this.loadout = [...sp.loadout];
      this.weapons = cloneWeaponsRecord(sp.weapons);
      this.isDowned = sp.isDowned;
      this.isSprinting = sp.isSprinting;
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    }

    const spectated = this.isLocalClientSpectating() ? this.getSpectatingTargetPlayer() : null;
    const focusX = spectated ? spectated.x : this.player.x;
    const focusY = spectated ? spectated.y : this.player.y;
    const focusAngle = spectated ? spectated.angle : this.player.angle;
    const lookAhead = spectated ? 60 : rawInput.aimOverrideAngle !== null && !rawInput.firing ? 56 : 100;
    const desiredCamX = focusX + Math.cos(focusAngle) * lookAhead - this.viewWidth / 2;
    const desiredCamY = focusY + Math.sin(focusAngle) * lookAhead - this.viewHeight / 2;
    this.camX += (desiredCamX - this.camX) * Math.min(1, dt * 7.2);
    this.camY += (desiredCamY - this.camY) * Math.min(1, dt * 7.2);
    this.camX = Math.max(-80, Math.min(MAP_WIDTH - this.viewWidth + 80, this.camX));
    this.camY = Math.max(-80, Math.min(MAP_HEIGHT - this.viewHeight + 80, this.camY));
    this.updateRecoilSprings(dt);
    this.reticleBloom = Math.max(0, this.reticleBloom - dt * 28);
    updateComicAndElementalFx(this.comicBursts, this.elementalArcs, this.shockwaveRings, dt);

    this.audio.setListenerPosition(focusX, focusY);
    this.audio.updateAmbience(dt, true);
    this.audio.updateLowHealthHeartbeat(dt, this.isLocalClientSpectating() ? 1 : this.player.hp / Math.max(1, this.player.maxHp), true);

    updateHitscanTracers(this.hitscanTracers, dt);
    updateMuzzleFlashes(this.muzzleFlashes, dt);
    for (let i = this.transientLights.length - 1; i >= 0; i--) {
      this.transientLights[i].life -= dt;
      if (this.transientLights[i].life <= 0) this.transientLights.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy *= damp;
      p.rotation += p.vRot * dt;
    }
    for (let i = this.knifeSlashes.length - 1; i >= 0; i--) {
      this.knifeSlashes[i].life -= dt;
      if (this.knifeSlashes[i].life <= 0) this.knifeSlashes.splice(i, 1);
    }

    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = 0.065;
      this.pushHudSnapshot();
    }
  }

  private handleIncomingNetEvent(ev: CoOpNetEvent): void {
    if (ev.type === 'MATCH_START') {
      this.startCoOpMatch(this.coopLobby);
      return;
    }
    if (ev.type === 'FX_AUDIO') {
      const pos = ev.x !== undefined && ev.y !== undefined ? this.getSpatialPos(ev.x, ev.y) : undefined;
      replayCoOpAudioCue(this.audio, ev.cue, pos, ev.extra);
      return;
    }
    if (ev.type === 'FX_ELEMENTAL') {
      this.shockwaveRings.push({
        x: ev.x,
        y: ev.y,
        radius: ev.radius * 0.18,
        maxRadius: ev.radius,
        color: ev.color,
        life: 0.34,
        maxLife: 0.34,
      });
      if (ev.arcs) {
        for (let i = 0; i < ev.arcs.length; i++) {
          const a = ev.arcs[i];
          this.elementalArcs.push({
            x0: a.x0,
            y0: a.y0,
            x1: a.x1,
            y1: a.y1,
            color: ev.color,
            width: 2.6,
            life: 0.22,
            maxLife: 0.22,
          });
        }
      }
      return;
    }
    if (ev.type === 'FX_KNIFE') {
      this.knifeSlashes.push({
        x: ev.x,
        y: ev.y,
        angle: ev.angle,
        hit: ev.hit,
        life: 0.14,
        maxLife: 0.14,
      });
      this.audio.playKnifeSlash(ev.hit);
      return;
    }
    if (ev.type === 'FX_EXPLOSION') {
      const pos = this.getSpatialPos(ev.x, ev.y);
      if (ev.isPlasma) this.audio.playPlasmaExplosion(pos);
      else this.audio.playGrenadeExplosion(pos);
      this.gore.stampImpactMark(ev.x, ev.y, ev.isPlasma);
      const blastRgb: [number, number, number] = !ev.isPlasma
        ? [255, 165, 65]
        : ev.isPackAPunched
          ? [232, 70, 210]
          : [45, 255, 148];
      this.transientLights.push({
        x: ev.x,
        y: ev.y,
        radius: 420,
        rgb: blastRgb,
        intensity: 1.35,
        life: 0.36,
        maxLife: 0.36,
        castShadows: true,
        isExplosion: true,
      });
      for (let i = 0; i < 20; i++) {
        const a = (Math.PI * 2 * i) / 20;
        const spd = 110 + Math.random() * 220;
        this.particles.push({
          x: ev.x,
          y: ev.y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          size: 3 + Math.random() * 4,
          color: ev.isPlasma ? '#48ff9e' : '#ff9d3b',
          alpha: 0.95,
          life: 0.25 + Math.random() * 0.2,
          maxLife: 0.45,
          drag: 5.0,
          kind: ev.isPlasma ? 'plasma' : 'spark',
          rotation: a,
          vRot: 0,
          glow: true,
        });
      }
      addExplosionShakeImpulse(this.shakeState, Math.hypot(ev.x - this.player.x, ev.y - this.player.y), 560, 1.0);
      return;
    }
    if (ev.type === 'FX_SHOT') {
      const shotId = this.nextEntityId++;
      for (const m of this.mirroredPlayers.values()) {
        if (m.state.slot === ev.shooterSlot) {
          m.recoilDecay = 5.5;
        }
      }
      this.muzzleFlashes.push({
        x: ev.originX,
        y: ev.originY,
        angle: ev.angle,
        weaponId: ev.weaponId,
        radius: ev.muzzleRadius,
        color: ev.muzzleColor,
        lightRgb: ev.lightRgb,
        isPlasma: ev.weaponId === 'RAY_GUN',
        isPackAPunched: ev.isPackAPunched,
        life: 0.065,
        maxLife: 0.065,
        seed: shotId,
      });
      this.transientLights.push({
        x: ev.originX,
        y: ev.originY,
        radius: ev.muzzleRadius * 0.9,
        rgb: ev.lightRgb,
        intensity: 1.0,
        life: 0.068,
        maxLife: 0.068,
        castShadows: true,
      });
      if (ev.isHitscan && ev.endX !== undefined && ev.endY !== undefined) {
        this.hitscanTracers.push({
          id: shotId,
          weaponId: ev.weaponId,
          x0: ev.originX,
          y0: ev.originY,
          x1: ev.endX,
          y1: ev.endY,
          angle: ev.angle,
          color: ev.tracerColor,
          lightRgb: ev.lightRgb,
          width: ev.tracerWidth,
          life: 0.09,
          maxLife: 0.09,
          isPackAPunched: ev.isPackAPunched,
        });
      }
      for (const imp of ev.impacts) {
        if (imp.hitZombie) {
          this.gore.stampBloodSplatter(imp.x, imp.y, imp.angle, 1.1);
        } else {
          this.spawnBallisticWallImpactFx(imp.x, imp.y, imp.angle, ev.lightRgb, false);
        }
      }
      this.audio.playGunshot(ev.weaponId, ev.isPackAPunched);
    }
  }

  private buildCoOpPlayerHudRoster(): CoOpPlayerHud[] {
    if (this.networkRole === 'COOP_CLIENT' && this.lastClientSnapshot) {
      return [...this.lastClientSnapshot.players]
        .sort((a, b) => a.slot - b.slot)
        .map((p) => ({
          peerId: p.peerId,
          slot: p.slot,
          name: p.name,
          color: p.color,
          points: p.points,
          totalPointsEarned: p.totalPointsEarned,
          kills: p.kills,
          gibs: p.gibs,
          downs: p.downs,
          revives: p.revives,
          hp: Math.ceil(p.hp),
          maxHp: p.maxHp,
          isDowned: p.isDowned,
          bleedoutRatio: p.bleedoutRatio,
          isSpectating: p.isSpectating,
          isLocal: p.slot === this.clientLocalSlot,
          sectorName: p.sectorName,
        }));
    }
    if (this.networkRole === 'COOP_HOST') {
      const hostLobby = this.coopLobby.players.find((p) => p.slot === 0);
      const roster: CoOpPlayerHud[] = [
        {
          peerId: this.coopLobby.localPeerId || 'HOST',
          slot: 0,
          name: hostLobby?.name ?? 'PLAYER 1',
          color: COOP_SLOT_COLORS[0],
          points: this.points,
          totalPointsEarned: this.totalPointsEarned,
          kills: this.kills,
          gibs: this.gibs,
          downs: this.hostDowns,
          revives: this.hostRevives,
          hp: Math.ceil(this.player.hp),
          maxHp: this.player.maxHp,
          isDowned: this.isDowned,
          bleedoutRatio: this.isDowned ? Math.max(0, Math.min(1, this.hostBleedoutTimer / 45)) : 1,
          isSpectating: this.hostIsSpectating,
          isLocal: true,
          sectorName: getSectorAt(this.map.sectors, this.player.x, this.player.y),
        },
      ];
      for (const actor of this.coopClients.values()) {
        roster.push({
          peerId: actor.peerId,
          slot: actor.slot,
          name: actor.name,
          color: actor.color,
          points: actor.points,
          totalPointsEarned: actor.totalPointsEarned,
          kills: actor.kills,
          gibs: actor.gibs,
          downs: actor.downs,
          revives: actor.revives,
          hp: Math.ceil(actor.hp),
          maxHp: actor.maxHp,
          isDowned: actor.isDowned,
          bleedoutRatio: actor.isDowned ? Math.max(0, Math.min(1, actor.bleedoutTimer / 45)) : 1,
          isSpectating: actor.isSpectating,
          isLocal: false,
          sectorName: getSectorAt(this.map.sectors, actor.x, actor.y),
        });
      }
      return roster.sort((a, b) => a.slot - b.slot);
    }
    return [];
  }

  private pushHudSnapshot(): void {
    const mapOpen = (this.phase === 'PLAYING' || (this.isCoOp() && this.phase === 'PAUSED')) && this.mapOpen;
    const blueprint = mapOpen ? this.buildBlueprintSnapshot() : undefined;
    const coopPlayers = this.buildCoOpPlayerHudRoster();
    const roomCode = this.isCoOp() ? this.coopLobby.roomCode : '';

    if (this.networkRole === 'COOP_CLIENT' && this.lastClientSnapshot) {
      const snap = this.lastClientSnapshot;
      const localMirrored = snap.players.find((p) => p.slot === this.clientLocalSlot) ?? snap.players[0];
      if (localMirrored) {
        const hp = Math.ceil(localMirrored.hp);
        const hpStateLabel: HudSnapshot['hpStateLabel'] =
          hp > 65 ? 'STEADY' : hp > 30 ? 'BLOODIED' : 'CRITICAL';
        const spectateTarget = localMirrored.isSpectating ? this.getSpectatingTargetPlayer() : null;
        this.callbacks.onHudUpdate({
          phase: this.phase,
          hp,
          maxHp: localMirrored.maxHp,
          hpStateLabel,
          points: localMirrored.points,
          totalPointsEarned: localMirrored.totalPointsEarned,
          scoreTicks: this.scoreTicks.map((t) => ({ id: t.id, delta: t.delta })),
          wave: snap.wave,
          waveState: snap.waveState,
          intermissionSeconds: snap.intermissionSeconds,
          roundAnimPhase: snap.roundAnimPhase,
          roundAnimProgress: snap.roundAnimProgress,
          zombiesRemaining: snap.zombiesRemaining,
          kills: localMirrored.kills,
          gibs: localMirrored.gibs,
          bestWave: this.bestWave,
          sectorName: localMirrored.sectorName,
          activeWeaponId: localMirrored.activeWeaponId,
          weapons: cloneWeaponsRecord(localMirrored.weapons),
          reloading: localMirrored.reloading,
          reloadProgress: localMirrored.reloadProgress,
          nearbyCrate: localMirrored.nearbyCrate,
          statusBanner: this.statusBanner ? this.statusBanner.text : localMirrored.statusBanner,
          muted: this.audio.isMuted(),
          damageFlash: Math.max(this.damageFlash, localMirrored.damageFlash),
          activePerks: [...localMirrored.activePerks],
          activePowerUps: [...snap.activePowerUps],
          doublePointsActive: snap.doublePointsActive,
          instaKillActive: snap.instaKillActive,
          audioMixer: this.audio.getMixerSettings(),
          loadout: [...localMirrored.loadout],
          waveType: snap.waveType,
          powerOn: snap.powerOn,
          grenades: localMirrored.grenades,
          maxGrenades: MAX_GRENADES,
          grenadeCookRatio: 0,
          stamina: localMirrored.stamina,
          isSprinting: localMirrored.isSprinting,
          isDowned: localMirrored.isDowned,
          reviveProgress: localMirrored.reviveProgress,
          quickReviveUsesLeft: 0,
          nukeFlashAlpha: snap.nukeFlashAlpha,
          hitmarker: null,
          damageIndicators: [],
          fireSaleActive: snap.fireSaleActive,
          dogRoundFog: snap.dogRoundFog,
          mapOpen,
          fusesCollected: snap.collectedFuseIds.length,
          fusesTotal: this.mapProgression.fuses.length,
          vaultOpen: snap.vaultOpened,
          secretsFound: snap.destroyedSecretWallIds.length,
          secretsTotal: this.mapProgression.secretWalls.length,
          blueprint,
          sectorBanner: this.sectorBanner
            ? {
                name: this.sectorBanner.name,
                subtitle: this.sectorBanner.subtitle,
                alpha: Math.max(0, Math.min(1, this.sectorBanner.timer / 0.55)),
              }
            : null,
          activeBosses: this.zombies
            .filter((z): z is Zombie & { isBoss: true } => Boolean(z.isBoss && z.hp > 0))
            .map(
              (z): BossHudState => ({
                id: z.id,
                name: z.bossName ?? (z.archetype === 'ELECTRO_WARDEN' ? 'ELECTRO-WARDEN' : 'THE WARDEN'),
                variant: z.archetype === 'ELECTRO_WARDEN' ? 'ELECTRO_WARDEN' : 'WARDEN',
                hp: Math.max(0, Math.round(z.hp)),
                maxHp: Math.max(1, Math.round(z.maxHp)),
                helmetBroken: Boolean(z.helmetBroken),
              })
            ),
          lockedMachinesCount:
            snap.lockedPerkIds.filter(([, id]) => id !== null).length +
            snap.lockedBoxIds.filter(([, id]) => id !== null).length +
            (snap.papLockedByBossId ? 1 : 0),
          escapeQuest: buildEscapeQuestHudState(this.escapeQuest),
          runElapsedSec: snap.runElapsedSec,
          bestEscapeSec: this.bestEscapeSec,
          hasEscaped: this.hasEscaped,
          networkRole: this.networkRole,
          roomCode,
          coopPlayers,
          isSpectating: localMirrored.isSpectating,
          spectatingTargetName: spectateTarget?.name ?? null,
          bleedoutRatio: localMirrored.bleedoutRatio,
          maxPerkSlots: localMirrored.maxPerkSlots ?? 4,
          monkeyBombs: localMirrored.monkeyBombs ?? 0,
          maxMonkeyBombs: MAX_MONKEY_BOMBS,
          monkeyBombsUnlocked: Boolean(localMirrored.monkeyBombsUnlocked),
          activeAmmoMod: localMirrored.weapons[localMirrored.activeWeaponId]?.ammoMod ?? null,
          ammoModReadyRatio: 1,
          brownoutActive: Boolean(snap.brownout?.active),
          brownoutRemaining: Math.ceil(snap.brownout?.remaining ?? 0),
          brownoutWarning: Boolean(snap.brownout && snap.brownout.warningTimer > 0),
          comicBurstMode: this.comicBurstMode,
          activePings: this.tacticalPings.map((p) => ({ ...p })),
        });
        return;
      }
    }

    const hp = Math.ceil(this.player.hp);
    const hpStateLabel: HudSnapshot['hpStateLabel'] =
      hp > 65 ? 'STEADY' : hp > 30 ? 'BLOODIED' : 'CRITICAL';
    const quickReviveMachine = this.perksState.machines.find(
      (m) => m.perkId === 'QUICK_REVIVE'
    );
    const grenadeCookRatio = this.grenadesState.cooking
      ? Math.max(0, Math.min(1, 1 - this.grenadesState.cookTimer / GRENADE_FUSE_SEC))
      : 0;

    const fusesCollected = this.mapProgression.fuses.filter((f) => f.collected).length;
    const fusesTotal = this.mapProgression.fuses.length;
    const secretsFound = this.mapProgression.secretWalls.filter((w) => w.destroyed).length;
    const secretsTotal = this.mapProgression.secretWalls.length;
    let sectorBanner: SectorBannerState | null = null;
    if (this.sectorBanner && this.sectorBanner.timer > 0) {
      const elapsedIn = this.sectorBanner.duration - this.sectorBanner.timer;
      const fadeIn = Math.min(1, elapsedIn / 0.24);
      const fadeOut = Math.min(1, this.sectorBanner.timer / 0.55);
      sectorBanner = {
        name: this.sectorBanner.name,
        subtitle: this.sectorBanner.subtitle,
        alpha: Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut))),
      };
    }

    let spectatingTargetName: string | null = null;
    if (this.networkRole === 'COOP_HOST' && this.hostIsSpectating) {
      const living = Array.from(this.coopClients.values()).filter(
        (a) => !a.isSpectating && !a.isDowned
      );
      const found = living.find((a) => a.slot === this.hostSpectateSlot) ?? living[0];
      spectatingTargetName = found?.name ?? null;
    }

    this.callbacks.onHudUpdate({
      phase: this.phase,
      hp,
      maxHp: this.player.maxHp,
      hpStateLabel,
      points: this.points,
      totalPointsEarned: this.totalPointsEarned,
      scoreTicks: this.scoreTicks.map((t) => ({ id: t.id, delta: t.delta })),
      wave: this.wave,
      waveState: this.waveState,
      intermissionSeconds: Math.ceil(this.intermissionTimer),
      roundAnimPhase: this.roundAnimPhase,
      roundAnimProgress:
        this.roundAnimDuration > 0
          ? Math.max(0, Math.min(1, 1 - this.roundAnimTimer / this.roundAnimDuration))
          : 1,
      zombiesRemaining: this.zombies.length + this.waveToSpawn,
      kills: this.kills,
      gibs: this.gibs,
      bestWave: this.bestWave,
      sectorName: getSectorAt(this.map.sectors, this.player.x, this.player.y),
      activeWeaponId: this.activeWeaponId,
      weapons: {
        M1911: { ...this.weapons.M1911 },
        MP5: { ...this.weapons.MP5 },
        REMINGTON_870: { ...this.weapons.REMINGTON_870 },
        AN_94: { ...this.weapons.AN_94 },
        HAMR: { ...this.weapons.HAMR },
        RAY_GUN: { ...this.weapons.RAY_GUN },
        BLUNDERGAT: { ...this.weapons.BLUNDERGAT },
      },
      reloading: this.reloading,
      reloadProgress: this.reloading
        ? Math.max(0, Math.min(1, 1 - this.reloadTimer / this.reloadDuration))
        : 0,
      nearbyCrate: this.getActiveInteractionPrompt(),
      statusBanner: this.statusBanner ? this.statusBanner.text : null,
      muted: this.audio.isMuted(),
      damageFlash: this.damageFlash,
      activePerks: [...this.perksState.owned],
      activePowerUps: getActivePowerUpsSnapshot(this.powerUpsState),
      doublePointsActive: getPointsMultiplier(this.powerUpsState) === 2,
      instaKillActive: isInstaKillActive(this.powerUpsState),
      audioMixer: this.audio.getMixerSettings(),
      loadout: [...this.loadout],
      waveType: this.waveType,
      powerOn: this.mapProgression.powerOn,
      grenades: this.grenadesState.count,
      maxGrenades: MAX_GRENADES,
      grenadeCookRatio,
      stamina: this.staminaState.stamina,
      isSprinting: this.isSprinting,
      isDowned: this.isDowned,
      reviveProgress:
        this.networkRole === 'COOP_HOST' && this.isDowned
          ? this.hostReviveProgress
          : this.isDowned
            ? Math.max(0, Math.min(1, 1 - this.reviveTimer / this.reviveDuration))
            : 0,
      quickReviveUsesLeft: quickReviveMachine?.usesRemaining ?? 0,
      nukeFlashAlpha: this.nukeFlashAlpha,
      hitmarker: this.hitmarker ? { ...this.hitmarker } : null,
      damageIndicators: this.damageIndicators.map((d) => ({ ...d })),
      fireSaleActive: isFireSaleActive(this.powerUpsState),
      dogRoundFog: this.dogRoundFog,
      mapOpen,
      fusesCollected,
      fusesTotal,
      vaultOpen: this.mapProgression.vaultDoor.opened,
      secretsFound,
      secretsTotal,
      blueprint,
      sectorBanner,
      activeBosses: this.zombies
        .filter((z): z is Zombie & { isBoss: true } => Boolean(z.isBoss && z.hp > 0))
        .map(
          (z): BossHudState => ({
            id: z.id,
            name: z.bossName ?? (z.archetype === 'ELECTRO_WARDEN' ? 'ELECTRO-WARDEN' : 'THE WARDEN'),
            variant: z.archetype === 'ELECTRO_WARDEN' ? 'ELECTRO_WARDEN' : 'WARDEN',
            hp: Math.max(0, Math.round(z.hp)),
            maxHp: Math.max(1, Math.round(z.maxHp)),
            helmetBroken: Boolean(z.helmetBroken),
          })
        ),
      lockedMachinesCount:
        this.perksState.machines.filter((m) => Boolean(m.lockedByBossId)).length +
        this.mysteryBoxState.spots.filter((s) => Boolean(s.lockedByBossId)).length +
        (this.packAPunchMachine.lockedByBossId ? 1 : 0),
      escapeQuest: buildEscapeQuestHudState(this.escapeQuest),
      runElapsedSec: this.runElapsedSec,
      bestEscapeSec: this.bestEscapeSec,
      hasEscaped: this.hasEscaped,
      networkRole: this.networkRole,
      roomCode,
      coopPlayers,
      isSpectating: this.networkRole === 'COOP_HOST' ? this.hostIsSpectating : false,
      spectatingTargetName,
      bleedoutRatio:
        this.networkRole === 'COOP_HOST' && this.isDowned
          ? Math.max(0, Math.min(1, this.hostBleedoutTimer / 45))
          : 1,
      maxPerkSlots: this.perksState.maxSlots,
      monkeyBombs: this.monkeyBombsCount,
      maxMonkeyBombs: MAX_MONKEY_BOMBS,
      monkeyBombsUnlocked: this.monkeyBombsUnlocked,
      activeAmmoMod: this.weapons[this.activeWeaponId]?.ammoMod ?? null,
      ammoModReadyRatio: (() => {
        const mod = this.weapons[this.activeWeaponId]?.ammoMod;
        if (!mod) return 1;
        const maxCd = ELEMENTAL_MOD_META[mod].cooldownSec;
        const rem = this.ammoModCooldowns[this.activeWeaponId] ?? 0;
        return Math.max(0, Math.min(1, 1 - rem / Math.max(0.1, maxCd)));
      })(),
      brownoutActive: this.brownoutState.active,
      brownoutRemaining: Math.ceil(this.brownoutState.remaining),
      brownoutWarning: this.brownoutState.warningTimer > 0,
      comicBurstMode: this.comicBurstMode,
      activePings: this.tacticalPings.map((p) => ({ ...p })),
    });
  }

  private buildBlueprintSnapshot(): BlueprintSnapshot {
    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);
    const markers: BlueprintMarker[] = [];

    for (let i = 0; i < this.mapProgression.doors.length; i++) {
      const d = this.mapProgression.doors[i];
      markers.push({
        id: d.id,
        kind: 'DOOR',
        x: d.x,
        y: d.y,
        label: d.label,
        color: d.opened ? '#786c63' : '#f27c1e',
        active: d.opened,
        cost: d.cost,
        sector: d.unlockSector,
        detail: d.opened ? `Unlocked entrance to ${d.unlockSector}` : `Locked bulkhead (${d.cost} PTS to open)`,
      });
    }

    markers.push({
      id: this.mapProgression.powerSwitch.id,
      kind: 'POWER',
      x: this.mapProgression.powerSwitch.x,
      y: this.mapProgression.powerSwitch.y,
      label: 'MAIN POWER SWITCH',
      color: powerOn ? '#f4b942' : '#dc2626',
      active: powerOn,
      sector: 'GENERATOR SUBLEVEL',
      detail: powerOn ? 'Facility power restored' : 'Flip switch to energize Perks, Traps & 3 Vault Fuses',
    });

    for (let i = 0; i < this.mysteryBoxState.spots.length; i++) {
      const spot = this.mysteryBoxState.spots[i];
      if (!spot.active && !fireSale) continue;
      markers.push({
        id: spot.id,
        kind: 'BOX',
        x: spot.x,
        y: spot.y,
        label: 'MYSTERY BOX',
        color: spot.lockedByBossId ? '#dc2626' : '#f4b942',
        active: !spot.lockedByBossId,
        cost: fireSale ? 10 : 950,
        sector: spot.sector,
        detail: spot.lockedByBossId
          ? 'Locked down by The Warden (1,000 PTS or kill Warden)'
          : fireSale
            ? 'Fire Sale active (10 PTS per roll)'
            : 'Random weapon roll (950 PTS)',
        locked: Boolean(spot.lockedByBossId),
      });
    }

    for (let i = 0; i < this.perksState.machines.length; i++) {
      const m = this.perksState.machines[i];
      const sec = getSectorAt(this.map.sectors, m.x, m.y);
      markers.push({
        id: m.id,
        kind: 'PERK',
        x: m.x,
        y: m.y,
        label: m.label,
        color: m.lockedByBossId ? '#dc2626' : m.accentColor,
        active: !m.lockedByBossId && (powerOn || m.requiresPower === false),
        cost: m.cost,
        sector: sec,
        detail: m.lockedByBossId
          ? 'Locked down by The Warden (1,000 PTS or kill Warden)'
          : !powerOn && m.requiresPower !== false
            ? `Requires Main Power (${m.cost} PTS)`
            : `${m.cost} PTS`,
        iconUrl: PERK_ICON_URL_MAP[m.perkId],
        locked: Boolean(m.lockedByBossId),
      });
    }

    for (let i = 0; i < this.map.crates.length; i++) {
      const c = this.map.crates[i];
      if (!c.weaponId) continue;
      const sec = getSectorAt(this.map.sectors, c.x, c.y);
      const cleanLabel = c.label.replace(
        /^WALL BUY\s*·\s*|^ARMORY CRATE\s*·\s*|^CONTAINMENT\s*·\s*/i,
        ''
      );
      markers.push({
        id: c.id,
        kind: 'WEAPON',
        x: c.x,
        y: c.y,
        label: cleanLabel,
        color: '#e5a93c',
        active: true,
        cost: c.cost,
        sector: sec,
        detail: `${c.sublabel} · ${c.cost} PTS`,
      });
    }

    for (let i = 0; i < this.mapProgression.electricTraps.length; i++) {
      const t = this.mapProgression.electricTraps[i];
      const trapName = i === 0 ? 'West Wing Electric Trap' : 'East Wing Electric Trap';
      markers.push({
        id: t.id,
        kind: 'TRAP',
        x: t.switchX,
        y: t.switchY,
        label: trapName,
        color: t.state === 'ACTIVE' ? '#f4b942' : '#f26419',
        active: t.state === 'ACTIVE',
        cost: t.cost,
        sector: 'CENTRAL ROTUNDA',
        detail: !powerOn
          ? `Requires Main Power (${t.cost} PTS)`
          : t.state === 'ACTIVE'
            ? 'Trap currently discharging'
            : t.state === 'COOLDOWN'
              ? `Cooling down (${Math.ceil(t.timer)}s)`
              : `High-voltage barrier (${t.cost} PTS)`,
      });
    }

    if (powerOn) {
      for (let i = 0; i < this.mapProgression.fuses.length; i++) {
        const f = this.mapProgression.fuses[i];
        if (f.collected) continue;
        markers.push({
          id: f.id,
          kind: 'FUSE',
          x: f.x,
          y: f.y,
          label: f.label,
          color: '#f26419',
          active: true,
          sector: f.sector,
          detail: 'Vault Fuse — collect 3 to unseal Containment Vault',
        });
      }
    }

    const vDoor = this.mapProgression.vaultDoor;
    markers.push({
      id: vDoor.id,
      kind: 'VAULT',
      x: vDoor.x,
      y: vDoor.y,
      label: vDoor.opened ? 'VAULT OPEN' : 'CONTAINMENT VAULT DOOR',
      color: vDoor.opened ? '#f4b942' : '#f26419',
      active: vDoor.opened,
      sector: 'CONTAINMENT VAULT',
      detail: vDoor.opened
        ? 'Pack-a-Punch vault unsealed'
        : `Requires 3 Power Coil Fuses (${this.mapProgression.fuses.filter((f) => f.collected).length}/3 collected)`,
    });

    markers.push({
      id: this.packAPunchMachine.id,
      kind: 'PAP',
      x: this.packAPunchMachine.x,
      y: this.packAPunchMachine.y,
      label: 'PACK-A-PUNCH',
      color: this.packAPunchMachine.lockedByBossId ? '#dc2626' : '#d946ef',
      active: !this.packAPunchMachine.lockedByBossId && powerOn && vDoor.opened,
      cost: 5000,
      sector: 'CONTAINMENT VAULT',
      detail: this.packAPunchMachine.lockedByBossId
        ? 'Locked down by The Warden (1,000 PTS or kill Warden)'
        : vDoor.opened
          ? 'Upgrade weapon (5,000 PTS)'
          : 'Locked inside Containment Vault',
      iconUrl: '/assets/lockdown/icons/perk_pack_a_punch.png',
      locked: Boolean(this.packAPunchMachine.lockedByBossId),
    });

    const revealedSecretIds: string[] = [];
    for (let i = 0; i < this.mapProgression.secretWalls.length; i++) {
      const w = this.mapProgression.secretWalls[i];
      if (!w.destroyed) continue;
      revealedSecretIds.push(w.id);
      const stash = this.mapProgression.secretStashes.find((s) => s.secretWallId === w.id);
      if (stash) {
        markers.push({
          id: stash.id,
          kind: 'SECRET',
          x: stash.x,
          y: stash.y,
          label: stash.claimed ? `${stash.label} (CLAIMED)` : stash.label,
          color: '#f4b942',
          active: !stash.claimed,
          sector: w.secretZoneName,
          detail: stash.claimed ? 'Hidden stash already claimed' : 'Hidden breach reward cache',
        });
      }
    }

    markers.push({
      id: this.escapeQuest.overrideConsole.id,
      kind: 'OVERRIDE',
      x: this.escapeQuest.overrideConsole.x,
      y: this.escapeQuest.overrideConsole.y,
      label: "WARDEN'S OVERRIDE CONSOLE",
      color: this.escapeQuest.overrideConsole.activated
        ? '#dc2626'
        : vDoor.opened
          ? '#f4b942'
          : '#786c63',
      active: vDoor.opened,
      sector: "WARDEN'S OFFICE & ARMORY",
      detail: this.escapeQuest.overrideConsole.activated
        ? 'Security Override triggered'
        : vDoor.opened
          ? 'Activate to summon Keykeeper Warden'
          : 'Unlocks after opening Containment Vault',
    });

    if (this.escapeQuest.masterKeyDrop && !this.escapeQuest.masterKeyDrop.collected) {
      const keySec = getSectorAt(
        this.map.sectors,
        this.escapeQuest.masterKeyDrop.x,
        this.escapeQuest.masterKeyDrop.y
      );
      markers.push({
        id: 'master_key_drop',
        kind: 'KEY',
        x: this.escapeQuest.masterKeyDrop.x,
        y: this.escapeQuest.masterKeyDrop.y,
        label: "WARDEN'S MASTER KEY",
        color: '#f4b942',
        active: true,
        sector: keySec,
        detail: 'Pick up key to unlock all 3 Signal Relays',
      });
    }

    for (let i = 0; i < this.escapeQuest.signalRelays.length; i++) {
      const relay = this.escapeQuest.signalRelays[i];
      markers.push({
        id: relay.id,
        kind: 'RELAY',
        x: relay.x,
        y: relay.y,
        label: relay.label,
        color:
          relay.state === 'COMPLETED'
            ? '#f4b942'
            : relay.state === 'CHARGING'
              ? '#f26419'
              : '#9c8e84',
        active: relay.state !== 'LOCKED',
        sector: relay.sector,
        detail:
          relay.state === 'COMPLETED'
            ? `Relay charged (${relay.killsRequired}/${relay.killsRequired} souls)`
            : relay.state === 'CHARGING'
              ? `Charging: ${relay.kills}/${relay.killsRequired} zombie kills inside circle`
              : relay.state === 'IDLE'
                ? `Ready to activate (${relay.killsRequired} kills inside circle)`
                : "Requires Warden's Master Key",
      });
    }

    markers.push({
      id: this.escapeQuest.extractionBeacon.id,
      kind: 'EXTRACT',
      x: this.escapeQuest.extractionBeacon.x,
      y: this.escapeQuest.extractionBeacon.y,
      label: 'HELIPAD EXTRACTION',
      color:
        this.escapeQuest.extractionBeacon.state === 'EXTRACT_READY'
          ? '#f4b942'
          : this.escapeQuest.extractionBeacon.state === 'HOLDOUT'
            ? '#dc2626'
            : '#f26419',
      active: this.escapeQuest.extractionBeacon.state !== 'LOCKED',
      sector: this.escapeQuest.extractionBeacon.sector,
      detail:
        this.escapeQuest.extractionBeacon.state === 'EXTRACT_READY'
          ? 'Chopper on station — stand inside helipad zone for 3s!'
          : this.escapeQuest.extractionBeacon.state === 'HOLDOUT'
            ? `Holdout in progress (${Math.ceil(this.escapeQuest.extractionBeacon.holdoutRemaining)}s left)`
            : this.escapeQuest.extractionBeacon.state === 'READY'
              ? 'Activate to start 75s Courtyard Extraction Holdout'
              : 'Charge all 3 Signal Relays first',
    });

    const hiddenSecretZones = this.map.sectors.filter((sec) =>
      this.mapProgression.secretWalls.some(
        (w) => !w.destroyed && w.secretZoneName === sec.name
      )
    );
    const tileGrid: number[] = new Array(MAP_COLS * MAP_ROWS);
    for (let r = 0; r < MAP_ROWS; r++) {
      const row = this.map.grid[r];
      const worldY = (r + 0.5) * TILE_SIZE;
      for (let c = 0; c < MAP_COLS; c++) {
        let tile = row[c] as number;
        if (tile === TileType.WALL_CRACKED) {
          tile = TileType.WALL_CONCRETE;
        } else if (hiddenSecretZones.length > 0) {
          const worldX = (c + 0.5) * TILE_SIZE;
          for (let h = 0; h < hiddenSecretZones.length; h++) {
            const hz = hiddenSecretZones[h];
            if (
              worldX >= hz.x &&
              worldX <= hz.x + hz.w &&
              worldY >= hz.y &&
              worldY <= hz.y + hz.h
            ) {
              tile = TileType.WALL_CONCRETE;
              break;
            }
          }
        }
        tileGrid[r * MAP_COLS + c] = tile;
      }
    }

    const unlockedSectors = getUnlockedSectors(this.mapProgression);
    const unlockedSet = new Set(unlockedSectors);
    const objectives = getLockdownObjectives(this.mapProgression, this.escapeQuest);
    const intelItems: BlueprintIntelItem[] = [];

    for (let i = 0; i < this.perksState.machines.length; i++) {
      const m = this.perksState.machines[i];
      const sec = getSectorAt(this.map.sectors, m.x, m.y);
      intelItems.push({
        id: m.id,
        kind: 'PERK',
        label: m.label,
        sector: sec,
        cost: m.cost,
        unlocked: unlockedSet.has(sec),
        accentColor: m.accentColor,
        iconUrl: PERK_ICON_URL_MAP[m.perkId],
      });
    }

    for (let i = 0; i < this.map.crates.length; i++) {
      const c = this.map.crates[i];
      if (!c.weaponId) continue;
      const sec = getSectorAt(this.map.sectors, c.x, c.y);
      intelItems.push({
        id: c.id,
        kind: 'WEAPON',
        label: c.label.replace(/^WALL BUY\s*·\s*|^ARMORY CRATE\s*·\s*|^CONTAINMENT\s*·\s*/i, ''),
        sector: sec,
        cost: c.cost,
        unlocked: unlockedSet.has(sec),
        accentColor: c.accentColor,
      });
    }

    const activeBox = this.mysteryBoxState.spots.find((s) => s.active);
    if (activeBox) {
      intelItems.push({
        id: activeBox.id,
        kind: 'BOX',
        label: 'Mystery Box',
        sector: activeBox.sector,
        cost: fireSale ? 10 : 950,
        unlocked: unlockedSet.has(activeBox.sector),
        accentColor: '#f4b942',
      });
    }

    for (let i = 0; i < this.mapProgression.electricTraps.length; i++) {
      const t = this.mapProgression.electricTraps[i];
      intelItems.push({
        id: t.id,
        kind: 'TRAP',
        label: i === 0 ? 'West Wing Electric Trap' : 'East Wing Electric Trap',
        sector: 'CENTRAL ROTUNDA',
        cost: t.cost,
        unlocked: true,
        accentColor: '#f26419',
      });
    }

    intelItems.push({
      id: this.packAPunchMachine.id,
      kind: 'PAP',
      label: 'Pack-a-Punch Machine',
      sector: 'CONTAINMENT VAULT',
      cost: 5000,
      unlocked: unlockedSet.has('CONTAINMENT VAULT') && vDoor.opened,
      accentColor: '#d946ef',
      iconUrl: '/assets/lockdown/icons/perk_pack_a_punch.png',
    });

    for (let i = 0; i < this.mapProgression.secretWalls.length; i++) {
      const w = this.mapProgression.secretWalls[i];
      if (!w.destroyed) continue;
      const stash = this.mapProgression.secretStashes.find((s) => s.secretWallId === w.id);
      intelItems.push({
        id: w.id,
        kind: 'SECRET',
        label: w.secretZoneName,
        sector: stash ? stash.label : w.secretZoneName,
        unlocked: true,
        accentColor: '#fde047',
      });
    }

    const extraPlayers: BlueprintPlayerMarker[] = [];
    if (this.networkRole === 'COOP_HOST') {
      for (const actor of this.coopClients.values()) {
        extraPlayers.push({
          peerId: actor.peerId,
          slot: actor.slot,
          name: actor.name,
          color: actor.color,
          x: actor.x,
          y: actor.y,
          angle: actor.angle,
          isDowned: actor.isDowned,
          isSpectating: actor.isSpectating,
          isLocal: false,
        });
      }
    } else if (this.networkRole === 'COOP_CLIENT') {
      for (const mirrored of this.mirroredPlayers.values()) {
        if (mirrored.state.slot === this.clientLocalSlot) continue;
        extraPlayers.push({
          peerId: mirrored.state.peerId,
          slot: mirrored.state.slot,
          name: mirrored.state.name,
          color: mirrored.state.color,
          x: mirrored.targetX,
          y: mirrored.targetY,
          angle: mirrored.targetAngle,
          isDowned: mirrored.state.isDowned,
          isSpectating: mirrored.state.isSpectating,
          isLocal: false,
        });
      }
    }

    return {
      mapWidth: MAP_WIDTH,
      mapHeight: MAP_HEIGHT,
      tileCols: MAP_COLS,
      tileRows: MAP_ROWS,
      tileSize: TILE_SIZE,
      tileGrid,
      playerX: this.player.x,
      playerY: this.player.y,
      playerAngle: this.player.angle,
      extraPlayers: extraPlayers.length > 0 ? extraPlayers : undefined,
      sectors: this.map.sectors,
      markers,
      openedDoorIds: this.mapProgression.doors.filter((d) => d.opened).map((d) => d.id),
      revealedSecretIds,
      unlockedSectors,
      objectives,
      intelItems,
      activeRelayInfo: this.escapeQuest.signalRelays.map((r) => ({
        id: r.id,
        label: r.label,
        sector: r.sector,
        x: r.x,
        y: r.y,
        radius: r.radius,
        state: r.state,
        kills: r.kills,
        killsRequired: r.killsRequired,
      })),
      extractionPad: {
        x: this.escapeQuest.extractionBeacon.x,
        y: this.escapeQuest.extractionBeacon.y,
        zoneRadius: this.escapeQuest.extractionBeacon.zoneRadius,
        state: this.escapeQuest.extractionBeacon.state,
      },
      pings: this.tacticalPings.length > 0 ? this.tacticalPings.map((p) => ({ ...p })) : undefined,
    };
  }

  private getSpatialPos(x: number, y: number): SpatialAudioPos {
    const occluded = hasWallBetween(
      this.map.grid,
      this.player.x,
      this.player.y,
      x,
      y
    );
    return { x, y, occluded };
  }

  private isSegmentBlockedByBarricade(
    x0: number,
    y0: number,
    x1: number,
    y1: number
  ): boolean {
    const barricades = this.barricadesState.barricades;
    const dx = x1 - x0;
    const dy = y1 - y0;
    for (let i = 0; i < barricades.length; i++) {
      const b = barricades[i];
      if (b.planks <= 0) continue;
      const hw = b.width * 0.5;
      const hh = b.height * 0.5;
      const minX = b.x - hw;
      const maxX = b.x + hw;
      const minY = b.y - hh;
      const maxY = b.y + hh;

      let tMin = 0;
      let tMax = 1;

      if (Math.abs(dx) < 1e-8) {
        if (x0 < minX || x0 > maxX) continue;
      } else {
        const invDx = 1 / dx;
        let t1 = (minX - x0) * invDx;
        let t2 = (maxX - x0) * invDx;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      if (Math.abs(dy) < 1e-8) {
        if (y0 < minY || y0 > maxY) continue;
      } else {
        const invDy = 1 / dy;
        let t1 = (minY - y0) * invDy;
        let t2 = (maxY - y0) * invDy;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) continue;
      }

      return true;
    }
    return false;
  }

  private populateBeaconBuffer(): void {
    let count = 0;
    const setSlot = (
      x: number,
      y: number,
      radius: number,
      rgb: [number, number, number],
      intensity: number,
      pulsePhase: number
    ): void => {
      if (count < this.beaconBuffer.length) {
        const slot = this.beaconBuffer[count];
        slot.x = x;
        slot.y = y;
        slot.radius = radius;
        slot.rgb = rgb;
        slot.intensity = intensity;
        slot.pulsePhase = pulsePhase;
      } else {
        this.beaconBuffer.push({ x, y, radius, rgb, intensity, pulsePhase });
      }
      count++;
    };

    const powerOn = this.mapProgression.powerOn;
    const machines = this.perksState.machines;
    for (let i = 0; i < machines.length; i++) {
      const m = machines[i];
      if (!powerOn && m.requiresPower !== false && m.perkId !== 'QUICK_REVIVE') continue;
      if (m.usesRemaining !== undefined && m.usesRemaining <= 0) continue;
      setSlot(m.x, m.y, 135, m.accentRgb, 0.42, i * 1.3);
    }

    if (powerOn) {
      const pap = this.packAPunchMachine;
      setSlot(
        pap.x,
        pap.y,
        pap.state === 'IDLE' ? 145 : 185,
        pap.accentRgb,
        pap.state === 'IDLE' ? 0.5 : 0.85,
        0.7
      );
    }

    const fireSale = isFireSaleActive(this.powerUpsState);
    for (let i = 0; i < this.mysteryBoxState.spots.length; i++) {
      const spot = this.mysteryBoxState.spots[i];
      if (!spot.active && !fireSale) continue;
      const rolling = spot.state !== 'IDLE';
      setSlot(
        spot.x,
        spot.y,
        rolling ? 180 : 120,
        spot.state === 'TEDDY' ? [239, 68, 68] : [244, 185, 66],
        rolling ? 0.85 : 0.36,
        i * 0.9
      );
    }

    for (let i = 0; i < this.mapProgression.electricTraps.length; i++) {
      const trap = this.mapProgression.electricTraps[i];
      if (trap.state === 'ACTIVE') {
        setSlot(trap.x, trap.y, 195, [96, 185, 255], 0.92, this.elapsed * 2.5 + i);
      }
    }

    if (powerOn) {
      for (let i = 0; i < this.mapProgression.fuses.length; i++) {
        const fuse = this.mapProgression.fuses[i];
        if (!fuse.collected) {
          setSlot(fuse.x, fuse.y, 92, [244, 185, 66], 0.58, this.elapsed * 3.0 + i);
        }
      }
    }

    const vDoor = this.mapProgression.vaultDoor;
    setSlot(
      vDoor.x,
      vDoor.y,
      vDoor.opened ? 155 : 95,
      vDoor.opened ? [34, 197, 94] : [217, 70, 239],
      vDoor.opened ? 0.52 : powerOn ? 0.45 : 0.18,
      1.1
    );

    const drops = this.powerUpsState.drops;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      setSlot(d.x, d.y, 95, POWERUP_LIGHT_RGB[d.kind], 0.55, d.bobPhase);
    }

    if (this.mapProgression.vaultDoor.opened && !this.escapeQuest.overrideConsole.activated) {
      setSlot(
        this.escapeQuest.overrideConsole.x,
        this.escapeQuest.overrideConsole.y,
        130,
        [242, 100, 25],
        0.65,
        this.elapsed * 2.2
      );
    }

    if (this.escapeQuest.masterKeyDrop && !this.escapeQuest.masterKeyDrop.collected) {
      setSlot(
        this.escapeQuest.masterKeyDrop.x,
        this.escapeQuest.masterKeyDrop.y,
        120,
        [244, 185, 66],
        0.72,
        this.escapeQuest.masterKeyDrop.bobPhase
      );
    }

    for (let i = 0; i < this.escapeQuest.signalRelays.length; i++) {
      const relay = this.escapeQuest.signalRelays[i];
      if (relay.state === 'CHARGING' || relay.state === 'COMPLETED') {
        setSlot(
          relay.x,
          relay.y,
          relay.state === 'CHARGING' ? 160 : 120,
          relay.state === 'COMPLETED' ? [244, 185, 66] : [242, 100, 25],
          relay.state === 'CHARGING' ? 0.68 : 0.52,
          i * 1.1
        );
      }
    }

    this.beaconBuffer.length = count;
  }

  private resolveBarrelCollision(x: number, y: number, radius: number): { x: number; y: number } {
    let rx = x;
    let ry = y;
    for (const f of this.map.fires) {
      if (f.solidRadius <= 0) continue;
      const dx = rx - f.x;
      const dy = ry - f.y;
      const minD = radius + f.solidRadius;
      const distSq = dx * dx + dy * dy;
      if (distSq < minD * minD && distSq > 0.0001) {
        const dist = Math.sqrt(distSq);
        const push = minD - dist;
        rx += (dx / dist) * push;
        ry += (dy / dist) * push;
      }
    }
    return { x: rx, y: ry };
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Clear smoky TranZit void
    ctx.fillStyle = '#080606';
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Camera shake + roll from render/cameraShake.ts
    const renderCamX = this.phase === 'TITLE_MENU' ? this.camX : this.lastShakeOutput.renderCamX;
    const renderCamY = this.phase === 'TITLE_MENU' ? this.camY : this.lastShakeOutput.renderCamY;
    const rollAngle = this.phase === 'TITLE_MENU' ? 0 : this.lastShakeOutput.rollAngle;
    const vp: RenderViewport = {
      camX: renderCamX,
      camY: renderCamY,
      width: this.viewWidth,
      height: this.viewHeight,
    };

    ctx.save();
    if (Math.abs(rollAngle) > 0.0002) {
      ctx.translate(this.viewWidth / 2, this.viewHeight / 2);
      ctx.rotate(rollAngle);
      ctx.translate(-this.viewWidth / 2, -this.viewHeight / 2);
    }

    // 1. Pre-baked Cold Decaying Prison Map Layer
    ctx.drawImage(this.map.mapCanvas, -renderCamX, -renderCamY);

    // 2. Persistent Gore, Blood Pools, Gibs & Spent Shell Casings Layer
    ctx.drawImage(this.gore.canvas, -renderCamX, -renderCamY);

    // 3. World Entities (BO2 Comic Renderers in src/game/render/)
    ctx.save();
    ctx.translate(-renderCamX, -renderCamY);

    const viewLeft = renderCamX;
    const viewTop = renderCamY;
    const viewRight = renderCamX + this.viewWidth;
    const viewBottom = renderCamY + this.viewHeight;
    renderMapGroundPropsComic(
      ctx,
      this.layoutProps,
      this.layoutGraffiti,
      viewLeft,
      viewTop,
      viewRight,
      viewBottom
    );
    renderMapSolidPropsComic(
      ctx,
      this.layoutProps,
      viewLeft,
      viewTop,
      viewRight,
      viewBottom
    );

    const powerOn = this.mapProgression.powerOn;
    const fireSale = isFireSaleActive(this.powerUpsState);
    const fusesCollected = this.mapProgression.fuses.filter((f) => f.collected).length;
    const fusesTotal = this.mapProgression.fuses.length;
    renderFirePropsComic(ctx, this.map.fires, vp);
    renderExplosiveBarrelsComic(ctx, this.explosiveBarrels, vp, this.elapsed);
    renderDoorsComic(ctx, this.mapProgression.doors, this.comic, vp);
    renderSecretWallsComic(ctx, this.mapProgression.secretWalls, this.comic, vp, this.elapsed);
    renderVaultDoorComic(
      ctx,
      this.mapProgression.vaultDoor,
      fusesCollected,
      fusesTotal,
      powerOn,
      this.comic,
      vp,
      this.elapsed
    );
    renderPowerSwitchComic(ctx, this.mapProgression.powerSwitch, this.comic, vp, this.elapsed);
    renderOverrideConsoleComic(
      ctx,
      this.escapeQuest.overrideConsole,
      this.mapProgression.vaultDoor.opened,
      this.comic,
      vp,
      this.elapsed
    );
    renderSignalRelaysComic(
      ctx,
      this.escapeQuest.signalRelays,
      this.comic,
      vp,
      this.elapsed
    );
    renderExtractionBeaconComic(
      ctx,
      this.escapeQuest.extractionBeacon,
      this.comic,
      vp,
      this.elapsed
    );
    renderBarricadesComic(ctx, this.barricadesState.barricades, this.comic, vp);
    renderCratesComic(ctx, this.map.crates, this.comic, vp, this.elapsed);
    renderSecretStashesComic(
      ctx,
      this.mapProgression.secretStashes,
      this.mapProgression.secretWalls,
      this.comic,
      vp,
      this.elapsed
    );
    renderFusesComic(ctx, this.mapProgression.fuses, powerOn, vp, this.elapsed);
    renderMysteryBoxComic(
      ctx,
      this.mysteryBoxState.spots,
      this.comic,
      vp,
      this.elapsed,
      fireSale
    );
    renderPerkMachinesComic(
      ctx,
      this.perksState.machines,
      this.comic,
      vp,
      this.elapsed,
      powerOn
    );
    renderPackAPunchComic(
      ctx,
      this.packAPunchMachine,
      this.comic,
      vp,
      this.elapsed,
      powerOn
    );
    renderCasingsComic(ctx, this.casings, vp);
    renderZombiesComic(ctx, this.zombies, this.comic, vp);
    const teammatesRender = this.getCoOpTeammateRenderStates();
    if (teammatesRender.length > 0) {
      renderTeammatesComic(ctx, teammatesRender, this.comic, vp, this.elapsed);
    }
    const localSpectating =
      (this.networkRole === 'COOP_HOST' && this.hostIsSpectating) ||
      (this.networkRole === 'COOP_CLIENT' && this.isLocalClientSpectating());
    if (this.phase !== 'TITLE_MENU' && !localSpectating) {
      const cookRatio = this.grenadesState.cooking
        ? Math.max(0, Math.min(1, 1 - this.grenadesState.cookTimer / GRENADE_FUSE_SEC))
        : 0;
      const localSlotColor =
        this.networkRole === 'COOP_CLIENT'
          ? COOP_SLOT_COLORS[this.clientLocalSlot % COOP_SLOT_COLORS.length]
          : this.networkRole === 'COOP_HOST'
            ? COOP_SLOT_COLORS[0]
            : undefined;
      renderPlayerComic(
        ctx,
        {
          x: this.player.x,
          y: this.player.y,
          angle: this.player.angle,
          radius: this.player.radius,
          walkPhase: this.player.walkPhase,
          hurtGrace: this.player.hurtGrace,
          muzzleKick: this.player.muzzleKick,
          activeWeaponId: this.activeWeaponId,
          activeWeaponPackAPunched: Boolean(this.weapons[this.activeWeaponId].packAPunched),
          isDowned: this.isDowned,
          isSprinting: this.isSprinting,
          knifeSwingTimer: this.knifeCooldown > KNIFE_COOLDOWN - 0.18 ? this.knifeCooldown : 0,
          grenadeCookRatio: cookRatio,
        },
        this.comic,
        vp,
        localSlotColor
      );
    }
    this.drawParticles(ctx, false);
    this.drawDust(ctx);

    ctx.restore();

    // 4. Real-Time 2D Raycasted Lighting, Firelight Pools & Bullet Path-Traced Illumination Pass
    const flashlightOrigin =
      this.phase === 'TITLE_MENU' || localSpectating
        ? {
            x:
              this.phase === 'TITLE_MENU'
                ? this.map.playerStart.x + Math.sin(this.elapsed * 0.35) * 80
                : this.camX + this.viewWidth * 0.5,
            y:
              this.phase === 'TITLE_MENU'
                ? this.map.playerStart.y - 40
                : this.camY + this.viewHeight * 0.5,
            angle:
              this.phase === 'TITLE_MENU'
                ? -Math.PI / 2 + Math.sin(this.elapsed * 0.52) * 1.15
                : 0,
            flicker:
              this.phase === 'TITLE_MENU'
                ? 0.92 + Math.sin(this.elapsed * 19) * 0.04
                : 0,
          }
        : {
            x: this.player.x + Math.cos(this.player.angle) * 10,
            y: this.player.y + Math.sin(this.player.angle) * 10,
            angle: this.player.angle,
            flicker: this.player.flashlightFlicker,
          };

    const extraFlashlights = teammatesRender
      .filter((tm) => !tm.isSpectating && !tm.isDowned)
      .map((tm) => ({
        x: tm.x + Math.cos(tm.angle) * 10,
        y: tm.y + Math.sin(tm.angle) * 10,
        angle: tm.angle,
        flicker: 0.94,
      }));

    this.populateBeaconBuffer();
    this.lighting.renderLighting(
      ctx,
      this.viewWidth,
      this.viewHeight,
      renderCamX,
      renderCamY,
      flashlightOrigin,
      this.bullets,
      this.transientLights,
      this.map.crates,
      this.map.sparks,
      this.map.fires,
      this.map.segments,
      this.elapsed,
      this.beaconBuffer,
      {
        powerOn,
        dogRoundFog: this.dogRoundFog,
        lightningFlash: this.lightningFlash,
        nukeFlash: this.nukeFlashAlpha,
        flickerLights: this.flickerLights,
        bossActive: this.zombies.some((z) => Boolean(z.isBoss && z.hp > 0)),
        extractionHoldout: this.escapeQuest.stage === 'HOLDOUT',
        extractionBeamPos:
          this.escapeQuest.stage === 'HOLDOUT' || this.escapeQuest.stage === 'EXTRACT_READY'
            ? {
                x: this.escapeQuest.extractionBeacon.x,
                y: this.escapeQuest.extractionBeacon.y,
                ready: this.escapeQuest.stage === 'EXTRACT_READY',
              }
            : null,
        extraFlashlights: extraFlashlights.length > 0 ? extraFlashlights : undefined,
        brownoutIntensity: this.brownoutState.intensity,
      }
    );

    // 5. Post-Lighting Emissives (Comic Flames, Napalm, Monkey Bombs, Elemental FX, Pings, Comic Bursts, Eyes)
    ctx.save();
    ctx.translate(-renderCamX, -renderCamY);
    renderFireFlamesComic(ctx, this.map.fires, vp, this.elapsed);
    renderNapalmPoolsComic(ctx, this.napalmPools, vp, this.elapsed);
    renderElectricTrapsComic(
      ctx,
      this.mapProgression.electricTraps,
      this.comic,
      vp,
      this.elapsed
    );
    renderMachineEmissivesComic(
      ctx,
      this.perksState.machines,
      this.packAPunchMachine,
      vp,
      this.elapsed,
      powerOn
    );
    renderPowerUpsComic(ctx, this.powerUpsState.drops, vp, this.elapsed);
    renderMasterKeyDropComic(ctx, this.escapeQuest.masterKeyDrop, vp, this.elapsed);
    renderMonkeyBombsComic(ctx, this.monkeyBombs, vp, this.elapsed);
    this.drawGlowingEmbers(ctx);
    renderElementalArcsAndRingsComic(ctx, this.elementalArcs, this.shockwaveRings, vp);
    renderHitscanTracersComic(ctx, this.hitscanTracers, vp);
    renderProjectilesComic(ctx, this.bullets, vp, this.elapsed);
    renderBossProjectilesComic(ctx, this.bossProjectiles, vp, this.elapsed);
    renderGrenadesComic(ctx, this.grenadesState.grenades, vp, this.elapsed);
    renderKnifeSlashesComic(ctx, this.knifeSlashes, vp);
    renderMuzzleFlashesComic(ctx, this.muzzleFlashes, vp);
    this.drawParticles(ctx, true);
    if (this.phase === 'PLAYING') {
      renderZombieEyeGlintsComic(
        ctx,
        this.zombies,
        this.player.x,
        this.player.y,
        vp,
        this.brownoutState.intensity
      );
    }
    renderTacticalPingsWorld(ctx, this.tacticalPings, vp, this.elapsed);
    renderComicBurstsComic(ctx, this.comicBursts, vp);
    this.drawCrateLabelsInWorld(ctx);
    this.drawCallouts(ctx);
    ctx.restore();

    ctx.restore(); // end camera roll

    // 6. BO2 Comic Panel Vignette, Halftone Edge, Offscreen Ping Chevrons & Dynamic Crosshair Reticle
    const lowHpRatio =
      this.phase === 'PLAYING' ? Math.max(0, (55 - this.player.hp) / 55) : 0;
    drawComicPanelVignette(
      ctx,
      this.comic,
      this.viewWidth,
      this.viewHeight,
      this.damageFlash,
      lowHpRatio,
      this.elapsed
    );
    if (this.phase === 'PLAYING' && !this.mapOpen) {
      renderOffscreenPingArrows(ctx, this.tacticalPings, vp, this.elapsed);
      const ctrlSample = sampleControlInput(this.controls);
      if (
        !localSpectating &&
        this.lastMouseMoveWasMouse &&
        ctrlSample.aimOverrideAngle === null
      ) {
        const activeW = this.weapons[this.activeWeaponId];
        const activeSpec = getEffectiveWeaponSpec(this.activeWeaponId, activeW.packAPunched);
        const moveSpd = Math.hypot(this.player.vx, this.player.vy);
        const spreadPx =
          7.5 +
          this.reticleBloom +
          (activeSpec.spreadRad * 115) +
          (moveSpd / 240) * 4.5 +
          (this.isSprinting ? 5.5 : 0);
        const reloadProg = this.reloading
          ? Math.max(0, Math.min(1, 1 - this.reloadTimer / Math.max(0.05, this.reloadDuration)))
          : 0;
        renderDynamicReticleComic(ctx, {
          x: ctrlSample.mouseScreenX,
          y: ctrlSample.mouseScreenY,
          weaponId: this.activeWeaponId,
          spreadPx,
          reloading: this.reloading,
          reloadProgress: reloadProg,
          hitmarker: this.hitmarker,
          ammoLow: activeW.ammoInMag <= Math.max(1, Math.ceil(activeSpec.magSize * 0.2)),
          isPackAPunched: Boolean(activeW.packAPunched),
        });
      }
    }

    ctx.restore(); // end dpr scale
  }

  private drawCrateLabelsInWorld(ctx: CanvasRenderingContext2D): void {
    if (this.phase !== 'PLAYING' || this.mapOpen) return;
    for (const c of this.map.crates) {
      const dist = Math.hypot(c.x - this.player.x, c.y - this.player.y);
      if (dist > 260) continue;
      const alpha = Math.max(0, Math.min(1, (260 - dist) / 140));
      ctx.save();
      ctx.globalAlpha = alpha * 0.92;
      ctx.font = '700 14px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = c.accentColor;
      ctx.fillText(c.label, c.x, c.y - 22);
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D, glowOnly: boolean): void {
    ctx.save();
    if (glowOnly) ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      if (Boolean(p.glow) !== glowOnly) continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      if (p.kind === 'gib') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'smoke' ? 2.1 - ratio : 1), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawDust(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(175, 166, 158, 0.24)';
    for (const m of this.dustMotes) {
      if (m.isEmber) continue;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Dimly glowing TranZit volcanic lava embers drifting lazily through the dark prison */
  private drawGlowingEmbers(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const m of this.dustMotes) {
      if (!m.isEmber) continue;
      const flicker = 0.55 + 0.45 * Math.sin(this.elapsed * 4.5 + m.phase);
      const alpha = m.a * flicker * 0.72;
      ctx.fillStyle = `rgba(248, 108, 28, ${alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 206, 120, ${alpha * 0.6})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCallouts(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.font = '700 16px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    for (const co of this.callouts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, co.life / co.maxLife));
      ctx.fillStyle = co.color;
      ctx.fillText(co.text, co.x, co.y);
    }
    ctx.restore();
  }
}
