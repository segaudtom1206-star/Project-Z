import {
  ComicBurstFx,
  ElementalArcFx,
  ExplosiveBarrelEntity,
  HitmarkerState,
  MonkeyBombEntity,
  NapalmPoolEntity,
  RenderViewport,
  ShockwaveRingFx,
  TacticalPingEntity,
  WeaponId,
} from '../types';
import { COMIC_PALETTE, strokeComicInk } from './comicStyle';

function isVisibleInViewport(
  x: number,
  y: number,
  margin: number,
  vp: RenderViewport
): boolean {
  if (vp.width <= 0 || vp.height <= 0) return false;
  return (
    x >= vp.camX - margin &&
    x <= vp.camX + vp.width + margin &&
    y >= vp.camY - margin &&
    y <= vp.camY + vp.height + margin
  );
}

/**
 * Draws shootable red hazard fuel barrels (pre-lighting world pass).
 * Intact drums show red cel-shaded bodies + yellow flame hazard diamonds;
 * Ignited drums hiss & vibrate with danger rings; Exploded drums leave scorched blast craters.
 */
export function renderExplosiveBarrelsComic(
  ctx: CanvasRenderingContext2D,
  barrels: readonly ExplosiveBarrelEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (barrels.length === 0) return;

  for (let i = 0; i < barrels.length; i++) {
    const b = barrels[i];
    if (!isVisibleInViewport(b.x, b.y, b.radius + 46, vp)) continue;

    ctx.save();
    ctx.translate(b.x, b.y);

    if (b.state === 'EXPLODED') {
      // Scorched blast crater + twisted charred steel scraps
      ctx.fillStyle = 'rgba(10, 7, 6, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(42, 26, 20, 0.65)';
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
        ctx.lineTo(Math.cos(a) * (b.radius * 1.38), Math.sin(a) * (b.radius * 1.38));
        ctx.stroke();
      }

      ctx.fillStyle = '#291c18';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.62, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);
      ctx.restore();
      continue;
    }

    const isIgnited = b.state === 'IGNITED';
    const jitterX = isIgnited ? Math.sin(elapsed * 58 + i) * 2.1 : 0;
    const jitterY = isIgnited ? Math.cos(elapsed * 51 + i * 2) * 1.8 : 0;
    ctx.translate(jitterX, jitterY);

    if (isIgnited) {
      const pulse = 0.55 + 0.45 * Math.sin(elapsed * 22);
      ctx.strokeStyle = `rgba(249, 115, 22, ${0.45 + 0.45 * pulse})`;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, b.radius + 10 + pulse * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.beginPath();
    ctx.arc(3.5, 4.5, b.radius + 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Red fuel drum body
    ctx.fillStyle = isIgnited ? '#dc2626' : '#991b1b';
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fill();

    // Cel-shaded shadow crescent on bottom-right
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(7, 5, 5, 0.36)';
    ctx.beginPath();
    ctx.arc(b.radius * 0.45, b.radius * 0.45, b.radius * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Heavy outer comic outline
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

    // Top-left rim highlight
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius - 2.4, Math.PI * 0.85, Math.PI * 1.72);
    ctx.stroke();

    // Inner steel lid rim
    ctx.fillStyle = '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, 0, b.radius - 4.4, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);

    // Yellow hazard diamond emblem in center
    ctx.fillStyle = isIgnited ? '#fef08a' : '#eab308';
    ctx.beginPath();
    ctx.moveTo(0, -7.2);
    ctx.lineTo(7.2, 0);
    ctx.lineTo(0, 7.2);
    ctx.lineTo(-7.2, 0);
    ctx.closePath();
    ctx.fill();
    strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);

    // Flame / exclamation glyph inside diamond
    ctx.fillStyle = '#070505';
    ctx.beginPath();
    ctx.moveTo(0, -4.2);
    ctx.lineTo(2.4, 1.2);
    ctx.lineTo(0, 3.8);
    ctx.lineTo(-2.4, 1.2);
    ctx.closePath();
    ctx.fill();

    // Bung cap + ignited hiss sparks
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(6.5, -5.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);

    if (isIgnited) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 4; s++) {
        const a = elapsed * 18 + s * 1.6;
        const dist = 6 + ((elapsed * 42 + s * 9) % 16);
        const sx = 6.5 + Math.cos(a) * dist;
        const sy = -5.5 + Math.sin(a) * dist;
        ctx.fillStyle = s % 2 === 0 ? '#fde047' : '#fb923c';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Draws molten burning Napalm floor pools created by exploded barrels (post-lighting pass).
 */
export function renderNapalmPoolsComic(
  ctx: CanvasRenderingContext2D,
  pools: readonly NapalmPoolEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (pools.length === 0) return;

  for (let i = 0; i < pools.length; i++) {
    const p = pools[i];
    if (p.life <= 0) continue;
    if (!isVisibleInViewport(p.x, p.y, p.radius + 32, vp)) continue;

    const fade = Math.min(1, p.life / 1.4);
    const pulse = 0.88 + 0.12 * Math.sin(elapsed * 11 + p.id * 1.7);

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = fade;

    // Charred fuel ring under flames
    ctx.fillStyle = 'rgba(18, 8, 6, 0.62)';
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(242, 100, 25, ${0.55 * fade})`;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    // Additive molten glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 1.15);
    grad.addColorStop(0, `rgba(255, 198, 72, ${0.46 * pulse})`);
    grad.addColorStop(0.55, `rgba(242, 92, 24, ${0.32 * pulse})`);
    grad.addColorStop(1, 'rgba(185, 28, 28, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Dancing cel-shaded flame tongues across pool
    const flameCount = 7;
    for (let k = 0; k < flameCount; k++) {
      const angle = k * ((Math.PI * 2) / flameCount) + Math.sin(elapsed * 4.5 + k) * 0.25;
      const dist = p.radius * (0.28 + 0.44 * ((k * 37 + p.id * 13) % 10) / 10);
      const fx = Math.cos(angle) * dist + Math.sin(elapsed * 10 + k * 2) * 3.5;
      const fy = Math.sin(angle) * dist + Math.cos(elapsed * 12 + k * 1.7) * 2.5 - 3;
      const fr = (11 + 5 * Math.sin(elapsed * 14 + k * 2.3 + p.id)) * fade;

      const fg = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr);
      fg.addColorStop(0, 'rgba(255, 248, 200, 0.92)');
      fg.addColorStop(0.45, 'rgba(249, 115, 22, 0.72)');
      fg.addColorStop(1, 'rgba(204, 31, 26, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(fx, fy, fr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }
}

/**
 * Draws thrown/landed Cymbal Monkey Bombs with expanding acoustic lure waves and countdown pulse.
 */
export function renderMonkeyBombsComic(
  ctx: CanvasRenderingContext2D,
  monkeys: readonly MonkeyBombEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (monkeys.length === 0) return;

  for (let i = 0; i < monkeys.length; i++) {
    const m = monkeys[i];
    if (!isVisibleInViewport(m.x, m.y, 120, vp)) continue;

    const urgent = m.fuse < 1.35;
    const clap = m.landed ? Math.abs(Math.sin(m.cymbalPhase)) : 0;
    const heightScale = 1 + Math.min(0.6, m.z * 0.012);

    ctx.save();
    ctx.translate(m.x, m.y);

    // Expanding acoustic lure soundwave rings when landed
    if (m.landed) {
      for (let ring = 0; ring < 2; ring++) {
        const phase = (elapsed * 1.65 + ring * 0.5) % 1;
        const r = 14 + phase * 74;
        ctx.strokeStyle = urgent
          ? `rgba(239, 68, 68, ${(1 - phase) * 0.85})`
          : m.upgraded
            ? `rgba(192, 132, 252, ${(1 - phase) * 0.75})`
            : `rgba(250, 204, 21, ${(1 - phase) * 0.75})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Ground drop shadow
    ctx.fillStyle = 'rgba(7, 5, 5, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 10 * (1 / heightScale), 6 * (1 / heightScale), 0, 0, Math.PI * 2);
    ctx.fill();

    // Elevated monkey body
    ctx.translate(0, -m.z * 0.85);
    ctx.scale(heightScale, heightScale);
    if (m.landed) {
      ctx.rotate(Math.sin(m.cymbalPhase * 0.5) * 0.16);
    }

    // Red-gold explosive vest torso
    ctx.fillStyle = m.upgraded ? '#7e22ce' : '#b91c1c';
    ctx.beginPath();
    ctx.ellipse(0, 1, 8.2, 7.2, 0, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.2, COMIC_PALETTE.inkDeep);

    // Brass clapping cymbals on left/right arms
    const cymbalOffset = 9.5 - clap * 5.2;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-cymbalOffset, -2, 4.3, 0, Math.PI * 2);
    ctx.arc(cymbalOffset, -2, 4.3, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.7, COMIC_PALETTE.inkDeep);

    // Monkey head & ears
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(-7, -6.5, 3.1, 0, Math.PI * 2);
    ctx.arc(7, -6.5, 3.1, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);

    ctx.beginPath();
    ctx.arc(0, -5.5, 6.4, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.1, COMIC_PALETTE.inkDeep);

    // Tan snout & fez cap
    ctx.fillStyle = '#e5c199';
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 4.2, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = m.upgraded ? '#c084fc' : '#dc2626';
    ctx.fillRect(-3.6, -13.2, 7.2, 4.2);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-3.6, -13.2, 7.2, 4.2);

    // Glowing fuse / danger eyes
    const blinkOn = !urgent || Math.sin(elapsed * 28) > 0;
    if (blinkOn) {
      ctx.fillStyle = urgent ? '#fef08a' : '#f97316';
      ctx.beginPath();
      ctx.arc(-2.1, -6.5, 1.5, 0, Math.PI * 2);
      ctx.arc(2.1, -6.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/**
 * Draws jagged Dead Wire / Electric Cherry chain-lightning bolts and elemental / PhD shockwave rings.
 */
export function renderElementalArcsAndRingsComic(
  ctx: CanvasRenderingContext2D,
  arcs: readonly ElementalArcFx[],
  rings: readonly ShockwaveRingFx[],
  vp: RenderViewport
): void {
  if (arcs.length === 0 && rings.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < rings.length; i++) {
    const r = rings[i];
    if (r.life <= 0) continue;
    if (!isVisibleInViewport(r.x, r.y, r.maxRadius + 24, vp)) continue;

    const alpha = Math.max(0, Math.min(1, r.life / r.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 5.5 * alpha + 1.5;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = alpha * 0.6;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0 * alpha + 0.6;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius * 0.96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (let i = 0; i < arcs.length; i++) {
    const a = arcs[i];
    if (a.life <= 0) continue;
    const midX = (a.x0 + a.x1) * 0.5;
    const midY = (a.y0 + a.y1) * 0.5;
    const span = Math.hypot(a.x1 - a.x0, a.y1 - a.y0);
    if (!isVisibleInViewport(midX, midY, span * 0.6 + 40, vp)) continue;

    const alpha = Math.max(0, Math.min(1, a.life / a.maxLife));
    const dx = a.x1 - a.x0;
    const dy = a.y1 - a.y0;
    const len = Math.max(1, span);
    const nx = -dy / len;
    const ny = dx / len;
    const steps = Math.max(4, Math.min(9, Math.floor(len / 26)));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x0, a.y0);
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const jitter = Math.sin(s * 13.7 + a.life * 90 + i * 5.3) * 11;
      ctx.lineTo(a.x0 + dx * t + nx * jitter, a.y0 + dy * t + ny * jitter);
    }
    ctx.lineTo(a.x1, a.y1);

    ctx.strokeStyle = a.color;
    ctx.lineWidth = a.width * 2.1;
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, a.width * 0.75);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders bold graphic-novel comic onomatopoeia bursts (CRIT!, SHATTER!, KRA-KOOM!, ZAP!, etc.).
 */
export function renderComicBurstsComic(
  ctx: CanvasRenderingContext2D,
  bursts: readonly ComicBurstFx[],
  vp: RenderViewport
): void {
  if (bursts.length === 0) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < bursts.length; i++) {
    const b = bursts[i];
    if (b.life <= 0) continue;
    if (!isVisibleInViewport(b.x, b.y, 120, vp)) continue;

    const t = 1 - b.life / b.maxLife;
    // Elastic comic pop-in then gentle float & crisp fade
    const popScale =
      t < 0.16
        ? 0.45 + (t / 0.16) * 0.72
        : t < 0.3
          ? 1.17 - ((t - 0.16) / 0.14) * 0.17
          : 1.0;
    const alpha = b.life < 0.24 ? Math.max(0, b.life / 0.24) : 1;
    const riseY = -t * 24;

    ctx.save();
    ctx.translate(b.x, b.y + riseY);
    ctx.rotate(b.angle);
    ctx.scale(b.scale * popScale, b.scale * popScale);
    ctx.globalAlpha = alpha;

    // Jagged starburst flash plate behind peak comic words
    if (b.peak) {
      const spikes = 10;
      const outerR = Math.max(30, b.text.length * 4.4);
      const innerR = outerR * 0.62;
      ctx.beginPath();
      for (let s = 0; s < spikes * 2; s++) {
        const ang = (s * Math.PI) / spikes;
        const rad = s % 2 === 0 ? outerR : innerR;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.56;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = b.accentColor;
      ctx.fill();
      strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);
    }

    ctx.font = `900 ${b.peak ? 19 : 14}px "Agency FB", Agdasima, sans-serif`;
    // Hard offset ink drop shadow
    ctx.fillStyle = COMIC_PALETTE.inkDeep;
    ctx.fillText(b.text, 2.2, 2.4);

    // Crisp black ink stroke + vivid fill
    ctx.lineWidth = b.peak ? 4.4 : 3.6;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText(b.text, 0, 0);

    ctx.fillStyle = b.fillColor;
    ctx.fillText(b.text, 0, 0);

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders world-space tactical pings AND clamped screen-edge directional indicator chevrons
 * for pings currently outside the viewport.
 */
export function renderTacticalPingsWorld(
  ctx: CanvasRenderingContext2D,
  pings: readonly TacticalPingEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (pings.length === 0) return;

  for (let i = 0; i < pings.length; i++) {
    const p = pings[i];
    if (p.life <= 0) continue;
    if (!isVisibleInViewport(p.x, p.y, 70, vp)) continue;

    const fade = Math.min(1, p.life / 1.2);
    const pulse = (elapsed * 1.45 + p.id * 0.3) % 1;
    const bob = Math.sin(elapsed * 6 + p.id) * 3.5;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = fade;

    // Expanding ground radar ring
    ctx.strokeStyle = p.color;
    ctx.globalAlpha = fade * (1 - pulse) * 0.9;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 10 + pulse * 36, 0, Math.PI * 2);
    ctx.stroke();

    // Inner static diamond target
    ctx.globalAlpha = fade;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -11 + bob);
    ctx.lineTo(9, 0 + bob);
    ctx.lineTo(0, 11 + bob);
    ctx.lineTo(-9, 0 + bob);
    ctx.closePath();
    ctx.fill();
    strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);

    ctx.fillStyle = '#070505';
    ctx.beginPath();
    ctx.arc(0, bob, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Callout tag directly above diamond
    ctx.font = '800 11px "Agency FB", Agdasima, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = p.label.toUpperCase();
    const tw = Math.max(44, ctx.measureText(text).width + 14);
    const th = 16;
    const tagY = -24 + bob;

    ctx.fillStyle = 'rgba(10, 7, 6, 0.94)';
    ctx.fillRect(-tw * 0.5, tagY - th * 0.5, tw, th);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-tw * 0.5, tagY - th * 0.5, tw, th);

    ctx.fillStyle = '#f5efe6';
    ctx.fillText(text, 0, tagY + 0.5);

    ctx.restore();
  }
}

/** Screen-space edge arrows for off-screen tactical pings */
export function renderOffscreenPingArrows(
  ctx: CanvasRenderingContext2D,
  pings: readonly TacticalPingEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (pings.length === 0 || vp.width <= 0 || vp.height <= 0) return;

  const padX = 54;
  const padY = 66;
  const cx = vp.width * 0.5;
  const cy = vp.height * 0.5;

  for (let i = 0; i < pings.length; i++) {
    const p = pings[i];
    if (p.life <= 0) continue;

    const sx = p.x - vp.camX;
    const sy = p.y - vp.camY;
    if (sx >= 24 && sx <= vp.width - 24 && sy >= 24 && sy <= vp.height - 24) {
      continue;
    }

    const dx = sx - cx;
    const dy = sy - cy;
    const angle = Math.atan2(dy, dx);
    const maxW = cx - padX;
    const maxH = cy - padY;
    const scaleX = Math.abs(dx) > 1e-4 ? maxW / Math.abs(dx) : 9999;
    const scaleY = Math.abs(dy) > 1e-4 ? maxH / Math.abs(dy) : 9999;
    const t = Math.min(scaleX, scaleY, 1);
    const ex = cx + dx * t;
    const ey = cy + dy * t;
    const fade = Math.min(1, p.life / 1.2);
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 9 + p.id);

    ctx.save();
    ctx.translate(ex, ey);
    ctx.globalAlpha = fade;

    // Directional inked chevron
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, 9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, -9);
    ctx.closePath();
    ctx.fill();
    strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);
    ctx.restore();

    // Compact label beside arrow
    ctx.font = '800 10.5px "Agency FB", Agdasima, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = p.label.toUpperCase();
    const tw = Math.max(40, ctx.measureText(label).width + 10);
    ctx.fillStyle = 'rgba(7, 5, 5, 0.92)';
    ctx.fillRect(-tw * 0.5, 13, tw, 15);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-tw * 0.5, 13, tw, 15);
    ctx.fillStyle = '#f5efe6';
    ctx.fillText(label, 0, 20.8);

    ctx.restore();
  }
}

