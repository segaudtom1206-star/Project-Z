import { TILE_SIZE, TileType, isSolidForBullets } from '../prisonMap';
import {
  ExplosiveBarrelEntity,
  FireSource,
  HitscanTracer,
  MuzzleFlashFx,
  RaycastImpact,
  RaycastShotResult,
  WeaponSpec,
  Zombie,
} from '../types';

export interface BallisticsWorld {
  grid: readonly (readonly TileType[])[];
  fires: readonly FireSource[];
  zombies: readonly Zombie[];
  explosiveBarrels?: readonly ExplosiveBarrelEntity[];
}

export interface HitscanShotParams {
  shotId: number;
  playerX: number;
  playerY: number;
  muzzleX: number;
  muzzleY: number;
  angle: number;
  spec: WeaponSpec;
  isPackAPunched: boolean;
  damageMultiplier?: number;
  maxRange?: number;
  maxPenetration?: number;
  seed?: number;
}

export type ResolveHitscanParams = HitscanShotParams;

export interface MultiPelletHitscanShotParams extends HitscanShotParams {
  pelletCount?: number;
  spreadRad?: number;
}

const DEFAULT_MAX_RANGE = 1400;
const CRITICAL_RADIUS_RATIO = 0.38;
const CRITICAL_DAMAGE_MULTIPLIER = 1.35;
const PENETRATION_FALLOFF = 0.7; // -30% damage per pierced zombie
const PAP_TRACER_COLOR = '#d946ef';
const PAP_TRACER_RGB: [number, number, number] = [217, 70, 239];
const PAP_FLASH_COLOR = '#e879f9';

function hashSeed(seed: number): number {
  let x = seed | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

function isGridPointBlocked(
  grid: readonly (readonly TileType[])[],
  rows: number,
  cols: number,
  x: number,
  y: number
): boolean {
  const c = Math.floor(x / TILE_SIZE);
  const r = Math.floor(y / TILE_SIZE);
  if (c < 0 || c >= cols || r < 0 || r >= rows) {
    return true;
  }
  return isSolidForBullets(grid[r][c]);
}

function isBarrelPointBlocked(fires: readonly FireSource[], x: number, y: number): boolean {
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    if (f.solidRadius <= 0) continue;
    const dx = x - f.x;
    const dy = y - f.y;
    if (dx * dx + dy * dy <= f.solidRadius * f.solidRadius) {
      return true;
    }
  }
  return false;
}

interface MuzzleObstruction {
  safeX: number;
  safeY: number;
  hitX: number;
  hitY: number;
  kind: 'WALL' | 'BARREL';
}

/**
 * Checks whether a wall or solid barrel sits between the player center and barrel tip
 * so hugging a wall never lets shots clip past the collider.
 */
function findMuzzleObstruction(
  world: BallisticsWorld,
  rows: number,
  cols: number,
  playerX: number,
  playerY: number,
  muzzleX: number,
  muzzleY: number
): MuzzleObstruction | null {
  const dx = muzzleX - playerX;
  const dy = muzzleY - playerY;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 2));

  let safeX = playerX;
  let safeY = playerY;

  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = playerX + dx * t;
    const py = playerY + dy * t;
    if (isGridPointBlocked(world.grid, rows, cols, px, py)) {
      return { safeX, safeY, hitX: px, hitY: py, kind: 'WALL' };
    }
    if (isBarrelPointBlocked(world.fires, px, py)) {
      return { safeX, safeY, hitX: px, hitY: py, kind: 'BARREL' };
    }
    safeX = px;
    safeY = py;
  }

  return null;
}

