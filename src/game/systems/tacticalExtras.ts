import { createIronwoodV2Layout } from '../mapLayout';
import { TILE_SIZE, TileType, isSolidForBullets } from '../prisonMap';
import {
  BrownoutState,
  ComicBurstFx,
  ComicBurstMode,
  DoorEntity,
  ElementalArcFx,
  ExplosiveBarrelEntity,
  FuseEntity,
  MonkeyBombEntity,
  MysteryBoxSpot,
  NapalmPoolEntity,
  PackAPunchMachineEntity,
  PerkMachineEntity,
  ShockwaveRingFx,
  TacticalPingEntity,
  TacticalPingKind,
  Zombie,
} from '../types';

export const MAX_MONKEY_BOMBS = 3;
export const MONKEY_FUSE_SEC = 5.6;
export const MONKEY_LURE_RADIUS = 720;
export const MONKEY_BLAST_RADIUS = 225;
export const MONKEY_MAX_DAMAGE = 1450;

export const BARREL_IGNITE_FUSE_SEC = 0.68;
export const BARREL_BLAST_RADIUS = 175;
export const BARREL_MAX_DAMAGE = 420;
export const NAPALM_POOL_RADIUS = 92;
export const NAPALM_POOL_DURATION = 7.5;
export const NAPALM_DPS = 62;

export const TACTICAL_PING_TTL = 8.5;
export const BROWNOUT_DURATION_SEC = 20.0;
export const BROWNOUT_WARNING_SEC = 2.6;

export function createExplosiveBarrels(): ExplosiveBarrelEntity[] {
  return createIronwoodV2Layout().explosiveBarrels.map((b) => ({ ...b }));
}

export function resetExplosiveBarrelsForWave(barrels: ExplosiveBarrelEntity[]): void {
  for (let i = 0; i < barrels.length; i++) {
    const b = barrels[i];
    b.hp = b.maxHp;
    b.state = 'INTACT';
    b.fuseTimer = 0;
  }
}

export interface BarrelDetonationEvent {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxDamage: number;
}

export function damageExplosiveBarrel(
  barrel: ExplosiveBarrelEntity,
  damage: number,
  instantDetonate = false
): 'NONE' | 'IGNITED' | 'DETONATED' {
  if (barrel.state === 'EXPLODED') return 'NONE';
  barrel.hp = Math.max(0, barrel.hp - Math.max(0, damage));
  if (instantDetonate || (barrel.state === 'IGNITED' && barrel.hp <= 0)) {
    barrel.state = 'EXPLODED';
    barrel.fuseTimer = 0;
    return 'DETONATED';
  }
  if (barrel.hp <= 0 && barrel.state === 'INTACT') {
    barrel.state = 'IGNITED';
    barrel.fuseTimer = BARREL_IGNITE_FUSE_SEC;
    return 'IGNITED';
  }
  return 'NONE';
}

export function updateExplosiveBarrels(
  barrels: ExplosiveBarrelEntity[],
  dt: number
): BarrelDetonationEvent[] {
  const events: BarrelDetonationEvent[] = [];
  const safeDt = Math.max(0, dt);
  for (let i = 0; i < barrels.length; i++) {
    const b = barrels[i];
    if (b.state !== 'IGNITED') continue;
    b.fuseTimer -= safeDt;
    if (b.fuseTimer <= 0) {
      b.state = 'EXPLODED';
      b.fuseTimer = 0;
      events.push({
        id: b.id,
        x: b.x,
        y: b.y,
        radius: BARREL_BLAST_RADIUS,
        maxDamage: BARREL_MAX_DAMAGE,
      });
    }
  }
  return events;
}

export function createNapalmPool(id: number, x: number, y: number): NapalmPoolEntity {
  return {
    id,
    x,
    y,
    radius: NAPALM_POOL_RADIUS,
    life: NAPALM_POOL_DURATION,
    maxLife: NAPALM_POOL_DURATION,
    tickTimer: 0.15,
  };
}

