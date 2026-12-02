import { createIronwoodV2Layout } from '../mapLayout';
import { TileType } from '../prisonMap';
import type { EscapeQuestState } from './escapeQuest';
import {
  DoorEntity,
  ElectricTrapEntity,
  FuseEntity,
  LockdownObjective,
  MapPropEntity,
  NearbyCratePrompt,
  PowerSwitchEntity,
  SecretStashEntity,
  SecretWallEntity,
  VaultDoorEntity,
  Zombie,
} from '../types';

export interface MapProgressionState {
  doors: DoorEntity[];
  powerSwitch: PowerSwitchEntity;
  electricTraps: ElectricTrapEntity[];
  /** Legacy alias pointing to `electricTraps[0]` for backwards compatibility. */
  electricTrap: ElectricTrapEntity;
  secretWalls: SecretWallEntity[];
  secretStashes: SecretStashEntity[];
  fuses: FuseEntity[];
  vaultDoor: VaultDoorEntity;
  powerOn: boolean;
}

export interface MapProgressionConfig {
  doors?: DoorEntity[];
  powerSwitch?: PowerSwitchEntity;
  electricTraps?: ElectricTrapEntity[];
  electricTrap?: ElectricTrapEntity;
  secretWalls?: SecretWallEntity[];
  secretStashes?: SecretStashEntity[];
  fuses?: FuseEntity[];
  vaultDoor?: VaultDoorEntity;
  powerOn?: boolean;
}

export type ElectricTrapActivateResult =
  | { ok: true; cost: number; trap: ElectricTrapEntity; bannerText: string }
  | { ok: false; message: string };

export interface ElectricTrapsUpdateResult {
  zapZombieIds: number[];
  hurtPlayer: boolean;
  ended: boolean;
  endedTraps: ElectricTrapEntity[];
  activeTraps: ElectricTrapEntity[];
}

const DEFAULT_DOOR_INTERACT_DIST = 72;
const DEFAULT_SWITCH_INTERACT_DIST = 88;
const DEFAULT_TRAP_SWITCH_DIST = 82;
const DEFAULT_SECRET_STASH_DIST = 84;
const DEFAULT_FUSE_INTERACT_DIST = 80;
const DEFAULT_VAULT_INTERACT_DIST = 88;
const SECRET_WALL_BLAST_MARGIN = 46;
const PLAYER_COLLISION_RADIUS = 15;

// Numeric TileType constants matching Sprint 5 prisonMap.ts extensions
// (safe under parallel compilation before prisonMap.ts exports the new enum members).
const TILE_FLOOR_YARD = 10 as TileType;
const TILE_FLOOR_OFFICE = 11 as TileType;
const TILE_FLOOR_GENERATOR = 12 as TileType;
const TILE_WALL_CRACKED = 13 as TileType;

function cloneDoors(doors: readonly DoorEntity[]): DoorEntity[] {
  return doors.map((d) => ({
    ...d,
    tiles: d.tiles.map((t) => ({ ...t })),
  }));
}

function cloneSecretWalls(walls: readonly SecretWallEntity[]): SecretWallEntity[] {
  return walls.map((w) => ({
    ...w,
    tiles: w.tiles.map((t) => ({ ...t })),
  }));
}

function cloneVaultDoor(vault: Readonly<VaultDoorEntity>): VaultDoorEntity {
  return {
    ...vault,
    tiles: vault.tiles.map((t) => ({ ...t })),
  };
}

function getOpenFloorTileForDoor(door: Readonly<DoorEntity>): TileType {
  if (door.id.includes('rotunda') || door.unlockSector === 'CONTAINMENT VAULT') {
    return TileType.FLOOR_ROTUNDA;
  }
  if (door.unlockSector === 'INFIRMARY & SHOWERS') {
    return TileType.FLOOR_SHOWER;
  }
  if (door.unlockSector === 'MESS HALL & KITCHEN') {
    return TileType.FLOOR_MESS;
  }
  if (door.unlockSector === 'EXERCISE COURTYARD') {
    return TILE_FLOOR_YARD;
  }
  if (door.unlockSector === "WARDEN'S OFFICE & ARMORY") {
    return TILE_FLOOR_OFFICE;
  }
  if (door.unlockSector === 'GENERATOR SUBLEVEL') {
    return TILE_FLOOR_GENERATOR;
  }
  return TileType.FLOOR_CONCRETE;
}

