import { createIronwoodV2Layout } from '../mapLayout';
import { BarricadeEntity, BarricadeEvent, NearbyCratePrompt, Zombie } from '../types';

export interface BarricadesState {
  barricades: BarricadeEntity[];
  repairPointsThisWave: number;
  repairCapThisWave: number;
}

const MAX_PLANKS = 6;
const REPAIR_RANGE = 82;
const REPAIR_TIME_PER_PLANK = 0.72;
const REPAIR_POINTS_PER_PLANK = 10;
const ZOMBIE_TEAR_TIME_DEFAULT = 1.15;
const ZOMBIE_TEAR_TIME_BRUTE = 0.75;
const ZOMBIE_REACH_MARGIN = 10;

function computeRepairCapForWave(wave: number): number {
  const safeWave = Math.max(1, Math.floor(wave));
  return Math.min(150, 40 + safeWave * 10);
}

function distanceToBarricadeAABB(
  b: Readonly<BarricadeEntity>,
  px: number,
  py: number
): number {
  const hw = b.width * 0.5;
  const hh = b.height * 0.5;
  const cx = Math.max(b.x - hw, Math.min(px, b.x + hw));
  const cy = Math.max(b.y - hh, Math.min(py, b.y + hh));
  return Math.hypot(px - cx, py - cy);
}

/** Creates initial state for all 21 Ironwood v2 barricades (6/6 planks). */
export function createBarricadesState(wave = 1): BarricadesState {
  const layout = createIronwoodV2Layout();
  const barricades: BarricadeEntity[] = layout.barricades.map((bp) => ({
    ...bp,
    planks: MAX_PLANKS,
    maxPlanks: MAX_PLANKS,
    repairProgress: 0,
    attackProgress: 0,
  }));

  return {
    barricades,
    repairPointsThisWave: 0,
    repairCapThisWave: computeRepairCapForWave(wave),
  };
}

/** Resets the per-wave repair points cap at the start of a new round (existing plank state persists). */
export function resetBarricadesForNewWave(state: BarricadesState, wave: number): void {
  state.repairPointsThisWave = 0;
  state.repairCapThisWave = computeRepairCapForWave(wave);
}

/** Finds the nearest barricade center within `maxDist` (defaults to 82 px). */
export function getNearestBarricade(
  state: Readonly<BarricadesState>,
  playerX: number,
  playerY: number,
  maxDist = REPAIR_RANGE
): BarricadeEntity | null {
  let best: BarricadeEntity | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.barricades.length; i++) {
    const b = state.barricades[i];
    const dx = b.x - playerX;
    const dy = b.y - playerY;
    const dSq = dx * dx + dy * dy;
    if (dSq <= bestDistSq) {
      bestDistSq = dSq;
      best = b;
    }
  }

  return best;
}

/** Builds the contextual `[F / E]` HUD prompt for a damaged barricade, or null if intact/absent. */
export function getBarricadePrompt(
  barricade: Readonly<BarricadeEntity> | null,
  repairPointsRemaining: number
): NearbyCratePrompt | null {
  if (!barricade || barricade.planks >= barricade.maxPlanks) {
    return null;
  }

  const ptsHint = repairPointsRemaining > 0 ? ` (+${Math.min(REPAIR_POINTS_PER_PLANK, repairPointsRemaining)} PTS)` : '';

  return {
    id: barricade.id,
    label: `${barricade.sector} · ${barricade.planks}/${barricade.maxPlanks} PLANKS`,
    actionText: `Hold to Rebuild Barrier${ptsHint}`,
    cost: 0,
    canAfford: true,
    accentColor: '#d9822b',
    keyHint: 'F / E',
    kind: 'BARRICADE',
    progress: Math.max(0, Math.min(1, barricade.repairProgress)),
  };
}

/** Updates player hold-to-repair progress and zombie plank destruction for all barricades. */
export function updateBarricades(
  state: BarricadesState,
  playerX: number,
  playerY: number,
  interactHeld: boolean,
  zombies: Zombie[],
  dt: number
): BarricadeEvent[] {
  const events: BarricadeEvent[] = [];
  if (dt <= 0) {
    return events;
  }

  // 1. Identify nearest repairable barricade in player range
  let repairTarget: BarricadeEntity | null = null;
  if (interactHeld) {
    let bestDistSq = REPAIR_RANGE * REPAIR_RANGE;
    for (let i = 0; i < state.barricades.length; i++) {
      const b = state.barricades[i];
      if (b.planks >= b.maxPlanks) continue;
      const dx = b.x - playerX;
      const dy = b.y - playerY;
      const dSq = dx * dx + dy * dy;
      if (dSq <= bestDistSq) {
        bestDistSq = dSq;
        repairTarget = b;
      }
    }
  }

  // 2. Advance repair on target barricade and zombie destruction on occupied barricades
  for (let i = 0; i < state.barricades.length; i++) {
    const b = state.barricades[i];

    // Player repair
    if (b === repairTarget && b.planks < b.maxPlanks) {
      b.repairProgress += dt / REPAIR_TIME_PER_PLANK;
      while (b.repairProgress >= 1 && b.planks < b.maxPlanks) {
        b.repairProgress -= 1;
        b.planks += 1;
        const full = b.planks >= b.maxPlanks;
        if (full) {
          b.repairProgress = 0;
        }
        const remainingCap = Math.max(0, state.repairCapThisWave - state.repairPointsThisWave);
        const pointsAwarded = Math.min(REPAIR_POINTS_PER_PLANK, remainingCap);
        state.repairPointsThisWave += pointsAwarded;
        events.push({
          type: 'PLANK_REPAIRED',
          barricadeId: b.id,
          x: b.x,
          y: b.y,
          pointsAwarded,
          full,
        });
      }
    } else {
      b.repairProgress = 0;
    }

    // Zombie tearing while planks remain
    if (b.planks > 0) {
      let fastestTearInterval = Infinity;
      for (let zi = 0; zi < zombies.length; zi++) {
        const z = zombies[zi];
        if (z.hp <= 0) continue;
        const dist = distanceToBarricadeAABB(b, z.x, z.y);
        if (dist <= z.radius + ZOMBIE_REACH_MARGIN) {
          const interval =
            z.archetype === 'BRUTE' ? ZOMBIE_TEAR_TIME_BRUTE : ZOMBIE_TEAR_TIME_DEFAULT;
          if (interval < fastestTearInterval) {
            fastestTearInterval = interval;
          }
        }
      }

      if (fastestTearInterval < Infinity) {
        b.attackProgress += dt / fastestTearInterval;
        while (b.attackProgress >= 1 && b.planks > 0) {
          b.attackProgress -= 1;
          b.planks -= 1;
          if (b.planks === 0) {
            b.attackProgress = 0;
          }
          events.push({
            type: 'PLANK_BROKEN',
            barricadeId: b.id,
            x: b.x,
            y: b.y,
            remainingPlanks: b.planks,
          });
        }
      } else {
        b.attackProgress = 0;
      }
    } else {
      b.attackProgress = 0;
    }
  }

  return events;
}

