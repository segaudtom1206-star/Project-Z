import { TILE_SIZE, TileType, hasWallBetween, isSolidForBullets } from '../prisonMap';
import { GrenadeEntity, KnifeSlashFx, Zombie } from '../types';

export interface StaminaState {
  stamina: number;
  exhausted: boolean;
}

export const KNIFE_DAMAGE = 150;
export const KNIFE_KILL_POINTS = 130;
export const KNIFE_COOLDOWN = 0.48;

export const MAX_GRENADES = 4;
export const GRENADE_FUSE_SEC = 3.8;
export const GRENADE_BLAST_RADIUS = 155;
export const GRENADE_MAX_DAMAGE = 340;

const STAMINA_DRAIN_SECONDS = 4.5;
const STAMINA_RECHARGE_SECONDS = 2.8;
const STAMINA_RECOVERY_THRESHOLD = 0.25;

const KNIFE_RANGE_PX = 68;
const KNIFE_HALF_CONE_RAD = 0.6;
const KNIFE_FX_DURATION = 0.18;

const GRENADE_THROW_SPEED = 460;
const GRENADE_INITIAL_Z = 18;
const GRENADE_INITIAL_VZ = 140;
const GRENADE_GRAVITY_Z = 560;
const GRENADE_BOUNCE_RESTITUTION_Z = 0.45;
const GRENADE_WALL_RESTITUTION = 0.55;
const GRENADE_COLLISION_RADIUS = 5;

export interface KnifeHit {
  zombieId: number;
  angle: number;
  x: number;
  y: number;
}

export interface KnifeSlashResult {
  hits: KnifeHit[];
  fx: KnifeSlashFx;
}

export interface GrenadesState {
  count: number;
  cooking: boolean;
  cookTimer: number;
  grenades: GrenadeEntity[];
  nextId: number;
}

export interface GrenadeExplosionEvent {
  x: number;
  y: number;
  radius: number;
  maxDamage: number;
  cookedInHand: boolean;
}

export interface GrenadesUpdateResult {
  explosions: GrenadeExplosionEvent[];
  bounces: Array<{ x: number; y: number }>;
}

/** Creates a full sprint stamina state. */
export function createStaminaState(): StaminaState {
  return {
    stamina: 1,
    exhausted: false,
  };
}

/**
 * Updates sprint stamina: drains in ~4.5s * mult when actively sprinting while moving,
 * recharges in ~2.8s otherwise, and requires 0.25 recovery after exhaustion.
 */
export function updateStamina(
  state: StaminaState,
  wantsSprint: boolean,
  isMoving: boolean,
  dt: number,
  staminaDurationMult = 1
): boolean {
  const safeDt = Math.max(0, dt);
  const mult = Math.max(0.1, staminaDurationMult);
  const canSprint = !state.exhausted && state.stamina > 0;
  const sprinting = wantsSprint && isMoving && canSprint;

  if (sprinting) {
    state.stamina = Math.max(0, state.stamina - safeDt / (STAMINA_DRAIN_SECONDS * mult));
    if (state.stamina <= 0) {
      state.stamina = 0;
      state.exhausted = true;
    }
    return true;
  }

  state.stamina = Math.min(1, state.stamina + safeDt / STAMINA_RECHARGE_SECONDS);
  if (state.exhausted && state.stamina >= STAMINA_RECOVERY_THRESHOLD) {
    state.exhausted = false;
  }
  return false;
}

function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Performs a BO2 melee knife slash within 68 px and +/-0.6 rad cone, blocked by bullet-solid walls.
 * Does not mutate zombie HP directly; returns sorted hits and comic slash FX.
 */