export function updateNapalmPools(
  pools: NapalmPoolEntity[],
  dt: number
): Array<{ x: number; y: number; radius: number; damage: number }> {
  const ticks: Array<{ x: number; y: number; radius: number; damage: number }> = [];
  const safeDt = Math.max(0, dt);
  for (let i = pools.length - 1; i >= 0; i--) {
    const p = pools[i];
    p.life -= safeDt;
    p.tickTimer -= safeDt;
    if (p.tickTimer <= 0) {
      p.tickTimer += 0.35;
      ticks.push({
        x: p.x,
        y: p.y,
        radius: p.radius,
        damage: NAPALM_DPS * 0.35,
      });
    }
    if (p.life <= 0) {
      pools.splice(i, 1);
    }
  }
  return ticks;
}

export interface MonkeyBombUpdateResult {
  landed: MonkeyBombEntity[];
  screams: MonkeyBombEntity[];
  explosions: Array<{
    id: number;
    x: number;
    y: number;
    radius: number;
    maxDamage: number;
    upgraded: boolean;
    ownerPeerId?: string;
  }>;
}

function isTileBlockedForMonkey(
  grid: readonly (readonly TileType[])[],
  rows: number,
  cols: number,
  x: number,
  y: number
): boolean {
  const rPad = 7;
  const minC = Math.floor((x - rPad) / TILE_SIZE);
  const maxC = Math.floor((x + rPad) / TILE_SIZE);
  const minR = Math.floor((y - rPad) / TILE_SIZE);
  const maxR = Math.floor((y + rPad) / TILE_SIZE);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) return true;
      if (isSolidForBullets(grid[r][c])) return true;
    }
  }
  return false;
}

export function spawnMonkeyBomb(
  id: number,
  x: number,
  y: number,
  angle: number,
  upgraded: boolean,
  ownerPeerId?: string
): MonkeyBombEntity {
  const speed = 380;
  return {
    id,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    z: 18,
    vz: 145,
    fuse: MONKEY_FUSE_SEC,
    maxFuse: MONKEY_FUSE_SEC,
    lureRadius: MONKEY_LURE_RADIUS,
    landed: false,
    cymbalPhase: 0,
    upgraded,
    screamPlayed: false,
    ownerPeerId,
  };
}

export function updateMonkeyBombs(
  monkeys: MonkeyBombEntity[],
  dt: number,
  grid: readonly (readonly TileType[])[]
): MonkeyBombUpdateResult {
  const landed: MonkeyBombEntity[] = [];
  const screams: MonkeyBombEntity[] = [];
  const explosions: MonkeyBombUpdateResult['explosions'] = [];
  const safeDt = Math.max(0, dt);
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;

  for (let i = monkeys.length - 1; i >= 0; i--) {
    const m = monkeys[i];

    const nextX = m.x + m.vx * safeDt;
    if (isTileBlockedForMonkey(grid, rows, cols, nextX, m.y)) {
      m.vx = -m.vx * 0.45;
    } else {
      m.x = nextX;
    }

    const nextY = m.y + m.vy * safeDt;
    if (isTileBlockedForMonkey(grid, rows, cols, m.x, nextY)) {
      m.vy = -m.vy * 0.45;
    } else {
      m.y = nextY;
    }

    m.vz -= 540 * safeDt;
    m.z += m.vz * safeDt;
    if (m.z <= 0) {
      m.z = 0;
      if (!m.landed) {
        m.landed = true;
        landed.push(m);
      }
      if (Math.abs(m.vz) > 40) {
        m.vz = -m.vz * 0.32;
        m.vx *= 0.55;
        m.vy *= 0.55;
      } else {
        m.vz = 0;
        const friction = Math.exp(-8.0 * safeDt);
        m.vx *= friction;
        m.vy *= friction;
      }
    } else {
      const drag = Math.exp(-0.6 * safeDt);
      m.vx *= drag;
      m.vy *= drag;
    }

    const urgency = 1 + Math.max(0, 1 - m.fuse / m.maxFuse) * 2.1;
    m.cymbalPhase += safeDt * 7.5 * urgency;
    m.fuse -= safeDt;

    if (!m.screamPlayed && m.fuse <= 0.72) {
      m.screamPlayed = true;
      screams.push(m);
    }

    if (m.fuse <= 0) {
      monkeys.splice(i, 1);
      explosions.push({
        id: m.id,
        x: m.x,
        y: m.y,
        radius: MONKEY_BLAST_RADIUS,
        maxDamage: MONKEY_MAX_DAMAGE,
        upgraded: m.upgraded,
        ownerPeerId: m.ownerPeerId,
      });
    }
  }

  return { landed, screams, explosions };
}

