import { createIronwoodV2Layout } from '../mapLayout';
import {
  EscapeQuestHudState,
  EscapeQuestStage,
  ExtractionBeaconEntity,
  MasterKeyDropEntity,
  NearbyCratePrompt,
  OverrideConsoleEntity,
  SignalRelayEntity,
} from '../types';

export interface EscapeQuestState {
  stage: EscapeQuestStage;
  overrideConsole: OverrideConsoleEntity;
  masterKeyDrop: MasterKeyDropEntity | null;
  hasMasterKey: boolean;
  signalRelays: SignalRelayEntity[];
  extractionBeacon: ExtractionBeaconEntity;
  holdoutWardenSpawned: boolean;
  holdoutElectroSpawned: boolean;
  endlessRewardActive: boolean;
  escapeTimeSec: number | null;
}

export interface SoulKillRelayResult {
  absorbedRelay: SignalRelayEntity | null;
  completedRelay: SignalRelayEntity | null;
  allCompleted: boolean;
  bonusPoints: number;
}

export interface ExtractionHoldoutUpdateResult {
  spawnBoss: 'WARDEN' | 'ELECTRO_WARDEN' | null;
  chopperArrived: boolean;
  extracted: boolean;
}

const DEFAULT_OVERRIDE_INTERACT_DIST = 84;
const DEFAULT_MASTER_KEY_PICKUP_DIST = 78;
const DEFAULT_RELAY_INTERACT_DIST = 88;
const DEFAULT_EXTRACTION_INTERACT_DIST = 118;
const RELAY_COMPLETE_BONUS_POINTS = 500;
const MASTER_KEY_BOB_SPEED = 3.5;
const EXTRACTION_ZONE_HOLD_SEC = 3.0;
const EXTRACTION_ZONE_DECAY_PER_SEC = 0.4;
const HOLDOUT_WARDEN_TRIGGER_SEC = 45;
const HOLDOUT_ELECTRO_TRIGGER_SEC = 20;

function isWithinRadius(ax: number, ay: number, bx: number, by: number, maxDist: number): boolean {
  return Math.hypot(ax - bx, ay - by) <= maxDist;
}

