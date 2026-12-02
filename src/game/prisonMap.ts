import {
  IRONWOOD_COLS,
  IRONWOOD_HEIGHT,
  IRONWOOD_ROWS,
  IRONWOOD_TILE_SIZE,
  IRONWOOD_WIDTH,
  createIronwoodV2Layout,
} from './mapLayout';
import { COMIC_PALETTE } from './render/comicStyle';
import { CrateEntity, FireSource, SectorZone, Segment, SparkFixture, SpawnPoint } from './types';

export const TILE_SIZE = IRONWOOD_TILE_SIZE;
export const MAP_COLS = IRONWOOD_COLS;
export const MAP_ROWS = IRONWOOD_ROWS;
export const MAP_WIDTH = IRONWOOD_WIDTH;
export const MAP_HEIGHT = IRONWOOD_HEIGHT;

type MapTextureKey = 'concrete' | 'tile' | 'yard' | 'office' | 'generator' | 'wall';

const MAP_TEXTURE_URLS: Record<MapTextureKey, string> = {
  concrete: '/assets/lockdown/tex_floor_concrete.png',
  tile: '/assets/lockdown/tex_floor_tile.png',
  yard: '/assets/lockdown/tex_floor_yard.png',
  office: '/assets/lockdown/tex_floor_office.png',
  generator: '/assets/lockdown/tex_floor_generator.png',
  wall: '/assets/lockdown/tex_wall_comic.png',
};

const mapTextureImages: Partial<Record<MapTextureKey, HTMLImageElement>> = {};
const ctxPatternCache = new WeakMap<
  CanvasRenderingContext2D,
  Partial<Record<MapTextureKey, CanvasPattern | null>>
>();
let texturesLoadStarted = false;
let texturesSettled = false;
let texturesPending = 0;
const textureLoadedListeners = new Set<() => void>();

/**
 * Preloads the 6 AI-generated seamless comic textures for Ironwood Penitentiary.
 * Safe to call multiple times; invokes `onLoaded` once all 6 images finish (load or error).
 */
export function loadLockdownMapTextures(onLoaded: () => void): void {
  if (typeof Image === 'undefined') return;
  if (texturesSettled) {
    onLoaded();
    return;
  }

  textureLoadedListeners.add(onLoaded);
  if (texturesLoadStarted) return;

  texturesLoadStarted = true;
  const entries = Object.entries(MAP_TEXTURE_URLS) as Array<[MapTextureKey, string]>;
  texturesPending = entries.length;

  for (const [key, url] of entries) {
    const img = new Image();
    mapTextureImages[key] = img;
    let settled = false;

    const handleSettled = () => {
      if (settled) return;
      settled = true;
      texturesPending -= 1;
      if (texturesPending <= 0) {
        texturesSettled = true;
        const callbacks = Array.from(textureLoadedListeners);
        textureLoadedListeners.clear();
        for (const cb of callbacks) {
          cb();
        }
      }
    };

    img.onload = handleSettled;
    img.onerror = handleSettled;
    img.src = url;
  }
}

function getMapTexturePattern(
  ctx: CanvasRenderingContext2D,
  key: MapTextureKey
): CanvasPattern | null {
  const img = mapTextureImages[key];
  if (!img || !img.complete || img.naturalWidth <= 0) return null;

  let cache = ctxPatternCache.get(ctx);
  if (!cache) {
    cache = {};
    ctxPatternCache.set(ctx, cache);
  }

  if (key in cache) {
    return cache[key] ?? null;
  }

  const pattern = ctx.createPattern(img, 'repeat');
  cache[key] = pattern;
  return pattern;
}

export const enum TileType {
  FLOOR_CONCRETE = 0,
  FLOOR_CELL = 1,
  FLOOR_SHOWER = 2,
  FLOOR_MESS = 3,
  FLOOR_ROTUNDA = 4,
  WALL_CONCRETE = 5,
  WALL_BARS_H = 6,
  WALL_BARS_V = 7,
  PILLAR = 8,
  TABLE_LOW = 9,
  FLOOR_YARD = 10,
  FLOOR_OFFICE = 11,
  FLOOR_GENERATOR = 12,
  WALL_CRACKED = 13,
}

export interface PrisonMapData {
  grid: TileType[][];
  segments: Segment[];
  crates: CrateEntity[];
  spawns: SpawnPoint[];
  sectors: SectorZone[];
  sparks: SparkFixture[];
  fires: FireSource[];
  playerStart: { x: number; y: number };
  mapCanvas: HTMLCanvasElement;
}

/** Deterministic PRNG for consistent weathered concrete cracks & stains */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tileSeed(c: number, r: number): number {
  return ((r * 73856093) ^ (c * 19349663) ^ 0x9e3779b9) >>> 0;
}

export function isSolidForMovement(tile: TileType): boolean {
  return (
    tile === TileType.WALL_CONCRETE ||
    tile === TileType.WALL_BARS_H ||
    tile === TileType.WALL_BARS_V ||
    tile === TileType.PILLAR ||
    tile === TileType.TABLE_LOW ||
    tile === TileType.WALL_CRACKED
  );
}

export function isSolidForBullets(tile: TileType): boolean {
  return (
    tile === TileType.WALL_CONCRETE ||
    tile === TileType.PILLAR ||
    tile === TileType.WALL_BARS_H ||
    tile === TileType.WALL_BARS_V ||
    tile === TileType.WALL_CRACKED
  );
}

export function isOpaqueWall(tile: TileType): boolean {
  return (
    tile === TileType.WALL_CONCRETE ||
    tile === TileType.PILLAR ||
    tile === TileType.WALL_CRACKED
  );
}

/** Returns true if any bullet-blocking wall tile lies along the segment (x0, y0) -> (x1, y1) */
export function hasWallBetween(
  grid: TileType[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / 6));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + dx * t;
    const py = y0 + dy * t;
    const c = Math.floor(px / TILE_SIZE);
    const r = Math.floor(py / TILE_SIZE);
    if (c < 0 || c >= MAP_COLS || r < 0 || r >= MAP_ROWS) return true;
    if (isSolidForBullets(grid[r][c])) return true;
  }
  return false;
}

