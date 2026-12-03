import { createIronwoodV2Layout } from '../mapLayout';
import {
  ElementalAmmoMod,
  NearbyCratePrompt,
  PackAPunchEvent,
  PackAPunchMachineEntity,
  WeaponId,
  WeaponRuntimeState,
} from '../types';
import { PACK_A_PUNCH_WEAPONS, WEAPONS } from '../weapons';

export const PACK_A_PUNCH_COST = 5000;
export const REPACK_COST = 2500;
export const WARDEN_LOCKDOWN_UNLOCK_COST = 1000;

export const ELEMENTAL_MOD_ORDER: readonly ElementalAmmoMod[] = [
  'DEAD_WIRE',
  'BLAST_FURNACE',
  'CRYO_FREEZE',
  'BRAIN_ROT',
];

export interface ElementalModMeta {
  id: ElementalAmmoMod;
  name: string;
  shortLabel: string;
  color: string;
  rgb: [number, number, number];
  cooldownSec: number;
  burstWord: string;
  description: string;
}

export const ELEMENTAL_MOD_META: Record<ElementalAmmoMod, ElementalModMeta> = {
  DEAD_WIRE: {
    id: 'DEAD_WIRE',
    name: 'DEAD WIRE',
    shortLabel: 'DEAD WIRE',
    color: '#38bdf8',
    rgb: [56, 189, 248],
    cooldownSec: 11,
    burstWord: 'ZAP!',
    description: 'Chains lethal high-voltage lightning across 4 nearby zombies',
  },
  BLAST_FURNACE: {
    id: 'BLAST_FURNACE',
    name: 'BLAST FURNACE',
    shortLabel: 'BLAST FURNACE',
    color: '#f97316',
    rgb: [249, 115, 22],
    cooldownSec: 13,
    burstWord: 'INCINERATE!',
    description: 'Ignites clusters in a spreading molten firestorm',
  },
  CRYO_FREEZE: {
    id: 'CRYO_FREEZE',
    name: 'CRYO FREEZE',
    shortLabel: 'CRYO FREEZE',
    color: '#67e8f9',
    rgb: [103, 232, 249],
    cooldownSec: 6,
    burstWord: 'FROZEN!',
    description: 'Flash-freezes & slows zombies by 60% (+25% damage taken)',
  },
  BRAIN_ROT: {
    id: 'BRAIN_ROT',
    name: 'BRAIN ROT',
    shortLabel: 'BRAIN ROT',
    color: '#a3e635',
    rgb: [163, 230, 53],
    cooldownSec: 20,
    burstWord: 'TURNED!',
    description: 'Turns a zombie into a berserk ally for 12s before exploding',
  },
};

export function rollDifferentElementalMod(
  current: ElementalAmmoMod | undefined,
  rng: () => number = Math.random
): ElementalAmmoMod {
  const candidates = current
    ? ELEMENTAL_MOD_ORDER.filter((m) => m !== current)
    : ELEMENTAL_MOD_ORDER;
  const idx = Math.max(0, Math.min(candidates.length - 1, Math.floor(rng() * candidates.length)));
  return candidates[idx];
}

const UPGRADE_DURATION_SEC = 3.2;
const READY_TIMEOUT_SEC = 12.0;
const DEFAULT_PAP_INTERACT_DIST = 92;
const LOCKDOWN_ACCENT_COLOR = '#dc2626';

function applyPackAPunchToRuntimeState(state: WeaponRuntimeState, weaponId: WeaponId): string {
  const upgradedSpec = PACK_A_PUNCH_WEAPONS[weaponId];
  state.unlocked = true;
  state.packAPunched = true;
  state.displayName = upgradedSpec.name;
  state.ammoInMag = upgradedSpec.magSize;
  state.ammoReserve = upgradedSpec.maxReserve;
  return upgradedSpec.name;
}

export function createPackAPunchMachine(): PackAPunchMachineEntity {
  const { packAPunchPos } = createIronwoodV2Layout();
  return {
    id: 'pack_a_punch',
    x: packAPunchPos.x,
    y: packAPunchPos.y,
    width: 54,
    height: 42,
    label: 'PACK-A-PUNCH',
    cost: PACK_A_PUNCH_COST,
    accentColor: '#d946ef',
    accentRgb: [217, 70, 239],
    state: 'IDLE',
    timer: 0,
    weaponId: null,
  };
}