export function performKnifeSlash(
  playerX: number,
  playerY: number,
  playerAngle: number,
  zombies: readonly Zombie[],
  grid: TileType[][]
): KnifeSlashResult {
  const candidates: Array<KnifeHit & { dist: number }> = [];

  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    if (z.hp <= 0) continue;

    const dx = z.x - playerX;
    const dy = z.y - playerY;
    const dist = Math.hypot(dx, dy);
    if (dist > KNIFE_RANGE_PX) continue;

    const hitAngle = dist > 1e-4 ? Math.atan2(dy, dx) : playerAngle;
    const angleDiff = Math.abs(normalizeAngle(hitAngle - playerAngle));
    if (angleDiff > KNIFE_HALF_CONE_RAD) continue;

    if (hasWallBetween(grid, playerX, playerY, z.x, z.y)) continue;

    candidates.push({
      zombieId: z.id,
      angle: hitAngle,
      x: z.x,
      y: z.y,
      dist,
    });
  }

  candidates.sort((a, b) => a.dist - b.dist);
  const hits: KnifeHit[] = candidates.map(({ zombieId, angle, x, y }) => ({
    zombieId,
    angle,
    x,
    y,
  }));

  const fx: KnifeSlashFx = {
    x: playerX + Math.cos(playerAngle) * 26,
    y: playerY + Math.sin(playerAngle) * 26,
    angle: playerAngle,
    life: KNIFE_FX_DURATION,
    maxLife: KNIFE_FX_DURATION,
    hit: hits.length > 0,
  };

  return { hits, fx };
}

/** Creates initial frag grenades inventory state (4/4 grenades). */
export function createGrenadesState(): GrenadesState {
  return {
    count: MAX_GRENADES,
    cooking: false,
    cookTimer: 0,
    grenades: [],
    nextId: 1,
  };
}

/** Restocks +2 frag grenades at the start of a new wave, capped at MAX_GRENADES (4). */
export function restockGrenadesForNewWave(state: GrenadesState): void {
  state.count = Math.min(MAX_GRENADES, state.count + 2);
}

/** Begins cooking a frag grenade in hand if one is available. */
export function startCookingGrenade(state: GrenadesState): boolean {
  if (state.cooking || state.count <= 0) {
    return false;
  }
  state.cooking = true;
  state.cookTimer = GRENADE_FUSE_SEC;
  return true;
}

/** Ticks a held cooking grenade; triggers an in-hand explosion if the fuse expires. */
export function updateGrenadeCooking(
  state: GrenadesState,
  dt: number,
  playerX: number,
  playerY: number
): GrenadeExplosionEvent | null {
  if (!state.cooking) {
    return null;
  }

  state.cookTimer -= Math.max(0, dt);
  if (state.cookTimer <= 0) {
    state.cooking = false;
    state.cookTimer = 0;
    state.count = Math.max(0, state.count - 1);
    return {
      x: playerX,
      y: playerY,
      radius: GRENADE_BLAST_RADIUS,
      maxDamage: GRENADE_MAX_DAMAGE,
      cookedInHand: true,
    };
  }

  return null;
}

/** Throws the cooked (or fresh) grenade along `angle`, spawning a bouncing GrenadeEntity. */
export function throwCookedGrenade(
  state: GrenadesState,
  playerX: number,
  playerY: number,
  angle: number
): boolean {
  if (state.count <= 0) {
    state.cooking = false;
    state.cookTimer = 0;
    return false;
  }

  const fuse = state.cooking ? Math.max(0.05, state.cookTimer) : GRENADE_FUSE_SEC;
  state.cooking = false;
  state.cookTimer = 0;
  state.count = Math.max(0, state.count - 1);

  state.grenades.push({
    id: state.nextId++,
    x: playerX,
    y: playerY,
    vx: Math.cos(angle) * GRENADE_THROW_SPEED,
    vy: Math.sin(angle) * GRENADE_THROW_SPEED,
    z: GRENADE_INITIAL_Z,
    vz: GRENADE_INITIAL_VZ,
    fuse,
    maxFuse: GRENADE_FUSE_SEC,
    rotation: angle,
  });

  return true;
}

