import { WaveType, ZombieArchetype } from '../types';

export interface WaveDirectorState {
  nextDogWave: number;
  currentWaveType: WaveType;
}

export interface WaveConfig {
  waveType: WaveType;
  totalToSpawn: number;
  maxAlive: number;
  baseSpawnInterval: number;
}

export interface ZombieSpawnSpec {
  archetype: ZombieArchetype;
  hp: number;
  speed: number;
  radius: number;
  damage: number;
  attackWindupDuration: number;
  pointsOnKill: number;
}

/** Creates initial Wave Director state (first Hellhound round on Wave 5). */
export function createWaveDirectorState(): WaveDirectorState {
  return {
    nextDogWave: 5,
    currentWaveType: 'NORMAL',
  };
}

/** Returns true if `waveNum` is scheduled as a Hellhound Dog Round. */
export function isDogRoundWave(
  state: Readonly<WaveDirectorState>,
  waveNum: number
): boolean {
  return waveNum >= 5 && waveNum === state.nextDogWave;
}

const COOP_COUNT_MULTS: Record<number, number> = {
  1: 1.0,
  2: 1.45,
  3: 1.85,
  4: 2.25,
};

/**
 * Configures spawn counts, alive cap, and spawn cadence for `waveNum` (scaled for 1-4 players).
 * Schedules the next Dog Round 5-6 waves later whenever a Dog Round begins.
 */
export function configureWave(
  state: WaveDirectorState,
  waveNum: number,
  playerCount = 1,
  rng: () => number = Math.random
): WaveConfig {
  const safeWave = Math.max(1, Math.floor(waveNum));
  const clampedPlayers = Math.max(1, Math.min(4, Math.floor(playerCount)));
  const countMult = COOP_COUNT_MULTS[clampedPlayers] ?? 1.0;
  const maxAliveMult = 1 + (clampedPlayers - 1) * 0.25;
  const dogRound = isDogRoundWave(state, safeWave);
  const waveType: WaveType = dogRound ? 'DOG_ROUND' : 'NORMAL';
  state.currentWaveType = waveType;

  if (dogRound) {
    const step = rng() < 0.5 ? 5 : 6;
    state.nextDogWave = safeWave + step;
    const soloDogTotal = Math.min(26, 7 + Math.floor(safeWave * 1.15));
    const soloDogAlive = Math.min(14, 5 + Math.floor(safeWave / 3));
    return {
      waveType,
      totalToSpawn: clampedPlayers === 1 ? soloDogTotal : Math.round(soloDogTotal * countMult),
      maxAlive: clampedPlayers === 1 ? soloDogAlive : Math.min(24, Math.round(soloDogAlive * maxAliveMult)),
      baseSpawnInterval: Math.max(0.32, (1.15 - safeWave * 0.03) / countMult),
    };
  }

  const soloTotal = Math.round(7 + safeWave * 3.8 + safeWave * safeWave * 0.14);
  const soloAlive = Math.min(52, 14 + Math.floor(safeWave * 2.1));

  return {
    waveType,
    totalToSpawn: clampedPlayers === 1 ? soloTotal : Math.round(soloTotal * countMult),
    maxAlive: clampedPlayers === 1 ? soloAlive : Math.min(64, Math.round(soloAlive * maxAliveMult)),
    baseSpawnInterval: Math.max(0.14, (1.25 - safeWave * 0.065) / (1 + (clampedPlayers - 1) * 0.18)),
  };
}

/** Computes BO2-style exponential base zombie HP for a given wave number. */
export function computeBaseZombieHp(safeWave: number): number {
  const clampedWave = Math.max(1, Math.floor(safeWave));
  if (clampedWave <= 9) {
    return Math.round(105 + (clampedWave - 1) * 76);
  }
  return Math.round(713 * Math.pow(1.11, clampedWave - 9));
}