export function isNearPackAPunch(
  machine: Readonly<PackAPunchMachineEntity>,
  playerX: number,
  playerY: number,
  maxDist = DEFAULT_PAP_INTERACT_DIST
): boolean {
  const dx = machine.x - playerX;
  const dy = machine.y - playerY;
  return dx * dx + dy * dy <= maxDist * maxDist;
}

export function getPackAPunchPrompt(
  machine: Readonly<PackAPunchMachineEntity>,
  activeWeapon: Readonly<WeaponRuntimeState>,
  points: number,
  powerOn = true
): NearbyCratePrompt | null {
  if (machine.lockedByBossId) {
    return {
      id: machine.id,
      label: `${machine.label} · LOCKDOWN`,
      actionText: 'Break Warden Lockdown',
      cost: WARDEN_LOCKDOWN_UNLOCK_COST,
      canAfford: points >= WARDEN_LOCKDOWN_UNLOCK_COST,
      accentColor: LOCKDOWN_ACCENT_COLOR,
      keyHint: 'F / E',
      kind: 'PACK_A_PUNCH',
    };
  }

  if (machine.state === 'UPGRADING') {
    const targetId = machine.weaponId ?? activeWeapon.id;
    const upgradedSpec = PACK_A_PUNCH_WEAPONS[targetId];
    const progress = Math.max(0, Math.min(1, 1 - machine.timer / UPGRADE_DURATION_SEC));
    return {
      id: machine.id,
      label: `Forging ${upgradedSpec.name}`,
      actionText: 'Upgrading Weapon...',
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'WAIT',
      kind: 'PACK_A_PUNCH',
      progress,
    };
  }

  if (machine.state === 'READY') {
    const targetId = machine.weaponId ?? activeWeapon.id;
    const upgradedSpec = PACK_A_PUNCH_WEAPONS[targetId];
    const remainingSec = Math.max(0, Math.ceil(machine.timer));
    const progress = Math.max(0, Math.min(1, machine.timer / READY_TIMEOUT_SEC));
    return {
      id: machine.id,
      label: `${upgradedSpec.name} · Auto-return ${remainingSec}s`,
      actionText: `Take ${upgradedSpec.name}`,
      cost: 0,
      canAfford: true,
      accentColor: machine.accentColor,
      keyHint: 'F / E',
      kind: 'PACK_A_PUNCH',
      progress,
    };
  }

  if (!powerOn) {
    return {
      id: machine.id,
      label: machine.label,
      actionText: 'TURN ON THE POWER FIRST',
      cost: 0,
      canAfford: false,
      accentColor: machine.accentColor,
      keyHint: 'POWER',
      kind: 'PACK_A_PUNCH',
    };
  }

  if (activeWeapon.packAPunched) {
    const upgradedName = activeWeapon.displayName ?? PACK_A_PUNCH_WEAPONS[activeWeapon.id].name;
    const modMeta = activeWeapon.ammoMod ? ELEMENTAL_MOD_META[activeWeapon.ammoMod] : null;
    return {
      id: machine.id,
      label: modMeta
        ? `${upgradedName} · ${modMeta.name}`
        : `${upgradedName} · DOUBLE PACK-A-PUNCH`,
      actionText: modMeta ? 'Re-Pack Elemental Mod' : 'Infuse Elemental Ammo Mod',
      cost: REPACK_COST,
      canAfford: points >= REPACK_COST,
      accentColor: modMeta ? modMeta.color : machine.accentColor,
      keyHint: 'F / E',
      kind: 'PACK_A_PUNCH',
    };
  }

  const baseSpec = WEAPONS[activeWeapon.id];
  const upgradedSpec = PACK_A_PUNCH_WEAPONS[activeWeapon.id];
  return {
    id: machine.id,
    label: `${baseSpec.name} → ${upgradedSpec.name}`,
    actionText: `Upgrade ${baseSpec.name}`,
    cost: machine.cost,
    canAfford: points >= machine.cost && activeWeapon.unlocked,
    accentColor: machine.accentColor,
    keyHint: 'F / E',
    kind: 'PACK_A_PUNCH',
  };
}

