import { createIronwoodV2Layout } from '../mapLayout';
import { NearbyCratePrompt, PerkId, PerkMachineEntity, PerkModifiers } from '../types';

export const DEFAULT_MAX_PERK_SLOTS = 4;
export const ABSOLUTE_MAX_PERK_SLOTS = 7;

export interface PerksState {
  machines: PerkMachineEntity[];
  owned: PerkId[];
  maxSlots: number;
}

const DEFAULT_PERK_INTERACT_DIST = 88;
export const WARDEN_LOCKDOWN_UNLOCK_COST = 1000;
const LOCKDOWN_ACCENT_COLOR = '#dc2626';

const PERK_EFFECT_LABEL: Record<PerkId, string> = {
  QUICK_REVIVE: 'Solo Self-Revive',
  JUGGERNOG: 'Max HP 215 (6 Hits)',
  SPEED_COLA: 'Reload Speed 2x',
  DOUBLE_TAP: 'Fire Rate & +50% Dmg',
  STAMIN_UP: '+20% Move Speed',
  ELECTRIC_CHERRY: 'Shockwave On Reload',
  PHD_FLOPPER: 'Blast Immunity & Dive Boom',
};

export function createPerksState(): PerksState {
  const layout = createIronwoodV2Layout();
  const machines: PerkMachineEntity[] = layout.perks.map((machine) => ({
    ...machine,
    accentRgb: [machine.accentRgb[0], machine.accentRgb[1], machine.accentRgb[2]],
  }));

  return {
    machines,
    owned: [],
    maxSlots: DEFAULT_MAX_PERK_SLOTS,
  };
}

export function getNearestPerkMachine(
  state: Readonly<PerksState>,
  playerX: number,
  playerY: number,
  maxDist = DEFAULT_PERK_INTERACT_DIST
): PerkMachineEntity | null {
  let nearest: PerkMachineEntity | null = null;
  let bestDistSq = maxDist * maxDist;

  for (let i = 0; i < state.machines.length; i++) {
    const machine = state.machines[i];
    const dx = machine.x - playerX;
    const dy = machine.y - playerY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      nearest = machine;
    }
  }

  return nearest;
}

export function getPerkPrompt(
  state: Readonly<PerksState>,
  machine: Readonly<PerkMachineEntity> | null,
  points: number,
  powerOn = true
): NearbyCratePrompt | null {
  if (!machine) return null;

  if (machine.lockedByBossId) {
    return {
      id: machine.id,
      label: `${machine.label} · LOCKDOWN`,
      actionText: 'Break Warden Lockdown',
      cost: WARDEN_LOCKDOWN_UNLOCK_COST,
      canAfford: points >= WARDEN_LOCKDOWN_UNLOCK_COST,
      accentColor: LOCKDOWN_ACCENT_COLOR,
      keyHint: 'F / E',
      kind: 'PERK',
    };
  }

  const effectLabel = PERK_EFFECT_LABEL[machine.perkId];
  const alreadyOwned = state.owned.includes(machine.perkId);

  if (alreadyOwned) {
    return {
      id: machine.id,
      label: `${machine.label} · ${effectLabel}`,
      actionText: `${machine.label} Active`,
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'OWNED',
      kind: 'PERK',
    };
  }

  if (machine.requiresPower !== false && !powerOn) {
    return {
      id: machine.id,
      label: `${machine.label} · ${effectLabel}`,
      actionText: 'TURN ON THE POWER FIRST',
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'POWER',
      kind: 'PERK',
    };
  }

  if (
    machine.perkId === 'QUICK_REVIVE' &&
    typeof machine.usesRemaining === 'number' &&
    machine.usesRemaining <= 0
  ) {
    return {
      id: machine.id,
      label: `${machine.label} · ${effectLabel}`,
      actionText: 'OUT OF STOCK',
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'EMPTY',
      kind: 'PERK',
    };
  }

  if (state.owned.length >= state.maxSlots) {
    return {
      id: machine.id,
      label: `${machine.label} · SLOTS FULL (${state.owned.length}/${state.maxSlots})`,
      actionText: 'Slay Wardens for +1 Perk Slot',
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'CAP',
      kind: 'PERK',
    };
  }

  return {
    id: machine.id,
    label: `${machine.label} · ${effectLabel}`,
    actionText: `Drink ${machine.label}`,
    cost: machine.cost,
    canAfford: points >= machine.cost,
    accentColor: machine.accentColor,
    keyHint: 'F / E',
    kind: 'PERK',
  };
}