/** Fully rebuilds all damaged barricades (used by the Carpenter Power-Up). */
export function repairAllBarricades(state: BarricadesState): BarricadeEvent[] {
  const events: BarricadeEvent[] = [];

  for (let i = 0; i < state.barricades.length; i++) {
    const b = state.barricades[i];
    b.repairProgress = 0;
    b.attackProgress = 0;
    if (b.planks < b.maxPlanks) {
      b.planks = b.maxPlanks;
      events.push({
        type: 'PLANK_REPAIRED',
        barricadeId: b.id,
        x: b.x,
        y: b.y,
        pointsAwarded: 0,
        full: true,
      });
    }
  }

  return events;
}

/**
 * Resolves zombie circle-vs-AABB collision against intact barricades (`planks > 0`).
 * Returns `true` if the zombie was blocked against at least one intact barricade.
 */
export function resolveBarricadeCollisionForZombie(
  barricades: readonly BarricadeEntity[],
  z: Zombie
): boolean {
  let blocked = false;

  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    if (b.planks <= 0) continue;

    const hw = b.width * 0.5;
    const hh = b.height * 0.5;
    const left = b.x - hw;
    const right = b.x + hw;
    const top = b.y - hh;
    const bottom = b.y + hh;

    const closestX = Math.max(left, Math.min(z.x, right));
    const closestY = Math.max(top, Math.min(z.y, bottom));
    const dx = z.x - closestX;
    const dy = z.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < z.radius * z.radius) {
      blocked = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const nx = dx / dist;
        const ny = dy / dist;
        const push = z.radius - dist;
        z.x += nx * push;
        z.y += ny * push;
        const inwardVel = z.vx * nx + z.vy * ny;
        if (inwardVel < 0) {
          z.vx -= inwardVel * nx;
          z.vy -= inwardVel * ny;
        }
      } else {
        if (b.orientation === 'H') {
          z.y = z.y <= b.y ? top - z.radius : bottom + z.radius;
          z.vy = 0;
        } else {
          z.x = z.x <= b.x ? left - z.radius : right + z.radius;
          z.vx = 0;
        }
      }
    }
  }

  return blocked;
}

const PLAYER_BARRICADE_MARGIN = 2;

/**
 * Permanently blocks the player against every barricade AABB (even when `planks === 0`)
 * so the player cannot walk into zombie spawn corridors, while still allowing shots and repairs.
 */
export function resolveBarricadeCollisionForPlayer(
  barricades: readonly BarricadeEntity[],
  player: { x: number; y: number; radius: number }
): void {
  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    const hw = b.width * 0.5 + PLAYER_BARRICADE_MARGIN;
    const hh = b.height * 0.5 + PLAYER_BARRICADE_MARGIN;
    const left = b.x - hw;
    const right = b.x + hw;
    const top = b.y - hh;
    const bottom = b.y + hh;

    const closestX = Math.max(left, Math.min(player.x, right));
    const closestY = Math.max(top, Math.min(player.y, bottom));
    const dx = player.x - closestX;
    const dy = player.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= player.radius * player.radius) {
      continue;
    }

    const dist = Math.sqrt(distSq);
    if (dist > 0.0001) {
      const push = player.radius - dist;
      player.x += (dx / dist) * push;
      player.y += (dy / dist) * push;
    } else {
      const penLeft = player.x - left;
      const penRight = right - player.x;
      const penTop = player.y - top;
      const penBottom = bottom - player.y;
      const minPenX = Math.min(penLeft, penRight);
      const minPenY = Math.min(penTop, penBottom);

      if (minPenX < minPenY) {
        player.x = penLeft <= penRight ? left - player.radius : right + player.radius;
      } else {
        player.y = penTop <= penBottom ? top - player.radius : bottom + player.radius;
      }
    }
  }
}