function formatCountdownMMSS(seconds: number): string {
  const clamped = Math.ceil(Math.max(0, seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Creates a fresh 5-Act "BREAK THE LOCKDOWN" escape quest state from the Ironwood v2 layout. */
export function createEscapeQuestState(): EscapeQuestState {
  const layout = createIronwoodV2Layout();

  return {
    stage: 'LOCKED_VAULT',
    overrideConsole: { ...layout.overrideConsole },
    masterKeyDrop: null,
    hasMasterKey: false,
    signalRelays: layout.signalRelays.map((relay) => ({ ...relay })),
    extractionBeacon: { ...layout.extractionBeacon },
    holdoutWardenSpawned: false,
    holdoutElectroSpawned: false,
    endlessRewardActive: false,
    escapeTimeSec: null,
  };
}

/** Advances the quest from LOCKED_VAULT to READY_FOR_OVERRIDE once the Containment PaP Vault opens. */
export function syncEscapeQuestWithVault(quest: EscapeQuestState, vaultOpened: boolean): boolean {
  if (vaultOpened && quest.stage === 'LOCKED_VAULT') {
    quest.stage = 'READY_FOR_OVERRIDE';
    return true;
  }
  return false;
}

/** Returns true when the player is within interaction range of Warden's Override Console. */
export function isNearOverrideConsole(
  quest: Readonly<EscapeQuestState>,
  px: number,
  py: number,
  maxDist = DEFAULT_OVERRIDE_INTERACT_DIST
): boolean {
  return isWithinRadius(quest.overrideConsole.x, quest.overrideConsole.y, px, py, maxDist);
}

/** Builds the contextual HUD prompt for Warden's Override Console, or null once activated. */
export function getOverrideConsolePrompt(quest: Readonly<EscapeQuestState>): NearbyCratePrompt | null {
  if (quest.overrideConsole.activated) {
    return null;
  }

  if (quest.stage === 'LOCKED_VAULT') {
    return {
      id: quest.overrideConsole.id,
      label: "WARDEN'S OVERRIDE CONSOLE",
      actionText: 'UNLOCK CONTAINMENT PAP VAULT FIRST',
      cost: 0,
      canAfford: false,
      accentColor: '#9c8e84',
      keyHint: 'VAULT',
      kind: 'OVERRIDE_CONSOLE',
    };
  }

  if (quest.stage === 'READY_FOR_OVERRIDE') {
    return {
      id: quest.overrideConsole.id,
      label: "WARDEN'S OFFICE · ESCAPE QUEST",
      actionText: 'Trigger Security Override (Spawns Warden)',
      cost: 0,
      canAfford: true,
      accentColor: '#f26419',
      keyHint: 'F / E',
      kind: 'OVERRIDE_CONSOLE',
    };
  }

  return null;
}

/** Triggers the Warden's Office security override if the PaP Vault has been opened. */
export function tryActivateOverrideConsole(
  quest: EscapeQuestState
): { ok: true } | { ok: false; message: string } {
  if (quest.stage !== 'READY_FOR_OVERRIDE') {
    return { ok: false, message: 'UNLOCK THE PAP VAULT FIRST' };
  }

  quest.overrideConsole.activated = true;
  quest.stage = 'HUNT_KEYKEEPER';
  return { ok: true };
}

/** Spawns the dropped Warden's Master Key at the slain Keykeeper's coordinates. */
export function spawnMasterKeyDrop(quest: EscapeQuestState, x: number, y: number): void {
  quest.masterKeyDrop = {
    x,
    y,
    collected: false,
    bobPhase: 0,
  };
  quest.stage = 'PICKUP_KEY';
}

/** Returns true when the player is close enough to pick up the uncollected Master Key drop. */
export function isNearMasterKeyDrop(
  quest: Readonly<EscapeQuestState>,
  px: number,
  py: number,
  maxDist = DEFAULT_MASTER_KEY_PICKUP_DIST
): boolean {
  if (!quest.masterKeyDrop || quest.masterKeyDrop.collected) {
    return false;
  }
  return isWithinRadius(quest.masterKeyDrop.x, quest.masterKeyDrop.y, px, py, maxDist);
}

/** Builds the contextual HUD prompt for the dropped Warden's Master Key. */
export function getMasterKeyPrompt(quest: Readonly<EscapeQuestState>): NearbyCratePrompt | null {
  if (!quest.masterKeyDrop || quest.masterKeyDrop.collected) {
    return null;
  }

  return {
    id: 'master_key_drop',
    label: "WARDEN'S MASTER KEY",
    actionText: "Take Warden's Master Key",
    cost: 0,
    canAfford: true,
    accentColor: '#f4b942',
    keyHint: 'F / E',
    kind: 'MASTER_KEY',
  };
}

/** Collects Warden's Master Key, unlocks all 3 Signal Relays, and advances to CHARGE_RELAYS. */
export function tryPickupMasterKey(quest: EscapeQuestState): boolean {
  if (!quest.masterKeyDrop || quest.masterKeyDrop.collected) {
    return false;
  }

  quest.masterKeyDrop.collected = true;
  quest.hasMasterKey = true;

  for (let i = 0; i < quest.signalRelays.length; i++) {
    quest.signalRelays[i].state = 'IDLE';
  }

  quest.stage = 'CHARGE_RELAYS';
  return true;
}

/** Returns the nearest non-completed Signal Relay within `maxDist`, or null. */
export function getNearestInteractableRelay(
  quest: Readonly<EscapeQuestState>,
  px: number,
  py: number,
  maxDist = DEFAULT_RELAY_INTERACT_DIST
): SignalRelayEntity | null {
  let nearest: SignalRelayEntity | null = null;
  let bestDist = maxDist;

  for (let i = 0; i < quest.signalRelays.length; i++) {
    const relay = quest.signalRelays[i];
    if (relay.state === 'COMPLETED') continue;

    const dist = Math.hypot(relay.x - px, relay.y - py);
    if (dist <= bestDist) {
      bestDist = dist;
      nearest = relay;
    }
  }

  return nearest;
}

/** Builds the contextual HUD prompt for a Signal Relay soul box. */
export function getSignalRelayPrompt(
  quest: Readonly<EscapeQuestState>,
  relay: Readonly<SignalRelayEntity> | null
): NearbyCratePrompt | null {
  if (!relay || relay.state === 'COMPLETED') {
    return null;
  }

  if (!quest.hasMasterKey || relay.state === 'LOCKED') {
    return {
      id: relay.id,
      label: relay.label,
      actionText: "NEEDS WARDEN'S MASTER KEY",
      cost: 0,
      canAfford: false,
      accentColor: '#9c8e84',
      keyHint: 'LOCKED',
      kind: 'SIGNAL_RELAY',
    };
  }

  if (relay.state === 'IDLE') {
    return {
      id: relay.id,
      label: `${relay.sector} · SOUL RELAY`,
      actionText: `Activate Signal Relay (${relay.killsRequired} Kills Inside)`,
      cost: 0,
      canAfford: true,
      accentColor: '#f26419',
      keyHint: 'F / E',
      kind: 'SIGNAL_RELAY',
    };
  }

  const progress = relay.killsRequired > 0 ? relay.kills / relay.killsRequired : 1;
  return {
    id: relay.id,
    label: `${relay.label} · ${relay.kills}/${relay.killsRequired}`,
    actionText: 'KILL ZOMBIES INSIDE CIRCLE TO CHARGE',
    cost: 0,
    canAfford: false,
    accentColor: '#e5a93c',
    keyHint: `${relay.kills}/${relay.killsRequired}`,
    kind: 'SIGNAL_RELAY',
    progress,
  };
}

/** Activates an idle Signal Relay into CHARGING state once the player holds the Master Key. */
export function tryActivateSignalRelay(
  quest: Readonly<EscapeQuestState>,
  relay: SignalRelayEntity
): boolean {
  if (!quest.hasMasterKey || relay.state !== 'IDLE') {
    return false;
  }
  relay.state = 'CHARGING';
  return true;
}

/**
 * Credits a zombie kill inside the nearest active Signal Relay's soul circle.
 * Unlocks the Courtyard Extraction Beacon when all 3 Signal Relays reach COMPLETED.
 */
export function recordSoulKillNearRelays(
  quest: EscapeQuestState,
  zx: number,
  zy: number
): SoulKillRelayResult {
  let closestRelay: SignalRelayEntity | null = null;
  let closestDist = Infinity;

  for (let i = 0; i < quest.signalRelays.length; i++) {
    const relay = quest.signalRelays[i];
    if (relay.state !== 'CHARGING') continue;

    const dist = Math.hypot(zx - relay.x, zy - relay.y);
    if (dist <= relay.radius && dist < closestDist) {
      closestDist = dist;
      closestRelay = relay;
    }
  }

  if (!closestRelay) {
    return {
      absorbedRelay: null,
      completedRelay: null,
      allCompleted: false,
      bonusPoints: 0,
    };
  }

  closestRelay.kills += 1;

  let completedRelay: SignalRelayEntity | null = null;
  let bonusPoints = 0;
  if (closestRelay.kills >= closestRelay.killsRequired) {
    closestRelay.kills = closestRelay.killsRequired;
    closestRelay.state = 'COMPLETED';
    completedRelay = closestRelay;
    bonusPoints = RELAY_COMPLETE_BONUS_POINTS;
  }

  const allCompleted =
    quest.signalRelays.length > 0 &&
    quest.signalRelays.every((relay) => relay.state === 'COMPLETED');

  if (allCompleted) {
    quest.extractionBeacon.state = 'READY';
    quest.stage = 'READY_FOR_EXTRACTION';
  }

  return {
    absorbedRelay: closestRelay,
    completedRelay,
    allCompleted,
    bonusPoints,
  };
}

/** Returns true when the player is within interaction range of the Courtyard Extraction Beacon. */
export function isNearExtractionBeacon(
  quest: Readonly<EscapeQuestState>,
  px: number,
  py: number,
  maxDist = DEFAULT_EXTRACTION_INTERACT_DIST
): boolean {
  return isWithinRadius(quest.extractionBeacon.x, quest.extractionBeacon.y, px, py, maxDist);
}

/** Builds the contextual HUD prompt for the Courtyard Extraction Beacon. */
export function getExtractionBeaconPrompt(
  quest: Readonly<EscapeQuestState>
): NearbyCratePrompt | null {
  const beacon = quest.extractionBeacon;

  if (
    quest.stage === 'LOCKED_VAULT' ||
    quest.stage === 'READY_FOR_OVERRIDE' ||
    quest.stage === 'HUNT_KEYKEEPER' ||
    quest.stage === 'PICKUP_KEY' ||
    quest.stage === 'CHARGE_RELAYS'
  ) {
    if (beacon.state === 'LOCKED') {
      return {
        id: beacon.id,
        label: 'COURTYARD HELIPAD BEACON',
        actionText: 'CHARGE ALL 3 SIGNAL RELAYS FIRST',
        cost: 0,
        canAfford: false,
        accentColor: '#9c8e84',
        keyHint: 'LOCKED',
        kind: 'EXTRACTION_BEACON',
      };
    }
    return null;
  }

  if (beacon.state === 'READY') {
    return {
      id: beacon.id,
      label: 'COURTYARD EXTRACTION PAD',
      actionText: 'Call Extraction Chopper (75s Holdout)',
      cost: 0,
      canAfford: true,
      accentColor: '#f26419',
      keyHint: 'F / E',
      kind: 'EXTRACTION_BEACON',
    };
  }

  if (beacon.state === 'EXTRACT_READY') {
    return {
      id: beacon.id,
      label: 'CHOPPER ON STATION',
      actionText: 'Board Extraction Chopper NOW',
      cost: 0,
      canAfford: true,
      accentColor: '#f4b942',
      keyHint: 'F / E',
      kind: 'EXTRACTION_BEACON',
      progress: beacon.extractProgress,
    };
  }

  return null;
}

/** Starts the 75-second Courtyard Extraction Holdout if the beacon is READY. */
export function tryStartExtractionHoldout(quest: EscapeQuestState): boolean {
  if (quest.extractionBeacon.state !== 'READY') {
    return false;
  }

  quest.extractionBeacon.state = 'HOLDOUT';
  quest.extractionBeacon.holdoutRemaining = quest.extractionBeacon.holdoutDuration;
  quest.stage = 'HOLDOUT';
  return true;
}

/** Immediately boards the chopper and completes extraction when EXTRACT_READY. */
export function tryConfirmExtraction(quest: EscapeQuestState): boolean {
  if (quest.extractionBeacon.state !== 'EXTRACT_READY') {
    return false;
  }

  quest.extractionBeacon.extractProgress = 1;
  quest.extractionBeacon.state = 'ESCAPED';
  quest.stage = 'ESCAPED';
  return true;
}

/** Updates key drop bobbing, the 75s holdout timer, boss wave triggers, and extraction zone boarding. */
export function updateExtractionHoldout(
  quest: EscapeQuestState,
  playerX: number,
  playerY: number,
  dt: number
): ExtractionHoldoutUpdateResult {
  const safeDt = Math.max(0, dt);

  if (quest.masterKeyDrop && !quest.masterKeyDrop.collected) {
    quest.masterKeyDrop.bobPhase += safeDt * MASTER_KEY_BOB_SPEED;
  }

  let spawnBoss: 'WARDEN' | 'ELECTRO_WARDEN' | null = null;
  let chopperArrived = false;
  let extracted = false;

  const beacon = quest.extractionBeacon;

  if (beacon.state === 'HOLDOUT') {
    beacon.holdoutRemaining = Math.max(0, beacon.holdoutRemaining - safeDt);

    if (beacon.holdoutRemaining <= HOLDOUT_WARDEN_TRIGGER_SEC && !quest.holdoutWardenSpawned) {
      quest.holdoutWardenSpawned = true;
      spawnBoss = 'WARDEN';
    } else if (
      beacon.holdoutRemaining <= HOLDOUT_ELECTRO_TRIGGER_SEC &&
      !quest.holdoutElectroSpawned
    ) {
      quest.holdoutElectroSpawned = true;
      spawnBoss = 'ELECTRO_WARDEN';
    }

    if (beacon.holdoutRemaining <= 0) {
      beacon.state = 'EXTRACT_READY';
      quest.stage = 'EXTRACT_READY';
      chopperArrived = true;
    }
  } else if (beacon.state === 'EXTRACT_READY') {
    const insideZone = isWithinRadius(beacon.x, beacon.y, playerX, playerY, beacon.zoneRadius);
    if (insideZone) {
      beacon.extractProgress = Math.min(1, beacon.extractProgress + safeDt / EXTRACTION_ZONE_HOLD_SEC);
      if (beacon.extractProgress >= 1) {
        beacon.state = 'ESCAPED';
        quest.stage = 'ESCAPED';
        extracted = true;
      }
    } else {
      beacon.extractProgress = Math.max(
        0,
        beacon.extractProgress - safeDt * EXTRACTION_ZONE_DECAY_PER_SEC
      );
    }
  }

  return {
    spawnBoss,
    chopperArrived,
    extracted,
  };
}

function getObjectiveHeadline(
  quest: Readonly<EscapeQuestState>,
  relaysCompleted: number,
  relaysTotal: number
): string {
  switch (quest.stage) {
    case 'LOCKED_VAULT':
      return 'Unlock Containment PaP Vault (3 Fuses)';
    case 'READY_FOR_OVERRIDE':
      return "Activate Override Console in Warden's Office";
    case 'HUNT_KEYKEEPER':
      return 'Defeat the Keykeeper Warden';
    case 'PICKUP_KEY':
      return "Pick up Warden's Master Key";
    case 'CHARGE_RELAYS':
      return `Charge ${relaysTotal} Signal Relays (${relaysCompleted}/${relaysTotal})`;
    case 'READY_FOR_EXTRACTION':
      return 'Trigger Extraction Beacon in Courtyard';
    case 'HOLDOUT':
      return `Survive Extraction Holdout (${formatCountdownMMSS(quest.extractionBeacon.holdoutRemaining)})`;
    case 'EXTRACT_READY':
      return 'Enter Courtyard Extraction Zone!';
    case 'ESCAPED':
      return 'Lockdown Broken — Endless Mode Active';
  }
}

/** Builds a read-only HUD snapshot of the current Escape Quest progression. */
export function buildEscapeQuestHudState(quest: Readonly<EscapeQuestState>): EscapeQuestHudState {
  let relaysCompleted = 0;
  for (let i = 0; i < quest.signalRelays.length; i++) {
    if (quest.signalRelays[i].state === 'COMPLETED') {
      relaysCompleted += 1;
    }
  }
  const relaysTotal = quest.signalRelays.length;

  return {
    stage: quest.stage,
    hasMasterKey: quest.hasMasterKey,
    relaysCompleted,
    relaysTotal,
    holdoutRemaining: quest.extractionBeacon.holdoutRemaining,
    holdoutDuration: quest.extractionBeacon.holdoutDuration,
    extractProgress: quest.extractionBeacon.extractProgress,
    objectiveHeadline: getObjectiveHeadline(quest, relaysCompleted, relaysTotal),
    endlessRewardActive: quest.endlessRewardActive,
  };
}