export function tryUnlockPerkMachine(
  state: PerksState,
  machine: Readonly<PerkMachineEntity>,
  points: number
): { ok: true; cost: number; label: string } | { ok: false; message: string } {
  const target = state.machines.find((m) => m.id === machine.id);
  if (!target || !target.lockedByBossId) {
    return {
      ok: false,
      message: `${machine.label} IS NOT LOCKED`,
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
    label: target.label,
  };
}

export function tryPurchasePerk(
  state: PerksState,
  machine: Readonly<PerkMachineEntity>,
  points: number,
  powerOn = true
):
  | { ok: true; perkId: PerkId; cost: number; bannerText: string }
  | {
      ok: false;
      reason: 'LOCKED' | 'POWER_OFF' | 'OUT_OF_STOCK' | 'ALREADY_OWNED' | 'SLOTS_FULL' | 'INSUFFICIENT_POINTS';
      message: string;
    } {
  if (machine.lockedByBossId) {
    return {
      ok: false,
      reason: 'LOCKED',
      message: `${machine.label} LOCKED BY WARDEN`,
    };
  }

  if (machine.requiresPower !== false && !powerOn) {
    return {
      ok: false,
      reason: 'POWER_OFF',
      message: 'TURN ON THE POWER FIRST',
    };
  }

  if (state.owned.includes(machine.perkId)) {
    return {
      ok: false,
      reason: 'ALREADY_OWNED',
      message: `${machine.label} ALREADY ACTIVE`,
    };
  }

  if (
    machine.perkId === 'QUICK_REVIVE' &&
    typeof machine.usesRemaining === 'number' &&
    machine.usesRemaining <= 0
  ) {
    return {
      ok: false,
      reason: 'OUT_OF_STOCK',
      message: `${machine.label} OUT OF STOCK`,
    };
  }

  if (state.owned.length >= state.maxSlots) {
    return {
      ok: false,
      reason: 'SLOTS_FULL',
      message: `PERK SLOTS FULL (${state.owned.length}/${state.maxSlots}) — SLAY WARDEN FOR +1`,
    };
  }

  if (points < machine.cost) {
    return {
      ok: false,
      reason: 'INSUFFICIENT_POINTS',
      message: `NEED ${machine.cost} PTS FOR ${machine.label}`,
    };
  }

  const targetMachine = state.machines.find((m) => m.id === machine.id);
  if (targetMachine && typeof targetMachine.usesRemaining === 'number') {
    targetMachine.usesRemaining = Math.max(0, targetMachine.usesRemaining - 1);
  }

  state.owned.push(machine.perkId);
  return {
    ok: true,
    perkId: machine.perkId,
    cost: machine.cost,
    bannerText: `${machine.label} ACQUIRED · ${PERK_EFFECT_LABEL[machine.perkId].toUpperCase()}`,
  };
}

export function consumeQuickReviveOnDown(state: PerksState): boolean {
  if (!state.owned.includes('QUICK_REVIVE')) {
    return false;
  }
  state.owned = [];
  return true;
}

export function computePerkModifiers(owned: readonly PerkId[]): PerkModifiers {
  let maxHp = 100;
  let reloadTimeMult = 1;
  let fireIntervalMult = 1;
  let damageMult = 1;
  let moveSpeedMult = 1;
  let hasStaminUp = false;
  let hasQuickRevive = false;
  let hasElectricCherry = false;
  let hasPhdFlopper = false;

  for (let i = 0; i < owned.length; i++) {
    const perkId = owned[i];
    switch (perkId) {
      case 'QUICK_REVIVE':
        hasQuickRevive = true;
        break;
      case 'JUGGERNOG':
        maxHp = 215;
        break;
      case 'SPEED_COLA':
        reloadTimeMult = 0.5;
        break;
      case 'DOUBLE_TAP':
        fireIntervalMult = 0.78;
        damageMult = 1.5;
        break;
      case 'STAMIN_UP':
        moveSpeedMult = 1.2;
        hasStaminUp = true;
        break;
      case 'ELECTRIC_CHERRY':
        hasElectricCherry = true;
        break;
      case 'PHD_FLOPPER':
        hasPhdFlopper = true;
        break;
    }
  }

  return {
    maxHp,
    reloadTimeMult,
    fireIntervalMult,
    damageMult,
    moveSpeedMult,
    sprintSpeedMult: hasStaminUp ? 1.18 : 1.0,
    staminaDurationMult: hasStaminUp ? 1.85 : 1.0,
    hasQuickRevive,
    hasElectricCherry,
    hasPhdFlopper,
  };
}