function buildGrid(): TileType[][] {
  const grid: TileType[][] = Array.from({ length: MAP_ROWS }, () =>
    Array.from({ length: MAP_COLS }, () => TileType.FLOOR_CONCRETE)
  );

  const fill = (c0: number, r0: number, c1: number, r1: number, t: TileType) => {
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        if (r >= 0 && r < MAP_ROWS && c >= 0 && c < MAP_COLS) {
          grid[r][c] = t;
        }
      }
    }
  };

  // --- 1. BASE FLOORS ---
  fill(1, 1, 74, 52, TileType.FLOOR_CONCRETE);

  // Infirmary & Showers floor (c=5..27, r=4..29)
  fill(5, 4, 27, 29, TileType.FLOOR_SHOWER);

  // Exercise Courtyard floor (c=1..27, r=31..48), leaving South spawn corridor (r=50..52, c=5..27) as FLOOR_CONCRETE
  fill(1, 31, 27, 48, TileType.FLOOR_YARD);

  // Smuggler's Tunnel secret room floor (c=5..10, r=31..34)
  fill(5, 31, 10, 34, TileType.FLOOR_CONCRETE);

  // North Cellblock A main floor & cell interiors
  fill(25, 7, 50, 19, TileType.FLOOR_CONCRETE);
  fill(25, 1, 50, 5, TileType.FLOOR_CELL);

  // Central Rotunda floor
  fill(29, 21, 46, 33, TileType.FLOOR_ROTUNDA);

  // Warden's Office & Armory floor + Safe Room floor
  fill(52, 5, 66, 19, TileType.FLOOR_OFFICE);
  fill(68, 5, 74, 19, TileType.FLOOR_OFFICE);

  // Mess Hall & Kitchen floor
  fill(48, 21, 70, 35, TileType.FLOOR_MESS);

  // Generator Sublevel floor
  fill(48, 37, 74, 48, TileType.FLOOR_GENERATOR);

  // Containment Vault inner chamber floor
  fill(33, 45, 42, 48, TileType.FLOOR_ROTUNDA);

  // --- 2. OUTER PERIMETER ---
  fill(0, 0, MAP_COLS - 1, 0, TileType.WALL_CONCRETE);
  fill(0, MAP_ROWS - 1, MAP_COLS - 1, MAP_ROWS - 1, TileType.WALL_CONCRETE);
  fill(0, 0, 0, MAP_ROWS - 1, TileType.WALL_CONCRETE);
  fill(MAP_COLS - 1, 0, MAP_COLS - 1, MAP_ROWS - 1, TileType.WALL_CONCRETE);

  // --- 3. NORTH CELLBLOCK A (c=24..51, r=1..19) ---
  const cellDividers = [24, 28, 33, 38, 43, 47, 51];
  for (const col of cellDividers) {
    fill(col, 1, col, 6, TileType.WALL_CONCRETE);
  }
  // West & East Cellblock A corridor walls
  fill(24, 7, 24, 19, TileType.WALL_CONCRETE);
  fill(51, 7, 51, 19, TileType.WALL_CONCRETE);

  // Cell bars along r=6 with 6 breached cell openings matching mapLayout.ts
  fill(25, 6, 27, 6, TileType.WALL_BARS_H);
  grid[6][26] = TileType.FLOOR_CONCRETE;

  fill(29, 6, 32, 6, TileType.WALL_BARS_H);
  grid[6][30] = TileType.FLOOR_CONCRETE;
  grid[6][31] = TileType.FLOOR_CONCRETE;

  fill(34, 6, 37, 6, TileType.WALL_BARS_H);
  grid[6][35] = TileType.FLOOR_CONCRETE;
  grid[6][36] = TileType.FLOOR_CONCRETE;

  fill(39, 6, 42, 6, TileType.WALL_BARS_H);
  grid[6][40] = TileType.FLOOR_CONCRETE;
  grid[6][41] = TileType.FLOOR_CONCRETE;

  fill(44, 6, 46, 6, TileType.WALL_BARS_H);
  grid[6][45] = TileType.FLOOR_CONCRETE;

  fill(48, 6, 50, 6, TileType.WALL_BARS_H);
  grid[6][49] = TileType.FLOOR_CONCRETE;

  // Doors out of North Cellblock A (door_north_west & door_north_east)
  fill(24, 12, 24, 15, TileType.FLOOR_CONCRETE);
  fill(51, 12, 51, 15, TileType.FLOOR_CONCRETE);

  // Seal r=20 between North Cellblock A and Infirmary West pocket (c=24..27) so progression doors aren't bypassed
  fill(24, 20, 27, 20, TileType.WALL_CONCRETE);

  // --- 4. CENTRAL ROTUNDA (c=28..47, r=20..34) ---
  fill(28, 20, 47, 20, TileType.WALL_CONCRETE);
  fill(28, 34, 47, 34, TileType.WALL_CONCRETE);
  fill(28, 20, 28, 34, TileType.WALL_CONCRETE);
  fill(47, 20, 47, 34, TileType.WALL_CONCRETE);

  // Central North open archway & South/West/East door openings
  fill(36, 20, 39, 20, TileType.FLOOR_ROTUNDA);
  fill(36, 34, 39, 34, TileType.FLOOR_ROTUNDA);
  fill(28, 25, 28, 28, TileType.FLOOR_ROTUNDA);
  fill(47, 25, 47, 28, TileType.FLOOR_ROTUNDA);

  // Observation bars on Rotunda walls
  fill(31, 20, 33, 20, TileType.WALL_BARS_H);
  fill(42, 20, 44, 20, TileType.WALL_BARS_H);
  fill(31, 34, 33, 34, TileType.WALL_BARS_H);
  fill(42, 34, 44, 34, TileType.WALL_BARS_H);

  fill(28, 22, 28, 23, TileType.WALL_BARS_V);
  fill(28, 30, 28, 31, TileType.WALL_BARS_V);
  fill(47, 22, 47, 23, TileType.WALL_BARS_V);
  fill(47, 30, 47, 31, TileType.WALL_BARS_V);

  // 4 Rotunda guard pillars
  grid[24][33] = TileType.PILLAR;
  grid[24][42] = TileType.PILLAR;
  grid[30][33] = TileType.PILLAR;
  grid[30][42] = TileType.PILLAR;

  // --- 5. INFIRMARY & SHOWERS (c=1..27, r=1..29) ---
  // North dead-space block above Infirmary & West spawn corridor
  fill(1, 1, 23, 3, TileType.WALL_CONCRETE);

  // West spawn corridor (c=1..3, r=4..29) separated by barred wall c=4 with 3 breaches
  fill(4, 4, 4, 29, TileType.WALL_BARS_V);
  grid[8][4] = TileType.FLOOR_SHOWER;
  grid[15][4] = TileType.FLOOR_SHOWER;
  grid[23][4] = TileType.FLOOR_SHOWER;

  // Interior shower partitions & benches
  fill(12, 10, 12, 13, TileType.WALL_CONCRETE);
  fill(12, 18, 12, 21, TileType.WALL_CONCRETE);
  fill(16, 11, 18, 11, TileType.TABLE_LOW);
  fill(16, 22, 18, 22, TileType.TABLE_LOW);

  // South wall separating Infirmary & Courtyard (r=30, c=1..27)
  fill(1, 30, 27, 30, TileType.WALL_CONCRETE);
  fill(15, 30, 18, 30, TileType.FLOOR_CONCRETE); // door_infirmary_yard
  fill(6, 30, 8, 30, TileType.WALL_CRACKED); // secret_wall_tunnel

  // --- 6. SMUGGLER'S TUNNEL SECRET (c=5..10, r=31..34) ---
  fill(4, 31, 4, 35, TileType.WALL_CONCRETE);
  fill(11, 31, 11, 35, TileType.WALL_CONCRETE);
  fill(4, 35, 11, 35, TileType.WALL_CONCRETE);

  // --- 7. EXERCISE COURTYARD (c=1..27, r=31..52) ---
  // Seal West side of South spawn corridor so yard spawns must use the 4 breaches on r=49
  fill(1, 49, 4, 52, TileType.WALL_CONCRETE);

  // South breach wall along r=49, c=5..27 (concrete framing + iron bars + 4 breach openings)
  fill(5, 49, 27, 49, TileType.WALL_BARS_H);
  grid[49][5] = TileType.WALL_CONCRETE;
  grid[49][11] = TileType.WALL_CONCRETE;
  grid[49][16] = TileType.WALL_CONCRETE;
  grid[49][22] = TileType.WALL_CONCRETE;
  grid[49][27] = TileType.WALL_CONCRETE;
  grid[49][8] = TileType.FLOOR_YARD;
  grid[49][13] = TileType.FLOOR_YARD;
  grid[49][19] = TileType.FLOOR_YARD;
  grid[49][24] = TileType.FLOOR_YARD;

  // East Courtyard wall (c=28, r=35..52) with door_south_yard (r=38..41)
  fill(28, 35, 28, 52, TileType.WALL_CONCRETE);
  fill(28, 38, 28, 41, TileType.FLOOR_YARD);

  // Central watchtower (mirador) & yard benches
  fill(15, 40, 16, 41, TileType.PILLAR);
  fill(11, 43, 12, 43, TileType.TABLE_LOW);
  fill(20, 43, 21, 43, TileType.TABLE_LOW);

  // --- 8. WARDEN'S OFFICE & ARMORY (c=52..74, r=1..19) & SAFE ROOM ---
  // Concrete block behind Safe Room top-right (c=67..74, r=1..4)
  fill(67, 1, 74, 4, TileType.WALL_CONCRETE);

  // Breach wall on r=4, c=52..66 with 2 breaches (c=56, c=62)
  fill(52, 4, 66, 4, TileType.WALL_BARS_H);
  grid[4][52] = TileType.WALL_CONCRETE;
  grid[4][59] = TileType.WALL_CONCRETE;
  grid[4][66] = TileType.WALL_CONCRETE;
  grid[4][56] = TileType.FLOOR_OFFICE;
  grid[4][62] = TileType.FLOOR_OFFICE;

  // Warden's Safe Room enclosure (c=68..74, r=5..14)
  fill(67, 4, 67, 15, TileType.WALL_CONCRETE);
  fill(67, 8, 67, 10, TileType.WALL_CRACKED); // secret_wall_warden
  fill(67, 15, 74, 15, TileType.WALL_CONCRETE);

  // Office desks
  fill(56, 10, 58, 10, TileType.TABLE_LOW);

  // South wall r=20, c=48..74 separating Warden/North Cellblock East from Mess Hall
  fill(48, 20, 74, 20, TileType.WALL_CONCRETE);
  fill(59, 20, 62, 20, TileType.FLOOR_CONCRETE); // door_warden_mess

  // --- 9. MESS HALL & KITCHEN (c=48..74, r=21..35) ---
  // East spawn corridor (c=72..74, r=21..35) behind c=71 breach wall
  fill(71, 21, 71, 35, TileType.WALL_BARS_V);
  grid[21][71] = TileType.WALL_CONCRETE;
  grid[28][71] = TileType.WALL_CONCRETE;
  grid[35][71] = TileType.WALL_CONCRETE;
  grid[25][71] = TileType.FLOOR_MESS;
  grid[31][71] = TileType.FLOOR_MESS;

  // South wall r=36, c=48..74 with door_mess_generator (c=59..62)
  fill(48, 36, 74, 36, TileType.WALL_CONCRETE);
  fill(59, 36, 62, 36, TileType.FLOOR_CONCRETE);

  // Cafeteria tables
  fill(54, 24, 58, 24, TileType.TABLE_LOW);
  fill(54, 31, 58, 31, TileType.TABLE_LOW);
  fill(63, 26, 63, 29, TileType.TABLE_LOW);

  // --- 10. GENERATOR SUBLEVEL (c=48..74, r=37..52) ---
  // West wall c=47, r=35..52 with door_south_generator (r=38..41)
  fill(47, 35, 47, 52, TileType.WALL_CONCRETE);
  fill(47, 38, 47, 41, TileType.FLOOR_GENERATOR);

  // South breach wall r=49, c=48..74 with 2 breaches (c=55, c=66)
  fill(48, 49, 74, 49, TileType.WALL_BARS_H);
  grid[49][48] = TileType.WALL_CONCRETE;
  grid[49][60] = TileType.WALL_CONCRETE;
  grid[49][61] = TileType.WALL_CONCRETE;
  grid[49][74] = TileType.WALL_CONCRETE;
  grid[49][55] = TileType.FLOOR_GENERATOR;
  grid[49][66] = TileType.FLOOR_GENERATOR;

  // 4 Generator turbine pillars
  grid[42][57] = TileType.PILLAR;
  grid[42][65] = TileType.PILLAR;
  grid[46][57] = TileType.PILLAR;
  grid[46][65] = TileType.PILLAR;

  // --- 11. CONTAINMENT VAULT (c=29..46, r=35..52) ---
  // Solid concrete framing around & behind the inner Vault chamber
  fill(32, 44, 32, 52, TileType.WALL_CONCRETE);
  fill(43, 44, 43, 52, TileType.WALL_CONCRETE);
  fill(32, 49, 43, 52, TileType.WALL_CONCRETE);

  // Vault facade r=44, c=33..42 with vaultDoor opening (c=36..39)
  fill(33, 44, 42, 44, TileType.WALL_CONCRETE);
  fill(36, 44, 39, 44, TileType.FLOOR_ROTUNDA);

  // Lateral flanking breach walls r=49 on c=29..31 & c=44..46
  fill(29, 49, 31, 49, TileType.WALL_BARS_H);
  grid[49][29] = TileType.WALL_CONCRETE;
  grid[49][31] = TileType.WALL_CONCRETE;
  grid[49][30] = TileType.FLOOR_CONCRETE;

  fill(44, 49, 46, 49, TileType.WALL_BARS_H);
  grid[49][44] = TileType.WALL_CONCRETE;
  grid[49][46] = TileType.WALL_CONCRETE;
  grid[49][45] = TileType.FLOOR_CONCRETE;

  return grid;
}