/** 2D DDA grid raycast returning the exact distance to the first bullet-blocking tile. */
function raycastGridWalls(
  grid: readonly (readonly TileType[])[],
  rows: number,
  cols: number,
  originX: number,
  originY: number,
  dx: number,
  dy: number,
  maxRange: number
): number {
  let tileX = Math.floor(originX / TILE_SIZE);
  let tileY = Math.floor(originY / TILE_SIZE);

  if (tileX < 0 || tileX >= cols || tileY < 0 || tileY >= rows || isSolidForBullets(grid[tileY][tileX])) {
    return 0;
  }

  const EPS = 1e-9;
  const hasX = Math.abs(dx) > EPS;
  const hasY = Math.abs(dy) > EPS;
  const stepX = hasX ? (dx > 0 ? 1 : -1) : 0;
  const stepY = hasY ? (dy > 0 ? 1 : -1) : 0;

  const tDeltaX = hasX ? Math.abs(TILE_SIZE / dx) : Infinity;
  const tDeltaY = hasY ? Math.abs(TILE_SIZE / dy) : Infinity;

  let tMaxX = hasX
    ? dx > 0
      ? ((tileX + 1) * TILE_SIZE - originX) / dx
      : (originX - tileX * TILE_SIZE) / -dx
    : Infinity;
  let tMaxY = hasY
    ? dy > 0
      ? ((tileY + 1) * TILE_SIZE - originY) / dy
      : (originY - tileY * TILE_SIZE) / -dy
    : Infinity;

  const clampedRange = Math.max(0, maxRange);
  let dist = 0;
  while (dist < clampedRange) {
    if (tMaxX < tMaxY) {
      dist = tMaxX;
      tMaxX += tDeltaX;
      tileX += stepX;
    } else {
      dist = tMaxY;
      tMaxY += tDeltaY;
      tileY += stepY;
    }

    if (dist >= clampedRange) {
      return clampedRange;
    }
    if (tileX < 0 || tileX >= cols || tileY < 0 || tileY >= rows || isSolidForBullets(grid[tileY][tileX])) {
      return Math.max(0, dist);
    }
  }

  return clampedRange;
}

/** Analytical ray-circle intersection distance for solid barrels along a unit ray. */
function raycastBarrels(
  fires: readonly FireSource[],
  originX: number,
  originY: number,
  dx: number,
  dy: number,
  maxDist: number
): number | null {
  let bestDist: number | null = null;

  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    if (f.solidRadius <= 0) continue;

    const fx = originX - f.x;
    const fy = originY - f.y;
    const b = fx * dx + fy * dy;
    const c = fx * fx + fy * fy - f.solidRadius * f.solidRadius;
    const disc = b * b - c;
    if (disc < 0) continue;

    const sqrtDisc = Math.sqrt(disc);
    const tExit = -b + sqrtDisc;
    if (tExit < 0) continue;

    const tEnter = Math.max(0, -b - sqrtDisc);
    if (tEnter <= maxDist && (bestDist === null || tEnter < bestDist)) {
      bestDist = tEnter;
    }
  }

  return bestDist;
}

function raycastExplosiveBarrels(
  barrels: readonly ExplosiveBarrelEntity[] | undefined,
  originX: number,
  originY: number,
  dx: number,
  dy: number,
  maxDist: number
): { dist: number; id: string } | null {
  if (!barrels || barrels.length === 0) return null;
  let best: { dist: number; id: string } | null = null;

  for (let i = 0; i < barrels.length; i++) {
    const b = barrels[i];
    if (b.state === 'EXPLODED') continue;

    const fx = originX - b.x;
    const fy = originY - b.y;
    const bDot = fx * dx + fy * dy;
    const c = fx * fx + fy * fy - b.radius * b.radius;
    const disc = bDot * bDot - c;
    if (disc < 0) continue;

    const sqrtDisc = Math.sqrt(disc);
    const tExit = -bDot + sqrtDisc;
    if (tExit < 0) continue;

    const tEnter = Math.max(0, -bDot - sqrtDisc);
    if (tEnter <= maxDist && (best === null || tEnter < best.dist)) {
      best = { dist: tEnter, id: b.id };
    }
  }

  return best;
}

interface ZombieRayHit {
  zombieId: number;
  distance: number;
  x: number;
  y: number;
  isCritical: boolean;
}

/**
 * Resolves an instant hitscan shot against walls, solid barrels, and living zombies.
 * Pure function: does not mutate `world.zombies`; returns sorted `impacts` and visual FX.
 */