function isTileBlockedForGrenade(
  grid: readonly (readonly TileType[])[],
  rows: number,
  cols: number,
  x: number,
  y: number
): boolean {
  const minC = Math.floor((x - GRENADE_COLLISION_RADIUS) / TILE_SIZE);
  const maxC = Math.floor((x + GRENADE_COLLISION_RADIUS) / TILE_SIZE);
  const minR = Math.floor((y - GRENADE_COLLISION_RADIUS) / TILE_SIZE);
  const maxR = Math.floor((y + GRENADE_COLLISION_RADIUS) / TILE_SIZE);

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) {
        return true;
      }
      if (isSolidForBullets(grid[r][c])) {
        return true;
      }
    }
  }
  return false;
}

/** Updates active thrown grenades: wall bounce physics, Z gravity/floor bounces, and fuse detonations. */
export function updateGrenades(
  state: GrenadesState,
  dt: number,
  grid: readonly (readonly TileType[])[]
): GrenadesUpdateResult {
  const explosions: GrenadeExplosionEvent[] = [];
  const bounces: Array<{ x: number; y: number }> = [];
  const safeDt = Math.max(0, dt);

  if (safeDt <= 0 && state.grenades.length === 0) {
    return { explosions, bounces };
  }

  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  for (let i = state.grenades.length - 1; i >= 0; i--) {
    const g = state.grenades[i];
    let bouncedThisStep = false;

    const nextX = g.x + g.vx * safeDt;
    if (isTileBlockedForGrenade(grid, rows, cols, nextX, g.y)) {
      g.vx = -g.vx * GRENADE_WALL_RESTITUTION;
      bouncedThisStep = true;
    } else {
      g.x = nextX;
    }

    const nextY = g.y + g.vy * safeDt;
    if (isTileBlockedForGrenade(grid, rows, cols, g.x, nextY)) {
      g.vy = -g.vy * GRENADE_WALL_RESTITUTION;
      bouncedThisStep = true;
    } else {
      g.y = nextY;
    }

    g.vz -= GRENADE_GRAVITY_Z * safeDt;
    g.z += g.vz * safeDt;

    if (g.z <= 0) {
      g.z = 0;
      if (Math.abs(g.vz) > 45) {
        g.vz = -g.vz * GRENADE_BOUNCE_RESTITUTION_Z;
        g.vx *= 0.68;
        g.vy *= 0.68;
        bouncedThisStep = true;
      } else {
        g.vz = 0;
        const groundFriction = Math.exp(-4.5 * safeDt);
        g.vx *= groundFriction;
        g.vy *= groundFriction;
      }
    } else {
      const airDrag = Math.exp(-0.55 * safeDt);
      g.vx *= airDrag;
      g.vy *= airDrag;
    }

    const speed = Math.hypot(g.vx, g.vy);
    g.rotation += speed * 0.015 * safeDt;

    if (bouncedThisStep && (speed > 30 || Math.abs(g.vz) > 30)) {
      bounces.push({ x: g.x, y: g.y });
    }

    g.fuse -= safeDt;
    if (g.fuse <= 0) {
      state.grenades.splice(i, 1);
      explosions.push({
        x: g.x,
        y: g.y,
        radius: GRENADE_BLAST_RADIUS,
        maxDamage: GRENADE_MAX_DAMAGE,
        cookedInHand: false,
      });
    }
  }

  return { explosions, bounces };
}

/**
 * Determines whether a surviving non-Brute/non-Hellhound zombie should become a crawler
 * after taking explosive splash damage.
 */
export function shouldBecomeCrawler(
  z: Zombie,
  damage: number,
  wave: number,
  rng: () => number = Math.random
): boolean {
  if (z.isCrawler || z.archetype === 'HELLHOUND' || z.archetype === 'BRUTE' || z.hp <= 0) {
    return false;
  }

  const dmgRatio = damage / Math.max(1, z.maxHp);
  if (damage < 45 || dmgRatio < 0.2) {
    return false;
  }

  const chance = Math.min(0.65, 0.22 + dmgRatio * 0.45 + Math.min(0.15, wave * 0.015));
  return rng() < chance;
}