/**
 * Extracts merged line segments for solid walls + individual thin iron bar occluders
 * so 2D raycasting casts razor-sharp shadows behind concrete walls AND striped jail-bar shadows!
 */
function extractOccluderSegments(grid: TileType[][]): Segment[] {
  const segments: Segment[] = [];

  // 1. Horizontal top/bottom edges of opaque walls (merged across adjacent columns)
  for (let r = 0; r < MAP_ROWS; r++) {
    let startC = -1;
    for (let c = 0; c <= MAP_COLS; c++) {
      const needsEdge =
        c < MAP_COLS && isOpaqueWall(grid[r][c]) && (r === 0 || !isOpaqueWall(grid[r - 1][c]));
      if (needsEdge && startC === -1) startC = c;
      if (!needsEdge && startC !== -1) {
        segments.push({
          ax: startC * TILE_SIZE,
          ay: r * TILE_SIZE,
          bx: c * TILE_SIZE,
          by: r * TILE_SIZE,
          isBar: false,
        });
        startC = -1;
      }
    }

    startC = -1;
    for (let c = 0; c <= MAP_COLS; c++) {
      const needsEdge =
        c < MAP_COLS &&
        isOpaqueWall(grid[r][c]) &&
        (r === MAP_ROWS - 1 || !isOpaqueWall(grid[r + 1][c]));
      if (needsEdge && startC === -1) startC = c;
      if (!needsEdge && startC !== -1) {
        segments.push({
          ax: startC * TILE_SIZE,
          ay: (r + 1) * TILE_SIZE,
          bx: c * TILE_SIZE,
          by: (r + 1) * TILE_SIZE,
          isBar: false,
        });
        startC = -1;
      }
    }
  }

  // 2. Vertical left/right edges of opaque walls (merged across adjacent rows)
  for (let c = 0; c < MAP_COLS; c++) {
    let startR = -1;
    for (let r = 0; r <= MAP_ROWS; r++) {
      const needsEdge =
        r < MAP_ROWS && isOpaqueWall(grid[r][c]) && (c === 0 || !isOpaqueWall(grid[r][c - 1]));
      if (needsEdge && startR === -1) startR = r;
      if (!needsEdge && startR !== -1) {
        segments.push({
          ax: c * TILE_SIZE,
          ay: startR * TILE_SIZE,
          bx: c * TILE_SIZE,
          by: r * TILE_SIZE,
          isBar: false,
        });
        startR = -1;
      }
    }

    startR = -1;
    for (let r = 0; r <= MAP_ROWS; r++) {
      const needsEdge =
        r < MAP_ROWS &&
        isOpaqueWall(grid[r][c]) &&
        (c === MAP_COLS - 1 || !isOpaqueWall(grid[r][c + 1]));
      if (needsEdge && startR === -1) startR = r;
      if (!needsEdge && startR !== -1) {
        segments.push({
          ax: (c + 1) * TILE_SIZE,
          ay: startR * TILE_SIZE,
          bx: (c + 1) * TILE_SIZE,
          by: r * TILE_SIZE,
          isBar: false,
        });
        startR = -1;
      }
    }
  }

  // 3. Iron cell bars: 3 thin shadow-casting posts per tile so light slices cleanly between bars!
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const t = grid[r][c];
      if (t === TileType.WALL_BARS_H) {
        const cy = r * TILE_SIZE + TILE_SIZE * 0.5;
        const barWidth = 5;
        for (const frac of [0.22, 0.5, 0.78]) {
          const cx = c * TILE_SIZE + TILE_SIZE * frac;
          segments.push({
            ax: cx - barWidth * 0.5,
            ay: cy,
            bx: cx + barWidth * 0.5,
            by: cy,
            isBar: true,
          });
        }
      } else if (t === TileType.WALL_BARS_V) {
        const cx = c * TILE_SIZE + TILE_SIZE * 0.5;
        const barHeight = 5;
        for (const frac of [0.22, 0.5, 0.78]) {
          const cy = r * TILE_SIZE + TILE_SIZE * frac;
          segments.push({
            ax: cx,
            ay: cy - barHeight * 0.5,
            bx: cx,
            by: cy + barHeight * 0.5,
            isBar: true,
          });
        }
      }
    }
  }

  return segments;
}

