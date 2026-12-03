import {
  BlueprintMarker,
  BlueprintPlayerMarker,
  BlueprintSnapshot,
  SectorZone,
} from '../types';

export type MapFilterCategory = 'ALL' | 'QUEST' | 'PERKS' | 'WEAPONS' | 'DOORS';

export interface MapViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface TacticalMapRenderOptions {
  viewport: MapViewportTransform;
  filter: MapFilterCategory;
  hoveredSectorName: string | null;
  selectedSectorName: string | null;
  hoveredMarkerId: string | null;
  selectedMarkerId: string | null;
  elapsedSec: number;
}

const TILE_FLOOR_CONCRETE = 0;
const TILE_FLOOR_CELL = 1;
const TILE_FLOOR_SHOWER = 2;
const TILE_FLOOR_MESS = 3;
const TILE_FLOOR_ROTUNDA = 4;
const TILE_WALL_CONCRETE = 5;
const TILE_WALL_BARS_H = 6;
const TILE_WALL_BARS_V = 7;
const TILE_PILLAR = 8;
const TILE_TABLE_LOW = 9;
const TILE_FLOOR_YARD = 10;
const TILE_FLOOR_OFFICE = 11;
const TILE_FLOOR_GENERATOR = 12;
const TILE_WALL_CRACKED = 13;

const SECRET_SECTOR_ALIASES: Record<string, readonly string[]> = {
  "WARDEN'S SAFE ROOM": ['secret_wall_warden', 'stash_warden', 'warden'],
  "SMUGGLER'S TUNNEL": ['secret_wall_tunnel', 'stash_tunnel', 'tunnel'],
};

const QUEST_MARKER_KINDS: ReadonlySet<BlueprintMarker['kind']> = new Set([
  'POWER',
  'FUSE',
  'VAULT',
  'PAP',
  'OVERRIDE',
  'KEY',
  'RELAY',
  'EXTRACT',
  'SECRET',
]);

const WEAPON_MARKER_KINDS: ReadonlySet<BlueprintMarker['kind']> = new Set([
  'WEAPON',
  'BOX',
  'PAP',
]);

const DOOR_MARKER_KINDS: ReadonlySet<BlueprintMarker['kind']> = new Set([
  'DOOR',
  'TRAP',
]);

const SECTOR_SHORT_LABELS: Record<string, string> = {
  'CENTRAL ROTUNDA': 'CENTRAL ROTUNDA',
  'NORTH CELLBLOCK A': 'CELLBLOCK A',
  "WARDEN'S OFFICE & ARMORY": "WARDEN'S OFFICE",
  'INFIRMARY & SHOWERS': 'INFIRMARY',
  'EXERCISE COURTYARD': 'COURTYARD',
  'MESS HALL & KITCHEN': 'MESS HALL',
  'GENERATOR SUBLEVEL': 'GENERATOR',
  'CONTAINMENT VAULT': 'PAP VAULT',
  "WARDEN'S SAFE ROOM": "WARDEN'S SAFE ROOM",
  "SMUGGLER'S TUNNEL": "SMUGGLER'S TUNNEL",
};

const iconImageCache = new Map<string, HTMLImageElement>();
let cachedMapCanvas: HTMLCanvasElement | null = null;
let cachedTileKey = '';

function getOrLoadIcon(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = iconImageCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    iconImageCache.set(url, img);
  }
  if (img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}

export function isSecretSectorName(sectorName: string): boolean {
  return Object.prototype.hasOwnProperty.call(SECRET_SECTOR_ALIASES, sectorName);
}

export function isSecretSectorRevealed(
  sectorName: string,
  revealedSecretIds: readonly string[]
): boolean {
  const aliases = SECRET_SECTOR_ALIASES[sectorName];
  if (!aliases || revealedSecretIds.length === 0) return false;
  return revealedSecretIds.some((id) => {
    const lower = id.toLowerCase();
    return id === sectorName || aliases.some((alias) => lower.includes(alias));
  });
}

export function findSectorAtWorldPoint(
  x: number,
  y: number,
  sectors: readonly SectorZone[],
  revealedSecretIds: readonly string[],
  includeHiddenSecrets = false
): SectorZone | null {
  let bestSecret: SectorZone | null = null;
  let bestStandard: SectorZone | null = null;

  for (let i = 0; i < sectors.length; i++) {
    const s = sectors[i];
    if (x < s.x || x > s.x + s.w || y < s.y || y > s.y + s.h) continue;

    if (isSecretSectorName(s.name)) {
      if (!includeHiddenSecrets && !isSecretSectorRevealed(s.name, revealedSecretIds)) {
        continue;
      }
      if (!bestSecret || s.w * s.h < bestSecret.w * bestSecret.h) {
        bestSecret = s;
      }
    } else if (!bestStandard || s.w * s.h < bestStandard.w * bestStandard.h) {
      bestStandard = s;
    }
  }

  return bestSecret ?? bestStandard;
}