export function resolveHitscanShot(
  world: BallisticsWorld,
  params: HitscanShotParams
): RaycastShotResult {
  const {
    shotId,
    playerX,
    playerY,
    muzzleX,
    muzzleY,
    angle,
    spec,
    isPackAPunched,
    damageMultiplier = 1,
    maxRange = DEFAULT_MAX_RANGE,
    maxPenetration = spec.id === 'HAMR' || isPackAPunched ? 2 : 1,
    seed = shotId,
  } = params;

  const rows = world.grid.length;
  const cols = rows > 0 ? world.grid[0].length : 0;

  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  const tracerColor = isPackAPunched ? PAP_TRACER_COLOR : spec.pelletColor;
  const tracerRgb = isPackAPunched ? PAP_TRACER_RGB : spec.bulletLightRgb;
  const flashColor = isPackAPunched ? PAP_FLASH_COLOR : spec.muzzleFlashColor;

  const randA = hashSeed(seed * 73856093 + shotId);
  const randB = hashSeed(seed * 19349663 + shotId * 31);
  const tracerLife = 0.065 + randA * 0.03; // [0.065, 0.095] s
  const flashLife = 0.045 + randB * 0.03; // [0.045, 0.075] s

  const obstruction = findMuzzleObstruction(
    world,
    rows,
    cols,
    playerX,
    playerY,
    muzzleX,
    muzzleY
  );

  if (obstruction) {
    const impactDist = Math.hypot(
      obstruction.hitX - obstruction.safeX,
      obstruction.hitY - obstruction.safeY
    );
    const tracer: HitscanTracer = {
      id: shotId,
      weaponId: spec.id,
      x0: obstruction.safeX,
      y0: obstruction.safeY,
      x1: obstruction.hitX,
      y1: obstruction.hitY,
      angle,
      color: tracerColor,
      lightRgb: tracerRgb,
      width: spec.tracerWidth,
      life: tracerLife,
      maxLife: tracerLife,
      isPackAPunched,
    };
    const muzzleFlash: MuzzleFlashFx = {
      x: obstruction.safeX,
      y: obstruction.safeY,
      angle,
      weaponId: spec.id,
      radius: spec.muzzleFlashRadius,
      color: flashColor,
      lightRgb: tracerRgb,
      isPlasma: spec.isPlasma,
      isPackAPunched,
      life: flashLife,
      maxLife: flashLife,
      seed,
    };
    return {
      originX: obstruction.safeX,
      originY: obstruction.safeY,
      endX: obstruction.hitX,
      endY: obstruction.hitY,
      angle,
      impacts: [
        {
          kind: obstruction.kind,
          x: obstruction.hitX,
          y: obstruction.hitY,
          distance: impactDist,
        },
      ],
      tracer,
      muzzleFlash,
    };
  }

  const originX = muzzleX;
  const originY = muzzleY;

  const wallHitDist = raycastGridWalls(
    world.grid,
    rows,
    cols,
    originX,
    originY,
    dx,
    dy,
    maxRange
  );
  const barrelHitDist = raycastBarrels(
    world.fires,
    originX,
    originY,
    dx,
    dy,
    wallHitDist
  );

  let stopDist = wallHitDist;
  let stopKind: 'WALL' | 'BARREL' | 'EXPLOSIVE_BARREL' | 'MAX_RANGE' =
    wallHitDist < maxRange ? 'WALL' : 'MAX_RANGE';
  let stopExplosiveBarrelId: string | undefined;

  if (barrelHitDist !== null && barrelHitDist <= stopDist) {
    stopDist = barrelHitDist;
    stopKind = 'BARREL';
  }

  const expBarrelHit = raycastExplosiveBarrels(
    world.explosiveBarrels,
    originX,
    originY,
    dx,
    dy,
    stopDist
  );
  if (expBarrelHit !== null && expBarrelHit.dist <= stopDist) {
    stopDist = expBarrelHit.dist;
    stopKind = 'EXPLOSIVE_BARREL';
    stopExplosiveBarrelId = expBarrelHit.id;
  }

  // Exact ray-circle intersections against all living zombies up to stopDist
  const zombieHits: ZombieRayHit[] = [];
  for (let i = 0; i < world.zombies.length; i++) {
    const z = world.zombies[i];
    if (z.hp <= 0) continue;

    const ox = originX - z.x;
    const oy = originY - z.y;
    const proj = -(ox * dx + oy * dy);
    const c = ox * ox + oy * oy - z.radius * z.radius;
    const disc = proj * proj - c;
    if (disc < 0) continue;

    const sqrtDisc = Math.sqrt(disc);
    const tExit = proj + sqrtDisc;
    if (tExit < 0) continue;

    const hitDist = Math.max(0, proj - sqrtDisc);
    if (hitDist > stopDist) continue;

    const perpDist =
      proj >= 0 ? Math.abs(ox * dy - oy * dx) : Math.hypot(ox, oy);
    const isCritical = perpDist < z.radius * CRITICAL_RADIUS_RATIO;

    zombieHits.push({
      zombieId: z.id,
      distance: hitDist,
      x: originX + dx * hitDist,
      y: originY + dy * hitDist,
      isCritical,
    });
  }

  zombieHits.sort((a, b) => a.distance - b.distance);

  const penLimit = Math.max(1, Math.floor(maxPenetration));
  const hitCount = Math.min(zombieHits.length, penLimit);
  const impacts: RaycastImpact[] = [];

  for (let i = 0; i < hitCount; i++) {
    const hit = zombieHits[i];
    const penFactor = Math.pow(PENETRATION_FALLOFF, i);
    const critFactor = hit.isCritical ? CRITICAL_DAMAGE_MULTIPLIER : 1;
    const damageApplied = spec.damage * damageMultiplier * penFactor * critFactor;

    impacts.push({
      kind: 'ZOMBIE',
      x: hit.x,
      y: hit.y,
      distance: hit.distance,
      zombieId: hit.zombieId,
      isCritical: hit.isCritical,
      damageApplied,
    });
  }

  const stoppedInFlesh = zombieHits.length >= penLimit;
  const endX = stoppedInFlesh ? impacts[impacts.length - 1].x : originX + dx * stopDist;
  const endY = stoppedInFlesh ? impacts[impacts.length - 1].y : originY + dy * stopDist;

  if (!stoppedInFlesh) {
    impacts.push({
      kind: stopKind,
      x: endX,
      y: endY,
      distance: stopDist,
      explosiveBarrelId: stopExplosiveBarrelId,
    });
  }

  const tracer: HitscanTracer = {
    id: shotId,
    weaponId: spec.id,
    x0: originX,
    y0: originY,
    x1: endX,
    y1: endY,
    angle,
    color: tracerColor,
    lightRgb: tracerRgb,
    width: spec.tracerWidth,
    life: tracerLife,
    maxLife: tracerLife,
    isPackAPunched,
  };

  const muzzleFlash: MuzzleFlashFx = {
    x: originX,
    y: originY,
    angle,
    weaponId: spec.id,
    radius: spec.muzzleFlashRadius,
    color: flashColor,
    lightRgb: tracerRgb,
    isPlasma: spec.isPlasma,
    isPackAPunched,
    life: flashLife,
    maxLife: flashLife,
    seed,
  };

  return {
    originX,
    originY,
    endX,
    endY,
    angle,
    impacts,
    tracer,
    muzzleFlash,
  };
}