/** Rolls an enemy archetype and wave-scaled combat stats for a zombie/hellhound spawn. */
export function rollZombieSpawnSpec(
  waveNum: number,
  waveType: WaveType,
  rng: () => number = Math.random
): ZombieSpawnSpec {
  const safeWave = Math.max(1, Math.floor(waveNum));

  if (waveType === 'DOG_ROUND') {
    return {
      archetype: 'HELLHOUND',
      hp: Math.round(95 + safeWave * 28 + Math.max(0, safeWave - 10) * 22),
      speed: 210 + rng() * 38,
      radius: 13,
      damage: 30,
      attackWindupDuration: 0.22,
      pointsOnKill: 110,
    };
  }

  const roll = rng();
  let archetype: ZombieArchetype = 'SHAMBLER';
  if (safeWave >= 3 && roll < Math.min(0.24, 0.07 + safeWave * 0.012)) {
    archetype = 'BRUTE';
  } else if (safeWave >= 2 && roll < Math.min(0.76, 0.20 + safeWave * 0.038)) {
    archetype = 'RUNNER';
  }

  const baseHp = computeBaseZombieHp(safeWave);
  const waveSpeedScale = Math.min(1.54, 1 + (safeWave - 1) * 0.036);

  if (archetype === 'RUNNER') {
    return {
      archetype,
      hp: Math.round(baseHp * 0.86),
      speed: (152 + rng() * 28) * Math.min(1.58, waveSpeedScale + 0.06),
      radius: 13.5,
      damage: 35,
      attackWindupDuration: Math.max(0.18, 0.28 - safeWave * 0.004),
      pointsOnKill: 85,
    };
  }

  if (archetype === 'BRUTE') {
    return {
      archetype,
      hp: Math.round(baseHp * 2.4),
      speed: (68 + rng() * 14) * Math.min(1.28, waveSpeedScale),
      radius: 20,
      damage: 48,
      attackWindupDuration: 0.52,
      pointsOnKill: 160,
    };
  }

  return {
    archetype: 'SHAMBLER',
    hp: baseHp,
    speed: (82 + rng() * 20) * waveSpeedScale,
    radius: 15,
    damage: 36,
    attackWindupDuration: Math.max(0.28, 0.42 - safeWave * 0.006),
    pointsOnKill: 70,
  };
}

/** Returns scheduled Warden / Electro-Warden boss variants for Round 20+ normal waves. */
export function getBossSpawnsForWave(
  waveNum: number,
  waveType: WaveType
): Array<'WARDEN' | 'ELECTRO_WARDEN'> {
  if (waveType === 'DOG_ROUND' || waveNum < 20) {
    return [];
  }
  if (waveNum === 20 || waveNum === 24) {
    return ['WARDEN'];
  }
  if (waveNum === 25) {
    return ['ELECTRO_WARDEN'];
  }
  if (waveNum >= 28 && waveNum % 4 === 0) {
    return waveNum >= 32 ? ['WARDEN', 'ELECTRO_WARDEN'] : ['ELECTRO_WARDEN'];
  }
  if (waveNum >= 30 && waveNum % 5 === 0) {
    return ['WARDEN', 'ELECTRO_WARDEN'];
  }
  return [];
}

/** Builds combat stats and helmet armor values for a Warden or Electro-Warden boss spawn. */
export function createBossSpawnSpec(
  waveNum: number,
  variant: 'WARDEN' | 'ELECTRO_WARDEN'
): ZombieSpawnSpec & { bossName: string; helmetMaxHp: number } {
  const baseHp = computeBaseZombieHp(Math.max(20, waveNum));
  const hp = Math.round(baseHp * (variant === 'ELECTRO_WARDEN' ? 5.2 : 4.6));
  const helmetMaxHp = Math.round(hp * 0.4);
  const speed =
    (variant === 'ELECTRO_WARDEN' ? 128 : 118) +
    Math.min(26, Math.max(0, waveNum - 20) * 1.5);

  return {
    archetype: variant,
    hp,
    helmetMaxHp,
    speed,
    radius: 25,
    damage: variant === 'ELECTRO_WARDEN' ? 48 : 52,
    attackWindupDuration: 0.46,
    pointsOnKill: 750,
    bossName: variant === 'ELECTRO_WARDEN' ? 'ELECTRO-WARDEN' : 'THE WARDEN',
  };
}