export interface DynamicReticleParams {
  x: number;
  y: number;
  weaponId: WeaponId;
  spreadPx: number;
  reloading: boolean;
  reloadProgress: number;
  hitmarker: HitmarkerState | null;
  ammoLow: boolean;
  isPackAPunched: boolean;
}

/**
 * Renders the custom graphic-novel tactical crosshair in screen space:
 * dynamic bloom ticks, shotgun scatter ring, integrated radial reload arc, and crit/kill hit flashes.
 */
export function renderDynamicReticleComic(
  ctx: CanvasRenderingContext2D,
  p: DynamicReticleParams
): void {
  const gap = Math.max(5.5, Math.min(34, p.spreadPx));
  const tickLen = p.weaponId === 'HAMR' || p.weaponId === 'AN_94' ? 9 : 7.5;
  const isShotgun = p.weaponId === 'REMINGTON_870' || p.weaponId === 'BLUNDERGAT';
  const baseColor = p.ammoLow
    ? '#ef4444'
    : p.isPackAPunched
      ? '#f0abfc'
      : '#f5efe6';

  ctx.save();
  ctx.translate(p.x, p.y);

  // 1. Shotgun spread circle ring
  if (isShotgun) {
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(0, 0, gap + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, gap + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Four inked directional reticle ticks
  const dirs: ReadonlyArray<readonly [number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  ctx.lineCap = 'square';
  for (let i = 0; i < dirs.length; i++) {
    const [dx, dy] = dirs[i];
    const x0 = dx * gap;
    const y0 = dy * gap;
    const x1 = dx * (gap + tickLen);
    const y1 = dy * (gap + tickLen);

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    ctx.strokeStyle = baseColor;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // Center pinpoint dot
  ctx.fillStyle = COMIC_PALETTE.inkDeep;
  ctx.beginPath();
  ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.ammoLow ? '#ef4444' : '#f4b942';
  ctx.beginPath();
  ctx.arc(0, 0, 1.35, 0, Math.PI * 2);
  ctx.fill();

  // 3. Integrated radial reload arc directly around crosshair
  if (p.reloading) {
    const r = Math.max(17, gap + 5);
    const clamped = Math.max(0, Math.min(1, p.reloadProgress));
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.78)';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f26419';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, -Math.PI * 0.5, -Math.PI * 0.5 + clamped * Math.PI * 2);
    ctx.stroke();
  }

  // 4. Crisp X hitmarker flash (amber for hit, bright crimson for kill, gold for crit)
  if (p.hitmarker && p.hitmarker.timer > 0) {
    const ratio = Math.min(1, p.hitmarker.timer / Math.max(0.01, p.hitmarker.maxTimer));
    const hmInner = 4.5;
    const hmOuter = p.hitmarker.isKill ? 14.5 : 11.5;
    const hmColor = p.hitmarker.isKill
      ? '#ef4444'
      : p.hitmarker.isCritical
        ? '#facc15'
        : '#fff8ee';

    ctx.save();
    ctx.globalAlpha = ratio;
    const diags: ReadonlyArray<readonly [number, number]> = [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (let i = 0; i < diags.length; i++) {
      const [dx, dy] = diags[i];
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      ctx.moveTo(dx * hmInner, dy * hmInner);
      ctx.lineTo(dx * hmOuter, dy * hmOuter);
      ctx.stroke();

      ctx.strokeStyle = hmColor;
      ctx.lineWidth = 2.1;
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