export interface PingContextEntities {
  doors: readonly DoorEntity[];
  fuses: readonly FuseEntity[];
  perks: readonly PerkMachineEntity[];
  mysteryBoxSpots: readonly MysteryBoxSpot[];
  packAPunch: Readonly<PackAPunchMachineEntity>;
  zombies: readonly Zombie[];
}

export function resolveContextualPing(
  worldX: number,
  worldY: number,
  ctx: PingContextEntities
): { kind: TacticalPingKind; label: string; x: number; y: number } {
  const SNAP_RADIUS = 72;
  const SNAP_SQ = SNAP_RADIUS * SNAP_RADIUS;

  // 1. Bosses take highest tactical priority
  for (let i = 0; i < ctx.zombies.length; i++) {
    const z = ctx.zombies[i];
    if (!z.isBoss || z.hp <= 0) continue;
    const dSq = (z.x - worldX) ** 2 + (z.y - worldY) ** 2;
    if (dSq <= 95 * 95) {
      return {
        kind: 'BOSS',
        label: z.bossName ? `FOCUS: ${z.bossName}` : 'WARDEN BOSS!',
        x: z.x,
        y: z.y,
      };
    }
  }

  // 2. Uncollected Fuses
  for (let i = 0; i < ctx.fuses.length; i++) {
    const f = ctx.fuses[i];
    if (f.collected) continue;
    if ((f.x - worldX) ** 2 + (f.y - worldY) ** 2 <= SNAP_SQ) {
      return { kind: 'FUSE', label: f.label, x: f.x, y: f.y };
    }
  }

  // 3. Closed Doors
  for (let i = 0; i < ctx.doors.length; i++) {
    const d = ctx.doors[i];
    if (d.opened) continue;
    if ((d.x - worldX) ** 2 + (d.y - worldY) ** 2 <= 90 * 90) {
      return { kind: 'DOOR', label: `${d.label} (${d.cost} PTS)`, x: d.x, y: d.y };
    }
  }

  // 4. Pack-a-Punch
  if ((ctx.packAPunch.x - worldX) ** 2 + (ctx.packAPunch.y - worldY) ** 2 <= SNAP_SQ) {
    return { kind: 'PAP', label: 'PACK-A-PUNCH', x: ctx.packAPunch.x, y: ctx.packAPunch.y };
  }

  // 5. Mystery Box
  for (let i = 0; i < ctx.mysteryBoxSpots.length; i++) {
    const b = ctx.mysteryBoxSpots[i];
    if (!b.active) continue;
    if ((b.x - worldX) ** 2 + (b.y - worldY) ** 2 <= SNAP_SQ) {
      return { kind: 'BOX', label: 'MYSTERY BOX', x: b.x, y: b.y };
    }
  }

  // 6. Perk Machines
  for (let i = 0; i < ctx.perks.length; i++) {
    const p = ctx.perks[i];
    if ((p.x - worldX) ** 2 + (p.y - worldY) ** 2 <= SNAP_SQ) {
      return { kind: 'PERK', label: p.label, x: p.x, y: p.y };
    }
  }

  return { kind: 'LOCATION', label: 'REGROUP HERE', x: worldX, y: worldY };
}

export function updateTacticalPings(pings: TacticalPingEntity[], dt: number): void {
  const safeDt = Math.max(0, dt);
  for (let i = pings.length - 1; i >= 0; i--) {
    pings[i].life -= safeDt;
    if (pings[i].life <= 0) {
      pings.splice(i, 1);
    }
  }
}