function getOpenFloorTileForSecretWall(wall: Readonly<SecretWallEntity>): TileType {
  if (wall.id.includes('warden') || wall.secretZoneName.includes('WARDEN')) {
    return TILE_FLOOR_OFFICE;
  }
  if (wall.id.includes('tunnel') || wall.secretZoneName.includes('SMUGGLER')) {
    return TileType.FLOOR_SHOWER;
  }
  return TileType.FLOOR_CONCRETE;
}

function writeTilesToGrid(
  grid: TileType[][],
  tiles: readonly { c: number; r: number }[],
  tileType: TileType
): void {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  for (let i = 0; i < tiles.length; i++) {
    const { c, r } = tiles[i];
    if (r >= 0 && r < rows && c >= 0 && c < cols) {
      grid[r][c] = tileType;
    }
  }
}

/** Creates a data-driven map progression state from Ironwood v2 layout (10 doors, 2 traps, 2 secrets, 3 fuses, Vault). */
export function createMapProgressionState(custom?: MapProgressionConfig): MapProgressionState {
  const layout = createIronwoodV2Layout();

  const powerSwitch = custom?.powerSwitch
    ? { ...custom.powerSwitch }
    : { ...layout.powerSwitch };
  const powerOn = custom?.powerOn ?? powerSwitch.activated;

  let electricTraps: ElectricTrapEntity[];
  if (custom?.electricTraps && custom.electricTraps.length > 0) {
    electricTraps = custom.electricTraps.map((t) => ({ ...t }));
  } else if (custom?.electricTrap) {
    electricTraps = [{ ...custom.electricTrap }];
  } else {
    electricTraps = layout.electricTraps.map((t) => ({ ...t }));
  }

  return {
    doors: cloneDoors(custom?.doors ?? layout.doors),
    powerSwitch,
    electricTraps,
    electricTrap: electricTraps[0],
    secretWalls: cloneSecretWalls(custom?.secretWalls ?? layout.secretWalls),
    secretStashes: (custom?.secretStashes ?? layout.secretStashes).map((s) => ({ ...s })),
    fuses: (custom?.fuses ?? layout.fuses).map((f) => ({ ...f })),
    vaultDoor: cloneVaultDoor(custom?.vaultDoor ?? layout.vaultDoor),
    powerOn,
  };
}

/** Writes closed door tiles as solid walls and opened door tiles as walkable floor into `grid`. */
export function applyDoorsToGrid(grid: TileType[][], doors: readonly DoorEntity[]): void {
  for (let i = 0; i < doors.length; i++) {
    const door = doors[i];
    const targetTile = door.opened ? getOpenFloorTileForDoor(door) : TileType.WALL_CONCRETE;
    writeTilesToGrid(grid, door.tiles, targetTile);
  }
}

/** Synchronizes doors, Vault door, and cracked secret walls onto `grid`. */
export function applyProgressionToGrid(
  grid: TileType[][],
  state: Readonly<MapProgressionState>
): void {
  applyDoorsToGrid(grid, state.doors);

  const vaultTile = state.vaultDoor.opened ? TileType.FLOOR_ROTUNDA : TileType.WALL_CONCRETE;
  writeTilesToGrid(grid, state.vaultDoor.tiles, vaultTile);

  for (let i = 0; i < state.secretWalls.length; i++) {
    const wall = state.secretWalls[i];
    const wallTile = wall.destroyed ? getOpenFloorTileForSecretWall(wall) : TILE_WALL_CRACKED;
    writeTilesToGrid(grid, wall.tiles, wallTile);
  }
}

function distanceToAABB(
  cx: number,
  cy: number,
  width: number,
  height: number,
  px: number,
  py: number
): number {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const clampedX = Math.max(cx - hw, Math.min(px, cx + hw));
  const clampedY = Math.max(cy - hh, Math.min(py, cy + hh));
  return Math.hypot(px - clampedX, py - clampedY);
}

