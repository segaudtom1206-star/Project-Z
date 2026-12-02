import { MapPropEntity, MapPropKind, WallGraffitiEntity } from '../types';
import { COMIC_PALETTE } from './comicStyle';

type PropSpriteKind = 'BUNK_BED' | 'WARDEN_DESK' | 'GUARD_CONSOLE' | 'WEAPON_LOCKER';

const PROP_SPRITE_URLS: Record<PropSpriteKind, string> = {
  BUNK_BED: '/assets/lockdown/props/bunk_bed.png',
  WARDEN_DESK: '/assets/lockdown/props/warden_desk.png',
  GUARD_CONSOLE: '/assets/lockdown/props/guard_console.png',
  WEAPON_LOCKER: '/assets/lockdown/props/weapon_locker.png',
};

const propSpriteCache: Partial<Record<PropSpriteKind, HTMLImageElement>> = {};
let propSpritesInitialized = false;

/**
 * Preloads the 4 extracted comic PNG prop sprites.
 * Safe to invoke multiple times; also triggered automatically on module init in browser environments.
 */
export function preloadMapPropSprites(): void {
  if (propSpritesInitialized || typeof Image === 'undefined') return;
  propSpritesInitialized = true;

  const entries = Object.entries(PROP_SPRITE_URLS) as Array<[PropSpriteKind, string]>;
  for (const [kind, url] of entries) {
    const img = new Image();
    img.src = url;
    propSpriteCache[kind] = img;
  }
}

preloadMapPropSprites();

function getLoadedPropSprite(kind: MapPropKind): HTMLImageElement | null {
  if (
    kind !== 'BUNK_BED' &&
    kind !== 'WARDEN_DESK' &&
    kind !== 'GUARD_CONSOLE' &&
    kind !== 'WEAPON_LOCKER'
  ) {
    return null;
  }
  const img = propSpriteCache[kind];
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  return img;
}

function hashId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isRectVisible(
  x: number,
  y: number,
  pad: number,
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number
): boolean {
  return (
    x + pad >= viewLeft &&
    x - pad <= viewRight &&
    y + pad >= viewTop &&
    y - pad <= viewBottom
  );
}

function isFloorDecalKind(kind: MapPropKind): boolean {
  return (
    kind === 'BASKETBALL_COURT' ||
    kind === 'SHOWER_DRAIN' ||
    kind === 'RUG_TORN' ||
    kind === 'CABLE_RUN'
  );
}