export function spawnComicBurst(
  bursts: ComicBurstFx[],
  nextId: number,
  mode: ComicBurstMode,
  params: {
    x: number;
    y: number;
    text: string;
    fillColor: string;
    accentColor: string;
    peak: boolean;
    scale?: number;
  }
): number {
  if (mode === 'OFF') return nextId;
  if (mode === 'PEAK' && !params.peak) return nextId;

  // Throttle nearby bursts so screen stays super crisp
  if (bursts.length >= 12) {
    bursts.shift();
  }
  const jitterAngle = (Math.random() - 0.5) * 0.28;
  bursts.push({
    id: nextId,
    x: params.x + (Math.random() - 0.5) * 18,
    y: params.y - 18 + (Math.random() - 0.5) * 12,
    text: params.text,
    fillColor: params.fillColor,
    accentColor: params.accentColor,
    angle: jitterAngle,
    scale: params.scale ?? (params.peak ? 1.15 : 0.88),
    life: params.peak ? 0.82 : 0.56,
    maxLife: params.peak ? 0.82 : 0.56,
    peak: params.peak,
  });
  return nextId + 1;
}

export function updateComicAndElementalFx(
  bursts: ComicBurstFx[],
  arcs: ElementalArcFx[],
  rings: ShockwaveRingFx[],
  dt: number
): void {
  const safeDt = Math.max(0, dt);
  for (let i = bursts.length - 1; i >= 0; i--) {
    bursts[i].life -= safeDt;
    bursts[i].y -= 22 * safeDt;
    if (bursts[i].life <= 0) bursts.splice(i, 1);
  }
  for (let i = arcs.length - 1; i >= 0; i--) {
    arcs[i].life -= safeDt;
    if (arcs[i].life <= 0) arcs.splice(i, 1);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.life -= safeDt;
    const t = 1 - Math.max(0, r.life / Math.max(0.01, r.maxLife));
    r.radius = r.maxRadius * (0.18 + 0.82 * (1 - Math.pow(1 - t, 3)));
    if (r.life <= 0) rings.splice(i, 1);
  }
}

export function createBrownoutState(): BrownoutState {
  return {
    active: false,
    remaining: 0,
    duration: BROWNOUT_DURATION_SEC,
    intensity: 0,
    nextTriggerWave: 5,
    warningTimer: 0,
  };
}

export type BrownoutEvent = 'WARNING' | 'STARTED' | 'ENDED' | null;

export function maybeScheduleWaveBrownout(
  state: BrownoutState,
  wave: number,
  powerOn: boolean,
  isDogRound: boolean
): BrownoutEvent {
  if (!powerOn || isDogRound || state.active || state.warningTimer > 0) return null;
  if (wave >= state.nextTriggerWave) {
    state.warningTimer = BROWNOUT_WARNING_SEC;
    state.nextTriggerWave = wave + 5 + Math.floor(Math.random() * 2); // every 5–6 waves
    return 'WARNING';
  }
  return null;
}

export function updateBrownoutState(state: BrownoutState, dt: number): BrownoutEvent {
  const safeDt = Math.max(0, dt);

  if (state.warningTimer > 0) {
    state.warningTimer -= safeDt;
    // Slight flickering buildup before blackout hits
    state.intensity = Math.min(0.45, state.intensity + safeDt * 0.25);
    if (state.warningTimer <= 0) {
      state.warningTimer = 0;
      state.active = true;
      state.remaining = state.duration;
      return 'STARTED';
    }
    return null;
  }

  if (state.active) {
    state.remaining -= safeDt;
    state.intensity = Math.min(1, state.intensity + safeDt * 2.4);
    if (state.remaining <= 0) {
      state.active = false;
      state.remaining = 0;
      return 'ENDED';
    }
    return null;
  }

  if (state.intensity > 0) {
    state.intensity = Math.max(0, state.intensity - safeDt * 1.4);
  }
  return null;
}