/** Returns the closest unopened door within `maxDist` of the doorway bounds, or null. */
export function getNearestClosedDoor(
  state: Readonly<MapProgressionState>,
  playerX: number,
  playerY: number,
  maxDist = DEFAULT_DOOR_INTERACT_DIST
): DoorEntity | null {
  let nearest: DoorEntity | null = null;
  let bestDist = maxDist;

  for (let i = 0; i < state.doors.length; i++) {
    const door = state.doors[i];
    if (door.opened) continue;
    const dist = distanceToAABB(door.x, door.y, door.width, door.height, playerX, playerY);
    if (dist <= bestDist) {
      bestDist = dist;
      nearest = door;
    }
  }

  return nearest;
}

/** Builds the contextual HUD prompt for a closed purchasable door. */
export function getDoorPrompt(
  door: Readonly<DoorEntity> | null,
  points: number
): NearbyCratePrompt | null {
  if (!door || door.opened) return null;

  return {
    id: door.id,
    label: `${door.label} · UNLOCK ${door.unlockSector}`,
    actionText: `Open ${door.label}`,
    cost: door.cost,
    canAfford: points >= door.cost,
    accentColor: '#f59e0b',
    keyHint: 'F / E',
    kind: 'DOOR',
  };
}

/** Attempts to purchase and open `door`, updating `grid` tiles immediately on success. */
export function tryOpenDoor(
  state: MapProgressionState,
  door: DoorEntity,
  points: number,
  grid: TileType[][]
): { ok: true; cost: number; door: DoorEntity; bannerText: string } | { ok: false; message: string } {
  if (door.opened) {
    return {
      ok: false,
      message: `${door.label} ALREADY OPEN`,
    };
  }

  if (points < door.cost) {
    return {
      ok: false,
      message: `NEED ${door.cost} PTS TO OPEN ${door.label}`,
    };
  }

  door.opened = true;
  applyDoorsToGrid(grid, state.doors);

  return {
    ok: true,
    cost: door.cost,
    door,
    bannerText: `${door.unlockSector} UNLOCKED`,
  };
}

/** Returns true if the player is within interaction range of the Main Power Breaker. */
export function isNearPowerSwitch(
  state: Readonly<MapProgressionState>,
  playerX: number,
  playerY: number,
  maxDist = DEFAULT_SWITCH_INTERACT_DIST
): boolean {
  const dx = state.powerSwitch.x - playerX;
  const dy = state.powerSwitch.y - playerY;
  return dx * dx + dy * dy <= maxDist * maxDist;
}

/** Builds the contextual HUD prompt for the Main Power Breaker while power is offline. */
export function getPowerSwitchPrompt(state: Readonly<MapProgressionState>): NearbyCratePrompt | null {
  if (state.powerOn || state.powerSwitch.activated) {
    return null;
  }

  return {
    id: state.powerSwitch.id,
    label: state.powerSwitch.label,
    actionText: 'Turn On Main Power',
    cost: 0,
    canAfford: true,
    accentColor: '#ef4444',
    keyHint: 'F / E',
    kind: 'POWER_SWITCH',
  };
}

/** Activates main facility power if not already on. */
export function tryActivatePowerSwitch(
  state: MapProgressionState
): { ok: true; bannerText: string } | { ok: false; message: string } {
  if (state.powerOn || state.powerSwitch.activated) {
    return {
      ok: false,
      message: 'MAIN POWER ALREADY ACTIVE',
    };
  }

  state.powerSwitch.activated = true;
  state.powerOn = true;
  return {
    ok: true,
    bannerText: 'MAIN POWER RESTORED · PERKS, FUSES & TRAPS ONLINE',
  };
}

/** Destroys intact secret walls within `explosionRadius + 46` of an explosion and opens their tiles on `grid`. */
export function tryBlastSecretWalls(
  state: MapProgressionState,
  explosionX: number,
  explosionY: number,
  explosionRadius: number,
  grid: TileType[][]
): SecretWallEntity[] {
  const destroyedWalls: SecretWallEntity[] = [];
  const threshold = Math.max(0, explosionRadius) + SECRET_WALL_BLAST_MARGIN;

  for (let i = 0; i < state.secretWalls.length; i++) {
    const wall = state.secretWalls[i];
    if (wall.destroyed) continue;

    const dist = distanceToAABB(wall.x, wall.y, wall.width, wall.height, explosionX, explosionY);
    if (dist <= threshold) {
      wall.destroyed = true;
      writeTilesToGrid(grid, wall.tiles, getOpenFloorTileForSecretWall(wall));
      destroyedWalls.push(wall);
    }
  }

  return destroyedWalls;
}

