import {
  Bullet,
  GrenadeEntity,
  HitscanTracer,
  KnifeSlashFx,
  MuzzleFlashFx,
  RenderViewport,
} from '../types';
import { COMIC_PALETTE, strokeComicInk } from './comicStyle';

function isPointInViewport(
  x: number,
  y: number,
  margin: number,
  vp: RenderViewport
): boolean {
  return (
    x >= vp.camX - margin &&
    x <= vp.camX + vp.width + margin &&
    y >= vp.camY - margin &&
    y <= vp.camY + vp.height + margin
  );
}

function isSegmentInViewport(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  margin: number,
  vp: RenderViewport
): boolean {
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);
  return (
    maxX >= vp.camX - margin &&
    minX <= vp.camX + vp.width + margin &&
    maxY >= vp.camY - margin &&
    minY <= vp.camY + vp.height + margin
  );
}

function hashSeedUnit(seed: number): number {
  let x = seed | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/**
 * Renders instant hitscan bullet tracers in BO2 comic style:
 * incandescent tapered streak + additive glow + Pack-a-Punch magenta/violet arcs.
 */
export function renderHitscanTracersComic(
  ctx: CanvasRenderingContext2D,
  tracers: readonly HitscanTracer[],
  vp: RenderViewport
): void {
  if (tracers.length === 0) return;

  ctx.save();
  for (let i = 0; i < tracers.length; i++) {
    const t = tracers[i];
    if (t.life <= 0 || t.maxLife <= 0) continue;
    if (!isSegmentInViewport(t.x0, t.y0, t.x1, t.y1, 48, vp)) continue;

    const ratio = Math.max(0, Math.min(1, t.life / t.maxLife));
    const [r, g, b] = t.isPackAPunched ? [217, 70, 239] : t.lightRgb;
    const isHeavy = t.weaponId === 'HAMR';
    const baseWidth = Math.max(1.8, t.width * (0.65 + ratio * 0.55));

    // 1. Additive outer glow beam
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glowGrad = ctx.createLinearGradient(t.x0, t.y0, t.x1, t.y1);
    glowGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.08 * ratio})`);
    glowGrad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.58 * ratio})`);
    glowGrad.addColorStop(1, `rgba(255, 248, 224, ${0.92 * ratio})`);

    ctx.strokeStyle = glowGrad;
    ctx.lineWidth = baseWidth * (isHeavy ? 2.4 : 2.0);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x0, t.y0);
    ctx.lineTo(t.x1, t.y1);
    ctx.stroke();

    // 2. Crisp incandescent core needle
    ctx.strokeStyle = t.isPackAPunched ? COMIC_PALETTE.papCore : '#fffbe8';
    ctx.globalAlpha = Math.min(1, ratio * 1.15);
    ctx.lineWidth = Math.max(1.1, baseWidth * 0.52);
    ctx.beginPath();
    ctx.moveTo(t.x0, t.y0);
    ctx.lineTo(t.x1, t.y1);
    ctx.stroke();

    // 3. Impact comic star spark at termination point while fresh
    if (ratio > 0.35) {
      const sparkR = (isHeavy ? 8.5 : 6.2) * ratio;
      ctx.fillStyle = t.isPackAPunched ? COMIC_PALETTE.papGlow : t.color;
      ctx.beginPath();
      ctx.arc(t.x1, t.y1, sparkR * 0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = t.isPackAPunched ? COMIC_PALETTE.papCore : '#fff7d6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(t.x1 - sparkR, t.y1);
      ctx.lineTo(t.x1 + sparkR, t.y1);
      ctx.moveTo(t.x1, t.y1 - sparkR);
      ctx.lineTo(t.x1, t.y1 + sparkR);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Renders multi-pointed directional comic muzzle flashes calibrated per weapon
 * (AN-94 sharp burst, HAMR heavy compensator blast, Ray Gun atomic star, PaP magenta/violet).
 */
export function renderMuzzleFlashesComic(
  ctx: CanvasRenderingContext2D,
  flashes: readonly MuzzleFlashFx[],
  vp: RenderViewport
): void {
  if (flashes.length === 0) return;

  ctx.save();
  for (let i = 0; i < flashes.length; i++) {
    const f = flashes[i];
    if (f.life <= 0 || f.maxLife <= 0) continue;
    const visualSize = Math.max(18, f.radius * 0.09);
    if (!isPointInViewport(f.x, f.y, visualSize + 36, vp)) continue;

    const ratio = Math.max(0, Math.min(1, f.life / f.maxLife));
    const scale = 0.55 + ratio * 0.65;
    const isPap = f.isPackAPunched;

    const outerColor = isPap
      ? COMIC_PALETTE.papGlow
      : f.isPlasma
      ? COMIC_PALETTE.plasma
      : f.color;
    const coreColor = isPap
      ? COMIC_PALETTE.papCore
      : f.isPlasma
      ? '#dcffec'
      : '#fff9de';
    const [lr, lg, lb] = isPap ? [217, 70, 239] : f.lightRgb;

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);

    // 1. Soft additive bloom halo around barrel tip
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloR = visualSize * 1.45 * scale;
    const grad = ctx.createRadialGradient(visualSize * 0.35, 0, 1, visualSize * 0.35, 0, haloR);
    grad.addColorStop(0, `rgba(${lr}, ${lg}, ${lb}, ${0.85 * ratio})`);
    grad.addColorStop(0.55, `rgba(${lr}, ${lg}, ${lb}, ${0.32 * ratio})`);
    grad.addColorStop(1, `rgba(${lr}, ${lg}, ${lb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(visualSize * 0.35, 0, haloR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Ink-outlined directional multi-point comic starburst
    const jitterA = (hashSeedUnit(f.seed * 17 + 3) - 0.5) * 0.14;
    const jitterB = 0.85 + hashSeedUnit(f.seed * 31 + 7) * 0.3;

    ctx.save();
    ctx.globalAlpha = Math.min(1, ratio * 1.25);

    if (f.isPlasma || f.weaponId === 'RAY_GUN') {
      // Atomic 4-point plasma star + outer energy ring
      const rLong = visualSize * 0.92 * scale * jitterB;
      const rSide = visualSize * 0.58 * scale;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.moveTo(rLong, 0);
      ctx.lineTo(rSide * 0.28, rSide * 0.28);
      ctx.lineTo(0, rSide);
      ctx.lineTo(-rSide * 0.28, rSide * 0.28);
      ctx.lineTo(-rSide * 0.45, 0);
      ctx.lineTo(-rSide * 0.28, -rSide * 0.28);
      ctx.lineTo(0, -rSide);
      ctx.lineTo(rSide * 0.28, -rSide * 0.28);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(rLong * 0.15, 0, rSide * 0.32, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.weaponId === 'REMINGTON_870' || f.weaponId === 'BLUNDERGAT') {
      // Wide heavy shotgun blast cone (extra wide & booming for quad-barrel Blundergat)
      const isBlunder = f.weaponId === 'BLUNDERGAT';
      const fwd = visualSize * (isBlunder ? 1.24 : 1.08) * scale * jitterB;
      const spreadW = visualSize * (isBlunder ? 0.98 : 0.78) * scale;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(fwd * 0.36, -spreadW);
      ctx.lineTo(fwd * 0.62, -spreadW * 0.45);
      ctx.lineTo(fwd * 0.92, -spreadW * 0.62 + jitterA * 12);
      ctx.lineTo(fwd * 0.72, -3.5);
      ctx.lineTo(fwd, 0);
      ctx.lineTo(fwd * 0.72, 3.5);
      ctx.lineTo(fwd * 0.92, spreadW * 0.62 + jitterA * 12);
      ctx.lineTo(fwd * 0.62, spreadW * 0.45);
      ctx.lineTo(fwd * 0.36, spreadW);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);

      // White-hot inner scatter core
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(fwd * 0.45, -spreadW * 0.42);
      ctx.lineTo(fwd * 0.72, 0);
      ctx.lineTo(fwd * 0.45, spreadW * 0.42);
      ctx.closePath();
      ctx.fill();

      // Comic blast sparks flying outward in cone
      ctx.fillStyle = isBlunder ? '#fde047' : coreColor;
      for (let sp = -1; sp <= 1; sp++) {
        ctx.beginPath();
        ctx.arc(fwd * 0.88, sp * spreadW * 0.48 + jitterA * 14, isBlunder ? 2.4 : 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (f.weaponId === 'HAMR') {
      // Heavy 5-prong LMG compensator blast (forward spear + angled side vents)
      const fwd = visualSize * 1.15 * scale * jitterB;
      const wing = visualSize * 0.72 * scale;
      const side = visualSize * 0.58 * scale;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 0.25, -side);
      ctx.lineTo(side * 0.48, -side * 0.38);
      ctx.lineTo(wing, -wing * 0.52 + jitterA * 10);
      ctx.lineTo(fwd * 0.52, -3.5);
      ctx.lineTo(fwd, 0);
      ctx.lineTo(fwd * 0.52, 3.5);
      ctx.lineTo(wing, wing * 0.52 + jitterA * 10);
      ctx.lineTo(side * 0.48, side * 0.38);
      ctx.lineTo(side * 0.25, side);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);

      // White-hot inner spear
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(wing * 0.5, -wing * 0.24);
      ctx.lineTo(fwd * 0.68, 0);
      ctx.lineTo(wing * 0.5, wing * 0.24);
      ctx.closePath();
      ctx.fill();
    } else if (f.weaponId === 'M1911' || f.weaponId === 'MP5') {
      // Snappy nervous compact pistol / SMG flash
      const isSmg = f.weaponId === 'MP5';
      const fwd = visualSize * (isSmg ? 0.88 : 0.78) * scale * jitterB;
      const side = visualSize * (isSmg ? 0.52 : 0.44) * scale;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 0.35, -side * (isSmg ? 0.78 : 0.58));
      ctx.lineTo(fwd * 0.52, -2.4);
      ctx.lineTo(fwd, jitterA * (isSmg ? 12 : 6));
      ctx.lineTo(fwd * 0.52, 2.4);
      ctx.lineTo(side * 0.35, side * (isSmg ? 0.78 : 0.58));
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(fwd * 0.4, -side * 0.2);
      ctx.lineTo(fwd * 0.74, 0);
      ctx.lineTo(fwd * 0.4, side * 0.2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Tactical 3-prong AN-94 rifle flash
      const fwd = visualSize * 1.05 * scale * jitterB;
      const side = visualSize * 0.56 * scale;
      ctx.fillStyle = outerColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(side * 0.42, -side * 0.65);
      ctx.lineTo(fwd * 0.45, -3);
      ctx.lineTo(fwd, jitterA * 8);
      ctx.lineTo(fwd * 0.45, 3);
      ctx.lineTo(side * 0.42, side * 0.65);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(1, 0);
      ctx.lineTo(fwd * 0.36, -side * 0.22);
      ctx.lineTo(fwd * 0.66, 0);
      ctx.lineTo(fwd * 0.36, side * 0.22);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Renders gliding projectiles (Ray Gun plasma bolts & Pack-a-Punch Porter's X2 rings,
 * plus any active ballistic projectiles) in BO2 comic style.
 */
export function renderProjectilesComic(
  ctx: CanvasRenderingContext2D,
  bullets: readonly Bullet[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (bullets.length === 0) return;

  ctx.save();
  for (let i = 0; i < bullets.length; i++) {
    const b = bullets[i];
    const margin = Math.max(48, b.tracerLength + 24);
    if (!isPointInViewport(b.x, b.y, margin, vp)) continue;

    const isPap = Boolean(b.isPackAPunched);

    if (b.isPlasma) {
      const pulse = 1 + Math.sin(elapsed * 45 + b.id) * 0.16;
      const ringColor = isPap ? 'rgba(217, 70, 239, 0.92)' : 'rgba(40, 245, 141, 0.9)';
      const trailColor = isPap ? 'rgba(244, 63, 94, 0.5)' : 'rgba(40, 245, 141, 0.44)';
      const coreColor = isPap ? COMIC_PALETTE.papCore : '#d4ffea';

      // Crisp dark comic outer ink ring for high-contrast silhouette
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7.2 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7.2 * pulse, 0, Math.PI * 2);
      ctx.stroke();

      const tailX = b.x - Math.cos(b.angle) * 14;
      const tailY = b.y - Math.sin(b.angle) * 14;
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(tailX, tailY, 4.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      // Fallback ballistic tracer streak clamped to spawn origin
      const travelDist = Math.hypot(b.x - b.spawnX, b.y - b.spawnY);
      const effLen = Math.min(b.tracerLength, travelDist);
      const tailX = b.x - Math.cos(b.angle) * effLen;
      const tailY = b.y - Math.sin(b.angle) * effLen;
      const [r, g, bl] = isPap ? [217, 70, 239] : b.lightRgb;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createLinearGradient(tailX, tailY, b.x, b.y);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, 0)`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${bl}, 0.74)`);
      grad.addColorStop(1, isPap ? COMIC_PALETTE.papCore : '#fff8e2');

      ctx.strokeStyle = grad;
      ctx.lineWidth = b.tracerWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Renders BO2 comic-book combat knife melee slash arcs with steel glint and crimson hit sparks.
 */
export function renderKnifeSlashesComic(
  ctx: CanvasRenderingContext2D,
  slashes: readonly KnifeSlashFx[],
  vp: RenderViewport
): void {
  if (slashes.length === 0) return;

  ctx.save();
  for (let i = 0; i < slashes.length; i++) {
    const s = slashes[i];
    if (s.life <= 0 || s.maxLife <= 0) continue;
    if (!isPointInViewport(s.x, s.y, 76, vp)) continue;

    const ratio = Math.max(0, Math.min(1, s.life / s.maxLife));
    const reach = 34 + (1 - ratio) * 14;
    const sweep = 0.92;

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    ctx.globalAlpha = Math.min(1, ratio * 1.3);

    // Tapered comic crescent slash polygon
    ctx.beginPath();
    ctx.arc(0, 0, reach, -sweep, sweep, false);
    ctx.arc(-6, 0, reach * 0.72, sweep * 0.85, -sweep * 0.85, true);
    ctx.closePath();

    ctx.fillStyle = s.hit ? '#fee2e2' : '#e2e8f0';
    ctx.fill();
    strokeComicInk(ctx, 2.2, COMIC_PALETTE.inkDeep);

    // Bright razor edge highlight
    ctx.strokeStyle = s.hit ? '#ef4444' : '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, reach - 2, -sweep * 0.75, sweep * 0.75);
    ctx.stroke();

    // Comic blood-spark ticks on confirmed melee hit
    if (s.hit) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.2;
      for (const a of [-0.45, 0, 0.45]) {
        const sx = Math.cos(a) * (reach + 3);
        const sy = Math.sin(a) * (reach + 3);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * 9, sy + Math.sin(a) * 9);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
  ctx.restore();
}

/**
 * Renders thrown M67 frag grenades in flight/on floor with ground shadow, height scale,
 * comic ink cross-hatch body, and urgent pulsing fuse indicator.
 */
export function renderGrenadesComic(
  ctx: CanvasRenderingContext2D,
  grenades: readonly GrenadeEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (grenades.length === 0) return;

  ctx.save();
  for (let i = 0; i < grenades.length; i++) {
    const g = grenades[i];
    if (!isPointInViewport(g.x, g.y, 56, vp)) continue;

    const heightScale = 1 + Math.max(0, g.z) * 0.008;
    const shadowScale = Math.max(0.45, 1 - Math.max(0, g.z) * 0.009);
    const dangerPulse =
      g.fuse < 1.3 ? 0.5 + 0.5 * Math.sin(elapsed * (g.fuse < 0.55 ? 36 : 20) + g.id) : 0;

    // 1. Ground shadow anchored on floor
    ctx.fillStyle = 'rgba(7, 5, 5, 0.5)';
    ctx.beginPath();
    ctx.ellipse(g.x + 2, g.y + 3, 7.5 * shadowScale, 5.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Urgent danger pulse ring on floor when close to detonation
    if (g.fuse < 1.3 && dangerPulse > 0.35) {
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.75 * dangerPulse})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 12 + (1 - g.fuse / 1.3) * 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Elevated frag grenade body
    ctx.save();
    ctx.translate(g.x, g.y - Math.max(0, g.z));
    ctx.scale(heightScale, heightScale);
    ctx.rotate(g.rotation);

    // Olive-drab segmented shell
    ctx.fillStyle = '#3f5236';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.8, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.2, COMIC_PALETTE.inkDeep);

    // Pineapple segmentation ink lines
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.moveTo(0, -7.5);
    ctx.lineTo(0, 7.5);
    ctx.stroke();

    // Brass fuse cap & spoon lever
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(-3.2, -10.5, 6.4, 3.6);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-3.2, -10.5, 6.4, 3.6);

    // Blinking red/gold fuse spark
    if (g.fuse < 1.8 && (g.fuse < 0.7 || Math.sin(elapsed * 18 + g.id) > 0)) {
      ctx.fillStyle = g.fuse < 0.7 ? '#ef4444' : '#fde047';
      ctx.beginPath();
      ctx.arc(0, -11.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
  ctx.restore();
}