/**
 * Resolves a multi-pellet hitscan blast (e.g. Remington 870, Blundergat) across an angular spread cone.
 * Keeps a single full muzzle flash on the first ray and suppresses duplicate flashes on subsequent pellets.
 */
export function resolveMultiPelletHitscanShot(
  world: BallisticsWorld,
  params: MultiPelletHitscanShotParams
): RaycastShotResult[] {
  const pelletCount = Math.max(1, Math.floor(params.pelletCount ?? params.spec.pelletCount ?? 1));
  if (pelletCount === 1) {
    return [resolveHitscanShot(world, params)];
  }

  const spread = Math.max(0.01, params.spreadRad ?? params.spec.spreadRad ?? 0.14);
  const baseSeed = params.seed ?? params.shotId;
  const results: RaycastShotResult[] = [];

  for (let i = 0; i < pelletCount; i++) {
    const t = (i / (pelletCount - 1)) * 2 - 1;
    const jitter = (hashSeed(baseSeed * 977 + i * 131) - 0.5) * (spread / pelletCount) * 1.4;
    const pelletAngle = params.angle + t * spread + jitter;

    const result = resolveHitscanShot(world, {
      ...params,
      shotId: i === 0 ? params.shotId : params.shotId * 100 + i,
      angle: pelletAngle,
      seed: baseSeed + i * 37,
    });

    if (i === 0) {
      result.muzzleFlash.angle = params.angle;
    } else {
      result.muzzleFlash = {
        ...result.muzzleFlash,
        radius: 0,
        life: 0,
        maxLife: 0,
      };
    }

    results.push(result);
  }

  return results;
}

/** Updates active hitscan tracer lifetimes in place, removing expired beams. */
export function updateHitscanTracers(tracers: HitscanTracer[], dt: number): void {
  if (dt <= 0) return;
  for (let i = tracers.length - 1; i >= 0; i--) {
    tracers[i].life -= dt;
    if (tracers[i].life <= 0) {
      tracers.splice(i, 1);
    }
  }
}

/** Updates active muzzle flash lifetimes in place, removing expired flashes. */
export function updateMuzzleFlashes(flashes: MuzzleFlashFx[], dt: number): void {
  if (dt <= 0) return;
  for (let i = flashes.length - 1; i >= 0; i--) {
    flashes[i].life -= dt;
    if (flashes[i].life <= 0) {
      flashes.splice(i, 1);
    }
  }
}