/** Returns the nearest unclaimed secret stash whose secret wall has been breached, or null. */
export function getNearestSecretStash(
  state: Readonly<MapProgressionState>,
  x: number,
  y: number,
  maxDist = DEFAULT_SECRET_STASH_DIST
): SecretStashEntity | null {
  let nearest: SecretStashEntity | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.secretStashes.length; i++) {
    const stash = state.secretStashes[i];
    if (stash.claimed) continue;

    const wall = state.secretWalls.find((w) => w.id === stash.secretWallId);
    if (wall && !wall.destroyed) continue;

    const dx = stash.x - x;
    const dy = stash.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      nearest = stash;
    }
  }

  return nearest;
}

/** Builds the contextual HUD prompt for an unclaimed secret stash. */
export function getSecretStashPrompt(
  stash: Readonly<SecretStashEntity> | null
): NearbyCratePrompt | null {
  if (!stash || stash.claimed) return null;

  const actionText =
    stash.rewardKind === 'BLUNDERGAT_CACHE'
      ? `Claim Blundergat (+${stash.bonusPoints} PTS)`
      : `Claim Munitions Cache (+${stash.bonusPoints} PTS)`;

  return {
    id: stash.id,
    label: stash.label,
    actionText,
    cost: 0,
    canAfford: true,
    accentColor: stash.accentColor,
    keyHint: 'F / E',
    kind: 'SECRET_STASH',
  };
}

/** Attempts to claim a secret stash; refuses if its secret wall is intact or already claimed. */
export function tryClaimSecretStash(
  state: Readonly<MapProgressionState>,
  stash: SecretStashEntity
):
  | {
      ok: true;
      stash: SecretStashEntity;
      rewardKind: SecretStashEntity['rewardKind'];
      bonusPoints: number;
      bannerText: string;
    }
  | { ok: false; message: string } {
  const wall = state.secretWalls.find((w) => w.id === stash.secretWallId);
  if (wall && !wall.destroyed) {
    return {
      ok: false,
      message: 'BREACH THE SECRET WALL FIRST',
    };
  }

  if (stash.claimed) {
    return {
      ok: false,
      message: `${stash.label} ALREADY CLAIMED`,
    };
  }

  stash.claimed = true;
  const bannerText =
    stash.rewardKind === 'BLUNDERGAT_CACHE'
      ? `SECRET ARMORY · BLUNDERGAT + ${stash.bonusPoints} PTS`
      : `SECRET MUNITIONS · MAX AMMO + ${stash.bonusPoints} PTS`;

  return {
    ok: true,
    stash,
    rewardKind: stash.rewardKind,
    bonusPoints: stash.bonusPoints,
    bannerText,
  };
}

/** Returns the nearest uncollected Power Coil Fuse within `maxDist` (only when `powerOn === true`). */
export function getNearestFuse(
  state: Readonly<MapProgressionState>,
  x: number,
  y: number,
  maxDist = DEFAULT_FUSE_INTERACT_DIST
): FuseEntity | null {
  if (!state.powerOn) return null;

  let nearest: FuseEntity | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.fuses.length; i++) {
    const fuse = state.fuses[i];
    if (fuse.collected) continue;

    const dx = fuse.x - x;
    const dy = fuse.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      nearest = fuse;
    }
  }

  return nearest;
}

/** Builds the contextual HUD prompt for a Power Coil Fuse. */
export function getFusePrompt(fuse: Readonly<FuseEntity> | null): NearbyCratePrompt | null {
  if (!fuse || fuse.collected) return null;

  return {
    id: fuse.id,
    label: `${fuse.label} · ${fuse.sector}`,
    actionText: 'Collect Power Coil Fuse',
    cost: 0,
    canAfford: true,
    accentColor: '#38bdf8',
    keyHint: 'F / E',
    kind: 'FUSE',
  };
}

