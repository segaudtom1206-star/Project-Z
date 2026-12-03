import { createIronwoodV2Layout } from '../mapLayout';
import { MysteryBoxSpot, NearbyCratePrompt, WeaponId } from '../types';
import { WEAPON_ORDER, WEAPONS } from '../weapons';

export const MYSTERY_BOX_COST = 950;
export const FIRE_SALE_BOX_COST = 10;
export const WARDEN_LOCKDOWN_UNLOCK_COST = 1000;

const DEFAULT_MYSTERY_BOX_DIST = 92;
const BOX_ROLL_DURATION_SEC = 3.4;
const BOX_DISPLAY_STEP_SEC = 0.11;
const BOX_READY_TIMEOUT_SEC = 10.0;
const BOX_TEDDY_DURATION_SEC = 2.6;
const BOX_ACCENT_COLOR = '#e5a93c';
const LOCKDOWN_ACCENT_COLOR = '#dc2626';

interface SpotRollMeta {
  cycleTimer: number;
  pendingTeddy: boolean;
  cost: number;
}

export interface MysteryBoxState {
  spots: MysteryBoxSpot[];
  activeSpotId: string;
  rollsOnCurrentSpot: number;
  teddyAtRoll: number;
  rollMetaBySpot: Record<string, SpotRollMeta>;
}

export type MysteryBoxEvent =
  | { type: 'ROLLED'; spotId: string; cost: number }
  | { type: 'READY'; spotId: string; weaponId: WeaponId; isMonkeyBomb?: boolean }
  | { type: 'TAKEN'; spotId: string; weaponId: WeaponId }
  | { type: 'MONKEY_TAKEN'; spotId: string }
  | { type: 'TEDDY'; spotId: string; refund: number }
  | { type: 'EXPIRED'; spotId: string };

function rollTeddyThreshold(rng: () => number): number {
  const clamped = Math.max(0, Math.min(0.999999, rng()));
  return 4 + Math.floor(clamped * 5);
}

function getBoxEligibleWeapons(): WeaponId[] {
  return WEAPON_ORDER.filter((id) => WEAPONS[id].boxEligible === true);
}

function pickRandomWeapon(
  pool: readonly WeaponId[],
  rng: () => number,
  exclude?: WeaponId | null
): WeaponId {
  const filtered =
    exclude && pool.length > 1 ? pool.filter((id) => id !== exclude) : pool;
  const source = filtered.length > 0 ? filtered : pool;
  const idx = Math.max(0, Math.min(source.length - 1, Math.floor(rng() * source.length)));
  return source[idx];
}

export function createMysteryBoxState(customSpots?: MysteryBoxSpot[]): MysteryBoxState {
  const sourceSpots = customSpots ?? createIronwoodV2Layout().mysteryBoxSpots;
  const spots = sourceSpots.map((spot) => ({ ...spot }));

  const activeSpot = spots.find((spot) => spot.active) ?? spots[0];
  if (activeSpot && !activeSpot.active) {
    activeSpot.active = true;
  }

  return {
    spots,
    activeSpotId: activeSpot ? activeSpot.id : '',
    rollsOnCurrentSpot: 0,
    teddyAtRoll: rollTeddyThreshold(Math.random),
    rollMetaBySpot: {},
  };
}

export function getNearestMysteryBox(
  state: Readonly<MysteryBoxState>,
  x: number,
  y: number,
  fireSaleActive: boolean,
  maxDist = DEFAULT_MYSTERY_BOX_DIST
): MysteryBoxSpot | null {
  let nearest: MysteryBoxSpot | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.spots.length; i++) {
    const spot = state.spots[i];
    if (!fireSaleActive && !spot.active) {
      continue;
    }

    const dx = spot.x - x;
    const dy = spot.y - y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      nearest = spot;
    }
  }

  return nearest;
}

