import { ActivePowerUp, PowerUpEntity, PowerUpEvent, PowerUpKind } from '../types';

export interface PowerUpsState {
  drops: PowerUpEntity[];
  active: ActivePowerUp[];
  dropsThisWave: number;
  maxDropsPerWave: number;
  lastDroppedKind: PowerUpKind | null;
  nextDropId: number;
}

const POWERUP_KINDS: readonly PowerUpKind[] = [
  'MAX_AMMO',
  'INSTA_KILL',
  'DOUBLE_POINTS',
  'NUKE',
  'CARPENTER',
  'FIRE_SALE',
];

const DROP_CHANCE_ON_KILL = 0.07;
const MAX_DROPS_PER_WAVE = 4;
const DROP_MAX_LIFE = 24;
const PICKUP_RADIUS = 34;
const TIMED_POWERUP_DURATION = 30;

const BANNER_TEXT_BY_KIND: Record<PowerUpKind, string> = {
  MAX_AMMO: 'MAX AMMO!',
  INSTA_KILL: 'INSTA-KILL! (30s)',
  DOUBLE_POINTS: 'DOUBLE POINTS! (30s)',
  NUKE: 'KABOOM! (+400 PTS)',
  CARPENTER: 'CARPENTER! (+200 PTS)',
  FIRE_SALE: 'FIRE SALE! (30s)',
  EMPTY_PERK_BOTTLE: 'EXTRA PERK SLOT! (+1 CAP)',
};

/** Creates an empty BO2 Power-Ups state container. */
export function createPowerUpsState(): PowerUpsState {
  return {
    drops: [],
    active: [],
    dropsThisWave: 0,
    maxDropsPerWave: MAX_DROPS_PER_WAVE,
    lastDroppedKind: null,
    nextDropId: 1,
  };
}

/** Resets the per-wave Power-Up drop counter at the start of a new round. */
export function resetPowerUpsForNewWave(state: PowerUpsState): void {
  state.dropsThisWave = 0;
  state.maxDropsPerWave = MAX_DROPS_PER_WAVE;
}

/**
 * Attempts to spawn a BO2 Power-Up drop at `(x, y)` on a zombie kill (~7% chance, max 4/wave).
 * Never spawns the exact same `PowerUpKind` twice in a row.
 */
export function trySpawnPowerUpOnKill(
  state: PowerUpsState,
  x: number,
  y: number,
  wave: number,
  rng: () => number = Math.random
): PowerUpEvent | null {
  void wave;
  if (state.dropsThisWave >= state.maxDropsPerWave) {
    return null;
  }

  if (rng() >= DROP_CHANCE_ON_KILL) {
    return null;
  }

  const candidates =
    state.lastDroppedKind === null
      ? POWERUP_KINDS
      : POWERUP_KINDS.filter((kind) => kind !== state.lastDroppedKind);

  const rawIdx = Math.floor(rng() * candidates.length);
  const idx = Math.max(0, Math.min(candidates.length - 1, rawIdx));
  const kind = candidates[idx];

  const powerUp: PowerUpEntity = {
    id: state.nextDropId++,
    kind,
    x,
    y,
    life: DROP_MAX_LIFE,
    maxLife: DROP_MAX_LIFE,
    bobPhase: rng() * Math.PI * 2,
  };

  state.drops.push(powerUp);
  state.dropsThisWave += 1;
  state.lastDroppedKind = kind;

  return {
    type: 'SPAWNED',
    powerUp,
  };
}

function activateTimedPowerUp(state: PowerUpsState, kind: PowerUpKind): void {
  if (kind !== 'INSTA_KILL' && kind !== 'DOUBLE_POINTS' && kind !== 'FIRE_SALE') {
    return;
  }

  for (let i = 0; i < state.active.length; i++) {
    if (state.active[i].kind === kind) {
      state.active[i].remaining = TIMED_POWERUP_DURATION;
      state.active[i].duration = TIMED_POWERUP_DURATION;
      return;
    }
  }

  state.active.push({
    kind,
    remaining: TIMED_POWERUP_DURATION,
    duration: TIMED_POWERUP_DURATION,
  });
}

/**
 * Updates active Power-Up durations and ground drop lifetimes, and detects player pickups (`34 px`).
 */
export function updatePowerUps(
  state: PowerUpsState,
  playerX: number,
  playerY: number,
  dt: number
): PowerUpEvent[] {
  const events: PowerUpEvent[] = [];
  const safeDt = Math.max(0, dt);

  // 1. Tick active timed power-ups
  for (let i = state.active.length - 1; i >= 0; i--) {
    const active = state.active[i];
    active.remaining -= safeDt;
    if (active.remaining <= 0) {
      state.active.splice(i, 1);
      events.push({
        type: 'EXPIRED',
        kind: active.kind,
      });
    }
  }

  // 2. Tick ground drops and check pickup radius
  const pickupRadiusSq = PICKUP_RADIUS * PICKUP_RADIUS;
  for (let i = state.drops.length - 1; i >= 0; i--) {
    const drop = state.drops[i];
    drop.bobPhase += safeDt * 3.2;
    drop.life -= safeDt;

    const dx = playerX - drop.x;
    const dy = playerY - drop.y;
    if (dx * dx + dy * dy <= pickupRadiusSq) {
      state.drops.splice(i, 1);
      activateTimedPowerUp(state, drop.kind);
      events.push({
        type: 'PICKED_UP',
        kind: drop.kind,
        x: drop.x,
        y: drop.y,
        bannerText: BANNER_TEXT_BY_KIND[drop.kind],
      });
      continue;
    }

    if (drop.life <= 0) {
      state.drops.splice(i, 1);
    }
  }

  return events;
}

/** Returns `2` when Double Points is active, otherwise `1`. */
export function getPointsMultiplier(state: Readonly<PowerUpsState>): 1 | 2 {
  for (let i = 0; i < state.active.length; i++) {
    if (state.active[i].kind === 'DOUBLE_POINTS' && state.active[i].remaining > 0) {
      return 2;
    }
  }
  return 1;
}

/** Returns `true` when Insta-Kill is currently active. */
export function isInstaKillActive(state: Readonly<PowerUpsState>): boolean {
  for (let i = 0; i < state.active.length; i++) {
    if (state.active[i].kind === 'INSTA_KILL' && state.active[i].remaining > 0) {
      return true;
    }
  }
  return false;
}

/** Returns `true` when Fire Sale is currently active. */
export function isFireSaleActive(state: Readonly<PowerUpsState>): boolean {
  for (let i = 0; i < state.active.length; i++) {
    if (state.active[i].kind === 'FIRE_SALE' && state.active[i].remaining > 0) {
      return true;
    }
  }
  return false;
}

/** Spawns a specific Power-Up drop at `(x, y)` bypassing wave caps/RNG (e.g. Dog Round Max Ammo). */
export function forceSpawnPowerUp(
  state: PowerUpsState,
  kind: PowerUpKind,
  x: number,
  y: number
): PowerUpEvent {
  const powerUp: PowerUpEntity = {
    id: state.nextDropId++,
    kind,
    x,
    y,
    life: DROP_MAX_LIFE,
    maxLife: DROP_MAX_LIFE,
    bobPhase: 0,
  };

  state.drops.push(powerUp);
  return {
    type: 'SPAWNED',
    powerUp,
  };
}

/** Returns cloned snapshots of currently active timed Power-Ups for HUD rendering. */
export function getActivePowerUpsSnapshot(state: Readonly<PowerUpsState>): ActivePowerUp[] {
  return state.active.map((p) => ({
    kind: p.kind,
    remaining: p.remaining,
    duration: p.duration,
  }));
}