/** Collects a Power Coil Fuse and opens the Pack-a-Punch Vault door once all fuses are collected. */
export function tryCollectFuse(
  state: MapProgressionState,
  fuse: FuseEntity,
  grid: TileType[][]
):
  | {
      ok: true;
      collectedCount: number;
      total: number;
      vaultJustOpened: boolean;
      bannerText: string;
    }
  | { ok: false; message: string } {
  if (!state.powerOn) {
    return {
      ok: false,
      message: 'TURN ON MAIN POWER FIRST',
    };
  }

  if (fuse.collected) {
    return {
      ok: false,
      message: `${fuse.label} ALREADY COLLECTED`,
    };
  }

  fuse.collected = true;
  let collectedCount = 0;
  for (let i = 0; i < state.fuses.length; i++) {
    if (state.fuses[i].collected) collectedCount++;
  }
  const total = state.fuses.length;

  let vaultJustOpened = false;
  if (collectedCount === total && !state.vaultDoor.opened) {
    state.vaultDoor.opened = true;
    vaultJustOpened = true;
    writeTilesToGrid(grid, state.vaultDoor.tiles, TileType.FLOOR_ROTUNDA);
  }

  const bannerText = vaultJustOpened
    ? `ALL ${total} FUSES INSTALLED · CONTAINMENT PAP VAULT UNLOCKED!`
    : `POWER COIL FUSE COLLECTED (${collectedCount}/${total})`;

  return {
    ok: true,
    collectedCount,
    total,
    vaultJustOpened,
    bannerText,
  };
}

/** Returns true if the player is near the Containment PaP Vault door while it is still locked. */
export function isNearLockedVaultDoor(
  state: Readonly<MapProgressionState>,
  x: number,
  y: number,
  maxDist = DEFAULT_VAULT_INTERACT_DIST
): boolean {
  if (state.vaultDoor.opened) return false;
  return (
    distanceToAABB(
      state.vaultDoor.x,
      state.vaultDoor.y,
      state.vaultDoor.width,
      state.vaultDoor.height,
      x,
      y
    ) <= maxDist
  );
}

/** Builds the informational HUD prompt for a locked Containment PaP Vault door. */
export function getVaultDoorPrompt(state: Readonly<MapProgressionState>): NearbyCratePrompt | null {
  if (state.vaultDoor.opened) return null;

  let collectedCount = 0;
  for (let i = 0; i < state.fuses.length; i++) {
    if (state.fuses[i].collected) collectedCount++;
  }
  const total = state.fuses.length;

  if (!state.powerOn) {
    return {
      id: state.vaultDoor.id,
      label: state.vaultDoor.label,
      actionText: 'REQUIRES POWER',
      cost: 0,
      canAfford: false,
      accentColor: '#d946ef',
      keyHint: 'LOCKED',
      kind: 'VAULT_DOOR',
    };
  }

  return {
    id: state.vaultDoor.id,
    label: state.vaultDoor.label,
    actionText: `NEED ${total} FUSES (${collectedCount}/${total})`,
    cost: 0,
    canAfford: false,
    accentColor: '#d946ef',
    keyHint: `${collectedCount}/${total}`,
    kind: 'VAULT_DOOR',
  };
}

/** Returns the nearest Electric Trap switch within `maxDist`, or null. */
export function getNearestElectricTrapSwitch(
  state: Readonly<MapProgressionState>,
  x: number,
  y: number,
  maxDist = DEFAULT_TRAP_SWITCH_DIST
): ElectricTrapEntity | null {
  let nearest: ElectricTrapEntity | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.electricTraps.length; i++) {
    const trap = state.electricTraps[i];
    const dx = trap.switchX - x;
    const dy = trap.switchY - y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      nearest = trap;
    }
  }

  return nearest;
}

/** Returns true if the player is near any Electric Trap activation switch. */
export function isNearElectricTrapSwitch(
  state: Readonly<MapProgressionState>,
  playerX: number,
  playerY: number,
  maxDist = DEFAULT_TRAP_SWITCH_DIST
): boolean {
  return getNearestElectricTrapSwitch(state, playerX, playerY, maxDist) !== null;
}