/** Computes a centered fit-to-canvas transform for the Ironwood map dimensions. */
export function computeFitTransform(
  canvasW: number,
  canvasH: number,
  mapW: number,
  mapH: number,
  padding = 26
): MapViewportTransform {
  const availW = Math.max(120, canvasW - padding * 2);
  const availH = Math.max(120, canvasH - padding * 2);
  const scale = Math.min(availW / Math.max(1, mapW), availH / Math.max(1, mapH));
  const offsetX = (canvasW - mapW * scale) * 0.5;
  const offsetY = (canvasH - mapH * scale) * 0.5;
  return { scale, offsetX, offsetY };
}

/** Clamps pan offsets cleanly so the prison map always stays comfortably inside view. */
export function clampMapTransform(
  vp: MapViewportTransform,
  canvasW: number,
  canvasH: number,
  mapW: number,
  mapH: number
): MapViewportTransform {
  const drawnW = mapW * vp.scale;
  const drawnH = mapH * vp.scale;
  const marginX = Math.max(60, canvasW * 0.22);
  const marginY = Math.max(60, canvasH * 0.22);

  let offsetX = vp.offsetX;
  let offsetY = vp.offsetY;

  if (drawnW <= canvasW - 24) {
    offsetX = (canvasW - drawnW) * 0.5;
  } else {
    const minX = canvasW - drawnW - marginX;
    const maxX = marginX;
    offsetX = Math.max(minX, Math.min(maxX, offsetX));
  }

  if (drawnH <= canvasH - 24) {
    offsetY = (canvasH - drawnH) * 0.5;
  } else {
    const minY = canvasH - drawnH - marginY;
    const maxY = marginY;
    offsetY = Math.max(minY, Math.min(maxY, offsetY));
  }

  return { scale: vp.scale, offsetX, offsetY };
}

export function worldToScreen(
  wx: number,
  wy: number,
  vp: MapViewportTransform
): { x: number; y: number } {
  return {
    x: vp.offsetX + wx * vp.scale,
    y: vp.offsetY + wy * vp.scale,
  };
}

export function screenToWorld(
  sx: number,
  sy: number,
  vp: MapViewportTransform
): { x: number; y: number } {
  const safeScale = vp.scale > 0.0001 ? vp.scale : 0.0001;
  return {
    x: (sx - vp.offsetX) / safeScale,
    y: (sy - vp.offsetY) / safeScale,
  };
}

/** Filters markers by category and strips markers hidden inside unbreached secret chambers. */
export function filterBlueprintMarkers(
  markers: readonly BlueprintMarker[],
  filter: MapFilterCategory,
  revealedSecretIds: readonly string[],
  sectors: readonly SectorZone[]
): BlueprintMarker[] {
  return markers.filter((m) => {
    const secName =
      m.sector ??
      findSectorAtWorldPoint(m.x, m.y, sectors, revealedSecretIds, true)?.name ??
      '';
    if (
      secName &&
      isSecretSectorName(secName) &&
      !isSecretSectorRevealed(secName, revealedSecretIds)
    ) {
      return false;
    }

    if (filter === 'ALL') return true;
    if (filter === 'QUEST') return QUEST_MARKER_KINDS.has(m.kind);
    if (filter === 'PERKS') return m.kind === 'PERK';
    if (filter === 'WEAPONS') return WEAPON_MARKER_KINDS.has(m.kind);
    if (filter === 'DOORS') return DOOR_MARKER_KINDS.has(m.kind);
    return true;
  });
}

/** Returns the closest visible marker under the cursor in screen pixels, or null. */
export function hitTestMarker(
  worldX: number,
  worldY: number,
  visibleMarkers: readonly BlueprintMarker[],
  scale: number
): BlueprintMarker | null {
  const hitRadiusWorld = 18 / Math.max(0.12, scale);
  const maxSq = hitRadiusWorld * hitRadiusWorld;

  let best: BlueprintMarker | null = null;
  let bestDistSq = maxSq;

  for (let i = 0; i < visibleMarkers.length; i++) {
    const m = visibleMarkers[i];
    const dx = m.x - worldX;
    const dy = m.y - worldY;
    const distSq = dx * dx + dy * dy;
    if (distSq <= bestDistSq) {
      bestDistSq = distSq;
      best = m;
    }
  }

  return best;
}

function getFloorColor(tile: number): string {
  switch (tile) {
    case TILE_FLOOR_CELL:
      return '#221c19';
    case TILE_FLOOR_SHOWER:
      return '#24211f';
    case TILE_FLOOR_MESS:
      return '#261f1a';
    case TILE_FLOOR_ROTUNDA:
      return '#2b231e';
    case TILE_FLOOR_YARD:
      return '#191817';
    case TILE_FLOOR_OFFICE:
      return '#29201a';
    case TILE_FLOOR_GENERATOR:
      return '#201c17';
    case TILE_TABLE_LOW:
      return '#2d231d';
    default:
      return '#241e1a';
  }
}