export function getMysteryBoxPrompt(
  spot: Readonly<MysteryBoxSpot> | null,
  points: number,
  fireSaleActive: boolean
): NearbyCratePrompt | null {
  if (!spot) return null;

  if (spot.lockedByBossId) {
    return {
      id: spot.id,
      label: 'MYSTERY BOX · LOCKDOWN',
      actionText: 'Break Warden Lockdown',
      cost: WARDEN_LOCKDOWN_UNLOCK_COST,
      canAfford: points >= WARDEN_LOCKDOWN_UNLOCK_COST,
      accentColor: LOCKDOWN_ACCENT_COLOR,
      keyHint: 'F / E',
      kind: 'MYSTERY_BOX',
    };
  }

  if (spot.state === 'ROLLING') {
    const displayName = spot.displayWeaponId
      ? WEAPONS[spot.displayWeaponId].name
      : '...';
    const progress = Math.max(
      0,
      Math.min(1, 1 - spot.timer / BOX_ROLL_DURATION_SEC)
    );
    return {
      id: spot.id,
      label: `MYSTERY BOX · ${displayName}`,
      actionText: 'Rolling Weapon...',
      cost: 0,
      canAfford: false,
      accentColor: BOX_ACCENT_COLOR,
      keyHint: 'WAIT',
      kind: 'MYSTERY_BOX',
      progress,
    };
  }

  if (spot.state === 'READY') {
    const weaponName = spot.offeredMonkeyBomb
      ? 'MONKEY BOMBS (x3)'
      : spot.offeredWeaponId
        ? WEAPONS[spot.offeredWeaponId].name
        : 'MYSTERY WEAPON';
    const remainingSec = Math.max(0, Math.ceil(spot.timer));
    const progress = Math.max(
      0,
      Math.min(1, spot.timer / BOX_READY_TIMEOUT_SEC)
    );
    return {
      id: spot.id,
      label: `${weaponName} · ${remainingSec}s`,
      actionText: spot.offeredMonkeyBomb ? 'Equip Monkey Bombs [Q]' : `Take ${weaponName}`,
      cost: 0,
      canAfford: true,
      accentColor: spot.offeredMonkeyBomb ? '#f59e0b' : BOX_ACCENT_COLOR,
      keyHint: 'F / E',
      kind: 'MYSTERY_BOX',
      progress,
    };
  }

  if (spot.state === 'TEDDY') {
    return {
      id: spot.id,
      label: 'TEDDY BEAR! · Box Relocating',
      actionText: 'Bye-Bye...',
      cost: 0,
      canAfford: false,
      accentColor: '#f59e0b',
      keyHint: 'TEDDY',
      kind: 'MYSTERY_BOX',
    };
  }

  if (!spot.active && !fireSaleActive) {
    return null;
  }

  const cost = fireSaleActive ? FIRE_SALE_BOX_COST : MYSTERY_BOX_COST;
  return {
    id: spot.id,
    label: fireSaleActive ? 'MYSTERY BOX · FIRE SALE' : `MYSTERY BOX · ${spot.sector}`,
    actionText: 'Roll Mystery Box',
    cost,
    canAfford: points >= cost,
    accentColor: BOX_ACCENT_COLOR,
    keyHint: 'F / E',
    kind: 'MYSTERY_BOX',
  };
}

export function tryUnlockMysteryBoxSpot(
  state: MysteryBoxState,
  spot: Readonly<MysteryBoxSpot>,
  points: number
): { ok: true; cost: number; spotId: string } | { ok: false; message: string } {
  const target = state.spots.find((s) => s.id === spot.id);
  if (!target || !target.lockedByBossId) {
    return {
      ok: false,
      message: 'MYSTERY BOX IS NOT LOCKED',
    };
  }

  if (points < WARDEN_LOCKDOWN_UNLOCK_COST) {
    return {
      ok: false,
      message: `NEED ${WARDEN_LOCKDOWN_UNLOCK_COST} PTS TO BREAK LOCKDOWN`,
    };
  }

  target.lockedByBossId = null;
  return {
    ok: true,
    cost: WARDEN_LOCKDOWN_UNLOCK_COST,
    spotId: target.id,
  };
}

export function interactMysteryBox(
  state: MysteryBoxState,
  spot: MysteryBoxSpot,
  points: number,
  loadout: readonly WeaponId[],
  fireSaleActive: boolean,
  rng: () => number = Math.random,
  canOfferMonkeyBomb = true
): { ok: true; event: MysteryBoxEvent } | { ok: false; message: string } {
  if (spot.lockedByBossId) {
    return {
      ok: false,
      message: 'MYSTERY BOX LOCKED BY WARDEN',
    };
  }

  if (spot.state === 'ROLLING') {
    return {
      ok: false,
      message: 'MYSTERY BOX ROLLING...',
    };
  }

  if (spot.state === 'TEDDY') {
    return {
      ok: false,
      message: 'TEDDY BEAR — BOX RELOCATING',
    };
  }

  if (spot.state === 'READY') {
    if (spot.offeredMonkeyBomb) {
      spot.state = 'IDLE';
      spot.timer = 0;
      spot.offeredWeaponId = null;
      spot.displayWeaponId = null;
      spot.offeredMonkeyBomb = false;
      delete state.rollMetaBySpot[spot.id];
      return {
        ok: true,
        event: {
          type: 'MONKEY_TAKEN',
          spotId: spot.id,
        },
      };
    }

    if (!spot.offeredWeaponId) {
      spot.state = 'IDLE';
      spot.timer = 0;
      spot.displayWeaponId = null;
      return {
        ok: false,
        message: 'MYSTERY BOX EMPTY',
      };
    }

    const weaponId = spot.offeredWeaponId;
    spot.state = 'IDLE';
    spot.timer = 0;
    spot.offeredWeaponId = null;
    spot.displayWeaponId = null;
    spot.offeredMonkeyBomb = false;
    delete state.rollMetaBySpot[spot.id];

    return {
      ok: true,
      event: {
        type: 'TAKEN',
        spotId: spot.id,
        weaponId,
      },
    };
  }

  if (!spot.active && !fireSaleActive) {
    return {
      ok: false,
      message: 'MYSTERY BOX NOT AT THIS LOCATION',
    };
  }

  const cost = fireSaleActive ? FIRE_SALE_BOX_COST : MYSTERY_BOX_COST;
  if (points < cost) {
    return {
      ok: false,
      message: `NEED ${cost} PTS FOR MYSTERY BOX`,
    };
  }

  const eligible = getBoxEligibleWeapons();
  const filteredPool = eligible.filter((id) => !loadout.includes(id));
  const pool = filteredPool.length > 0 ? filteredPool : eligible;

  const rollMonkeyBomb = canOfferMonkeyBomb && rng() < 0.16;
  const offeredWeaponId = pickRandomWeapon(pool, rng);
  const displayWeaponId = pickRandomWeapon(eligible, rng);

  let pendingTeddy = false;
  if (!fireSaleActive && spot.active) {
    state.rollsOnCurrentSpot += 1;
    pendingTeddy = state.rollsOnCurrentSpot >= state.teddyAtRoll;
  }

  spot.state = 'ROLLING';
  spot.timer = BOX_ROLL_DURATION_SEC;
  spot.offeredWeaponId = offeredWeaponId;
  spot.displayWeaponId = displayWeaponId;
  spot.offeredMonkeyBomb = rollMonkeyBomb;
  state.rollMetaBySpot[spot.id] = {
    cycleTimer: BOX_DISPLAY_STEP_SEC,
    pendingTeddy,
    cost,
  };

  return {
    ok: true,
    event: {
      type: 'ROLLED',
      spotId: spot.id,
      cost,
    },
  };
}

