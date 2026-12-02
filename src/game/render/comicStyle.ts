export const COMIC_PALETTE = {
  ink: '#140f0e',
  inkDeep: '#070505',
  shadow: 'rgba(8, 6, 8, 0.58)',
  highlightWarm: '#f6d8a8',
  crimson: '#b91c1c',
  lava: '#f97316',
  gold: '#eab308',
  plasma: '#2ef28b',
  papCore: '#f5d0fe',
  papGlow: '#d946ef',
} as const;

export interface ComicRenderContext {
  halftonePattern: CanvasPattern | null;
  hatchPattern: CanvasPattern | null;
}

function createHalftonePattern(targetCtx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 12;
  tile.height = 12;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.clearRect(0, 0, 12, 12);
  tctx.fillStyle = 'rgba(7, 5, 5, 0.28)';

  // Staggered Ben-Day halftone dot grid
  tctx.beginPath();
  tctx.arc(3, 3, 1.55, 0, Math.PI * 2);
  tctx.arc(9, 9, 1.55, 0, Math.PI * 2);
  tctx.fill();

  tctx.fillStyle = 'rgba(7, 5, 5, 0.14)';
  tctx.beginPath();
  tctx.arc(9, 3, 0.9, 0, Math.PI * 2);
  tctx.arc(3, 9, 0.9, 0, Math.PI * 2);
  tctx.fill();

  return targetCtx.createPattern(tile, 'repeat');
}

function createHatchPattern(targetCtx: CanvasRenderingContext2D): CanvasPattern | null {
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 14;
  tile.height = 14;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.clearRect(0, 0, 14, 14);
  tctx.strokeStyle = 'rgba(7, 5, 5, 0.36)';
  tctx.lineWidth = 1.25;
  tctx.lineCap = 'square';

  // Primary 45-degree ink hatch strokes (tiled seamlessly across edges)
  tctx.beginPath();
  tctx.moveTo(-2, 12);
  tctx.lineTo(12, -2);
  tctx.moveTo(2, 16);
  tctx.lineTo(16, 2);
  tctx.moveTo(-2, 5);
  tctx.lineTo(5, -2);
  tctx.moveTo(9, 16);
  tctx.lineTo(16, 9);
  tctx.stroke();

  // Subtle counter-hatch accent for graphic-novel depth
  tctx.strokeStyle = 'rgba(7, 5, 5, 0.16)';
  tctx.lineWidth = 0.9;
  tctx.beginPath();
  tctx.moveTo(0, 2);
  tctx.lineTo(12, 14);
  tctx.moveTo(2, 0);
  tctx.lineTo(14, 12);
  tctx.stroke();

  return targetCtx.createPattern(tile, 'repeat');
}

/**
 * Pre-bakes offscreen halftone and ink cross-hatch patterns once at startup.
 * Never creates HTMLCanvasElement inside the frame render loop.
 */
export function createComicRenderContext(ctx: CanvasRenderingContext2D): ComicRenderContext {
  return {
    halftonePattern: createHalftonePattern(ctx),
    hatchPattern: createHatchPattern(ctx),
  };
}

/** Applies a crisp graphic-novel ink stroke to the current path. */
export function strokeComicInk(
  ctx: CanvasRenderingContext2D,
  lineWidth = 2.4,
  color: string = COMIC_PALETTE.inkDeep
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/**
 * Draws the post-lighting BO2 comic-book vignette:
 * - smoky peripheral gradient + subtle edge Ben-Day halftone frame
 * - inked comic panel framing border
 * - arterial crimson blood-edge pulse when damaged or at low HP
 */
export function drawComicPanelVignette(
  ctx: CanvasRenderingContext2D,
  comic: ComicRenderContext,
  viewWidth: number,
  viewHeight: number,
  damageFlash: number,
  lowHpRatio: number,
  elapsed: number
): void {
  if (viewWidth <= 0 || viewHeight <= 0) return;

  ctx.save();

  const cx = viewWidth * 0.5;
  const cy = viewHeight * 0.5;
  const outerR = Math.hypot(cx, cy);

  // 1. Cold smoky TranZit horror vignette
  const vig = ctx.createRadialGradient(cx, cy, outerR * 0.4, cx, cy, outerR);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(0.72, 'rgba(6, 5, 7, 0.34)');
  vig.addColorStop(1, 'rgba(2, 3, 5, 0.82)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // 2. Subtle Ben-Day halftone edge strips framing the comic panel
  if (comic.halftonePattern) {
    const band = Math.min(48, Math.min(viewWidth, viewHeight) * 0.08);
    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = comic.halftonePattern;
    ctx.fillRect(0, 0, viewWidth, band * 0.55);
    ctx.fillRect(0, viewHeight - band * 0.55, viewWidth, band * 0.55);
    ctx.fillRect(0, band * 0.55, band * 0.55, Math.max(0, viewHeight - band * 1.1));
    ctx.fillRect(
      viewWidth - band * 0.55,
      band * 0.55,
      band * 0.55,
      Math.max(0, viewHeight - band * 1.1)
    );
    ctx.restore();
  }

  // 3. Arterial crimson blood vignette on hit / low health
  const clampedFlash = Math.max(0, Math.min(1, damageFlash));
  const clampedLowHp = Math.max(0, Math.min(1, lowHpRatio));
  const pulse = clampedLowHp > 0 ? 0.55 + 0.45 * Math.sin(elapsed * 5.2) : 0;
  const bloodAlpha = Math.min(0.78, clampedFlash * 0.6 + clampedLowHp * 0.44 * pulse);

  if (bloodAlpha > 0.02) {
    const bGrad = ctx.createRadialGradient(cx, cy, outerR * 0.33, cx, cy, outerR);
    bGrad.addColorStop(0, 'rgba(130, 12, 14, 0)');
    bGrad.addColorStop(0.7, `rgba(148, 16, 18, ${bloodAlpha * 0.46})`);
    bGrad.addColorStop(1, `rgba(98, 6, 10, ${bloodAlpha})`);
    ctx.fillStyle = bGrad;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // Graphic comic edge ink slashes when critically wounded
    if (bloodAlpha > 0.25) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.7, (bloodAlpha - 0.25) * 1.2);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 3;
      const m = 18;
      ctx.beginPath();
      ctx.moveTo(0, m);
      ctx.lineTo(m * 2.2, 0);
      ctx.moveTo(viewWidth, m);
      ctx.lineTo(viewWidth - m * 2.2, 0);
      ctx.moveTo(0, viewHeight - m);
      ctx.lineTo(m * 2.2, viewHeight);
      ctx.moveTo(viewWidth, viewHeight - m);
      ctx.lineTo(viewWidth - m * 2.2, viewHeight);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Crisp outer inked comic panel frame
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, Math.max(0, viewWidth - 4), Math.max(0, viewHeight - 4));

  ctx.strokeStyle = 'rgba(246, 216, 168, 0.09)';
  ctx.lineWidth = 1;
  ctx.strokeRect(5.5, 5.5, Math.max(0, viewWidth - 11), Math.max(0, viewHeight - 11));

  ctx.restore();
}