function isSolidWallTile(tile: number): boolean {
  return tile === TILE_WALL_CONCRETE || tile === TILE_WALL_CRACKED;
}

function getTileAt(
  grid: readonly number[],
  cols: number,
  rows: number,
  c: number,
  r: number
): number {
  if (c < 0 || c >= cols || r < 0 || r >= rows) return TILE_WALL_CONCRETE;
  return grid[r * cols + c] ?? TILE_WALL_CONCRETE;
}

function ensureStaticTilemapCache(blueprint: BlueprintSnapshot): HTMLCanvasElement | null {
  if (
    typeof document === 'undefined' ||
    !blueprint.tileGrid ||
    blueprint.tileGrid.length === 0 ||
    blueprint.tileCols <= 0 ||
    blueprint.tileRows <= 0
  ) {
    return null;
  }

  const key = `v2-dark:${blueprint.tileCols}x${blueprint.tileRows}:${blueprint.openedDoorIds.join(',')}:${blueprint.revealedSecretIds.join(',')}`;
  if (cachedMapCanvas && cachedTileKey === key) {
    return cachedMapCanvas;
  }

  const cellPx = 10;
  const w = blueprint.tileCols * cellPx;
  const h = blueprint.tileRows * cellPx;
  const canvas = cachedMapCanvas ?? document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cols = blueprint.tileCols;
  const rows = blueprint.tileRows;
  const grid = blueprint.tileGrid;

  // 1. Dark weathered prison slate base
  ctx.fillStyle = '#0c0908';
  ctx.fillRect(0, 0, w, h);

  // 2. Floor passes & subtle blueprint grid
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tile = getTileAt(grid, cols, rows, c, r);
      const px = c * cellPx;
      const py = r * cellPx;

      if (isSolidWallTile(tile)) continue;

      ctx.fillStyle = getFloorColor(tile);
      ctx.fillRect(px, py, cellPx, cellPx);

      // Subtle architectural tile seams
      ctx.strokeStyle = 'rgba(240, 232, 221, 0.055)';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(px, py, cellPx, cellPx);

      if (tile === TILE_TABLE_LOW) {
        ctx.fillStyle = '#3b2e26';
        ctx.fillRect(px + 2, py + 2, cellPx - 4, cellPx - 4);
        ctx.strokeStyle = '#070505';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(px + 2, py + 2, cellPx - 4, cellPx - 4);
      } else if (tile === TILE_PILLAR) {
        ctx.fillStyle = '#0d0a09';
        ctx.fillRect(px + 1.5, py + 1.5, cellPx - 3, cellPx - 3);
        ctx.strokeStyle = '#8b735e';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(px + 1.5, py + 1.5, cellPx - 3, cellPx - 3);
      } else if (tile === TILE_WALL_BARS_H) {
        ctx.strokeStyle = '#a89684';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py + cellPx * 0.5);
        ctx.lineTo(px + cellPx, py + cellPx * 0.5);
        ctx.stroke();
        ctx.fillStyle = '#070505';
        ctx.fillRect(px + 2, py + cellPx * 0.5 - 1.5, 2, 3);
        ctx.fillRect(px + 6, py + cellPx * 0.5 - 1.5, 2, 3);
      } else if (tile === TILE_WALL_BARS_V) {
        ctx.strokeStyle = '#a89684';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px + cellPx * 0.5, py);
        ctx.lineTo(px + cellPx * 0.5, py + cellPx);
        ctx.stroke();
        ctx.fillStyle = '#070505';
        ctx.fillRect(px + cellPx * 0.5 - 1.5, py + 2, 3, 2);
        ctx.fillRect(px + cellPx * 0.5 - 1.5, py + 6, 3, 2);
      }
    }
  }

  // 3. Solid concrete walls in pitch BO2 ink charcoal with subtle ember hatch
  ctx.fillStyle = '#0b0807';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tile = getTileAt(grid, cols, rows, c, r);
      if (!isSolidWallTile(tile)) continue;
      const px = c * cellPx;
      const py = r * cellPx;
      ctx.fillRect(px, py, cellPx, cellPx);

      ctx.strokeStyle = 'rgba(242, 100, 25, 0.065)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(px, py + cellPx);
      ctx.lineTo(px + cellPx, py);
      ctx.stroke();
    }
  }

  // Crisp weathered bone-rust perimeter outlines adjacent to walkable floors
  ctx.strokeStyle = '#8e7560';
  ctx.lineWidth = 1.75;
  ctx.beginPath();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!isSolidWallTile(getTileAt(grid, cols, rows, c, r))) continue;
      const px = c * cellPx;
      const py = r * cellPx;
      if (!isSolidWallTile(getTileAt(grid, cols, rows, c, r - 1))) {
        ctx.moveTo(px, py);
        ctx.lineTo(px + cellPx, py);
      }
      if (!isSolidWallTile(getTileAt(grid, cols, rows, c, r + 1))) {
        ctx.moveTo(px, py + cellPx);
        ctx.lineTo(px + cellPx, py + cellPx);
      }
      if (!isSolidWallTile(getTileAt(grid, cols, rows, c - 1, r))) {
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + cellPx);
      }
      if (!isSolidWallTile(getTileAt(grid, cols, rows, c + 1, r))) {
        ctx.moveTo(px + cellPx, py);
        ctx.lineTo(px + cellPx, py + cellPx);
      }
    }
  }
  ctx.stroke();

  cachedMapCanvas = canvas;
  cachedTileKey = key;
  return canvas;
}