/** Builds the contextual HUD prompt for an Electric Trap switch based on power and trap state. */
export function getElectricTrapPrompt(
  trap: Readonly<ElectricTrapEntity> | null,
  points: number,
  powerOn: boolean
): NearbyCratePrompt | null {
  if (!trap) return null;

  if (!powerOn) {
    return {
      id: trap.id,
      label: 'ELECTRIC TRAP · POWER REQUIRED',
      actionText: 'Requires Main Power',
      cost: 0,
      canAfford: false,
      accentColor: '#64748b',
      keyHint: 'LOCKED',
      kind: 'ELECTRIC_TRAP',
    };
  }

  if (trap.state === 'ACTIVE') {
    const progress = Math.max(0, Math.min(1, trap.timer / Math.max(1, trap.duration)));
    return {
      id: trap.id,
      label: `ELECTRIC TRAP ACTIVE (${Math.ceil(trap.timer)}s)`,
      actionText: 'High Voltage Barrier Active',
      cost: 0,
      canAfford: false,
      accentColor: '#38bdf8',
      keyHint: 'ACTIVE',
      kind: 'ELECTRIC_TRAP',
      progress,
    };
  }

  if (trap.state === 'COOLDOWN') {
    const progress = Math.max(
      0,
      Math.min(1, 1 - trap.timer / Math.max(1, trap.cooldownDuration))
    );
    return {
      id: trap.id,
      label: `ELECTRIC TRAP RECHARGING (${Math.ceil(trap.timer)}s)`,
      actionText: 'Trap Cooling Down...',
      cost: 0,
      canAfford: false,
      accentColor: '#94a3b8',
      keyHint: 'WAIT',
      kind: 'ELECTRIC_TRAP',
      progress,
    };
  }

  return {
    id: trap.id,
    label: `ELECTRIC TRAP · ${trap.duration}s`,
    actionText: 'Activate Electric Trap',
    cost: trap.cost,
    canAfford: points >= trap.cost,
    accentColor: '#38bdf8',
    keyHint: 'F / E',
    kind: 'ELECTRIC_TRAP',
  };
}

/** Attempts to activate an Electric Trap for 25s if power is online and player has enough points. */
export function tryActivateElectricTrap(
  state: MapProgressionState,
  trap: ElectricTrapEntity,
  points: number,
  powerOn: boolean
): ElectricTrapActivateResult;
export function tryActivateElectricTrap(
  state: MapProgressionState,
  points: number,
  powerOn: boolean,
  trapId?: string
): ElectricTrapActivateResult;
export function tryActivateElectricTrap(
  state: MapProgressionState,
  trapOrPoints: ElectricTrapEntity | number,
  pointsOrPowerOn: number | boolean,
  powerOnOrTrapId?: boolean | string
): ElectricTrapActivateResult {
  let trap: ElectricTrapEntity;
  let points: number;
  let powerOn: boolean;

  if (typeof trapOrPoints === 'number') {
    points = trapOrPoints;
    powerOn = Boolean(pointsOrPowerOn);
    const trapId = typeof powerOnOrTrapId === 'string' ? powerOnOrTrapId : undefined;
    trap =
      (trapId ? state.electricTraps.find((t) => t.id === trapId) : undefined) ??
      state.electricTraps[0] ??
      state.electricTrap;
  } else {
    trap = trapOrPoints;
    points = typeof pointsOrPowerOn === 'number' ? pointsOrPowerOn : 0;
    powerOn = Boolean(powerOnOrTrapId);
  }

  if (!powerOn) {
    return {
      ok: false,
      message: 'TURN ON MAIN POWER FIRST',
    };
  }

  if (trap.state === 'ACTIVE') {
    return {
      ok: false,
      message: 'ELECTRIC TRAP ALREADY ACTIVE',
    };
  }

  if (trap.state === 'COOLDOWN') {
    return {
      ok: false,
      message: `TRAP RECHARGING (${Math.ceil(trap.timer)}S)`,
    };
  }

  if (points < trap.cost) {
    return {
      ok: false,
      message: `NEED ${trap.cost} PTS FOR ELECTRIC TRAP`,
    };
  }

  trap.state = 'ACTIVE';
  trap.timer = trap.duration;

  return {
    ok: true,
    cost: trap.cost,
    trap,
    bannerText: 'ELECTRIC TRAP ACTIVATED!',
  };
}

function circleOverlapsTrap(
  trap: Readonly<ElectricTrapEntity>,
  cx: number,
  cy: number,
  radius: number
): boolean {
  return distanceToAABB(trap.x, trap.y, trap.width, trap.height, cx, cy) <= radius;
}

/**
 * Updates all Electric Traps' active/cooldown timers and reports zombies/player inside any active arc field.
 */