/** Draws subtle 45-degree comic ink hatch lines clipped inside the given rectangle. */
function drawLocalComicHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  spacing = 8,
  alpha = 0.24
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = `rgba(7, 5, 5, ${alpha})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += spacing) {
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h * 0.65, y + h);
  }
  ctx.stroke();
  ctx.restore();
}

function drawGroundShadowForProp(
  ctx: CanvasRenderingContext2D,
  prop: Readonly<MapPropEntity>,
  offsetPx: number,
  alpha: number
): void {
  ctx.save();
  ctx.translate(prop.x + offsetPx, prop.y + offsetPx);
  ctx.rotate(prop.rotation);
  ctx.fillStyle = `rgba(7, 5, 5, ${alpha})`;

  if (prop.kind === 'OIL_BARREL') {
    const r = Math.min(prop.width, prop.height) * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillRect(-prop.width * 0.5, -prop.height * 0.5, prop.width, prop.height);
  }
  ctx.restore();
}

function drawBasketballCourt(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Slightly darkened asphalt patch under court lines
  ctx.fillStyle = 'rgba(18, 25, 36, 0.34)';
  ctx.fillRect(-hw, -hh, w, h);

  // Drop-shadow backing behind chalk court lines
  const strokeCourtLines = (color: string, lineWidth: number, ox: number, oy: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;

    // Outer boundary & half-court division
    ctx.strokeRect(-hw + ox, -hh + oy, w, h);
    ctx.beginPath();
    ctx.moveTo(ox, -hh + oy);
    ctx.lineTo(ox, hh + oy);
    ctx.stroke();

    // Center tip-off circles
    ctx.beginPath();
    ctx.arc(ox, oy, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ox, oy, 14, 0, Math.PI * 2);
    ctx.stroke();

    // Left & Right free-throw keys + semi-circles + 3pt arcs
    const keyW = 66;
    const keyH = 74;
    ctx.strokeRect(-hw + ox, -keyH * 0.5 + oy, keyW, keyH);
    ctx.strokeRect(hw - keyW + ox, -keyH * 0.5 + oy, keyW, keyH);

    ctx.beginPath();
    ctx.arc(-hw + keyW + ox, oy, 26, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hw - keyW + ox, oy, 26, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-hw + 18 + ox, oy, 88, -Math.PI * 0.43, Math.PI * 0.43);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hw - 18 + ox, oy, 88, Math.PI * 0.57, Math.PI * 1.43);
    ctx.stroke();
  };

  strokeCourtLines('rgba(7, 5, 5, 0.5)', 4.5, 1.5, 1.5);
  strokeCourtLines('rgba(232, 214, 174, 0.36)', 2.4, 0, 0);

  // Faded blue/red key lane paint
  ctx.fillStyle = 'rgba(153, 27, 27, 0.14)';
  ctx.fillRect(-hw + 2, -35, 64, 70);
  ctx.fillRect(hw - 66, -35, 64, 70);

  // Scuffs & concrete cracks breaking the paint
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-90, -40);
  ctx.lineTo(-65, -26);
  ctx.lineTo(-74, -6);
  ctx.moveTo(45, 52);
  ctx.lineTo(82, 41);
  ctx.lineTo(108, 59);
  ctx.stroke();

  // Backboards & rusted hoops at both ends
  for (const dir of [-1, 1] as const) {
    const bx = dir * (hw - 6);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2;
    ctx.fillRect(bx - 3, -20, 6, 40);
    ctx.strokeRect(bx - 3, -20, 6, 40);

    const rimX = dir * (hw - 16);
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(rimX, 0, 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function drawCableRun(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const phase = (seed % 100) * 0.06;

  const cables: ReadonlyArray<{
    offsetY: number;
    amp: number;
    freq: number;
    color: string;
    highlight: string;
    width: number;
  }> = [
    { offsetY: -hh * 0.36, amp: hh * 0.22, freq: 2.2, color: '#1f2937', highlight: '#4b5563', width: 5.5 },
    { offsetY: 0, amp: -hh * 0.25, freq: 2.7, color: '#ea580c', highlight: '#fdba74', width: 5.0 },
    { offsetY: hh * 0.34, amp: hh * 0.2, freq: 1.9, color: '#ca8a04', highlight: '#fef08a', width: 4.4 },
    { offsetY: hh * 0.1, amp: hh * 0.16, freq: 3.1, color: '#991b1b', highlight: '#f87171', width: 3.6 },
  ];

  const traceCable = (offsetY: number, amp: number, freq: number, shiftY = 0) => {
    ctx.beginPath();
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = -hw + t * w;
      const py = offsetY + Math.sin(t * Math.PI * freq + phase) * amp + shiftY;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Ground shadow under cable bundle
  for (const c of cables) {
    traceCable(c.offsetY, c.amp, c.freq, 2.5);
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.55)';
    ctx.lineWidth = c.width + 3.2;
    ctx.stroke();
  }

  // Inked outer casing + colored insulation + highlight
  for (const c of cables) {
    traceCable(c.offsetY, c.amp, c.freq);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = c.width + 2.8;
    ctx.stroke();

    ctx.strokeStyle = c.color;
    ctx.lineWidth = c.width;
    ctx.stroke();

    traceCable(c.offsetY - 0.8, c.amp, c.freq);
    ctx.strokeStyle = c.highlight;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Steel floor clamp straps + yellow hazard tape wraps
  const clampCount = Math.max(2, Math.floor(w / 54));
  for (let i = 1; i <= clampCount; i++) {
    const cx = -hw + (w * i) / (clampCount + 1);
    ctx.fillStyle = i % 2 === 0 ? '#eab308' : '#334155';
    ctx.fillRect(cx - 4, -hh * 0.72, 8, h * 1.44 * 0.5);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - 4, -hh * 0.72, 8, h * 1.44 * 0.5);
  }
}

function drawRugTorn(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const rand = createSeededRand(seed);

  // Build frayed, torn burgundy carpet silhouette
  const buildTornPath = (inset = 0) => {
    const x0 = -hw + inset;
    const x1 = hw - inset;
    const y0 = -hh + inset;
    const y1 = hh - inset;
    ctx.beginPath();
    ctx.moveTo(x0 + 6, y0);
    // Top edge with torn notches
    for (let x = x0 + 18; x < x1 - 10; x += 18) {
      const notch = (rand() - 0.5) * 6;
      ctx.lineTo(x, y0 + notch);
    }
    ctx.lineTo(x1 - 4, y0 + 8);
    // Right jagged tear
    for (let y = y0 + 20; y < y1 - 8; y += 16) {
      ctx.lineTo(x1 - (rand() * 10), y);
    }
    ctx.lineTo(x1 - 8, y1);
    // Bottom edge
    for (let x = x1 - 22; x > x0 + 10; x -= 18) {
      ctx.lineTo(x, y1 - (rand() * 7));
    }
    ctx.lineTo(x0, y1 - 6);
    // Left frayed edge
    for (let y = y1 - 18; y > y0 + 12; y -= 16) {
      ctx.lineTo(x0 + (rand() * 8), y);
    }
    ctx.closePath();
  };

  ctx.save();
  ctx.translate(3, 3);
  buildTornPath(0);
  ctx.fillStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.fill();
  ctx.restore();

  buildTornPath(0);
  ctx.fillStyle = '#5c1822';
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Inner faded gold border
  ctx.strokeStyle = 'rgba(202, 162, 92, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-hw + 12, -hh + 12, w - 24, h - 24);

  // Dark soot / blood stain & cross-hatching
  ctx.fillStyle = 'rgba(18, 6, 8, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-hw * 0.25, hh * 0.15, w * 0.16, h * 0.18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  drawLocalComicHatch(ctx, -hw + 8, -hh + 8, w - 16, h - 16, 11, 0.16);

  // Frayed loose threads on ends
  ctx.strokeStyle = '#7f1d2d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let y = -hh + 8; y <= hh - 8; y += 7) {
    ctx.moveTo(-hw, y);
    ctx.lineTo(-hw - 5, y + (rand() - 0.5) * 4);
    ctx.moveTo(hw, y);
    ctx.lineTo(hw + 5, y + (rand() - 0.5) * 4);
  }
  ctx.stroke();
}

function drawShowerDrain(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = Math.min(w, h) * 0.44;

  // Damp wet water ring
  const ring = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.32);
  ring.addColorStop(0, 'rgba(10, 18, 24, 0.5)');
  ring.addColorStop(0.75, 'rgba(30, 58, 72, 0.25)');
  ring.addColorStop(1, 'rgba(10, 18, 24, 0)');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Rusted outer collar
  ctx.fillStyle = '#333a42';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Recessed drain pit
  ctx.fillStyle = '#0d1014';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.fill();

  // Slotted iron grate bars
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#5c4030';
  ctx.lineWidth = 2.6;
  for (let gx = -r; gx <= r; gx += 6) {
    ctx.beginPath();
    ctx.moveTo(gx, -r);
    ctx.lineTo(gx, r);
    ctx.stroke();
  }
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.restore();

  // Collar rivets
  ctx.fillStyle = '#7c5338';
  for (let a = 0; a < 4; a++) {
    const ang = (a * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * r * 0.88, Math.sin(ang) * r * 0.88, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMessTable(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): void {
  // Orient along longest dimension cleanly
  const vertical = h > w;
  const span = vertical ? h : w;
  const depth = vertical ? w : h;
  const hs = span * 0.5;
  const hd = depth * 0.5;

  ctx.save();
  if (vertical) ctx.rotate(Math.PI * 0.5);

  // Ground shadow
  ctx.fillStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.fillRect(-hs + 4, -hd + 4, span, depth);

  // Top & bottom attached cafeteria benches
  const benchH = Math.max(7, depth * 0.2);
  ctx.fillStyle = '#5a4332';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.0;
  ctx.fillRect(-hs + 4, -hd, span - 8, benchH);
  ctx.strokeRect(-hs + 4, -hd, span - 8, benchH);
  ctx.fillRect(-hs + 4, hd - benchH, span - 8, benchH);
  ctx.strokeRect(-hs + 4, hd - benchH, span - 8, benchH);

  // Main brushed steel tabletop
  const topY = -hd + benchH + 2;
  const topH = depth - (benchH + 2) * 2;
  ctx.fillStyle = '#535e69';
  ctx.fillRect(-hs, topY, span, topH);

  // Cel-shaded top bevel + bottom shadow edge
  ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.fillRect(-hs + 2, topY + 2, span - 4, 3);
  drawLocalComicHatch(ctx, -hs, topY + topH * 0.55, span, topH * 0.45, 9, 0.2);

  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-hs, topY, span, topH);

  // Scattered abandoned metal food trays
  const rand = createSeededRand(seed);
  const trayCount = Math.max(2, Math.floor(span / 68));
  for (let i = 0; i < trayCount; i++) {
    const tx = -hs + 26 + ((span - 52) * i) / Math.max(1, trayCount - 1) + (rand() - 0.5) * 14;
    const ty = (rand() - 0.5) * Math.max(2, topH - 16);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate((rand() - 0.5) * 0.35);
    ctx.fillStyle = '#7c8794';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10, -6.5, 20, 13);
    ctx.strokeRect(-10, -6.5, 20, 13);
    ctx.strokeStyle = '#333b44';
    ctx.lineWidth = 1;
    ctx.strokeRect(-7, -4, 14, 8);
    ctx.restore();
  }

  ctx.restore();
}

function drawToiletSink(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Ground shadow
  ctx.fillStyle = 'rgba(7, 5, 5, 0.42)';
  ctx.fillRect(-hw + 2.5, -hh + 2.5, w, h);

  // Stainless steel combo unit body
  ctx.fillStyle = '#64707d';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(-hw + 2, -hh + 2, w - 4, 3);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(-hw, -hh, w, h);

  // Left sink basin + chrome tap
  ctx.fillStyle = '#2b323b';
  ctx.fillRect(-hw + 3, -hh + 3, w * 0.36, h - 6);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-hw + 3, -hh + 3, w * 0.36, h - 6);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-hw + 6, -hh + 1, 5, 4);

  // Right toilet bowl
  const bowlCx = hw * 0.38;
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.ellipse(bowlCx, 1, w * 0.24, h * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.ellipse(bowlCx, 1, w * 0.15, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPapersDebris(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number
): void {
  const rand = createSeededRand(seed);
  const count = 6;
  for (let i = 0; i < count; i++) {
    const px = (rand() - 0.5) * (w - 18);
    const py = (rand() - 0.5) * (h - 14);
    const rot = (rand() - 0.5) * Math.PI;
    const sw = 11 + rand() * 6;
    const sh = 14 + rand() * 5;
    const isFolder = i === 1 || i === 4;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);

    ctx.fillStyle = 'rgba(7, 5, 5, 0.34)';
    ctx.fillRect(-sw * 0.5 + 1.5, -sh * 0.5 + 1.5, sw, sh);

    ctx.fillStyle = isFolder ? '#b99968' : '#dfd7c3';
    ctx.fillRect(-sw * 0.5, -sh * 0.5, sw, sh);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-sw * 0.5, -sh * 0.5, sw, sh);

    // Inked text lines on paper
    ctx.strokeStyle = 'rgba(20, 15, 14, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.3, -sh * 0.25);
    ctx.lineTo(sw * 0.3, -sh * 0.25);
    ctx.moveTo(-sw * 0.3, 0);
    ctx.lineTo(sw * 0.2, 0);
    ctx.moveTo(-sw * 0.3, sh * 0.25);
    ctx.lineTo(sw * 0.3, sh * 0.25);
    ctx.stroke();

    if (i === count - 1) {
      ctx.fillStyle = 'rgba(185, 28, 28, 0.55)';
      ctx.beginPath();
      ctx.arc(2, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawChairFallen(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.44;
  const hh = h * 0.44;

  // Ground shadow
  ctx.fillStyle = 'rgba(7, 5, 5, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2.5, 2.5, hw, hh * 0.78, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Bent steel chair legs
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-hw * 0.6, -hh * 0.2);
  ctx.lineTo(-hw * 0.95, -hh * 0.85);
  ctx.moveTo(hw * 0.5, -hh * 0.1);
  ctx.lineTo(hw * 0.9, -hh * 0.75);
  ctx.moveTo(-hw * 0.5, hh * 0.3);
  ctx.lineTo(-hw * 0.85, hh * 0.85);
  ctx.stroke();

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Seat pan & curved backrest
  ctx.fillStyle = '#6e4e37';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.2;
  ctx.fillRect(-hw * 0.6, -hh * 0.35, w * 0.52, h * 0.42);
  ctx.strokeRect(-hw * 0.6, -hh * 0.35, w * 0.52, h * 0.42);

  ctx.fillStyle = '#543b29';
  ctx.fillRect(-hw * 0.55, hh * 0.18, w * 0.48, h * 0.24);
  ctx.strokeRect(-hw * 0.55, hh * 0.18, w * 0.48, h * 0.24);
}

function drawBunkBedFallback(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Steel frame
  ctx.fillStyle = '#2d3640';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-hw, -hh, w, h);

  // Stained mattress
  ctx.fillStyle = '#c4baa3';
  ctx.fillRect(-hw + 3, -hh + 3, w - 6, h - 6);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-hw + 3, -hh + 3, w - 6, h - 6);

  // Olive wool blanket
  ctx.fillStyle = '#585f4b';
  ctx.fillRect(-hw * 0.2, -hh + 3.5, hw * 1.1, h - 7);
  ctx.strokeRect(-hw * 0.2, -hh + 3.5, hw * 1.1, h - 7);

  // Pillow
  ctx.fillStyle = '#d8d0c0';
  ctx.fillRect(-hw + 5, -hh + 6, w * 0.22, h - 12);
  ctx.strokeRect(-hw + 5, -hh + 6, w * 0.22, h - 12);
}

function drawWardenDeskFallback(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  ctx.fillStyle = '#4a2818';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.fillStyle = 'rgba(246, 216, 168, 0.12)';
  ctx.fillRect(-hw + 2, -hh + 2, w - 4, 4);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-hw, -hh, w, h);

  // Green leather blotter
  const bw = w * 0.42;
  const bh = h * 0.64;
  ctx.fillStyle = '#2f523a';
  ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
  ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

  // Brass banker's lamp on left corner
  ctx.fillStyle = '#ca8a04';
  ctx.beginPath();
  ctx.arc(-hw + 14, -hh + 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawGuardConsoleFallback(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  ctx.fillStyle = '#475569';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-hw, -hh, w, h);

  // 3 CRT monitors
  const monW = (w - 10) / 3;
  for (let i = 0; i < 3; i++) {
    const mx = -hw + 4 + i * (monW + 1);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(mx, -hh + 3, monW - 2, h * 0.52);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(mx, -hh + 3, monW - 2, h * 0.52);
  }

  // Control buttons
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-hw + 5, hh - 7, 4, 4);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(-hw + 11, hh - 7, 4, 4);
}

function drawWeaponLockerFallback(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  ctx.fillStyle = '#334155';
  ctx.fillRect(-hw, -hh, w, h);

  // Yellow/black hazard rim across top
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(-hw + 2, -hh + 2, w - 4, 5);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-hw, -hh, w, h);

  // Steel panel seam
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -hh + 7);
  ctx.lineTo(0, hh - 2);
  ctx.stroke();
}

function drawGeneratorTurbine(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Heavy industrial frame
  ctx.fillStyle = '#2b333c';
  ctx.fillRect(-hw, -hh, w, h);

  // Yellow/black hazard end caps
  ctx.save();
  ctx.beginPath();
  ctx.rect(-hw, -hh, 9, h);
  ctx.rect(hw - 9, -hh, 9, h);
  ctx.clip();
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.fillStyle = COMIC_PALETTE.inkDeep;
  for (let s = -h; s < w + h; s += 10) {
    ctx.beginPath();
    ctx.moveTo(-hw + s, -hh);
    ctx.lineTo(-hw + s + 5, -hh);
    ctx.lineTo(-hw + s - 7, hh);
    ctx.lineTo(-hw + s - 12, hh);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Copper stator coil ribs on left half
  const coilX = -hw + 12;
  const coilW = w * 0.36;
  ctx.fillStyle = '#b45309';
  ctx.fillRect(coilX, -hh + 6, coilW, h - 12);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  for (let cx = coilX + 4; cx < coilX + coilW; cx += 5) {
    ctx.beginPath();
    ctx.moveTo(cx, -hh + 6);
    ctx.lineTo(cx, hh - 6);
    ctx.stroke();
  }
  ctx.strokeRect(coilX, -hh + 6, coilW, h - 12);

  // Armored circular turbine fan shroud on right half
  const fanCx = hw * 0.34;
  const fanR = Math.min(w * 0.25, h * 0.39);
  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.arc(fanCx, 0, fanR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Turbine blades
  ctx.fillStyle = '#64748b';
  for (let b = 0; b < 6; b++) {
    const a = (b * Math.PI) / 3;
    ctx.save();
    ctx.translate(fanCx, 0);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(fanR - 3, -4);
    ctx.lineTo(fanR - 3, 2);
    ctx.lineTo(0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(fanCx, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Outer comic outline + cel hatch
  drawLocalComicHatch(ctx, -hw, hh * 0.45, w, hh * 0.55, 8, 0.24);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-hw, -hh, w, h);
}

function drawHospitalBed(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const vertical = h > w * 1.15;
  const span = vertical ? h : w;
  const depth = vertical ? w : h;
  const hs = span * 0.5;
  const hd = depth * 0.5;

  ctx.save();
  if (vertical) ctx.rotate(Math.PI * 0.5);

  // Steel bed frame & corner rails
  ctx.fillStyle = '#475569';
  ctx.fillRect(-hs, -hd, span, depth);

  // Stained off-white mattress
  ctx.fillStyle = '#d4cec2';
  ctx.fillRect(-hs + 4, -hd + 3, span - 8, depth - 6);

  // Rust / dried blood stain on sheet
  ctx.fillStyle = 'rgba(138, 28, 28, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-hs * 0.08, hd * 0.14, span * 0.13, depth * 0.18, 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Folded teal/slate hospital blanket
  ctx.fillStyle = '#486875';
  ctx.fillRect(-hs * 0.1, -hd + 3.5, span * 0.52, depth - 7);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-hs * 0.1, -hd + 3.5, span * 0.52, depth - 7);

  // Blanket crease lines
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -hd + 8);
  ctx.lineTo(span * 0.25, -hd + 12);
  ctx.moveTo(span * 0.05, hd - 9);
  ctx.lineTo(span * 0.32, hd - 13);
  ctx.stroke();

  // Pillow
  ctx.fillStyle = '#e7e2d8';
  ctx.fillRect(-hs + 7, -hd + 6, span * 0.2, depth - 12);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-hs + 7, -hd + 6, span * 0.2, depth - 12);

  // Tubular side rails + heavy comic frame
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-hs + 12, -hd + 1.5);
  ctx.lineTo(hs - 12, -hd + 1.5);
  ctx.moveTo(-hs + 12, hd - 1.5);
  ctx.lineTo(hs - 12, hd - 1.5);
  ctx.stroke();

  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-hs, -hd, span, depth);

  ctx.restore();
}

function drawMedCart(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Brushed stainless medical cart body
  ctx.fillStyle = '#6f7c8a';
  ctx.fillRect(-hw, -hh, w, h);
  ctx.fillStyle = '#8b97a4';
  ctx.fillRect(-hw + 3, -hh + 3, w - 6, h - 6);

  // Push handle bar on left edge
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-hw - 3, -hh + 3, 4, h - 6);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-hw - 3, -hh + 3, 4, h - 6);

  // First-aid kit box with red cross
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(-hw + 5, -hh + 5, 13, 11);
  ctx.strokeRect(-hw + 5, -hh + 5, 13, 11);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-hw + 10.5, -hh + 7, 2, 7);
  ctx.fillRect(-hw + 8, -hh + 9.5, 7, 2);

  // Amber medicine bottles & stainless tray
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(hw - 7, -hh + 8, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(hw - 13, hh - 7, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-2, hh - 11, 12, 7);
  ctx.strokeRect(-2, hh - 11, 12, 7);

  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(-hw, -hh, w, h);
}

function drawKitchenStove(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Stainless steel stove chassis
  ctx.fillStyle = '#525c68';
  ctx.fillRect(-hw, -hh, w, h);

  // Recessed black cooktop pan
  ctx.fillStyle = '#181c20';
  ctx.fillRect(-hw + 4, -hh + 4, w - 8, h - 10);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-hw + 4, -hh + 4, w - 8, h - 10);

  // 4 cast-iron burner grates (2x2 grid)
  const bxOffsets = [-w * 0.24, w * 0.24];
  const byOffsets = [-h * 0.16, h * 0.16];
  for (let xi = 0; xi < 2; xi++) {
    for (let yi = 0; yi < 2; yi++) {
      const bx = bxOffsets[xi];
      const by = byOffsets[yi] - 1;
      const br = Math.min(w * 0.13, h * 0.21);

      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - br, by);
      ctx.lineTo(bx + br, by);
      ctx.moveTo(bx, by - br);
      ctx.lineTo(bx, by + br);
      ctx.stroke();
    }
  }

  // Charred cast-iron skillet resting on top-left burner
  ctx.fillStyle = '#272b30';
  ctx.beginPath();
  ctx.arc(bxOffsets[0], byOffsets[0] - 1, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bxOffsets[0] + 6, byOffsets[0] + 2);
  ctx.lineTo(bxOffsets[0] + 14, byOffsets[0] + 8);
  ctx.lineWidth = 3;
  ctx.stroke();

  // Front control knobs strip
  ctx.fillStyle = '#334155';
  ctx.fillRect(-hw + 4, hh - 6, w - 8, 5);
  for (let kx = -hw + 10; kx <= hw - 10; kx += 11) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(kx, hh - 3.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-hw, -hh, w, h);
}

function drawWeightBench(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Steel base crossbars
  ctx.fillStyle = '#475569';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.2;
  ctx.fillRect(-hw * 0.72, -hh + 6, w * 0.72, 6);
  ctx.strokeRect(-hw * 0.72, -hh + 6, w * 0.72, 6);
  ctx.fillRect(-hw * 0.55, hh - 10, w * 0.55, 6);
  ctx.strokeRect(-hw * 0.55, hh - 10, w * 0.55, 6);

  // Padded vinyl bench cushion
  const padW = w * 0.42;
  ctx.fillStyle = '#1e242b';
  ctx.fillRect(-padW * 0.5, -hh + 4, padW, h - 8);
  ctx.fillStyle = 'rgba(226, 232, 240, 0.14)';
  ctx.fillRect(-padW * 0.5 + 2, -hh + 6, 3, h - 12);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-padW * 0.5, -hh + 4, padW, h - 8);

  // Barbell bar across top rack
  const barY = -hh + 13;
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-hw, barY - 2, w, 4);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-hw, barY - 2, w, 4);

  // Iron weight plates on both ends
  for (const side of [-1, 1] as const) {
    const px = side * (hw - 6);
    ctx.fillStyle = '#1f242c';
    ctx.fillRect(px - 3, barY - 10, 6, 20);
    ctx.strokeRect(px - 3, barY - 10, 6, 20);
    const innerX = side * (hw - 11);
    ctx.fillStyle = '#334155';
    ctx.fillRect(innerX - 2, barY - 8, 4, 16);
    ctx.strokeRect(innerX - 2, barY - 8, 4, 16);
  }
}

function drawOilBarrel(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const r = Math.min(w, h) * 0.5;

  // Rusted hazard drum body
  ctx.fillStyle = '#8a3414';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Yellow/amber hazard ring
  ctx.strokeStyle = '#ca8a04';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Recessed top lid
  ctx.fillStyle = '#5c2410';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
  ctx.fill();

  // Cel highlight arc + oil smudge
  ctx.strokeStyle = 'rgba(253, 186, 116, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, Math.PI * 0.9, Math.PI * 1.65);
  ctx.stroke();

  ctx.fillStyle = 'rgba(10, 8, 8, 0.5)';
  ctx.beginPath();
  ctx.ellipse(r * 0.16, r * 0.18, r * 0.25, r * 0.18, 0.5, 0, Math.PI * 2);
  ctx.fill();

  // Two brass bung caps
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(r * 0.28, -r * 0.22, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bold circular comic ink contour
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
}

function drawContrabandCrate(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const hw = w * 0.5;
  const hh = h * 0.5;

  // Heavy timber crate base
  ctx.fillStyle = '#624228';
  ctx.fillRect(-hw, -hh, w, h);

  // Horizontal wooden slats
  ctx.strokeStyle = 'rgba(7, 5, 5, 0.6)';
  ctx.lineWidth = 1.4;
  for (let sy = -hh + 7; sy < hh - 4; sy += 7) {
    ctx.beginPath();
    ctx.moveTo(-hw + 3, sy);
    ctx.lineTo(hw - 3, sy);
    ctx.stroke();
  }

  // Diagonal timber brace
  ctx.strokeStyle = '#472f1c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-hw + 4, -hh + 4);
  ctx.lineTo(hw - 4, hh - 4);
  ctx.stroke();

  // Cel highlight & shadow hatch
  ctx.fillStyle = 'rgba(246, 216, 168, 0.14)';
  ctx.fillRect(-hw + 2, -hh + 2, w - 4, 3);
  drawLocalComicHatch(ctx, -hw, hh * 0.35, w, hh * 0.65, 8, 0.22);

  // Reinforced iron corner brackets
  ctx.fillStyle = '#2b323b';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  const bSize = 7;
  for (const [bx, by] of [
    [-hw, -hh],
    [hw - bSize, -hh],
    [-hw, hh - bSize],
    [hw - bSize, hh - bSize],
  ]) {
    ctx.fillRect(bx, by, bSize, bSize);
    ctx.strokeRect(bx, by, bSize, bSize);
  }

  // Brass padlock clasp on front edge
  ctx.fillStyle = '#d97706';
  ctx.fillRect(-4, hh - 6, 8, 6);
  ctx.strokeRect(-4, hh - 6, 8, 6);

  // Heavy outer comic ink contour
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.8;
  ctx.strokeRect(-hw, -hh, w, h);
}

function drawPropBody(ctx: CanvasRenderingContext2D, prop: Readonly<MapPropEntity>): void {
  const sprite = getLoadedPropSprite(prop.kind);
  const w = prop.width;
  const h = prop.height;

  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(prop.rotation);

  if (sprite) {
    ctx.drawImage(sprite, -w * 0.5, -h * 0.5, w, h);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = prop.solid ? 2.4 : 1.6;
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    ctx.restore();
    return;
  }

  const seed = hashId(prop.id);

  switch (prop.kind) {
    case 'BUNK_BED':
      drawBunkBedFallback(ctx, w, h);
      break;
    case 'TOILET_SINK':
      drawToiletSink(ctx, w, h);
      break;
    case 'WARDEN_DESK':
      drawWardenDeskFallback(ctx, w, h);
      break;
    case 'GUARD_CONSOLE':
      drawGuardConsoleFallback(ctx, w, h);
      break;
    case 'HOSPITAL_BED':
      drawHospitalBed(ctx, w, h);
      break;
    case 'MED_CART':
      drawMedCart(ctx, w, h);
      break;
    case 'MESS_TABLE':
      drawMessTable(ctx, w, h, seed);
      break;
    case 'KITCHEN_STOVE':
      drawKitchenStove(ctx, w, h);
      break;
    case 'WEIGHT_BENCH':
      drawWeightBench(ctx, w, h);
      break;
    case 'GENERATOR_TURBINE':
      drawGeneratorTurbine(ctx, w, h);
      break;
    case 'OIL_BARREL':
      drawOilBarrel(ctx, w, h);
      break;
    case 'CONTRABAND_CRATE':
      drawContrabandCrate(ctx, w, h);
      break;
    case 'WEAPON_LOCKER':
      drawWeaponLockerFallback(ctx, w, h);
      break;
    case 'CHAIR_FALLEN':
      drawChairFallen(ctx, w, h);
      break;
    case 'PAPERS_DEBRIS':
      drawPapersDebris(ctx, w, h, seed);
      break;
    case 'BASKETBALL_COURT':
      drawBasketballCourt(ctx, w, h);
      break;
    case 'SHOWER_DRAIN':
      drawShowerDrain(ctx, w, h);
      break;
    case 'CABLE_RUN':
      drawCableRun(ctx, w, h, seed);
      break;
    case 'RUG_TORN':
      drawRugTorn(ctx, w, h, seed);
      break;
  }

  ctx.restore();
}

function drawWallGraffiti(ctx: CanvasRenderingContext2D, g: Readonly<WallGraffitiEntity>): void {
  const rand = createSeededRand(hashId(g.id));

  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.rotation);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (g.style === 'BLOOD') {
    ctx.font = '700 18px "Agency FB", Agdasima, Impact, sans-serif';
    const textW = ctx.measureText(g.text).width;

    // Dried blood smear behind scrawl
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(0, 1, textW * 0.56, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dried blood splatter dots & drips around text
    ctx.globalAlpha = 0.78;
    for (let i = 0; i < 11; i++) {
      const dx = (rand() - 0.5) * (textW + 26);
      const dy = (rand() - 0.5) * 26;
      const dr = 1.1 + rand() * 2.4;
      ctx.fillStyle = i % 3 === 0 ? '#7f1d1d' : g.color;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
      if (i < 4) {
        ctx.fillRect(dx - 0.7, dy, 1.4, 4 + rand() * 6);
      }
    }

    // Dark smeared crimson outline + hand-scrawled text
    ctx.fillStyle = '#3b0707';
    ctx.fillText(g.text, 1.4, 1.4);
    ctx.fillStyle = g.color;
    ctx.fillText(g.text, 0, 0);
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = '#7f1d1d';
    ctx.fillText(g.text, -0.8, 0.6);
  } else {
    // CHALK: rough gritty chalk scrawl with double-stroke jitter
    ctx.font = '700 16px "Agency FB", Agdasima, sans-serif';
    const textW = ctx.measureText(g.text).width;

    ctx.globalAlpha = 0.48;
    ctx.fillStyle = COMIC_PALETTE.inkDeep;
    ctx.fillText(g.text, 1.4, 1.4);

    ctx.globalAlpha = 0.82;
    ctx.fillStyle = g.color;
    ctx.fillText(g.text, 0, 0);

    // Double-stroke jitter so it looks etched onto rough concrete
    ctx.globalAlpha = 0.42;
    ctx.fillText(g.text, 0.9, -0.7);
    ctx.fillText(g.text, -0.7, 0.6);

    // Subtle chalk dust speckles
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 7; i++) {
      const dx = (rand() - 0.5) * (textW + 14);
      const dy = (rand() - 0.5) * 18;
      ctx.fillRect(dx, dy, 1.5, 1.5);
    }
  }

  ctx.restore();
}

/**
 * Renders all non-solid ground props (`prop.solid === false`) and prison floor/wall graffiti
 * in BO2 graphic-novel comic style, culled cleanly to the active viewport.
 */
export function renderMapGroundPropsComic(
  ctx: CanvasRenderingContext2D,
  props: readonly MapPropEntity[],
  graffiti: readonly WallGraffitiEntity[],
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number
): void {
  // Pass 1: Flush floor decals (basketball court, rugs, drains, cables)
  for (let i = 0; i < props.length; i++) {
    const prop = props[i];
    if (prop.solid || !isFloorDecalKind(prop.kind)) continue;
    const pad = Math.hypot(prop.width, prop.height) * 0.5 + 24;
    if (!isRectVisible(prop.x, prop.y, pad, viewLeft, viewTop, viewRight, viewBottom)) continue;
    drawPropBody(ctx, prop);
  }

  // Pass 2: Non-solid low props & clutter (cell bunks, sinks, mess tables, fallen chairs, papers)
  for (let i = 0; i < props.length; i++) {
    const prop = props[i];
    if (prop.solid || isFloorDecalKind(prop.kind)) continue;
    const pad = Math.hypot(prop.width, prop.height) * 0.5 + 24;
    if (!isRectVisible(prop.x, prop.y, pad, viewLeft, viewTop, viewRight, viewBottom)) continue;
    if (prop.kind === 'WARDEN_DESK' || prop.kind === 'BUNK_BED') {
      drawGroundShadowForProp(ctx, prop, 3, 0.46);
    }
    drawPropBody(ctx, prop);
  }

  // Pass 3: Blood & chalk graffiti warnings
  for (let i = 0; i < graffiti.length; i++) {
    const g = graffiti[i];
    if (!isRectVisible(g.x, g.y, 160, viewLeft, viewTop, viewRight, viewBottom)) continue;
    drawWallGraffiti(ctx, g);
  }
}

/**
 * Renders all solid obstacles/props (`prop.solid === true`) with a bold 6px south-east #070505
 * comic drop-shadow, using extracted PNG sprites where available or bespoke comic top-down art.
 */
export function renderMapSolidPropsComic(
  ctx: CanvasRenderingContext2D,
  props: readonly MapPropEntity[],
  viewLeft: number,
  viewTop: number,
  viewRight: number,
  viewBottom: number
): void {
  for (let i = 0; i < props.length; i++) {
    const prop = props[i];
    if (!prop.solid) continue;
    const pad = Math.hypot(prop.width, prop.height) * 0.5 + 28;
    if (!isRectVisible(prop.x, prop.y, pad, viewLeft, viewTop, viewRight, viewBottom)) continue;

    drawGroundShadowForProp(ctx, prop, 6, 0.62);
    drawPropBody(ctx, prop);
  }
}