export function updateMysteryBox(
  state: MysteryBoxState,
  dt: number,
  fireSaleActive: boolean,
  rng: () => number = Math.random
): MysteryBoxEvent[] {
  if (dt <= 0) return [];

  const events: MysteryBoxEvent[] = [];
  const eligible = getBoxEligibleWeapons();

  for (let i = 0; i < state.spots.length; i++) {
    const spot = state.spots[i];
    if (spot.state === 'IDLE') continue;

    if (spot.state === 'ROLLING') {
      spot.timer -= dt;
      const meta = state.rollMetaBySpot[spot.id] ?? {
        cycleTimer: BOX_DISPLAY_STEP_SEC,
        pendingTeddy: false,
        cost: fireSaleActive ? FIRE_SALE_BOX_COST : MYSTERY_BOX_COST,
      };
      meta.cycleTimer -= dt;

      while (meta.cycleTimer <= 0 && spot.timer > 0) {
        meta.cycleTimer += BOX_DISPLAY_STEP_SEC;
        spot.displayWeaponId = pickRandomWeapon(eligible, rng, spot.displayWeaponId);
      }

      if (spot.timer <= 0) {
        if (meta.pendingTeddy && !fireSaleActive) {
          spot.state = 'TEDDY';
          spot.timer = BOX_TEDDY_DURATION_SEC;
          spot.offeredWeaponId = null;
          spot.displayWeaponId = null;
          spot.offeredMonkeyBomb = false;
          events.push({
            type: 'TEDDY',
            spotId: spot.id,
            refund: meta.cost,
          });
        } else {
          const weaponId = spot.offeredWeaponId ?? eligible[0];
          spot.state = 'READY';
          spot.timer = BOX_READY_TIMEOUT_SEC;
          spot.offeredWeaponId = weaponId;
          spot.displayWeaponId = weaponId;
          events.push({
            type: 'READY',
            spotId: spot.id,
            weaponId,
            isMonkeyBomb: Boolean(spot.offeredMonkeyBomb),
          });
        }
        delete state.rollMetaBySpot[spot.id];
      } else {
        state.rollMetaBySpot[spot.id] = meta;
      }
      continue;
    }

    if (spot.state === 'READY') {
      spot.timer -= dt;
      if (spot.timer <= 0) {
        spot.state = 'IDLE';
        spot.timer = 0;
        spot.offeredWeaponId = null;
        spot.displayWeaponId = null;
        spot.offeredMonkeyBomb = false;
        events.push({
          type: 'EXPIRED',
          spotId: spot.id,
        });
      }
      continue;
    }

    // spot.state === 'TEDDY'
    spot.timer -= dt;
    if (spot.timer <= 0) {
      spot.state = 'IDLE';
      spot.timer = 0;
      spot.offeredWeaponId = null;
      spot.displayWeaponId = null;
      spot.offeredMonkeyBomb = false;

      const others = state.spots.filter((candidate) => candidate.id !== spot.id);
      if (others.length > 0) {
        spot.active = false;
        const nextIdx = Math.max(
          0,
          Math.min(others.length - 1, Math.floor(rng() * others.length))
        );
        const nextSpot = others[nextIdx];
        nextSpot.active = true;
        state.activeSpotId = nextSpot.id;
      }

      state.rollsOnCurrentSpot = 0;
      state.teddyAtRoll = rollTeddyThreshold(rng);
    }
  }

  return events;
}