function drawDoorTag(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  cost: number | undefined,
  opened: boolean,
  isHighlighted: boolean
): void {
  ctx.save();
  ctx.translate(sx, sy);

  if (opened) {
    ctx.fillStyle = isHighlighted ? '#f4b942' : '#786c63';
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, isHighlighted ? 6.5 : 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const label = typeof cost === 'number' ? `${cost}` : 'DOOR';
  ctx.font = '700 10px "Agency FB", Agdasima, sans-serif';
  const tw = Math.max(24, ctx.measureText(label).width + 9);
  const th = 15;

  if (isHighlighted) {
    ctx.fillStyle = 'rgba(244, 185, 66, 0.42)';
    ctx.fillRect(-tw * 0.5 - 3, -th * 0.5 - 3, tw + 6, th + 6);
  }

  ctx.fillStyle = '#070505';
  ctx.fillRect(-tw * 0.5 + 2, -th * 0.5 + 2, tw, th);

  ctx.fillStyle = isHighlighted ? '#f4b942' : '#f27c1e';
  ctx.strokeStyle = '#070505';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-tw * 0.5, -th * 0.5, tw, th);
  ctx.strokeRect(-tw * 0.5, -th * 0.5, tw, th);

  ctx.fillStyle = isHighlighted ? '#070505' : '#fff8ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 0.5);
  ctx.restore();
}

function getMarkerShortSymbol(m: BlueprintMarker): string {
  switch (m.kind) {
    case 'BOX':
      return '?';
    case 'POWER':
      return '⚡';
    case 'TRAP':
      return 'T';
    case 'FUSE':
      return 'F';
    case 'VAULT':
      return 'V';
    case 'PAP':
      return 'P';
    case 'OVERRIDE':
      return '!';
    case 'KEY':
      return 'K';
    case 'RELAY':
      return m.id.endsWith('1') ? 'R1' : m.id.endsWith('2') ? 'R2' : 'R3';
    case 'EXTRACT':
      return 'H';
    case 'SECRET':
      return '★';
    case 'WEAPON':
      return 'W';
    case 'PERK':
      return m.label.slice(0, 1).toUpperCase();
    default:
      return '•';
  }
}