export function tryUnlockPackAPunch(
  machine: PackAPunchMachineEntity,
  points: number
): { ok: true; cost: number; label: string } | { ok: false; message: string } {
  if (!machine.lockedByBossId) {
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

  machine.lockedByBossId = null;
  return {
    ok: true,
    cost: WARDEN_LOCKDOWN_UNLOCK_COST,
    label: machine.label,
  };
}

export function interactPackAPunch(
  machine: PackAPunchMachineEntity,
  activeWeapon: WeaponRuntimeState,
  points: number,
  powerOn = true
): { ok: true; event: PackAPunchEvent } | { ok: false; message: string } {
  if (machine.lockedByBossId) {
    return {
      ok: false,
      message: `${machine.label} LOCKED BY WARDEN`,
    };
  }

  if (machine.state === 'UPGRADING') {
    return {
      ok: false,
      message: `PACK-A-PUNCH FORGING (${Math.max(0.1, machine.timer).toFixed(1)}S)`,
    };
  }

  if (machine.state === 'READY') {
    if (!machine.weaponId) {
      machine.state = 'IDLE';
      machine.timer = 0;
      return {
        ok: false,
        message: 'PACK-A-PUNCH CHAMBER EMPTY',
      };
    }

    const upgradedWeaponId = machine.weaponId;
    const upgradedSpec = PACK_A_PUNCH_WEAPONS[upgradedWeaponId];

    if (activeWeapon.id === upgradedWeaponId) {
      applyPackAPunchToRuntimeState(activeWeapon, upgradedWeaponId);
    }

    machine.state = 'IDLE';
    machine.timer = 0;
    machine.weaponId = null;

    return {
      ok: true,
      event: {
        type: 'COLLECTED',
        weaponId: upgradedWeaponId,
        displayName: upgradedSpec.name,
      },
    };
  }

  if (!powerOn) {
    return {
      ok: false,
      message: 'TURN ON THE POWER FIRST',
    };
  }

  if (!activeWeapon.unlocked) {
    return {
      ok: false,
      message: 'WEAPON NOT UNLOCKED',
    };
  }

  if (activeWeapon.packAPunched) {
    const displayName = activeWeapon.displayName ?? PACK_A_PUNCH_WEAPONS[activeWeapon.id].name;
    if (points < REPACK_COST) {
      return {
        ok: false,
        message: `NEED ${REPACK_COST} PTS TO RE-PACK ${displayName}`,
      };
    }
    const nextMod = rollDifferentElementalMod(activeWeapon.ammoMod);
    activeWeapon.ammoMod = nextMod;
    return {
      ok: true,
      event: {
        type: 'REPACKED',
        weaponId: activeWeapon.id,
        ammoMod: nextMod,
        cost: REPACK_COST,
        displayName,
      },
    };
  }

  if (points < machine.cost) {
    return {
      ok: false,
      message: `NEED ${machine.cost} PTS FOR PACK-A-PUNCH`,
    };
  }

  machine.state = 'UPGRADING';
  machine.timer = UPGRADE_DURATION_SEC;
  machine.weaponId = activeWeapon.id;

  return {
    ok: true,
    event: {
      type: 'INSERTED',
      weaponId: activeWeapon.id,
      cost: machine.cost,
    },
  };
}

export function updatePackAPunch(
  machine: PackAPunchMachineEntity,
  weapons: Record<WeaponId, WeaponRuntimeState>,
  dt: number
): PackAPunchEvent[] {
  if (dt <= 0 || machine.state === 'IDLE') {
    return [];
  }

  const events: PackAPunchEvent[] = [];

  if (machine.state === 'UPGRADING') {
    machine.timer -= dt;
    if (machine.timer <= 0) {
      if (!machine.weaponId) {
        machine.state = 'IDLE';
        machine.timer = 0;
        return events;
      }

      machine.state = 'READY';
      machine.timer = READY_TIMEOUT_SEC;
      events.push({
        type: 'READY',
        weaponId: machine.weaponId,
      });
    }
    return events;
  }

  // machine.state === 'READY'
  machine.timer -= dt;
  if (machine.timer <= 0) {
    if (machine.weaponId) {
      const upgradedWeaponId = machine.weaponId;
      const targetState = weapons[upgradedWeaponId];
      const displayName = applyPackAPunchToRuntimeState(targetState, upgradedWeaponId);
      events.push({
        type: 'AUTO_RETURNED',
        weaponId: upgradedWeaponId,
        displayName,
      });
    }

    machine.state = 'IDLE';
    machine.timer = 0;
    machine.weaponId = null;
  }

  return events;
}