export function updateElectricTraps(
  state: MapProgressionState,
  dt: number,
  zombies: readonly Zombie[],
  playerX: number,
  playerY: number
): ElectricTrapsUpdateResult {
  const safeDt = Math.max(0, dt);
  const zapZombieIdSet = new Set<number>();
  const endedTraps: ElectricTrapEntity[] = [];
  const activeTraps: ElectricTrapEntity[] = [];
  let hurtPlayer = false;
  let ended = false;

  for (let i = 0; i < state.electricTraps.length; i++) {
    const trap = state.electricTraps[i];

    if (trap.state === 'READY') {
      continue;
    }

    if (trap.state === 'COOLDOWN') {
      trap.timer -= safeDt;
      if (trap.timer <= 0) {
        trap.state = 'READY';
        trap.timer = 0;
      }
      continue;
    }

    // trap.state === 'ACTIVE'
    for (let zi = 0; zi < zombies.length; zi++) {
      const z = zombies[zi];
      if (z.hp <= 0) continue;
      if (circleOverlapsTrap(trap, z.x, z.y, z.radius)) {
        zapZombieIdSet.add(z.id);
      }
    }

    if (circleOverlapsTrap(trap, playerX, playerY, PLAYER_COLLISION_RADIUS)) {
      hurtPlayer = true;
    }

    trap.timer -= safeDt;
    if (trap.timer <= 0) {
      trap.state = 'COOLDOWN';
      trap.timer = trap.cooldownDuration;
      ended = true;
      endedTraps.push(trap);
    } else {
      activeTraps.push(trap);
    }
  }

  return {
    zapZombieIds: Array.from(zapZombieIdSet),
    hurtPlayer,
    ended,
    endedTraps,
    activeTraps,
  };
}

/** Backwards-compatible wrapper updating all traps and returning the Sprint 4 summary shape. */
export function updateElectricTrap(
  state: MapProgressionState,
  dt: number,
  zombies: readonly Zombie[],
  playerX: number,
  playerY: number
): { zapZombieIds: number[]; hurtPlayer: boolean; ended: boolean } {
  const res = updateElectricTraps(state, dt, zombies, playerX, playerY);
  return {
    zapZombieIds: res.zapZombieIds,
    hurtPlayer: res.hurtPlayer,
    ended: res.ended,
  };
}

/**
 * Resolves circle-vs-oriented-AABB collision against all solid map props.
 */
export function resolvePropsCollision(
  props: readonly MapPropEntity[],
  entity: { x: number; y: number; radius: number }
): void {
  const radiusSq = entity.radius * entity.radius;

  for (let i = 0; i < props.length; i++) {
    const prop = props[i];
    if (!prop.solid) continue;

    const hw = prop.width * 0.5;
    const hh = prop.height * 0.5;
    if (hw <= 0 || hh <= 0) continue;

    const wx = entity.x - prop.x;
    const wy = entity.y - prop.y;
    const cosNeg = Math.cos(-prop.rotation);
    const sinNeg = Math.sin(-prop.rotation);
    const lx = wx * cosNeg - wy * sinNeg;
    const ly = wx * sinNeg + wy * cosNeg;

    const closestX = Math.max(-hw, Math.min(lx, hw));
    const closestY = Math.max(-hh, Math.min(ly, hh));
    const dx = lx - closestX;
    const dy = ly - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= radiusSq) continue;

    let pushX = 0;
    let pushY = 0;
    const dist = Math.sqrt(distSq);

    if (dist > 0.0001) {
      const push = entity.radius - dist;
      pushX = (dx / dist) * push;
      pushY = (dy / dist) * push;
    } else {
      const penLeft = lx + hw;
      const penRight = hw - lx;
      const penTop = ly + hh;
      const penBottom = hh - ly;
      const minPenX = Math.min(penLeft, penRight);
      const minPenY = Math.min(penTop, penBottom);

      if (minPenX < minPenY) {
        pushX = penLeft <= penRight ? -(penLeft + entity.radius) : penRight + entity.radius;
      } else {
        pushY = penTop <= penBottom ? -(penTop + entity.radius) : penBottom + entity.radius;
      }
    }

    const cosPos = cosNeg;
    const sinPos = -sinNeg;
    entity.x += pushX * cosPos - pushY * sinPos;
    entity.y += pushX * sinPos + pushY * cosPos;
  }
}

/**
 * Returns the deduplicated list of currently unlocked prison sector names.
 */