/**
 * Rebuilds raycasting & lighting occluder segments from an updated tile grid
 * (e.g. after purchasing a door, unlocking the vault, or blasting a cracked wall).
 */
export function rebuildOccluderSegments(grid: TileType[][]): Segment[] {
  return extractOccluderSegments(grid);
}

function compositeTilePattern(
  ctx: CanvasRenderingContext2D,
  key: MapTextureKey,
  x: number,
  y: number,
  alpha: number,
  tintColor?: string
): boolean {
  const pat = getMapTexturePattern(ctx, key);
  if (pat) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pat;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.restore();
  }
  if (tintColor) {
    ctx.fillStyle = tintColor;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
  }
  return pat !== null;
}

function inferNeighborFloorTile(grid: TileType[][], c: number, r: number): TileType {
  for (const [dc, dr] of [
    [0, -1],
    [-1, 0],
    [1, 0],
    [0, 1],
  ]) {
    const nc = c + dc;
    const nr = r + dr;
    if (nc >= 0 && nc < MAP_COLS && nr >= 0 && nr < MAP_ROWS) {
      const nt = grid[nr][nc];
      if (!isOpaqueWall(nt)) return nt;
    }
  }
  return TileType.FLOOR_CONCRETE;
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  t: TileType,
  c: number,
  r: number,
  rand: () => number
): void {
  const x = c * TILE_SIZE;
  const y = r * TILE_SIZE;
  const jitter = (rand() - 0.5) * 11;

  if (
    t === TileType.FLOOR_CONCRETE ||
    t === TileType.WALL_BARS_H ||
    t === TileType.WALL_BARS_V
  ) {
    const v = Math.round(45 + jitter);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 8})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    compositeTilePattern(ctx, 'concrete', x, y, 0.62, 'rgba(18, 24, 32, 0.16)');
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  } else if (t === TileType.FLOOR_ROTUNDA) {
    const v = Math.round(50 + jitter * 0.85);
    ctx.fillStyle = `rgb(${v + 2}, ${v + 5}, ${v + 7})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    compositeTilePattern(ctx, 'concrete', x, y, 0.64, 'rgba(218, 152, 58, 0.14)');
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.58)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  } else if (t === TileType.FLOOR_CELL) {
    const v = Math.round(34 + jitter * 0.7);
    ctx.fillStyle = `rgb(${v}, ${v + 3}, ${v + 6})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    compositeTilePattern(ctx, 'concrete', x, y, 0.58, 'rgba(10, 14, 20, 0.24)');
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  } else if (t === TileType.FLOOR_SHOWER) {
    const sub = TILE_SIZE / 2;
    for (let sr = 0; sr < 2; sr++) {
      for (let sc = 0; sc < 2; sc++) {
        const tv = Math.round(54 + (rand() - 0.5) * 11);
        ctx.fillStyle = `rgb(${tv - 4}, ${tv + 5}, ${tv + 7})`;
        ctx.fillRect(x + sc * sub, y + sr * sub, sub, sub);
        ctx.strokeStyle = 'rgba(8, 10, 12, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(x + sc * sub + 0.5, y + sr * sub + 0.5, sub - 1, sub - 1);
      }
    }
    compositeTilePattern(ctx, 'tile', x, y, 0.64, 'rgba(48, 108, 124, 0.11)');
    if (
      (c === 8 && r === 12) ||
      (c === 8 && r === 20) ||
      (c === 17 && r === 15) ||
      (c === 21 && r === 24)
    ) {
      ctx.fillStyle = '#0e1114';
      ctx.fillRect(x + 15, y + 15, 22, 22);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 15, y + 15, 22, 22);
      ctx.strokeStyle = '#5c4434';
      ctx.lineWidth = 1.8;
      for (let g = 19; g <= 33; g += 4) {
        ctx.beginPath();
        ctx.moveTo(x + 17, y + g);
        ctx.lineTo(x + 35, y + g);
        ctx.stroke();
      }
    }
  } else if (t === TileType.FLOOR_MESS || t === TileType.TABLE_LOW) {
    const checker = (c + r) % 2 === 0;
    const base = checker ? 56 : 41;
    const tv = Math.round(base + jitter * 0.6);
    ctx.fillStyle = `rgb(${tv + 2}, ${tv + 2}, ${tv - 2})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    compositeTilePattern(
      ctx,
      'tile',
      x,
      y,
      0.62,
      checker ? 'rgba(88, 102, 68, 0.14)' : 'rgba(54, 64, 46, 0.22)'
    );
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  } else if (t === TileType.FLOOR_YARD) {
    // Nocturnal prison yard asphalt / coarse gravel with crisp comic pebbles & inked joints
    const v = Math.round(31 + jitter * 0.75);
    ctx.fillStyle = `rgb(${v}, ${v + 4}, ${v + 9})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Subtle gravel / aggregate speckles
    for (let k = 0; k < 5; k++) {
      const px = x + 4 + rand() * (TILE_SIZE - 8);
      const py = y + 4 + rand() * (TILE_SIZE - 8);
      const size = 1.4 + rand() * 1.8;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 108, 124, 0.24)' : 'rgba(6, 8, 12, 0.45)';
      ctx.fillRect(px, py, size, size);
    }

    compositeTilePattern(ctx, 'yard', x, y, 0.68, 'rgba(20, 44, 88, 0.22)');

    // Coarse asphalt expansion seam
    ctx.strokeStyle = 'rgba(7, 8, 12, 0.42)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  } else if (t === TileType.FLOOR_OFFICE) {
    // Warm-dark wooden parquet planks with cel-shaded board tone & deep comic ink joints
    const plankH = TILE_SIZE / 4;
    for (let p = 0; p < 4; p++) {
      const py = y + p * plankH;
      const tone = Math.round(52 + (rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${tone + 18}, ${tone}, ${Math.max(16, tone - 15)})`;
      ctx.fillRect(x, py, TILE_SIZE, plankH);

      // Cel-shaded bevel highlight along top of plank
      ctx.fillStyle = 'rgba(246, 216, 168, 0.08)';
      ctx.fillRect(x, py + 1, TILE_SIZE, 2);

      // Subtle wood grain line
      ctx.strokeStyle = 'rgba(20, 12, 8, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gy = py + 5 + rand() * 4;
      ctx.moveTo(x + 3, gy);
      ctx.lineTo(x + TILE_SIZE - 3, gy + (rand() - 0.5) * 2);
      ctx.stroke();

      // Plank horizontal ink seam
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, py + plankH);
      ctx.lineTo(x + TILE_SIZE, py + plankH);
      ctx.stroke();

      // Staggered vertical plank end joint
      const jointX = x + ((c * 19 + p * 17) % 32) + 10;
      ctx.beginPath();
      ctx.moveTo(jointX, py);
      ctx.lineTo(jointX, py + plankH);
      ctx.stroke();
    }
    compositeTilePattern(ctx, 'office', x, y, 0.68, 'rgba(84, 42, 18, 0.12)');
  } else if (t === TileType.FLOOR_GENERATOR) {
    // Industrial steel catwalk grating with inked rivets and yellow/black hazard trim on perimeter
    const v = Math.round(42 + jitter * 0.6);
    ctx.fillStyle = `rgb(${v - 4}, ${v + 1}, ${v + 6})`;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Recessed grating slots
    ctx.fillStyle = '#12161b';
    const pad = 6;
    const cols = 3;
    const rows = 3;
    const cellW = (TILE_SIZE - pad * 2) / cols;
    const cellH = (TILE_SIZE - pad * 2) / rows;
    for (let gr = 0; gr < rows; gr++) {
      for (let gc = 0; gc < cols; gc++) {
        const sx = x + pad + gc * cellW + 2;
        const sy = y + pad + gr * cellH + 2;
        ctx.fillRect(sx, sy, cellW - 4, cellH - 4);
        ctx.strokeStyle = 'rgba(168, 184, 200, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx, sy, cellW - 4, cellH - 4);
      }
    }

    compositeTilePattern(ctx, 'generator', x, y, 0.68, 'rgba(16, 22, 28, 0.14)');

    // Corner rivets & heavy ink plate border
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x + 0.8, y + 0.8, TILE_SIZE - 1.6, TILE_SIZE - 1.6);
    ctx.fillStyle = '#7c8894';
    for (const [rx, ry] of [
      [x + 4, y + 4],
      [x + TILE_SIZE - 4, y + 4],
      [x + 4, y + TILE_SIZE - 4],
      [x + TILE_SIZE - 4, y + TILE_SIZE - 4],
    ]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Yellow/black industrial hazard stripe along north/west edges of generator floor
    if (r === 37 || c === 48) {
      ctx.save();
      ctx.beginPath();
      if (r === 37) ctx.rect(x, y, TILE_SIZE, 9);
      else ctx.rect(x, y, 9, TILE_SIZE);
      ctx.clip();
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = COMIC_PALETTE.inkDeep;
      for (let s = -TILE_SIZE; s < TILE_SIZE * 2; s += 12) {
        ctx.beginPath();
        ctx.moveTo(x + s, y);
        ctx.lineTo(x + s + 6, y);
        ctx.lineTo(x + s - 10, y + TILE_SIZE);
        ctx.lineTo(x + s - 16, y + TILE_SIZE);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.6;
      if (r === 37) ctx.strokeRect(x, y, TILE_SIZE, 9);
      else ctx.strokeRect(x, y, 9, TILE_SIZE);
    }
  }

  // Comic-inked surface wear details on floor tiles
  if (!isOpaqueWall(t)) {
    if (rand() < 0.16) {
      const stainR = 10 + rand() * 17;
      const sx = x + rand() * TILE_SIZE;
      const sy = y + rand() * TILE_SIZE;
      const grad = ctx.createRadialGradient(sx, sy, 1, sx, sy, stainR);
      grad.addColorStop(0, 'rgba(10, 13, 16, 0.36)');
      grad.addColorStop(0.75, 'rgba(10, 13, 16, 0.16)');
      grad.addColorStop(1, 'rgba(10, 13, 16, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, stainR, 0, Math.PI * 2);
      ctx.fill();
    }

    if (rand() < 0.24) {
      let cx = x + 6 + rand() * (TILE_SIZE - 12);
      let cy = y + 6 + rand() * (TILE_SIZE - 12);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const steps = 2 + Math.floor(rand() * 3);
      for (let s = 0; s < steps; s++) {
        cx += (rand() - 0.5) * 16;
        cy += (rand() - 0.5) * 16;
        ctx.lineTo(cx, cy);
      }
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.62)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    if (rand() < 0.12) {
      const hx = x + 8 + rand() * 26;
      const hy = y + 8 + rand() * 26;
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.28)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        ctx.moveTo(hx + k * 4, hy);
        ctx.lineTo(hx + k * 4 + 5, hy + 5);
      }
      ctx.stroke();
    }
  }
}

function drawWallAmbientOcclusion(
  ctx: CanvasRenderingContext2D,
  grid: TileType[][],
  c: number,
  r: number
): void {
  if (r <= 0 || r >= MAP_ROWS - 1 || c <= 0 || c >= MAP_COLS - 1) return;
  if (isOpaqueWall(grid[r][c])) return;

  const x = c * TILE_SIZE;
  const y = r * TILE_SIZE;
  const upTile = grid[r - 1][c];
  const downTile = grid[r + 1][c];
  const leftTile = grid[r][c - 1];
  const rightTile = grid[r][c + 1];
  const upLeftTile = grid[r - 1][c - 1];

  const wallUp = isOpaqueWall(upTile);
  const wallDown = isOpaqueWall(downTile);
  const wallLeft = isOpaqueWall(leftTile);
  const wallRight = isOpaqueWall(rightTile);
  const wallUpLeft = isOpaqueWall(upLeftTile);

  if (wallUp) {
    const g = ctx.createLinearGradient(x, y, x, y + 15);
    g.addColorStop(0, 'rgba(5, 4, 6, 0.56)');
    g.addColorStop(1, 'rgba(5, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, TILE_SIZE, 15);
  }
  if (wallDown) {
    const g = ctx.createLinearGradient(x, y + TILE_SIZE, x, y + TILE_SIZE - 13);
    g.addColorStop(0, 'rgba(5, 4, 6, 0.44)');
    g.addColorStop(1, 'rgba(5, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y + TILE_SIZE - 13, TILE_SIZE, 13);
  }
  if (wallLeft) {
    const g = ctx.createLinearGradient(x, y, x + 15, y);
    g.addColorStop(0, 'rgba(5, 4, 6, 0.50)');
    g.addColorStop(1, 'rgba(5, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, 15, TILE_SIZE);
  }
  if (wallRight) {
    const g = ctx.createLinearGradient(x + TILE_SIZE, y, x + TILE_SIZE - 13, y);
    g.addColorStop(0, 'rgba(5, 4, 6, 0.42)');
    g.addColorStop(1, 'rgba(5, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x + TILE_SIZE - 13, y, 13, TILE_SIZE);
  }

  // Directional 7px south-east graphic-novel drop-shadow from WALL_CONCRETE, WALL_CRACKED, & PILLAR
  const upDepth = wallUp ? (upTile === TileType.PILLAR ? 5 : 7) : 0;
  const leftDepth = wallLeft ? (leftTile === TileType.PILLAR ? 5 : 7) : 0;
  const upLeftDepth = wallUpLeft ? (upLeftTile === TileType.PILLAR ? 5 : 7) : 0;

  if (upDepth > 0 || leftDepth > 0 || upLeftDepth > 0) {
    ctx.fillStyle = 'rgba(7, 5, 5, 0.56)';
    if (upDepth > 0) {
      const startX = upTile === TileType.PILLAR && !wallUpLeft ? x + 9 : x;
      ctx.fillRect(startX, y, TILE_SIZE - (startX - x), upDepth);
    }
    if (leftDepth > 0) {
      const startY =
        leftTile === TileType.PILLAR && !wallUpLeft ? Math.max(y + 9, y + upDepth) : y + upDepth;
      const h = TILE_SIZE - (startY - y);
      if (h > 0) {
        ctx.fillRect(x, startY, leftDepth, h);
      }
    }
    if (upDepth === 0 && leftDepth === 0 && upLeftDepth > 0) {
      ctx.fillRect(x, y, upLeftDepth, upLeftDepth);
    }
  }
}

function drawWallOrObstacleTile(
  ctx: CanvasRenderingContext2D,
  grid: TileType[][],
  c: number,
  r: number
): void {
  const t = grid[r][c];
  const x = c * TILE_SIZE;
  const y = r * TILE_SIZE;

  if (t === TileType.WALL_CONCRETE) {
    ctx.fillStyle = '#14181c';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    compositeTilePattern(ctx, 'wall', x, y, 0.72, 'rgba(8, 10, 14, 0.24)');

    const adjDown = r < MAP_ROWS - 1 && !isOpaqueWall(grid[r + 1][c]);
    const adjUp = r > 0 && !isOpaqueWall(grid[r - 1][c]);
    const adjRight = c < MAP_COLS - 1 && !isOpaqueWall(grid[r][c + 1]);
    const adjLeft = c > 0 && !isOpaqueWall(grid[r][c - 1]);

    ctx.fillStyle = 'rgba(62, 72, 82, 0.85)';
    if (adjDown) ctx.fillRect(x, y + TILE_SIZE - 8, TILE_SIZE, 8);
    if (adjUp) ctx.fillRect(x, y, TILE_SIZE, 6);
    if (adjRight) ctx.fillRect(x + TILE_SIZE - 7, y, 7, TILE_SIZE);
    if (adjLeft) ctx.fillRect(x, y, 7, TILE_SIZE);

    ctx.strokeStyle = 'rgba(246, 216, 168, 0.06)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 5.5, y + 5.5, TILE_SIZE - 11, TILE_SIZE - 11);

    // Thick comic #070505 outer ink borders where adjacent to floor tiles
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'square';
    ctx.beginPath();
    if (adjDown) {
      ctx.moveTo(x, y + TILE_SIZE - 1.5);
      ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE - 1.5);
    }
    if (adjUp) {
      ctx.moveTo(x, y + 1.5);
      ctx.lineTo(x + TILE_SIZE, y + 1.5);
    }
    if (adjRight) {
      ctx.moveTo(x + TILE_SIZE - 1.5, y);
      ctx.lineTo(x + TILE_SIZE - 1.5, y + TILE_SIZE);
    }
    if (adjLeft) {
      ctx.moveTo(x + 1.5, y);
      ctx.lineTo(x + 1.5, y + TILE_SIZE);
    }
    ctx.stroke();
  } else if (t === TileType.WALL_CRACKED) {
    // Weathered crumbling masonry with chalk-highlighted cracks & comic ink fracture lines
    ctx.fillStyle = '#231e1c';
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    compositeTilePattern(ctx, 'wall', x, y, 0.36);

    const adjDown = r < MAP_ROWS - 1 && !isOpaqueWall(grid[r + 1][c]);
    const adjUp = r > 0 && !isOpaqueWall(grid[r - 1][c]);
    const adjRight = c < MAP_COLS - 1 && !isOpaqueWall(grid[r][c + 1]);
    const adjLeft = c > 0 && !isOpaqueWall(grid[r][c - 1]);

    ctx.fillStyle = 'rgba(78, 64, 55, 0.88)';
    if (adjDown) ctx.fillRect(x, y + TILE_SIZE - 8, TILE_SIZE, 8);
    if (adjUp) ctx.fillRect(x, y, TILE_SIZE, 6);
    if (adjRight) ctx.fillRect(x + TILE_SIZE - 7, y, 7, TILE_SIZE);
    if (adjLeft) ctx.fillRect(x, y, 7, TILE_SIZE);

    // Masonry block joints
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + TILE_SIZE * 0.5);
    ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE * 0.5);
    ctx.moveTo(x + TILE_SIZE * 0.5, y);
    ctx.lineTo(x + TILE_SIZE * 0.5, y + TILE_SIZE * 0.5);
    ctx.moveTo(x + TILE_SIZE * 0.25, y + TILE_SIZE * 0.5);
    ctx.lineTo(x + TILE_SIZE * 0.25, y + TILE_SIZE);
    ctx.stroke();

    // Jagged deep fracture lines + chalk dust edges
    ctx.strokeStyle = 'rgba(236, 224, 198, 0.55)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 9);
    ctx.lineTo(x + 21, y + 20);
    ctx.lineTo(x + 17, y + 31);
    ctx.lineTo(x + 31, y + 43);
    ctx.moveTo(x + 21, y + 20);
    ctx.lineTo(x + 39, y + 14);
    ctx.moveTo(x + 26, y + 28);
    ctx.lineTo(x + 43, y + 35);
    ctx.stroke();

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 9);
    ctx.lineTo(x + 21, y + 20);
    ctx.lineTo(x + 17, y + 31);
    ctx.lineTo(x + 31, y + 43);
    ctx.moveTo(x + 21, y + 20);
    ctx.lineTo(x + 39, y + 14);
    ctx.moveTo(x + 26, y + 28);
    ctx.lineTo(x + 43, y + 35);
    ctx.stroke();

    // Heavy black comic contour on exposed faces
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'square';
    ctx.beginPath();
    if (adjDown) {
      ctx.moveTo(x, y + TILE_SIZE - 1.5);
      ctx.lineTo(x + TILE_SIZE, y + TILE_SIZE - 1.5);
    }
    if (adjUp) {
      ctx.moveTo(x, y + 1.5);
      ctx.lineTo(x + TILE_SIZE, y + 1.5);
    }
    if (adjRight) {
      ctx.moveTo(x + TILE_SIZE - 1.5, y);
      ctx.lineTo(x + TILE_SIZE - 1.5, y + TILE_SIZE);
    }
    if (adjLeft) {
      ctx.moveTo(x + 1.5, y);
      ctx.lineTo(x + 1.5, y + TILE_SIZE);
    }
    ctx.stroke();
  } else if (t === TileType.PILLAR) {
    // 7px south-east drop-shadow inside the pillar's 2px floor border
    ctx.fillStyle = 'rgba(7, 5, 5, 0.56)';
    ctx.fillRect(x + 9, y + 9, TILE_SIZE - 9, TILE_SIZE - 9);

    ctx.fillStyle = '#242b33';
    ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

    const wallPat = getMapTexturePattern(ctx, 'wall');
    if (wallPat) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = wallPat;
      ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.restore();
    }

    ctx.fillStyle = 'rgba(7, 5, 5, 0.36)';
    ctx.beginPath();
    ctx.moveTo(x + TILE_SIZE - 2, y + 2);
    ctx.lineTo(x + TILE_SIZE - 2, y + TILE_SIZE - 2);
    ctx.lineTo(x + 2, y + TILE_SIZE - 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#53606e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 4, y + TILE_SIZE - 5);
    ctx.lineTo(x + 4, y + 4);
    ctx.lineTo(x + TILE_SIZE - 5, y + 4);
    ctx.stroke();

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 4.0;
    ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);

    ctx.fillStyle = '#6c4d38';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    for (const [bx, by] of [
      [x + 4, y + 4],
      [x + TILE_SIZE - 11, y + 4],
      [x + 4, y + TILE_SIZE - 11],
      [x + TILE_SIZE - 11, y + TILE_SIZE - 11],
    ]) {
      ctx.fillRect(bx, by, 7, 7);
      ctx.strokeRect(bx, by, 7, 7);
    }
  } else if (t === TileType.TABLE_LOW) {
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(x + 7, y + 9, TILE_SIZE - 8, TILE_SIZE - 8);

    ctx.fillStyle = '#3c454e';
    ctx.fillRect(x + 4, y + 5, TILE_SIZE - 8, TILE_SIZE - 10);

    ctx.fillStyle = 'rgba(7, 5, 5, 0.34)';
    ctx.beginPath();
    ctx.moveTo(x + TILE_SIZE - 4, y + 5);
    ctx.lineTo(x + TILE_SIZE - 4, y + TILE_SIZE - 5);
    ctx.lineTo(x + 4, y + TILE_SIZE - 5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#67737f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 5.5, y + TILE_SIZE - 6.5);
    ctx.lineTo(x + 5.5, y + 6.5);
    ctx.lineTo(x + TILE_SIZE - 5.5, y + 6.5);
    ctx.stroke();

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.8;
    ctx.strokeRect(x + 4, y + 5, TILE_SIZE - 8, TILE_SIZE - 10);

    ctx.strokeStyle = 'rgba(7, 5, 5, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 16);
    ctx.lineTo(x + TILE_SIZE - 12, y + 20);
    ctx.stroke();
  } else if (t === TileType.WALL_BARS_H) {
    const cy = y + TILE_SIZE * 0.5;
    ctx.fillStyle = '#181c20';
    ctx.fillRect(x, cy - 4.5, TILE_SIZE, 9);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, cy - 4.5, TILE_SIZE, 9);

    for (const frac of [0.22, 0.5, 0.78]) {
      const cx = x + TILE_SIZE * frac;
      ctx.fillStyle = '#624b3d';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#a8b4c0';
      ctx.beginPath();
      ctx.arc(cx - 1.2, cy - 1.2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === TileType.WALL_BARS_V) {
    const cx = x + TILE_SIZE * 0.5;
    ctx.fillStyle = '#181c20';
    ctx.fillRect(cx - 4.5, y, 9, TILE_SIZE);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(cx - 4.5, y, 9, TILE_SIZE);

    for (const frac of [0.22, 0.5, 0.78]) {
      const cy = y + TILE_SIZE * frac;
      ctx.fillStyle = '#624b3d';
      ctx.beginPath();
      ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#a8b4c0';
      ctx.beginPath();
      ctx.arc(cx - 1.2, cy - 1.2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Redraws the full tile grid onto an existing mapCanvas (preserving current grid state
 * such as opened doors or destroyed secret walls).
 */
export function rebakeMapCanvas(mapCanvas: HTMLCanvasElement, grid: TileType[][]): void {
  const ctx = mapCanvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.fillStyle = '#1d2227';
  ctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

  // 1. Base floor textures per tile (draw surrounding sector floor beneath inset pillars)
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const rand = mulberry32(tileSeed(c, r));
      const t = grid[r][c];
      const floorTile = t === TileType.PILLAR ? inferNeighborFloorTile(grid, c, r) : t;
      drawTile(ctx, floorTile, c, r, rand);
    }
  }

  // 2. Painted faded yellow/white/grey BO2 prison sector lines & graphic stencil markings
  ctx.save();
  // Rotunda hazard perimeter line with inked shadow edge
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.lineWidth = 5;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(
    30.5 * TILE_SIZE + 1,
    22.0 * TILE_SIZE + 1,
    15 * TILE_SIZE,
    10 * TILE_SIZE
  );
  ctx.strokeStyle = 'rgba(218, 168, 76, 0.34)';
  ctx.lineWidth = 3;
  ctx.strokeRect(30.5 * TILE_SIZE, 22.0 * TILE_SIZE, 15 * TILE_SIZE, 10 * TILE_SIZE);
  ctx.setLineDash([]);

  // Central compass / block medallion in rotunda (38, 27)
  const rotCx = 38.0 * TILE_SIZE;
  const rotCy = 27.0 * TILE_SIZE;
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(rotCx, rotCy, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(176, 186, 196, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(rotCx, rotCy, 96, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rotCx, rotCy, 68, 0, Math.PI * 2);
  ctx.stroke();

  // Exercise Courtyard faded white recreation court & lane markings
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(7.5 * TILE_SIZE + 1, 36.5 * TILE_SIZE + 1, 16 * TILE_SIZE, 9.5 * TILE_SIZE);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.lineWidth = 3;
  ctx.strokeRect(7.5 * TILE_SIZE, 36.5 * TILE_SIZE, 16 * TILE_SIZE, 9.5 * TILE_SIZE);
  ctx.beginPath();
  ctx.arc(16.0 * TILE_SIZE, 41.0 * TILE_SIZE, 118, 0, Math.PI * 2);
  ctx.stroke();

  // Containment Vault threshold hazard stripes in front of vaultDoor (r=43, c=35..40)
  ctx.fillStyle = 'rgba(218, 168, 76, 0.22)';
  ctx.fillRect(35.5 * TILE_SIZE, 43.2 * TILE_SIZE, 5 * TILE_SIZE, 16);
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(35.5 * TILE_SIZE, 43.2 * TILE_SIZE, 5 * TILE_SIZE, 16);

  // Floor stencil labels with dark ink drop-shadow
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const drawStencil = (text: string, sx: number, sy: number, size: number) => {
    ctx.font = `700 ${size}px Agdasima, "Agency FB", sans-serif`;
    ctx.fillStyle = 'rgba(7, 5, 5, 0.45)';
    ctx.fillText(text, sx + 1.5, sy + 1.5);
    ctx.fillStyle = 'rgba(232, 204, 168, 0.26)';
    ctx.fillText(text, sx, sy);
  };
  drawStencil('CENTRAL ROTUNDA · BLOCK D', rotCx, rotCy, 28);
  drawStencil('NORTH WING · CELLBLOCK A', 38.0 * TILE_SIZE, 15.0 * TILE_SIZE, 22);
  drawStencil('INFIRMARY & SHOWERS', 17.0 * TILE_SIZE, 16.5 * TILE_SIZE, 22);
  drawStencil('EXERCISE COURTYARD', 16.0 * TILE_SIZE, 37.5 * TILE_SIZE, 22);
  drawStencil("WARDEN'S OFFICE & ARMORY", 60.0 * TILE_SIZE, 13.5 * TILE_SIZE, 21);
  drawStencil('MESS HALL & KITCHEN', 59.0 * TILE_SIZE, 28.0 * TILE_SIZE, 22);
  drawStencil('GENERATOR SUBLEVEL', 61.0 * TILE_SIZE, 40.0 * TILE_SIZE, 22);
  drawStencil('CONTAINMENT VAULT', 38.0 * TILE_SIZE, 38.2 * TILE_SIZE, 21);
  ctx.restore();

  // Breached doorway threshold warning markings
  const drawHThreshold = (c: number, r: number) => {
    const tx = c * TILE_SIZE;
    const ty = r * TILE_SIZE + TILE_SIZE * 0.5 - 6;
    ctx.fillStyle = 'rgba(7, 5, 5, 0.35)';
    ctx.fillRect(tx + 2, ty, TILE_SIZE - 4, 12);
    ctx.strokeStyle = 'rgba(218, 168, 76, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx + 2.5, ty + 0.5, TILE_SIZE - 5, 11);
  };
  const drawVThreshold = (c: number, r: number) => {
    const tx = c * TILE_SIZE + TILE_SIZE * 0.5 - 6;
    const ty = r * TILE_SIZE;
    ctx.fillStyle = 'rgba(7, 5, 5, 0.35)';
    ctx.fillRect(tx, ty + 2, 12, TILE_SIZE - 4);
    ctx.strokeStyle = 'rgba(218, 168, 76, 0.24)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx + 0.5, ty + 2.5, 11, TILE_SIZE - 5);
  };

  for (const c of [26, 30, 31, 35, 36, 40, 41, 45, 49]) drawHThreshold(c, 6);
  for (const c of [56, 62]) drawHThreshold(c, 4);
  for (const c of [8, 13, 19, 24, 30, 45, 55, 66]) drawHThreshold(c, 49);
  for (const r of [8, 15, 23]) drawVThreshold(4, r);
  for (const r of [25, 31]) drawVThreshold(71, r);

  // North Cellblock A rusted metal bunk beds (placed on left edge of each cell, clear of spawn points)
  const cellColsNorth = [25, 29, 34, 39, 44, 48];
  for (const cc of cellColsNorth) {
    const bx = cc * TILE_SIZE + 6;
    const by = 1 * TILE_SIZE + 6;
    ctx.fillStyle = 'rgba(7, 5, 5, 0.5)';
    ctx.fillRect(bx + 3, by + 4, 34, 62);
    ctx.fillStyle = '#252b30';
    ctx.fillRect(bx, by, 34, 62);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(bx, by, 34, 62);
    ctx.fillStyle = '#3a4146';
    ctx.fillRect(bx + 4, by + 5, 26, 52);
    ctx.strokeStyle = '#181a1d';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx + 4, by + 5, 26, 52);
  }

  // 3. Ambient occlusion fringe & 7px SE comic drop-shadows next to solid walls
  for (let r = 1; r < MAP_ROWS - 1; r++) {
    for (let c = 1; c < MAP_COLS - 1; c++) {
      drawWallAmbientOcclusion(ctx, grid, c, r);
    }
  }

  // 4. Solid walls, cracked walls, pillars, low tables, and iron cell bars
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      drawWallOrObstacleTile(ctx, grid, c, r);
    }
  }

  ctx.restore();
}

/**
 * Pre-bakes the Ironwood Penitentiary v2 (76x54) floor & wall textures onto an offscreen canvas
 * using a BO2 Comics / Graphic-Novel ink & cel-shading pass.
 */
function buildMapCanvas(grid: TileType[][]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_WIDTH;
  canvas.height = MAP_HEIGHT;
  rebakeMapCanvas(canvas, grid);
  return canvas;
}

/**
 * Repaints blasted cracked-wall tiles on the baked mapCanvas into scorched rubble floor
 * and refreshes adjacent wall ink contours without creating any offscreen canvas.
 */
export function patchMapCanvasTiles(
  mapCanvas: HTMLCanvasElement,
  grid: TileType[][],
  tiles: ReadonlyArray<{ c: number; r: number }>
): void {
  const ctx = mapCanvas.getContext('2d');
  if (!ctx || tiles.length === 0) return;

  ctx.save();
  const patchedSet = new Set<number>();
  const touchedWalls = new Set<number>();
  const touchedShadowFloors = new Set<number>();

  for (const { c, r } of tiles) {
    if (c < 0 || c >= MAP_COLS || r < 0 || r >= MAP_ROWS) continue;
    patchedSet.add(r * MAP_COLS + c);

    const rand = mulberry32(tileSeed(c, r) ^ 0x517cc1b7);
    drawTile(ctx, grid[r][c], c, r, rand);

    // Scorched rubble & blast soot overlay
    const x = c * TILE_SIZE;
    const y = r * TILE_SIZE;
    const cx = x + TILE_SIZE * 0.5;
    const cy = y + TILE_SIZE * 0.5;

    const soot = ctx.createRadialGradient(cx, cy, 4, cx, cy, TILE_SIZE * 0.68);
    soot.addColorStop(0, 'rgba(8, 7, 7, 0.58)');
    soot.addColorStop(0.65, 'rgba(18, 15, 14, 0.28)');
    soot.addColorStop(1, 'rgba(18, 15, 14, 0)');
    ctx.fillStyle = soot;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Scattered comic-inked concrete rubble chunks
    for (let i = 0; i < 6; i++) {
      const rx = x + 6 + rand() * (TILE_SIZE - 14);
      const ry = y + 6 + rand() * (TILE_SIZE - 14);
      const rw = 5 + rand() * 7;
      const rh = 4 + rand() * 5;
      ctx.fillStyle = i % 2 === 0 ? '#3a3430' : '#4e463f';
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(rx, ry, rw, rh);
    }

    drawWallAmbientOcclusion(ctx, grid, c, r);

    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < MAP_COLS && nr >= 0 && nr < MAP_ROWS && isOpaqueWall(grid[nr][nc])) {
        touchedWalls.add(nr * MAP_COLS + nc);
      }
    }

    for (const [dc, dr] of [
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < MAP_COLS && nr >= 0 && nr < MAP_ROWS && !isOpaqueWall(grid[nr][nc])) {
        touchedShadowFloors.add(nr * MAP_COLS + nc);
      }
    }
  }

  for (const idx of touchedShadowFloors) {
    if (patchedSet.has(idx)) continue;
    const r = (idx / MAP_COLS) | 0;
    const c = idx - r * MAP_COLS;
    const rand = mulberry32(tileSeed(c, r));
    drawTile(ctx, grid[r][c], c, r, rand);
    drawWallAmbientOcclusion(ctx, grid, c, r);
  }

  for (const idx of touchedWalls) {
    const r = (idx / MAP_COLS) | 0;
    const c = idx - r * MAP_COLS;
    drawWallOrObstacleTile(ctx, grid, c, r);
  }

  ctx.restore();
}

export function createPrisonMap(): PrisonMapData {
  const layout = createIronwoodV2Layout();
  const grid = buildGrid();
  const segments = extractOccluderSegments(grid);
  const mapCanvas = buildMapCanvas(grid);

  return {
    grid,
    segments,
    crates: layout.crates,
    spawns: layout.spawns,
    sectors: layout.sectors,
    sparks: layout.sparks,
    fires: layout.fires,
    playerStart: layout.playerStart,
    mapCanvas,
  };
}

export function getSectorAt(sectors: SectorZone[], x: number, y: number): string {
  let best: SectorZone | null = null;
  let bestArea = Infinity;
  for (const s of sectors) {
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) {
      const area = s.w * s.h;
      if (area < bestArea) {
        best = s;
        bestArea = area;
      }
    }
  }
  return best ? best.name : 'CENTRAL ROTUNDA';
}

/**
 * Resolves circle-vs-tile collision with clean wall sliding.
 */
export function resolveMapCollision(
  grid: TileType[][],
  x: number,
  y: number,
  radius: number
): { x: number; y: number } {
  let rx = Math.max(TILE_SIZE + radius, Math.min(MAP_WIDTH - TILE_SIZE - radius, x));
  let ry = Math.max(TILE_SIZE + radius, Math.min(MAP_HEIGHT - TILE_SIZE - radius, y));

  const minC = Math.max(0, Math.floor((rx - radius - 2) / TILE_SIZE));
  const maxC = Math.min(MAP_COLS - 1, Math.floor((rx + radius + 2) / TILE_SIZE));
  const minR = Math.max(0, Math.floor((ry - radius - 2) / TILE_SIZE));
  const maxR = Math.min(MAP_ROWS - 1, Math.floor((ry + radius + 2) / TILE_SIZE));

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (!isSolidForMovement(grid[r][c])) continue;
      const left = c * TILE_SIZE;
      const top = r * TILE_SIZE;
      const right = left + TILE_SIZE;
      const bottom = top + TILE_SIZE;

      const closestX = Math.max(left, Math.min(rx, right));
      const closestY = Math.max(top, Math.min(ry, bottom));
      const dx = rx - closestX;
      const dy = ry - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          rx += (dx / dist) * push;
          ry += (dy / dist) * push;
        } else {
          // Inside tile fallback: push out along nearest axis
          const dl = Math.abs(rx - left);
          const dr = Math.abs(right - rx);
          const dt = Math.abs(ry - top);
          const db = Math.abs(bottom - ry);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) rx = left - radius;
          else if (m === dr) rx = right + radius;
          else if (m === dt) ry = top - radius;
          else ry = bottom + radius;
        }
      }
    }
  }

  return { x: rx, y: ry };
}

/**
 * Multi-source BFS distance field from one or more living target coordinates so
 * zombies dynamically navigate prison corridors toward the nearest survivor.
 */
export function computeMultiSourceFlowField(
  grid: TileType[][],
  targets: ReadonlyArray<{ x: number; y: number }>,
  outDist: Int16Array
): void {
  outDist.fill(32000);
  if (targets.length === 0) return;

  const queue = new Int32Array(MAP_COLS * MAP_ROWS);
  let head = 0;
  let tail = 0;

  for (let i = 0; i < targets.length; i++) {
    const startC = Math.max(0, Math.min(MAP_COLS - 1, Math.floor(targets[i].x / TILE_SIZE)));
    const startR = Math.max(0, Math.min(MAP_ROWS - 1, Math.floor(targets[i].y / TILE_SIZE)));
    const startIdx = startR * MAP_COLS + startC;
    if (outDist[startIdx] === 0) continue;
    outDist[startIdx] = 0;
    queue[tail++] = startIdx;
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < tail) {
    const idx = queue[head++];
    const r = (idx / MAP_COLS) | 0;
    const c = idx - r * MAP_COLS;
    const d = outDist[idx] + 1;

    for (let i = 0; i < 4; i++) {
      const nc = c + dirs[i][0];
      const nr = r + dirs[i][1];
      if (nc < 0 || nc >= MAP_COLS || nr < 0 || nr >= MAP_ROWS) continue;
      const nIdx = nr * MAP_COLS + nc;
      if (outDist[nIdx] <= d) continue;
      if (isSolidForMovement(grid[nr][nc])) continue;
      outDist[nIdx] = d;
      queue[tail++] = nIdx;
    }
  }
}

/**
 * Lightweight BFS distance field from player's tile so zombies smoothly navigate prison corridors.
 */
export function computeFlowField(
  grid: TileType[][],
  targetX: number,
  targetY: number,
  outDist: Int16Array
): void {
  computeMultiSourceFlowField(grid, [{ x: targetX, y: targetY }], outDist);
}