function drawTacticalMarker(
  ctx: CanvasRenderingContext2D,
  m: BlueprintMarker,
  sx: number,
  sy: number,
  isHovered: boolean,
  isSelected: boolean,
  elapsedSec: number
): void {
  if (m.kind === 'DOOR') {
    drawDoorTag(ctx, sx, sy, m.cost, Boolean(m.active), isHovered || isSelected);
    return;
  }

  const baseR =
    m.kind === 'WEAPON'
      ? 8.5
      : m.kind === 'EXTRACT' || m.kind === 'PAP' || m.kind === 'KEY'
        ? 12.5
        : 10.5;
  const radius = isSelected ? baseR + 2 : isHovered ? baseR + 1.5 : baseR;
  const img = m.iconUrl ? getOrLoadIcon(m.iconUrl) : null;

  ctx.save();
  ctx.translate(sx, sy);

  // Selection or active quest pulse halo
  if (isSelected || isHovered || m.kind === 'KEY' || m.kind === 'EXTRACT') {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedSec * 5.2);
    ctx.strokeStyle = isSelected
      ? '#f4b942'
      : isHovered
        ? '#f27c1e'
        : `rgba(244, 185, 66, ${0.55 * pulse})`;
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ink drop shadow
  ctx.fillStyle = 'rgba(7, 5, 5, 0.78)';
  ctx.beginPath();
  ctx.arc(2, 2.5, radius, 0, Math.PI * 2);
  ctx.fill();

  // Circle medallion backing
  ctx.fillStyle = m.kind === 'PERK' || m.kind === 'PAP' ? '#15100f' : m.color;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  if (img) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius - 1.8, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, -radius + 1.5, -radius + 1.5, (radius - 1.5) * 2, (radius - 1.5) * 2);
    ctx.restore();
  } else {
    ctx.fillStyle =
      m.color === '#f4b942' || m.color === '#e5a93c' || m.color === '#fde047'
        ? '#070505'
        : '#fff8ee';
    ctx.font = `700 ${m.kind === 'WEAPON' ? 10 : 11}px "Agency FB", Agdasima, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getMarkerShortSymbol(m), 0, 0.6);
  }

  // Heavy comic ink outline (plus accent border if boss-locked)
  ctx.strokeStyle = m.locked ? '#dc2626' : '#070505';
  ctx.lineWidth = m.locked ? 2.6 : 2.1;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (m.locked) {
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(radius * 0.7, -radius * 0.7, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function parseHexRgb(color: string): [number, number, number] | null {
  const trimmed = color.trim();
  if (!trimmed.startsWith('#')) return null;
  const hex = trimmed.slice(1);
  if (hex.length === 3) {
    const r = Number.parseInt(hex[0] + hex[0], 16);
    const g = Number.parseInt(hex[1] + hex[1], 16);
    const b = Number.parseInt(hex[2] + hex[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (hex.length === 6) {
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

function drawCoOpPlayerMarker(
  ctx: CanvasRenderingContext2D,
  player: BlueprintPlayerMarker,
  sx: number,
  sy: number,
  coneLen: number,
  coneHalfAngle: number,
  elapsedSec: number
): void {
  const rgb = parseHexRgb(player.color);
  // Blend teammate accent subtly toward warm amber so tactical cones harmonize on the blueprint
  const cr = rgb ? Math.round(rgb[0] * 0.65 + 244 * 0.35) : 244;
  const cg = rgb ? Math.round(rgb[1] * 0.65 + 185 * 0.35) : 185;
  const cb = rgb ? Math.round(rgb[2] * 0.65 + 66 * 0.35) : 66;

  ctx.save();
  ctx.translate(sx, sy);

  // 1. Directional translucent flashlight sight cone tinted toward player.color
  ctx.save();
  ctx.rotate(player.angle);
  const mateConeLen = coneLen * 0.88;
  const coneGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, mateConeLen);
  coneGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, 0.36)`);
  coneGrad.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, 0.16)`);
  coneGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, mateConeLen, -coneHalfAngle * 0.92, coneHalfAngle * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Pulsing crimson REVIVE ring when downed
  if (player.isDowned) {
    const downPulse = (elapsedSec * 1.35 + player.slot * 0.25) % 1;
    const steadyAlpha = 0.7 + 0.3 * Math.sin(elapsedSec * 8.0 + player.slot);

    ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - downPulse) * 0.88})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 9 + downPulse * 14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(220, 38, 38, ${steadyAlpha})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Heavy #070505-outlined chevron filled in player.color
  ctx.save();
  ctx.rotate(player.angle);
  ctx.fillStyle = player.color;
  ctx.strokeStyle = '#070505';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-7.2, 6.8);
  ctx.lineTo(-4.0, 0);
  ctx.lineTo(-7.2, -6.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 4. Compact inked REVIVE pill above downed marker & callsign tag right below
  ctx.font = '700 9.5px "Agency FB", Agdasima, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (player.isDowned) {
    const revW = 36;
    const revH = 12;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-revW * 0.5, -24, revW, revH);
    ctx.strokeRect(-revW * 0.5, -24, revW, revH);
    ctx.fillStyle = '#fef2f2';
    ctx.fillText('REVIVE', 0, -17.5);
  }

  const callsign = (player.name || `P${player.slot + 1}`).toUpperCase();
  const tw = Math.max(24, ctx.measureText(callsign).width + 10);
  const th = 13;
  const tagY = 17;

  ctx.fillStyle = 'rgba(11, 8, 7, 0.92)';
  ctx.strokeStyle = '#070505';
  ctx.lineWidth = 1.5;
  ctx.fillRect(-tw * 0.5, tagY - th * 0.5, tw, th);
  ctx.strokeRect(-tw * 0.5, tagY - th * 0.5, tw, th);

  ctx.fillStyle = player.color;
  ctx.fillRect(-tw * 0.5 + 1, tagY - th * 0.5 + 1, tw - 2, 2);

  ctx.fillStyle = player.isDowned ? '#fca5a5' : '#f5efe6';
  ctx.fillText(callsign, 0, tagY + 1.2);

  ctx.restore();
}

/**
 * Renders the top-down Ironwood Penitentiary graphic-novel tactical blueprint on a Canvas 2D surface.
 */
export function renderTacticalPrisonMap(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  blueprint: BlueprintSnapshot,
  options: TacticalMapRenderOptions
): void {
  const { viewport, filter, hoveredSectorName, selectedSectorName, hoveredMarkerId, selectedMarkerId, elapsedSec } = options;

  // 1. Gritty BO2 charcoal-ember blueprint backdrop
  ctx.fillStyle = '#090706';
  ctx.fillRect(0, 0, width, height);

  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.12,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  bgGrad.addColorStop(0, '#18110e');
  bgGrad.addColorStop(0.75, '#0f0b09');
  bgGrad.addColorStop(1, '#070505');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle ember tactical grid lines on dark backdrop
  ctx.strokeStyle = 'rgba(242, 100, 25, 0.075)';
  ctx.lineWidth = 1;
  const gridStep = 40;
  ctx.beginPath();
  for (let gx = (viewport.offsetX % gridStep + gridStep) % gridStep; gx < width; gx += gridStep) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
  }
  for (let gy = (viewport.offsetY % gridStep + gridStep) % gridStep; gy < height; gy += gridStep) {
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
  }
  ctx.stroke();

  const unlockedSet = new Set<string>(
    blueprint.unlockedSectors && blueprint.unlockedSectors.length > 0
      ? blueprint.unlockedSectors
      : ['CENTRAL ROTUNDA', 'NORTH CELLBLOCK A']
  );

  // 2. Draw cached crisp 76x54 prison blueprint floor & walls inside map viewport
  ctx.save();
  ctx.translate(viewport.offsetX, viewport.offsetY);
  ctx.scale(viewport.scale, viewport.scale);

  const staticCache = ensureStaticTilemapCache(blueprint);
  if (staticCache) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(staticCache, 0, 0, blueprint.mapWidth, blueprint.mapHeight);
    ctx.imageSmoothingEnabled = true;
  }

  // Subtle outer comic ink frame around prison footprint
  ctx.strokeStyle = '#070505';
  ctx.lineWidth = 4 / Math.max(0.15, viewport.scale);
  ctx.strokeRect(0, 0, blueprint.mapWidth, blueprint.mapHeight);

  // 3. Sector locked overlays & hover/selected ink frames
  for (let i = 0; i < blueprint.sectors.length; i++) {
    const sec = blueprint.sectors[i];
    const isSecret = isSecretSectorName(sec.name);
    if (isSecret && !isSecretSectorRevealed(sec.name, blueprint.revealedSecretIds)) {
      continue;
    }

    const isUnlocked = unlockedSet.has(sec.name);
    const isSelected = selectedSectorName === sec.name;
    const isHovered = hoveredSectorName === sec.name;

    if (!isUnlocked) {
      ctx.fillStyle = 'rgba(6, 4, 4, 0.68)';
      ctx.fillRect(sec.x + 2, sec.y + 2, sec.w - 4, sec.h - 4);
    } else if (isSecret) {
      ctx.fillStyle = 'rgba(244, 185, 66, 0.16)';
      ctx.fillRect(sec.x + 2, sec.y + 2, sec.w - 4, sec.h - 4);
    }

    if (isHovered && !isSelected) {
      ctx.fillStyle = 'rgba(242, 124, 30, 0.12)';
      ctx.fillRect(sec.x, sec.y, sec.w, sec.h);
      ctx.strokeStyle = '#f27c1e';
      ctx.lineWidth = 3.5 / Math.max(0.15, viewport.scale);
      ctx.setLineDash([16 / viewport.scale, 10 / viewport.scale]);
      ctx.strokeRect(sec.x + 3, sec.y + 3, sec.w - 6, sec.h - 6);
      ctx.setLineDash([]);
    }

    if (isSelected) {
      ctx.fillStyle = 'rgba(244, 185, 66, 0.11)';
      ctx.fillRect(sec.x, sec.y, sec.w, sec.h);
      ctx.strokeStyle = '#070505';
      ctx.lineWidth = 6.5 / Math.max(0.15, viewport.scale);
      ctx.strokeRect(sec.x + 4, sec.y + 4, sec.w - 8, sec.h - 8);
      ctx.strokeStyle = '#f4b942';
      ctx.lineWidth = 3.2 / Math.max(0.15, viewport.scale);
      ctx.strokeRect(sec.x + 4, sec.y + 4, sec.w - 8, sec.h - 8);
    }
  }

  // 4. Signal Relays capture circles & Helipad Extraction Zone (world scale)
  if (blueprint.activeRelayInfo) {
    for (let i = 0; i < blueprint.activeRelayInfo.length; i++) {
      const relay = blueprint.activeRelayInfo[i];
      if (!unlockedSet.has(relay.sector)) continue;

      ctx.save();
      const dashLen = 14 / Math.max(0.2, viewport.scale);
      ctx.setLineDash([dashLen, dashLen * 0.7]);
      ctx.strokeStyle =
        relay.state === 'COMPLETED'
          ? 'rgba(244, 185, 66, 0.85)'
          : relay.state === 'CHARGING'
            ? 'rgba(242, 100, 25, 0.92)'
            : 'rgba(120, 92, 68, 0.55)';
      ctx.lineWidth = 3.5 / Math.max(0.18, viewport.scale);
      ctx.beginPath();
      ctx.arc(relay.x, relay.y, relay.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (relay.state === 'CHARGING') {
        ctx.fillStyle = 'rgba(242, 100, 25, 0.12)';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (blueprint.extractionPad) {
    const pad = blueprint.extractionPad;
    ctx.save();
    const isHoldout = pad.state === 'HOLDOUT';
    const isReady = pad.state === 'EXTRACT_READY' || pad.state === 'ESCAPED';
    ctx.strokeStyle = isReady
      ? '#f4b942'
      : isHoldout
        ? '#dc2626'
        : 'rgba(92, 72, 48, 0.55)';
    ctx.lineWidth = (isReady || isHoldout ? 5 : 3) / Math.max(0.18, viewport.scale);
    ctx.setLineDash([18 / viewport.scale, 10 / viewport.scale]);
    ctx.beginPath();
    ctx.arc(pad.x, pad.y, pad.zoneRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  ctx.restore();

  // 5. Sector crisp screen-space titles (kept sharp at all zoom levels)
  for (let i = 0; i < blueprint.sectors.length; i++) {
    const sec = blueprint.sectors[i];
    const isSecret = isSecretSectorName(sec.name);
    if (isSecret && !isSecretSectorRevealed(sec.name, blueprint.revealedSecretIds)) {
      continue;
    }

    const screenCenter = worldToScreen(sec.x + sec.w * 0.5, sec.y + 24, viewport);
    const label = SECTOR_SHORT_LABELS[sec.name] ?? sec.name;
    const isUnlocked = unlockedSet.has(sec.name);
    const isSelected = selectedSectorName === sec.name;

    ctx.save();
    ctx.font = '700 11.5px "Agency FB", Agdasima, sans-serif';
    const tw = ctx.measureText(label).width + 12;
    const th = 17;
    const lx = screenCenter.x;
    const ly = screenCenter.y;

    ctx.fillStyle = isSelected
      ? '#f4b942'
      : isUnlocked
        ? 'rgba(14, 10, 9, 0.94)'
        : 'rgba(10, 7, 7, 0.9)';
    ctx.strokeStyle = isSelected ? '#070505' : isUnlocked ? '#5a3b2c' : '#2d1c16';
    ctx.lineWidth = 1.6;
    ctx.fillRect(lx - tw * 0.5, ly - th * 0.5, tw, th);
    ctx.strokeRect(lx - tw * 0.5, ly - th * 0.5, tw, th);

    ctx.fillStyle = isSelected ? '#070505' : isUnlocked ? '#f0e8dd' : '#85746a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx, ly + 0.5);
    ctx.restore();
  }

  // 6. Always draw closed doors subtly, and interactive markers according to filter
  const visibleMarkers = filterBlueprintMarkers(
    blueprint.markers,
    filter,
    blueprint.revealedSecretIds,
    blueprint.sectors
  );

  // Draw subtle door markers even when DOOR is filtered out so walls never look misleadingly open
  if (filter !== 'DOORS' && filter !== 'ALL') {
    for (let i = 0; i < blueprint.markers.length; i++) {
      const m = blueprint.markers[i];
      if (m.kind !== 'DOOR' || m.active) continue;
      const sp = worldToScreen(m.x, m.y, viewport);
      ctx.save();
      ctx.fillStyle = 'rgba(242, 124, 30, 0.72)';
      ctx.strokeStyle = '#070505';
      ctx.lineWidth = 1.4;
      ctx.fillRect(sp.x - 5, sp.y - 5, 10, 10);
      ctx.strokeRect(sp.x - 5, sp.y - 5, 10, 10);
      ctx.restore();
    }
  }

  // Draw non-door markers first, then doors, then hovered/selected marker on top
  const ordered = [...visibleMarkers].sort((a, b) => {
    const aPriority = a.id === selectedMarkerId ? 3 : a.id === hoveredMarkerId ? 2 : a.kind === 'DOOR' ? 1 : 0;
    const bPriority = b.id === selectedMarkerId ? 3 : b.id === hoveredMarkerId ? 2 : b.kind === 'DOOR' ? 1 : 0;
    return aPriority - bPriority;
  });

  for (let i = 0; i < ordered.length; i++) {
    const m = ordered[i];
    const sp = worldToScreen(m.x, m.y, viewport);
    drawTacticalMarker(
      ctx,
      m,
      sp.x,
      sp.y,
      m.id === hoveredMarkerId,
      m.id === selectedMarkerId,
      elapsedSec
    );
  }

  // 7. Live Player Position + Oriented Flashlight Cone
  const playerScreen = worldToScreen(blueprint.playerX, blueprint.playerY, viewport);
  const coneLen = Math.max(46, Math.min(115, 220 * viewport.scale));
  const coneHalfAngle = 0.42;

  // Render non-local co-op teammates before the local player's gold chevron
  if (blueprint.extraPlayers && blueprint.extraPlayers.length > 0) {
    for (let i = 0; i < blueprint.extraPlayers.length; i++) {
      const mate = blueprint.extraPlayers[i];
      if (mate.isLocal || mate.isSpectating) continue;
      const mateScreen = worldToScreen(mate.x, mate.y, viewport);
      drawCoOpPlayerMarker(
        ctx,
        mate,
        mateScreen.x,
        mateScreen.y,
        coneLen,
        coneHalfAngle,
        elapsedSec
      );
    }
  }

  ctx.save();
  ctx.translate(playerScreen.x, playerScreen.y);

  // Directional warm flashlight sight cone
  ctx.save();
  ctx.rotate(blueprint.playerAngle);
  const coneGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, coneLen);
  coneGrad.addColorStop(0, 'rgba(244, 185, 66, 0.56)');
  coneGrad.addColorStop(0.55, 'rgba(242, 124, 30, 0.24)');
  coneGrad.addColorStop(1, 'rgba(242, 124, 30, 0)');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, coneLen, -coneHalfAngle, coneHalfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Pulsing outer locator ring
  const pulseCycle = (elapsedSec * 0.9) % 1;
  ctx.strokeStyle = `rgba(220, 38, 38, ${(1 - pulseCycle) * 0.78})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 10 + pulseCycle * 14, 0, Math.PI * 2);
  ctx.stroke();

  // Heavy inked gold player directional chevron
  ctx.rotate(blueprint.playerAngle);
  ctx.fillStyle = '#f4b942';
  ctx.strokeStyle = '#070505';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-8, 7.5);
  ctx.lineTo(-4.5, 0);
  ctx.lineTo(-8, -7.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // 7b. Live Squad Tactical Pings on Blueprint
  if (blueprint.pings && blueprint.pings.length > 0) {
    for (let i = 0; i < blueprint.pings.length; i++) {
      const ping = blueprint.pings[i];
      if (ping.life <= 0) continue;
      const ps = worldToScreen(ping.x, ping.y, viewport);
      const pulse = (elapsedSec * 1.4 + ping.id * 0.25) % 1;
      const fade = Math.min(1, ping.life / 1.2);

      ctx.save();
      ctx.translate(ps.x, ps.y);
      ctx.globalAlpha = fade;

      ctx.strokeStyle = ping.color;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = fade * (1 - pulse) * 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, 7 + pulse * 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.fillStyle = ping.color;
      ctx.strokeStyle = '#070505';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 9.5px "Agency FB", Agdasima, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const txt = ping.label.toUpperCase();
      const tw = Math.max(36, ctx.measureText(txt).width + 10);
      ctx.fillStyle = 'rgba(10, 7, 6, 0.92)';
      ctx.fillRect(-tw * 0.5, -22, tw, 13);
      ctx.strokeStyle = ping.color;
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-tw * 0.5, -22, tw, 13);
      ctx.fillStyle = '#f5efe6';
      ctx.fillText(txt, 0, -15.3);
      ctx.restore();
    }
  }

  // 8. Gritty BO2 dark vignette + Compass Rose + Blueprint Scale Footer
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.35,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5, 3, 3, 0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // Subtle bloodied ember corner aura
  const bloodTopRight = ctx.createRadialGradient(width - 14, 14, 2, width - 14, 14, 84);
  bloodTopRight.addColorStop(0, 'rgba(185, 28, 28, 0.28)');
  bloodTopRight.addColorStop(1, 'rgba(185, 28, 28, 0)');
  ctx.fillStyle = bloodTopRight;
  ctx.fillRect(width - 96, 0, 96, 96);

  // Gritty Compass Rose (Top-Right)
  const crX = width - 34;
  const crY = 34;
  ctx.save();
  ctx.translate(crX, crY);
  ctx.fillStyle = 'rgba(17, 12, 11, 0.94)';
  ctx.strokeStyle = '#5a3b2c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(4.5, 0);
  ctx.lineTo(-4.5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#8c7a6e';
  ctx.beginPath();
  ctx.moveTo(0, 13);
  ctx.lineTo(4.5, 0);
  ctx.lineTo(-4.5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f4b942';
  ctx.font = '700 10px "Agency FB", Agdasima, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', 0, -23);
  ctx.restore();

  // Bottom-left blueprint scale stamp
  ctx.save();
  ctx.fillStyle = 'rgba(14, 10, 9, 0.92)';
  ctx.strokeStyle = '#5a3b2c';
  ctx.lineWidth = 1.5;
  ctx.fillRect(12, height - 28, 180, 18);
  ctx.strokeRect(12, height - 28, 180, 18);
  ctx.fillStyle = '#e5a93c';
  ctx.font = '700 10px "Agency FB", Agdasima, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('IRONWOOD BLUEPRINT · 76×54 · LIVE', 19, height - 19);
  ctx.restore();
}