export function getUnlockedSectors(state: Readonly<MapProgressionState>): string[] {
  const unlocked = new Set<string>(['CENTRAL ROTUNDA', 'NORTH CELLBLOCK A']);

  for (let i = 0; i < state.doors.length; i++) {
    const door = state.doors[i];
    if (door.opened) {
      unlocked.add(door.unlockSector);
    }
  }

  for (let i = 0; i < state.secretWalls.length; i++) {
    const sw = state.secretWalls[i];
    if (sw.destroyed) {
      unlocked.add(sw.secretZoneName);
    }
  }

  return Array.from(unlocked);
}

function getOverrideProgressText(
  state: Readonly<MapProgressionState>,
  escapeQuest?: Readonly<EscapeQuestState>
): string {
  if (escapeQuest?.hasMasterKey) return 'KEY CLAIMED';
  if (escapeQuest?.overrideConsole.activated) return 'HUNT KEYKEEPER';
  if (state.vaultDoor.opened) return 'READY';
  return 'LOCKED';
}

function getExtractionProgressText(escapeQuest?: Readonly<EscapeQuestState>): string {
  if (!escapeQuest) return 'LOCKED';
  switch (escapeQuest.stage) {
    case 'ESCAPED':
      return 'ESCAPED';
    case 'EXTRACT_READY':
      return 'BOARD NOW';
    case 'HOLDOUT':
      return `${Math.ceil(Math.max(0, escapeQuest.extractionBeacon.holdoutRemaining))}s`;
    case 'READY_FOR_EXTRACTION':
      return 'READY';
    default:
      return 'LOCKED';
  }
}

/**
 * Computes live Lockdown Objectives from the current progression and escape quest state.
 */
export function getLockdownObjectives(
  state: Readonly<MapProgressionState>,
  escapeQuest?: Readonly<EscapeQuestState>
): LockdownObjective[] {
  const totalFuses = state.fuses.length;
  const collectedFuses = state.fuses.filter((f) => f.collected).length;

  const totalSecrets = state.secretWalls.length;
  const claimedSecrets = state.secretWalls.filter((w) => w.destroyed).length;

  const totalRelays = escapeQuest ? escapeQuest.signalRelays.length : 3;
  const completedRelays = escapeQuest
    ? escapeQuest.signalRelays.filter((r) => r.state === 'COMPLETED').length
    : 0;

  return [
    {
      id: 'obj_power',
      label: 'Restore Facility Power',
      detail: 'Flip the main breaker in Generator Sublevel',
      done: state.powerSwitch.activated,
      progressText: state.powerSwitch.activated ? 'ON' : 'OFF',
    },
    {
      id: 'obj_fuses',
      label: 'Collect 3 Power Coil Fuses',
      detail: 'Energized by main power across Warden, Infirmary & Yard',
      done: collectedFuses >= totalFuses,
      progressText: `${collectedFuses}/${totalFuses}`,
    },
    {
      id: 'obj_vault',
      label: 'Unlock Containment PaP Vault',
      detail: 'Open the armored blast door in Containment Vault',
      done: state.vaultDoor.opened,
      progressText: state.vaultDoor.opened ? 'OPEN' : 'LOCKED',
    },
    {
      id: 'obj_override_key',
      label: 'Security Override & Master Key',
      detail: "Trigger Warden's Override Console & claim Keykeeper's Key",
      done: Boolean(escapeQuest?.overrideConsole.activated && escapeQuest.hasMasterKey),
      progressText: getOverrideProgressText(state, escapeQuest),
    },
    {
      id: 'obj_relays',
      label: 'Charge 3 Signal Relays',
      detail: 'Feed 12 zombie souls into Infirmary, Mess & Generator relays',
      done: totalRelays > 0 && completedRelays >= totalRelays,
      progressText: `${completedRelays}/${totalRelays}`,
    },
    {
      id: 'obj_extraction',
      label: 'Courtyard Helipad Extraction',
      detail: 'Call chopper, survive 75s holdout & board extraction pad',
      done: escapeQuest?.stage === 'ESCAPED',
      progressText: getExtractionProgressText(escapeQuest),
    },
    {
      id: 'obj_secrets',
      label: 'Discover Hidden Prison Rooms',
      detail: 'Blast cracked walls with grenades or explosives',
      done: claimedSecrets >= totalSecrets,
      progressText: `${claimedSecrets}/${totalSecrets}`,
    },
  ];
}
