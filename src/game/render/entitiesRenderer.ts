import {
  BossProjectile,
  CoOpTeammateRenderState,
  CrateEntity,
  FireSource,
  PlayerRenderState,
  RenderViewport,
  ShellCasing,
  Zombie,
} from '../types';
import { COMIC_PALETTE, ComicRenderContext, strokeComicInk } from './comicStyle';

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

/** Draws comic-inked oil drums and scorched ash beds underneath the lighting pass. */
export function renderFirePropsComic(
  ctx: CanvasRenderingContext2D,
  fires: readonly FireSource[],
  vp: RenderViewport
): void {
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    if (!isVisibleInViewport(f.x, f.y, f.radius * 1.6 + 24, vp)) continue;

    ctx.save();
    ctx.translate(f.x, f.y);

    if (f.kind === 'BARREL') {
      // Heavy graphic drop shadow
      ctx.fillStyle = COMIC_PALETTE.shadow;
      ctx.beginPath();
      ctx.arc(3.5, 4.5, f.radius + 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Rusted oil drum body with cel-shaded two-tone rim
      ctx.fillStyle = '#33221d';
      ctx.beginPath();
      ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

      // Warm rim highlight on top-left arc
      ctx.strokeStyle = '#7b4d37';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, f.radius - 2.2, Math.PI * 0.85, Math.PI * 1.78);
      ctx.stroke();

      // Inner glowing coal bed with dark comic slag ring
      ctx.fillStyle = '#8b1e10';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, f.radius - 4.6), 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 1.5, COMIC_PALETTE.ink);

      ctx.fillStyle = '#e04f18';
      ctx.beginPath();
      ctx.arc(-1, -1, Math.max(1.8, (f.radius - 6.5) * 0.6), 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Scorched concrete ash patch with comic ink fracture lines
      ctx.fillStyle = 'rgba(12, 8, 7, 0.76)';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.radius * 1.25, f.radius * 0.95, f.phase, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);

      ctx.fillStyle = 'rgba(138, 28, 12, 0.72)';
      ctx.beginPath();
      ctx.ellipse(0, 0, f.radius * 0.7, f.radius * 0.54, f.phase * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

/** Draws animated cel-shaded + additive flames post-lighting over burning barrels and floor fires. */
export function renderFireFlamesComic(
  ctx: CanvasRenderingContext2D,
  fires: readonly FireSource[],
  vp: RenderViewport,
  elapsed: number
): void {
  ctx.save();
  for (let i = 0; i < fires.length; i++) {
    const f = fires[i];
    if (!isVisibleInViewport(f.x, f.y, f.radius * 2 + 28, vp)) continue;

    const swayX = Math.sin(elapsed * 9.5 + f.phase) * 3.2;
    const swayY = Math.cos(elapsed * 11.2 + f.phase * 1.4) * 2.4 - 2.4;
    const pulse = 0.86 + 0.18 * Math.sin(elapsed * 15.4 + f.phase);
    const baseR = (f.kind === 'BARREL' ? f.radius * 0.84 : f.radius * 0.68) * pulse;

    // 1. Graphic cel-shaded outer comic flame silhouette
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = COMIC_PALETTE.lava;
    for (let k = 0; k < 3; k++) {
      const a = elapsed * 5.2 + f.phase + k * 2.1;
      const lx = f.x + Math.cos(a) * (baseR * 0.3) + swayX * 0.5;
      const ly = f.y + Math.sin(a) * (baseR * 0.28) + swayY * 0.6;
      const r = baseR * (0.64 + 0.16 * Math.sin(elapsed * 13 + k * 1.9 + f.phase));
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 1.3, 'rgba(18, 8, 6, 0.55)');
    }
    ctx.restore();

    // 2. Additive incandescent flame bloom + yellow-white core
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) {
      const a = elapsed * 5.2 + f.phase + k * 2.1;
      const lx = f.x + Math.cos(a) * (baseR * 0.34) + swayX * 0.5;
      const ly = f.y + Math.sin(a) * (baseR * 0.3) + swayY * 0.6;
      const r = baseR * (0.85 + 0.2 * Math.sin(elapsed * 13 + k * 1.9 + f.phase));
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, r);
      g.addColorStop(0, 'rgba(255, 130, 32, 0.84)');
      g.addColorStop(0.55, 'rgba(218, 42, 16, 0.44)');
      g.addColorStop(1, 'rgba(140, 14, 8, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const coreR = baseR * 0.56;
    const cx = f.x + swayX * 0.7;
    const cy = f.y + swayY * 0.75;
    const coreGrad = ctx.createRadialGradient(cx, cy, 0.5, cx, cy, coreR);
    coreGrad.addColorStop(0, 'rgba(255, 248, 212, 0.96)');
    coreGrad.addColorStop(0.45, 'rgba(255, 174, 58, 0.78)');
    coreGrad.addColorStop(1, 'rgba(242, 92, 24, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Draws military weapon/ammo/medkit crates with comic ink outlines, cel-shading, and cross-hatching. */
export function renderCratesComic(
  ctx: CanvasRenderingContext2D,
  crates: readonly CrateEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < crates.length; i++) {
    const c = crates[i];
    const margin = Math.max(c.width, c.height) + 34;
    if (!isVisibleInViewport(c.x, c.y, margin, vp)) continue;

    const hw = c.width * 0.5;
    const hh = c.height * 0.5;

    ctx.save();
    ctx.translate(c.x, c.y);

    const isRayGun = c.kind === 'WEAPON_RAY_GUN';
    const isWallBuy =
      c.kind === 'WEAPON_MP5' ||
      c.kind === 'WEAPON_REMINGTON_870' ||
      c.kind === 'WEAPON_AN_94';

    if (isWallBuy) {
      // BO2 Chalk Wall-Buy Plaque mounted flush on the prison concrete wall
      const pulse = 0.8 + 0.2 * Math.sin(elapsed * 3.8 + i * 1.1);
      const [ar, ag, ab] = c.accentRgb;

      // Subtle luminous chalk-and-accent wall aura for readability on large dark maps
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const auraR = Math.max(c.width, c.height) * 0.72;
      const auraGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, auraR);
      auraGrad.addColorStop(0, `rgba(${ar}, ${ag}, ${ab}, ${0.32 * pulse})`);
      auraGrad.addColorStop(0.55, `rgba(245, 239, 230, ${0.15 * pulse})`);
      auraGrad.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, auraR, auraR * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = COMIC_PALETTE.shadow;
      ctx.fillRect(-hw + 2, -hh + 2, c.width, c.height);

      ctx.fillStyle = '#181c22';
      ctx.fillRect(-hw, -hh, c.width, c.height);
      ctx.beginPath();
      ctx.rect(-hw, -hh, c.width, c.height);
      strokeComicInk(ctx, 2.3, COMIC_PALETTE.inkDeep);

      // Accent side tabs so wall-buy weapon class pops cleanly
      ctx.fillStyle = c.accentColor;
      ctx.fillRect(-hw + 1, -hh + 2, 2.5, c.height - 4);
      ctx.fillRect(hw - 3.5, -hh + 2, 2.5, c.height - 4);

      // Glowing chalk outline frame
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = c.purchased ? c.accentColor : '#f5efe6';
      ctx.lineWidth = 1.65;
      ctx.setLineDash([4, 2.5]);
      ctx.strokeRect(-hw + 3.2, -hh + 2.5, c.width - 6.4, c.height - 5);
      ctx.setLineDash([]);

      // Chalk weapon outline inside plaque
      ctx.fillStyle = c.purchased ? c.accentColor : '#faf5ec';
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.1;
      if (c.kind === 'WEAPON_MP5') {
        ctx.fillRect(-13, -3.5, 22, 3.6);
        ctx.fillRect(-1, 0, 3.5, 4.5);
        ctx.fillRect(-15, -2.5, 4, 4.5);
      } else if (c.kind === 'WEAPON_REMINGTON_870') {
        ctx.fillRect(-17, -2.8, 34, 3.2);
        ctx.fillRect(-5, 0.4, 11, 2.8);
        ctx.fillRect(-18, -1.2, 6, 4.2);
      } else {
        ctx.fillRect(-16, -3.0, 32, 3.6);
        ctx.fillRect(-1, 0.6, 5, 4.4);
        ctx.fillRect(-17, -1.6, 5, 4.2);
      }
      ctx.restore();

      ctx.restore();
      continue;
    }

    // Graphic drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 3.5, -hh + 4.5, c.width, c.height);

    // Base crate body & top-left rim highlight per CrateKind
    ctx.fillStyle = isRayGun ? '#1c2c26' : '#383028';
    ctx.fillRect(-hw, -hh, c.width, c.height);

    // Cel-shaded bottom-right half + hatch texture
    ctx.fillStyle = 'rgba(7, 5, 5, 0.34)';
    ctx.beginPath();
    ctx.moveTo(hw, -hh);
    ctx.lineTo(hw, hh);
    ctx.lineTo(-hw, hh);
    ctx.closePath();
    ctx.fill();

    if (comic.hatchPattern) {
      ctx.save();
      ctx.fillStyle = comic.hatchPattern;
      ctx.beginPath();
      ctx.moveTo(hw, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Top-left rim highlight
    ctx.strokeStyle = isRayGun ? '#397458' : '#6c6256';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, hh - 2);
    ctx.lineTo(-hw + 2, -hh + 2);
    ctx.lineTo(hw - 2, -hh + 2);
    ctx.stroke();

    // Heavy comic ink outer frame
    ctx.beginPath();
    ctx.rect(-hw, -hh, c.width, c.height);
    strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

    // Reinforced iron strapping with ink seams
    ctx.fillStyle = '#20242a';
    ctx.fillRect(-hw + 7.5, -hh + 1, 5, c.height - 2);
    ctx.fillRect(hw - 12.5, -hh + 1, 5, c.height - 2);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-hw + 7.5, -hh + 1, 5, c.height - 2);
    ctx.strokeRect(hw - 12.5, -hh + 1, 5, c.height - 2);

    // Center emblem / weapon stencil with subtle pulse
    const pulse = 0.85 + 0.15 * Math.sin(elapsed * 4.2 + i);
    ctx.save();
    ctx.globalAlpha = c.purchased && c.cooldown > 0 ? 0.45 : pulse;
    ctx.fillStyle = c.accentColor;

    switch (c.kind) {
      case 'MEDKIT_CRATE':
        ctx.beginPath();
        ctx.moveTo(-2.5, -7);
        ctx.lineTo(2.5, -7);
        ctx.lineTo(2.5, -2.5);
        ctx.lineTo(7, -2.5);
        ctx.lineTo(7, 2.5);
        ctx.lineTo(2.5, 2.5);
        ctx.lineTo(2.5, 7);
        ctx.lineTo(-2.5, 7);
        ctx.lineTo(-2.5, 2.5);
        ctx.lineTo(-7, 2.5);
        ctx.lineTo(-7, -2.5);
        ctx.lineTo(-2.5, -2.5);
        ctx.closePath();
        ctx.fill();
        strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);
        break;
      case 'AMMO_SUPPLY':
        // Three upright brass cartridges
        for (const ox of [-5.5, 0, 5.5]) {
          ctx.fillRect(ox - 1.6, -5.5, 3.2, 11);
          ctx.strokeStyle = COMIC_PALETTE.inkDeep;
          ctx.lineWidth = 1.1;
          ctx.strokeRect(ox - 1.6, -5.5, 3.2, 11);
        }
        break;
      case 'WEAPON_RAY_GUN':
        ctx.beginPath();
        ctx.rect(-10, -4, 20, 8);
        ctx.fill();
        strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);
        ctx.fillStyle = '#d4ffea';
        ctx.fillRect(-6, -1.5, 12, 3);
        break;
      case 'WEAPON_MP5':
        // Compact SMG silhouette with curved mag
        ctx.beginPath();
        ctx.rect(-9, -3.5, 17, 4.2);
        ctx.rect(-1, 0.7, 3.2, 5.5);
        ctx.fill();
        strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);
        break;
      case 'WEAPON_REMINGTON_870':
        // Pump shotgun silhouette (long barrel + ribbed pump)
        ctx.beginPath();
        ctx.rect(-11, -3, 22, 3.4);
        ctx.rect(-3, 0.4, 9, 3.2);
        ctx.fill();
        strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);
        break;
      case 'WEAPON_AN_94':
        // Assault rifle + angled mag
        ctx.beginPath();
        ctx.rect(-11, -3.2, 22, 4.2);
        ctx.rect(-1, 1, 4.5, 5);
        ctx.fill();
        strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);
        break;
      case 'WEAPON_HAMR':
        // Heavy LMG + wide drum box
        ctx.beginPath();
        ctx.rect(-11, -4, 22, 4.8);
        ctx.rect(-4.5, 0.8, 8.5, 5.2);
        ctx.fill();
        strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);
        break;
    }
    ctx.restore();

    ctx.restore();
  }
}

/** Draws spinning brass shell casings with crisp comic ink outlines. */
export function renderCasingsComic(
  ctx: CanvasRenderingContext2D,
  casings: readonly ShellCasing[],
  vp: RenderViewport
): void {
  ctx.save();
  for (let i = 0; i < casings.length; i++) {
    const c = casings[i];
    if (!isVisibleInViewport(c.x, c.y, 16, vp)) continue;

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);

    ctx.fillStyle = '#d8b454';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.fillRect(-2.6, -1.1, 5.2, 2.2);
    ctx.strokeRect(-2.6, -1.1, 5.2, 2.2);

    ctx.fillStyle = '#fff0b3';
    ctx.fillRect(-1.4, -0.7, 2.2, 0.9);
    ctx.restore();
  }
  ctx.restore();
}

/** Renders comic-inked orange-white flames wrapping around a burning zombie. */
function drawBurningOverlayComic(ctx: CanvasRenderingContext2D, z: Zombie, timeNow: number): void {
  const r = z.radius;
  ctx.save();
  for (let f = 0; f < 4; f++) {
    const a = f * 1.57 + Math.sin(timeNow * 8 + z.id + f) * 0.45;
    const dist = r * (0.45 + 0.25 * Math.sin(timeNow * 11 + f * 2.1));
    const fx = Math.cos(a) * dist;
    const fy = Math.sin(a) * dist;
    const flameR = (4.8 + 2.2 * Math.sin(timeNow * 14 + f * 1.7 + z.id)) * (z.isCrawler ? 0.85 : 1);

    // Outer orange comic flame tongue with crisp dark ink contour
    ctx.fillStyle = f % 2 === 0 ? COMIC_PALETTE.lava : '#fb923c';
    ctx.beginPath();
    ctx.arc(fx, fy, flameR, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);

    // Hot white-yellow inner core
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.arc(fx + 0.6, fy - 0.6, flameR * 0.46, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Renders Cryo Freeze frost crystals, Brain Rot lime ally halo, and Electric Stun sparks on a zombie. */
function drawElementalStatusOverlayComic(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  timeNow: number
): void {
  const r = z.radius;
  if (z.turnedTimer && z.turnedTimer > 0) {
    // Brain Rot allied aura ring
    ctx.save();
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, r + 5.5 + Math.sin(timeNow * 8) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  if (z.frozenTimer && z.frozenTimer > 0) {
    // Cryo Freeze icy frost shell
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + (z.id % 5);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r * 0.3), Math.sin(a) * (r * 0.3));
      ctx.lineTo(Math.cos(a) * (r * 1.05), Math.sin(a) * (r * 1.05));
      ctx.stroke();
    }
    ctx.restore();
  }
  if (z.electricStunTimer && z.electricStunTimer > 0) {
    // Dead Wire / Electric Cherry crackling cyan arcs
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 1.8;
    for (let k = 0; k < 2; k++) {
      const a0 = timeNow * 14 + z.id + k * 3.1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * (r * 0.7), Math.sin(a0) * (r * 0.7));
      ctx.lineTo(Math.cos(a0 + 0.6) * (r * 1.25), Math.sin(a0 + 0.6) * (r * 1.25));
      ctx.lineTo(Math.cos(a0 + 1.2) * (r * 0.8), Math.sin(a0 + 1.2) * (r * 0.8));
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Renders a fierce quadruped Hellhound with charred coat, orange-red fire veins, and glowing aura. */
function drawHellhoundComic(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  comic: ComicRenderContext,
  timeNow: number
): void {
  const r = z.radius;
  const stride = Math.sin(z.walkPhase) * 4.5;
  const lunge =
    z.attackWindup > 0 && z.attackWindupDuration > 0
      ? (1 - z.attackWindup / z.attackWindupDuration) * 8
      : 0;
  const isFlashed = z.hitFlash > 0;
  const pulse = 0.82 + 0.18 * Math.sin(timeNow * 13 + z.id);

  // 1. Fiery orange-red comic aura behind hound
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const auraGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.9);
  auraGrad.addColorStop(0, `rgba(249, 115, 22, ${0.42 * pulse})`);
  auraGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.22 * pulse})`);
  auraGrad.addColorStop(1, 'rgba(120, 12, 8, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 2. Hard comic drop shadow
  ctx.fillStyle = 'rgba(6, 5, 7, 0.54)';
  ctx.beginPath();
  ctx.ellipse(-2, 3.5, r * 1.32, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Quadruped paws & muscular legs (front & rear pairs)
  const legColor = isFlashed ? '#fff2eb' : '#1b1516';
  ctx.lineCap = 'round';
  ctx.beginPath();
  // Front paws
  ctx.moveTo(r * 0.35, -r * 0.45);
  ctx.lineTo(r * 0.75 + stride + lunge * 0.5, -r * 0.78);
  ctx.moveTo(r * 0.35, r * 0.45);
  ctx.lineTo(r * 0.75 - stride + lunge * 0.5, r * 0.78);
  // Hind legs
  ctx.moveTo(-r * 0.55, -r * 0.38);
  ctx.lineTo(-r * 0.95 - stride, -r * 0.68);
  ctx.moveTo(-r * 0.55, r * 0.38);
  ctx.lineTo(-r * 0.95 + stride, r * 0.68);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 6.2;
  ctx.stroke();
  ctx.strokeStyle = legColor;
  ctx.lineWidth = 3.4;
  ctx.stroke();

  // Jagged burning whip tail
  ctx.beginPath();
  ctx.moveTo(-r * 0.9, 0);
  ctx.lineTo(-r * 1.35, Math.sin(z.walkPhase * 1.4) * 3.5);
  ctx.lineTo(-r * 1.65, -Math.sin(z.walkPhase * 1.4) * 2.5);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 4.6;
  ctx.stroke();
  ctx.strokeStyle = isFlashed ? '#fff2eb' : '#ea580c';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // 4. Lean predatory hound torso (charred black fur + cel-shade)
  ctx.fillStyle = isFlashed ? '#f7ece6' : '#1c1518';
  ctx.beginPath();
  ctx.ellipse(-r * 0.15, 0, r * 1.05, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!isFlashed) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-r * 0.15, 0, r * 1.05, r * 0.62, 0, 0, Math.PI * 2);
    ctx.clip();
    if (comic.hatchPattern) {
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-r * 1.3, -r, r * 1.5, r * 2);
    }
    // Glowing orange-red fire veins across spine & ribs
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.35, -r * 0.24);
    ctx.lineTo(r * 0.15, r * 0.2);
    ctx.lineTo(r * 0.55, -r * 0.12);
    ctx.moveTo(-r * 0.45, -r * 0.18);
    ctx.lineTo(-r * 0.3, -r * 0.52);
    ctx.moveTo(-r * 0.1, r * 0.15);
    ctx.lineTo(0, r * 0.52);
    ctx.stroke();

    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(-r * 0.15, 0, r * 1.05, r * 0.62, 0, 0, Math.PI * 2);
  strokeComicInk(ctx, 2.5, COMIC_PALETTE.inkDeep);

  // 5. Angular snarling Hellhound head, swept ears & snout
  ctx.save();
  ctx.translate(r * 0.72 + lunge * 0.35, 0);

  // Swept pointed ears
  ctx.fillStyle = isFlashed ? '#fff2eb' : '#140e10';
  ctx.beginPath();
  ctx.moveTo(-4, -3);
  ctx.lineTo(-10, -8.5);
  ctx.lineTo(0, -5);
  ctx.closePath();
  ctx.fill();
  strokeComicInk(ctx, 1.7, COMIC_PALETTE.inkDeep);

  ctx.beginPath();
  ctx.moveTo(-4, 3);
  ctx.lineTo(-10, 8.5);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  strokeComicInk(ctx, 1.7, COMIC_PALETTE.inkDeep);

  // Snout / skull wedge
  ctx.fillStyle = isFlashed ? '#fff5ef' : '#261b1c';
  ctx.beginPath();
  ctx.moveTo(-5, -r * 0.42);
  ctx.lineTo(r * 0.58, -r * 0.2);
  ctx.lineTo(r * 0.68, 0);
  ctx.lineTo(r * 0.58, r * 0.2);
  ctx.lineTo(-5, r * 0.42);
  ctx.closePath();
  ctx.fill();
  strokeComicInk(ctx, 2.2, COMIC_PALETTE.inkDeep);

  // Glowing molten jaw / fang crack
  if (!isFlashed) {
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(r * 0.25, -1.6, r * 0.34, 3.2);
  }
  ctx.restore();

  // 6. Melee windup crimson telegraph
  if (z.attackWindup > 0) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r + 5, -0.85, 0.85);
    ctx.stroke();
  }
}

/** Renders a low-profile crawling zombie with bloody drag trail and grasping clawed arms. */
function drawCrawlerZombieComic(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  comic: ComicRenderContext
): void {
  const r = z.radius;
  const crawlPull = Math.sin(z.walkPhase) * 4.2;
  const lunge =
    z.attackWindup > 0 && z.attackWindupDuration > 0
      ? (1 - z.attackWindup / z.attackWindupDuration) * 6
      : 0;
  const isFlashed = z.hitFlash > 0;

  // 1. Bloody drag trail behind crawler
  ctx.fillStyle = 'rgba(136, 16, 20, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.95, 0, r * 0.85, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Low ground shadow
  ctx.fillStyle = 'rgba(6, 5, 7, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-1.5, 2.5, r * 1.1, r * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Clawing outstretched arms pulling forward
  const armFill = isFlashed ? '#f5e8e0' : '#5e665c';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -r * 0.52);
  ctx.lineTo(r + 7 + lunge + crawlPull, -r * 0.34);
  ctx.moveTo(2, r * 0.52);
  ctx.lineTo(r + 7 + lunge - crawlPull, r * 0.34);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 7.2;
  ctx.stroke();
  ctx.strokeStyle = armFill;
  ctx.lineWidth = 4.2;
  ctx.stroke();

  // Sharp bloody claws
  ctx.fillStyle = isFlashed ? '#fff4ef' : '#8b161b';
  for (const [hx, hy] of [
    [r + 7 + lunge + crawlPull, -r * 0.34],
    [r + 7 + lunge - crawlPull, r * 0.34],
  ]) {
    ctx.beginPath();
    ctx.arc(hx, hy, 3.0, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);
  }

  // 4. Severed lower torso & tattered waist stump
  ctx.fillStyle = isFlashed ? '#f7ece6' : '#4a5256';
  ctx.beginPath();
  ctx.ellipse(-r * 0.2, 0, r * 0.82, r * 0.74, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!isFlashed) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-r * 0.2, 0, r * 0.82, r * 0.74, 0, 0, Math.PI * 2);
    ctx.clip();
    if (comic.hatchPattern) {
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-r, -r, r, r * 2);
    }
    // Bloody waist wound at rear
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.ellipse(-r * 0.75, 0, r * 0.35, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(-r * 0.2, 0, r * 0.82, r * 0.74, 0, 0, Math.PI * 2);
  strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);

  // 5. Low forward-tilted head
  ctx.fillStyle = isFlashed ? '#fff5ef' : '#72796c';
  ctx.beginPath();
  ctx.arc(r * 0.28, 0, r * 0.52, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.3, COMIC_PALETTE.inkDeep);

  if (z.attackWindup > 0) {
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, -0.85, 0.85);
    ctx.stroke();
  }
}

/** Renders the armored Prison Warden / Electro-Warden Juggernaut boss in BO2 comic style. */
function drawWardenComic(
  ctx: CanvasRenderingContext2D,
  z: Zombie,
  comic: ComicRenderContext,
  timeNow: number
): void {
  const r = z.radius;
  const isElectro = z.archetype === 'ELECTRO_WARDEN';
  const isFlashed = z.hitFlash > 0;
  const swing = Math.sin(z.walkPhase) * 3.8;
  const lunge =
    z.attackWindup > 0 && z.attackWindupDuration > 0
      ? (1 - z.attackWindup / z.attackWindupDuration) * 8.5
      : 0;

  // 1. Expanding slam warning shockwave ring underneath the boss
  if (z.slamWindup && z.slamWindup > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(timeNow * 24);
    const wave = (timeNow * 2.6) % 1;
    const innerR = r * (1.7 + 0.25 * pulse);
    const outerR = r * (1.9 + wave * 1.9);
    const primaryColor = isElectro ? '#f59e0b' : '#ef4444';
    const secondaryColor = isElectro ? '#e0f2fe' : '#fca5a5';

    ctx.save();
    ctx.fillStyle = isElectro
      ? `rgba(245, 158, 11, ${0.14 + 0.1 * pulse})`
      : `rgba(239, 68, 68, ${0.14 + 0.1 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.fill();

    // Expanding comic shockwave ring
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = Math.max(0.2, 0.92 * (1 - wave * 0.7));
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.stroke();

    // Inner dashed telegraph ring
    ctx.globalAlpha = 0.8 + 0.2 * pulse;
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 2. Heavy juggernaut drop shadow
  ctx.fillStyle = 'rgba(6, 5, 7, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-3, 4.5, r * 1.18, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  // 3. Left armored arm + right attack arm wielding heavy spiked/electrified shock baton
  const armFill = isFlashed ? '#f5e8e0' : '#252930';
  const leftHandX = r * 0.95 + lunge * 0.5 + swing * 0.4;
  const leftHandY = -r * 0.58;
  const rightHandX = r * 0.98 + lunge - swing * 0.45;
  const rightHandY = r * 0.56;

  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -r * 0.72);
  ctx.lineTo(leftHandX, leftHandY);
  ctx.moveTo(2, r * 0.72);
  ctx.lineTo(rightHandX, rightHandY);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 11.4;
  ctx.stroke();
  ctx.strokeStyle = armFill;
  ctx.lineWidth = 7.4;
  ctx.stroke();

  // Left riot gauntlet fist
  ctx.fillStyle = isFlashed ? '#fff4ef' : '#373e47';
  ctx.beginPath();
  ctx.arc(leftHandX, leftHandY, 5.2, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.0, COMIC_PALETTE.inkDeep);

  // Extended spiked / electrified shock baton in attack hand
  ctx.save();
  ctx.translate(rightHandX, rightHandY);
  ctx.rotate(lunge > 0 ? -0.25 : 0.12);

  // Baton handle & reinforced shaft
  ctx.fillStyle = isFlashed ? '#fff4ef' : '#1b1f26';
  ctx.fillRect(-4, -2.5, 22, 5);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.9;
  ctx.strokeRect(-4, -2.5, 22, 5);

  // Heavy spiked / electrified flange head
  ctx.fillStyle = isFlashed ? '#fff4ef' : isElectro ? '#f59e0b' : '#475569';
  ctx.fillRect(15, -4.5, 11, 9);
  ctx.strokeRect(15, -4.5, 11, 9);

  // Spikes / conductor prongs
  ctx.fillStyle = isElectro ? '#e0f2fe' : '#b91c1c';
  for (const sx of [17, 21, 25]) {
    ctx.beginPath();
    ctx.moveTo(sx - 1.5, -4.5);
    ctx.lineTo(sx, -8.5);
    ctx.lineTo(sx + 1.5, -4.5);
    ctx.closePath();
    ctx.fill();
    strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);

    ctx.beginPath();
    ctx.moveTo(sx - 1.5, 4.5);
    ctx.lineTo(sx, 8.5);
    ctx.lineTo(sx + 1.5, 4.5);
    ctx.closePath();
    ctx.fill();
    strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);
  }
  ctx.restore();

  // Right riot gauntlet gripping baton
  ctx.fillStyle = isFlashed ? '#fff4ef' : '#373e47';
  ctx.beginPath();
  ctx.arc(rightHandX, rightHandY, 5.2, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.0, COMIC_PALETTE.inkDeep);

  // 4. Torn blood-stained dark prison jacket torso
  const jacketColor = isFlashed ? '#f7ece6' : isElectro ? '#1b2430' : '#202228';
  ctx.fillStyle = jacketColor;
  ctx.beginPath();
  ctx.ellipse(-2, 0, r * 0.84, r * 1.04, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!isFlashed) {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(-2, 0, r * 0.84, r * 1.04, 0, 0, Math.PI * 2);
    ctx.clip();

    // Rear-half dark cel shading + comic cross-hatch
    ctx.fillStyle = 'rgba(7, 5, 5, 0.42)';
    ctx.fillRect(-r - 4, -r - 4, r * 1.05, r * 2 + 8);
    if (comic.hatchPattern) {
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-r - 4, -r - 4, r * 1.2, r * 2 + 8);
    }

    // Blood stains across torn prison coat
    ctx.fillStyle = 'rgba(153, 27, 27, 0.88)';
    ctx.beginPath();
    ctx.ellipse(4, -7, r * 0.36, r * 0.42, 0.4, 0, Math.PI * 2);
    ctx.ellipse(6, 9, r * 0.28, r * 0.34, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Riot tactical chest straps / hazard trim
    ctx.strokeStyle = isElectro ? '#d97706' : '#4b5563';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-6, -r * 0.8);
    ctx.lineTo(10, 0);
    ctx.lineTo(-6, r * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(-2, 0, r * 0.84, r * 1.04, 0, 0, Math.PI * 2);
  strokeComicInk(ctx, 3.0, COMIC_PALETTE.inkDeep);

  // 5. Heavy charcoal/iron riot shoulder pauldrons with comic rivets & ink outlines
  for (const side of [-1, 1]) {
    const py = side * r * 0.72;
    ctx.save();
    ctx.translate(-2, py);
    ctx.rotate(side * 0.25);

    ctx.fillStyle = isFlashed ? '#fff2eb' : '#343a44';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8.8, 10.6, 0, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);

    if (!isFlashed) {
      // Metallic highlight rim
      ctx.strokeStyle = isElectro ? '#93c5fd' : '#8b95a3';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 6.8, -1.0, 0.9);
      ctx.stroke();

      // Comic iron rivets
      ctx.fillStyle = '#cbd5e1';
      for (const [rx, ry] of [
        [-3.5, -4.5],
        [-3.5, 4.5],
        [3.5, -4.5],
        [3.5, 4.5],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 6. Head: Riveted Spiked Riot Helmet OR Exposed Scarred Skull Face
  ctx.save();
  ctx.translate(4, 0);
  const headR = r * 0.56;

  if (!z.helmetBroken) {
    // Dark riveted spiked steel riot helmet
    ctx.fillStyle = isFlashed ? '#fff5ef' : '#21262e';
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

    if (!isFlashed) {
      // Specular metallic ridge
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, 0, headR * 0.74, -1.2, 1.2);
      ctx.stroke();

      // Helmet crown spike + brow rivets
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-2, -headR + 2);
      ctx.lineTo(-6, -headR - 5);
      ctx.lineTo(3, -headR + 1);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);

      ctx.fillStyle = '#cbd5e1';
      for (const ra of [-0.7, -0.35, 0.35, 0.7]) {
        ctx.beginPath();
        ctx.arc(Math.cos(ra) * (headR * 0.78), Math.sin(ra) * (headR * 0.78), 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing slit visor
      ctx.fillStyle = '#09090b';
      ctx.fillRect(headR * 0.25, -headR * 0.56, headR * 0.54, headR * 1.12);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(headR * 0.25, -headR * 0.56, headR * 0.54, headR * 1.12);

      ctx.fillStyle = isElectro ? '#f59e0b' : '#ef4444';
      ctx.fillRect(headR * 0.42, -headR * 0.44, 3.2, headR * 0.88);
    }
  } else {
    // Exposed scarred, skull-faced mutated head underneath shattered helmet
    ctx.fillStyle = isFlashed ? '#fff5ef' : '#a89c8e';
    ctx.beginPath();
    ctx.arc(0, 0, headR * 0.94, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.7, COMIC_PALETTE.inkDeep);

    if (!isFlashed) {
      // Dark recessed skull cheekbones & brow shadow
      ctx.fillStyle = '#292220';
      ctx.beginPath();
      ctx.arc(headR * 0.32, -headR * 0.34, 3.2, 0, Math.PI * 2);
      ctx.arc(headR * 0.32, headR * 0.34, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Crimson scar slashes across skull
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-headR * 0.45, -headR * 0.35);
      ctx.lineTo(headR * 0.25, headR * 0.15);
      ctx.moveTo(-headR * 0.2, headR * 0.48);
      ctx.lineTo(headR * 0.4, -headR * 0.15);
      ctx.stroke();

      // Jagged exposed teeth along front jaw
      ctx.fillStyle = '#e7e0d3';
      ctx.fillRect(headR * 0.58, -4.2, 3.2, 2.4);
      ctx.fillRect(headR * 0.58, -1.2, 3.2, 2.4);
      ctx.fillRect(headR * 0.58, 1.8, 3.2, 2.4);
    }
  }
  ctx.restore();

  // 7. Electro-Warden: 3 crackling electric arc bolts orbiting shoulders & baton
  if (isElectro) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let b = 0; b < 3; b++) {
      const baseAngle = timeNow * 4.4 + z.id * 1.3 + b * ((Math.PI * 2) / 3);
      const arcR = r * 1.15;
      const a0 = baseAngle;
      const a1 = baseAngle + 0.52;
      const a2 = baseAngle + 1.04;
      const jitter = Math.sin(timeNow * 34 + b * 4.7) * 5.2;

      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * arcR, Math.sin(a0) * arcR);
      ctx.lineTo(Math.cos(a1) * (arcR + jitter), Math.sin(a1) * (arcR + jitter));
      ctx.lineTo(Math.cos(a2) * arcR, Math.sin(a2) * arcR);

      ctx.strokeStyle = b % 2 === 0 ? 'rgba(245, 158, 11, 0.85)' : 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 8. Melee windup heavy strike arc
  if (z.attackWindup > 0) {
    ctx.strokeStyle = isElectro ? '#f59e0b' : '#ef4444';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 6.5, -0.95, 0.95);
    ctx.stroke();

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r + 8.8, -0.85, 0.85);
    ctx.stroke();
  }
}

/** Draws zombies with BO2 comic ink outlines, cel-shading, cross-hatching, and archetype armor. */
export function renderZombiesComic(
  ctx: CanvasRenderingContext2D,
  zombies: readonly Zombie[],
  comic: ComicRenderContext,
  vp: RenderViewport
): void {
  const timeNow = typeof performance !== 'undefined' ? performance.now() * 0.001 : 0;

  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    const isBoss = z.archetype === 'WARDEN' || z.archetype === 'ELECTRO_WARDEN';
    const margin = isBoss ? z.radius * 4 + 44 : z.radius * 2 + 26;
    if (!isVisibleInViewport(z.x, z.y, margin, vp)) continue;

    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.angle);

    if (isBoss) {
      drawWardenComic(ctx, z, comic, timeNow);
      if (z.isBurning || (z.burnTimer && z.burnTimer > 0)) {
        drawBurningOverlayComic(ctx, z, timeNow);
      }
      drawElementalStatusOverlayComic(ctx, z, timeNow);
      ctx.restore();
      continue;
    }

    if (z.archetype === 'HELLHOUND') {
      drawHellhoundComic(ctx, z, comic, timeNow);
      if (z.isBurning || (z.burnTimer && z.burnTimer > 0)) {
        drawBurningOverlayComic(ctx, z, timeNow);
      }
      drawElementalStatusOverlayComic(ctx, z, timeNow);
      ctx.restore();
      continue;
    }

    if (z.isCrawler) {
      drawCrawlerZombieComic(ctx, z, comic);
      if (z.isBurning || (z.burnTimer && z.burnTimer > 0)) {
        drawBurningOverlayComic(ctx, z, timeNow);
      }
      drawElementalStatusOverlayComic(ctx, z, timeNow);
      ctx.restore();
      continue;
    }

    const swing = Math.sin(z.walkPhase) * 3.2;
    const lunge =
      z.attackWindup > 0 && z.attackWindupDuration > 0
        ? (1 - z.attackWindup / z.attackWindupDuration) * 7
        : 0;
    const isFlashed = z.hitFlash > 0;

    // 1. Hard comic drop shadow
    ctx.fillStyle = 'rgba(6, 5, 7, 0.5)';
    ctx.beginPath();
    ctx.ellipse(-2.5, 3.5, z.radius * 1.06, z.radius * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Outstretched decayed arms: thick ink outer pass + colored inner fill
    const armFill = isFlashed
      ? '#f5e8e0'
      : z.archetype === 'BRUTE'
      ? '#303944'
      : z.archetype === 'RUNNER'
      ? '#7c6a62'
      : '#5b6660';
    const armWidth = z.archetype === 'BRUTE' ? 7 : 4.5;

    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(2, -z.radius * 0.65);
    ctx.lineTo(z.radius + 5 + lunge + swing * 0.5, -z.radius * 0.42);
    ctx.moveTo(2, z.radius * 0.65);
    ctx.lineTo(z.radius + 5 + lunge - swing * 0.5, z.radius * 0.42);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = armWidth + 3.2;
    ctx.stroke();
    ctx.strokeStyle = armFill;
    ctx.lineWidth = armWidth;
    ctx.stroke();

    // Bloodied hands with ink outline
    const leftHandX = z.radius + 5 + lunge + swing * 0.5;
    const leftHandY = -z.radius * 0.42;
    const rightHandX = z.radius + 5 + lunge - swing * 0.5;
    const rightHandY = z.radius * 0.42;

    ctx.fillStyle = isFlashed ? '#fff4ef' : '#7b161a';
    ctx.beginPath();
    ctx.arc(leftHandX, leftHandY, 3.1, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);

    ctx.beginPath();
    ctx.arc(rightHandX, rightHandY, 3.1, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);

    // 3. Shoulders / Torso with cel-shaded split + comic hatch shadow
    const torsoBase = isFlashed
      ? '#f7ece6'
      : z.archetype === 'BRUTE'
      ? '#252e38'
      : z.archetype === 'RUNNER'
      ? '#6e5e58'
      : '#4c5559';

    ctx.fillStyle = torsoBase;
    ctx.beginPath();
    ctx.ellipse(-1, 0, z.radius * 0.74, z.radius * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear-half shadow + hatch pattern clipped to torso
    if (!isFlashed) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(-1, 0, z.radius * 0.74, z.radius * 0.98, 0, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = 'rgba(7, 5, 5, 0.34)';
      ctx.fillRect(-z.radius - 2, -z.radius - 2, z.radius * 0.95, z.radius * 2 + 4);

      if (comic.hatchPattern) {
        ctx.fillStyle = comic.hatchPattern;
        ctx.fillRect(-z.radius - 2, -z.radius - 2, z.radius * 1.1, z.radius * 2 + 4);
      }

      // Torn blood stains across chest/shoulders
      if (z.bloodied || z.archetype === 'RUNNER') {
        ctx.fillStyle = 'rgba(148, 18, 22, 0.85)';
        ctx.beginPath();
        ctx.ellipse(2, -3, z.radius * 0.38, z.radius * 0.45, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Thick comic ink contour around torso
    ctx.beginPath();
    ctx.ellipse(-1, 0, z.radius * 0.74, z.radius * 0.98, 0, 0, Math.PI * 2);
    strokeComicInk(ctx, 2.5, COMIC_PALETTE.inkDeep);

    // 4. Riot Brute steel shoulder armor pauldrons
    if (z.archetype === 'BRUTE') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = isFlashed ? '#fff2eb' : '#3a4654';
        ctx.beginPath();
        ctx.arc(-2, side * z.radius * 0.65, 6.6, 0, Math.PI * 2);
        ctx.fill();
        strokeComicInk(ctx, 2.0, COMIC_PALETTE.inkDeep);

        ctx.strokeStyle = '#7c8ea1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-2, side * z.radius * 0.65, 4.4, -0.9, 0.7);
        ctx.stroke();
      }
    }

    // 5. Head / Helmet with cel highlight & ink contour
    const headBase = isFlashed
      ? '#fff5ef'
      : z.archetype === 'BRUTE'
      ? '#1d242c'
      : z.archetype === 'RUNNER'
      ? '#9b8d82'
      : '#72796c';

    ctx.fillStyle = headBase;
    ctx.beginPath();
    ctx.arc(3, 0, z.radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    if (!isFlashed) {
      ctx.strokeStyle = 'rgba(246, 216, 168, 0.3)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(3, 0, z.radius * 0.4, -0.9, 0.9);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(3, 0, z.radius * 0.55, 0, Math.PI * 2);
    strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);

    // 6. Melee windup crimson telegraph arc + comic strike ticks
    if (z.attackWindup > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius + 4.5, -0.9, 0.9);
      ctx.stroke();

      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, z.radius + 6.4, -0.8, 0.8);
      ctx.stroke();
    }

    if (z.isBurning || (z.burnTimer && z.burnTimer > 0)) {
      drawBurningOverlayComic(ctx, z, timeNow);
    }
    drawElementalStatusOverlayComic(ctx, z, timeNow);

    ctx.restore();
  }
}

/** Draws glowing post-lighting BO2 zombie, Hellhound, and Warden boss eye/visor glints. */
export function renderZombieEyeGlintsComic(
  ctx: CanvasRenderingContext2D,
  zombies: readonly Zombie[],
  playerX: number,
  playerY: number,
  vp: RenderViewport,
  brownoutIntensity = 0
): void {
  const bBoost = Math.max(0, Math.min(1, brownoutIntensity));
  for (let i = 0; i < zombies.length; i++) {
    const z = zombies[i];
    if (!isVisibleInViewport(z.x, z.y, z.radius + 24, vp)) continue;

    const isBoss = z.archetype === 'WARDEN' || z.archetype === 'ELECTRO_WARDEN';
    const isHound = z.archetype === 'HELLHOUND';
    const isTurned = Boolean(z.turnedTimer && z.turnedTimer > 0);
    const baseRange = isBoss ? 860 : isHound ? 540 : 460;
    const maxRange = baseRange + bBoost * 390;
    const dist = Math.hypot(z.x - playerX, z.y - playerY);
    if (dist > maxRange) continue;

    const baseAlpha = isBoss
      ? Math.max(0.55, Math.min(1.0, (maxRange - dist) / 420))
      : Math.max(0, Math.min(isHound ? 0.96 : 0.85, (maxRange - dist) / 360));
    const alpha = Math.min(1.0, baseAlpha + bBoost * 0.42);
    ctx.save();
    ctx.translate(z.x, z.y);
    ctx.rotate(z.angle);
    ctx.globalCompositeOperation = 'lighter';

    if (isBoss) {
      const isElectro = z.archetype === 'ELECTRO_WARDEN';
      const headR = z.radius * 0.56;
      const bossCenterX = 4;

      if (!z.helmetBroken) {
        // Blazing slit visor glow punching through darkness
        const vx = bossCenterX + headR * 0.42;
        const vh = headR * 0.88;
        const visorGrad = ctx.createRadialGradient(vx + 1.5, 0, 1, vx + 1.5, 0, 14);
        if (isElectro) {
          visorGrad.addColorStop(0, `rgba(254, 240, 138, ${alpha * 0.95})`);
          visorGrad.addColorStop(0.45, `rgba(245, 158, 11, ${alpha * 0.72})`);
          visorGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else {
          visorGrad.addColorStop(0, `rgba(254, 202, 202, ${alpha * 0.95})`);
          visorGrad.addColorStop(0.45, `rgba(239, 68, 68, ${alpha * 0.72})`);
          visorGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
        }
        ctx.fillStyle = visorGrad;
        ctx.beginPath();
        ctx.arc(vx + 1.5, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isElectro
          ? `rgba(254, 249, 195, ${alpha})`
          : `rgba(254, 226, 226, ${alpha})`;
        ctx.fillRect(vx, -vh * 0.5, 3.6, vh);
      } else {
        // Exposed glowing skull eyes punching through darkness
        const ex = bossCenterX + headR * 0.34;
        const eyOffset = headR * 0.34;
        const haloColor = isElectro
          ? `rgba(245, 158, 11, ${alpha * 0.88})`
          : `rgba(239, 68, 68, ${alpha * 0.88})`;
        const coreColor = isElectro
          ? `rgba(224, 242, 254, ${alpha})`
          : `rgba(254, 226, 226, ${alpha})`;

        ctx.fillStyle = haloColor;
        ctx.beginPath();
        ctx.arc(ex + 1, -eyOffset, 6.2, 0, Math.PI * 2);
        ctx.arc(ex + 1, eyOffset, 6.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(ex + 1, -eyOffset, 2.4, 0, Math.PI * 2);
        ctx.arc(ex + 1, eyOffset, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      continue;
    }

    const ex = isHound ? z.radius * 0.72 : z.isCrawler ? z.radius * 0.56 : z.radius * 0.53;
    const eyOffset = isHound ? 2.8 : 2.5;
    const glowRadius = (isHound ? 4.4 : 3.3) + bBoost * 1.4;

    const glowColor = isTurned
      ? `rgba(132, 204, 22, ${alpha * 0.92})`
      : isHound
      ? `rgba(255, 82, 24, ${alpha * 0.86})`
      : z.archetype === 'BRUTE'
      ? `rgba(255, 118, 42, ${alpha * 0.65})`
      : z.archetype === 'RUNNER'
      ? `rgba(248, 48, 48, ${alpha * 0.72})`
      : `rgba(234, 186, 72, ${alpha * 0.65})`;

    const coreColor = isTurned
      ? `rgba(217, 249, 157, ${alpha})`
      : isHound
      ? `rgba(255, 238, 160, ${alpha})`
      : z.archetype === 'BRUTE'
      ? `rgba(255, 224, 168, ${alpha})`
      : z.archetype === 'RUNNER'
      ? `rgba(255, 198, 198, ${alpha})`
      : `rgba(255, 240, 180, ${alpha * 0.92})`;

    // Soft additive eye halo
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(ex + 1, -eyOffset, glowRadius, 0, Math.PI * 2);
    ctx.arc(ex + 1, eyOffset, glowRadius, 0, Math.PI * 2);
    ctx.fill();

    // Sharp glowing comic eye points
    ctx.fillStyle = coreColor;
    ctx.fillRect(ex, -eyOffset - 1.0, isHound ? 3.0 : 2.4, 2.1);
    ctx.fillRect(ex, eyOffset - 1.1, isHound ? 3.0 : 2.4, 2.1);

    ctx.restore();
  }
}

/**
 * Renders crackling electric shock spheres launched by the Electro-Warden boss:
 * dark comic ink outer ring, pulsing amber-white arc tendrils, and incandescent core.
 */
export function renderBossProjectilesComic(
  ctx: CanvasRenderingContext2D,
  projectiles: readonly BossProjectile[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (projectiles.length === 0) return;

  ctx.save();
  for (let i = 0; i < projectiles.length; i++) {
    const p = projectiles[i];
    if (p.life <= 0) continue;
    if (!isVisibleInViewport(p.x, p.y, p.radius + 36, vp)) continue;

    const pulse = 0.86 + 0.14 * Math.sin(elapsed * 22 + p.id * 1.7);
    const r = Math.max(5, p.radius);

    ctx.save();
    ctx.translate(p.x, p.y);

    // 1. Additive outer electric bloom
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = r * 2.5 * pulse;
    const auraGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, auraR);
    auraGrad.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
    auraGrad.addColorStop(0.4, 'rgba(245, 158, 11, 0.56)');
    auraGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.24)');
    auraGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Dark comic ink outer sphere ring
    ctx.fillStyle = p.color || '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);

    // 3. Pulsing amber-white arc tendrils radiating around the sphere
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let t = 0; t < 4; t++) {
      const a0 = elapsed * 10 + p.id * 2.1 + t * (Math.PI * 0.5);
      const rMid = r * (1.28 + 0.25 * Math.sin(elapsed * 30 + t * 1.9));
      const rTip = r * (1.75 + 0.3 * Math.cos(elapsed * 26 + t * 2.3));
      const aMid = a0 + Math.sin(elapsed * 34 + t) * 0.32;
      const aTip = a0 - Math.cos(elapsed * 28 + t) * 0.22;

      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * (r * 0.75), Math.sin(a0) * (r * 0.75));
      ctx.lineTo(Math.cos(aMid) * rMid, Math.sin(aMid) * rMid);
      ctx.lineTo(Math.cos(aTip) * rTip, Math.sin(aTip) * rTip);

      ctx.strokeStyle = t % 2 === 0 ? 'rgba(251, 191, 36, 0.9)' : 'rgba(224, 242, 254, 0.88)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();

    // 4. Incandescent core
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.52 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
  ctx.restore();
}

/** Draws the player's active weapon silhouette (all 7 BO2 weapons + Pack-a-Punch variants). */
function drawPlayerWeaponComic(
  ctx: CanvasRenderingContext2D,
  player: Readonly<PlayerRenderState>,
  isPap: boolean
): void {
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;

  switch (player.activeWeaponId) {
    case 'M1911': {
      // Classic WWII M1911 semi-auto pistol (Mustang & Sally chrome/violet when PaP)
      ctx.fillStyle = isPap ? '#6d28d9' : '#333940';
      ctx.fillRect(2, -2.4, 14.5, 4.8);
      ctx.lineWidth = 1.7;
      ctx.strokeRect(2, -2.4, 14.5, 4.8);

      // Walnut grip / PaP neon rail
      ctx.fillStyle = isPap ? COMIC_PALETTE.papGlow : '#6b442a';
      ctx.fillRect(2.8, -1.2, 5.2, 2.4);

      // Barrel crown
      ctx.fillStyle = isPap ? '#e9d5ff' : '#828d98';
      ctx.fillRect(16.5, -1.5, 2.5, 3);
      ctx.strokeRect(16.5, -1.5, 2.5, 3);
      break;
    }
    case 'MP5': {
      // Compact BO2 MP5 submachine gun + curved mag
      ctx.fillStyle = isPap ? '#4c1d95' : '#252a30';
      ctx.fillRect(1, -2.8, 19, 5.6);
      ctx.lineWidth = 1.7;
      ctx.strokeRect(1, -2.8, 19, 5.6);

      // Curved box magazine sticking out side
      ctx.fillStyle = isPap ? '#7c3aed' : '#181b20';
      ctx.fillRect(10, 2.4, 4.8, 4.4);
      ctx.strokeRect(10, 2.4, 4.8, 4.4);

      // Sight rail / PaP core strip
      ctx.fillStyle = isPap ? COMIC_PALETTE.papGlow : '#525b66';
      ctx.fillRect(3.5, -1.4, 11, 2.2);

      // Short SMG barrel & flash hider
      ctx.fillStyle = '#14171c';
      ctx.fillRect(20, -1.5, 5.5, 3);
      ctx.strokeRect(20, -1.5, 5.5, 3);
      break;
    }
    case 'REMINGTON_870': {
      // Heavy 12-gauge Remington 870 pump shotgun
      ctx.fillStyle = isPap ? '#4a3052' : '#2a2f36';
      ctx.fillRect(0.5, -3.1, 21, 6.2);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(0.5, -3.1, 21, 6.2);

      // Ribbed wood / polymer forend pump grip
      ctx.fillStyle = isPap ? '#9333ea' : '#6d442a';
      ctx.fillRect(13.5, -2.8, 8.5, 5.6);
      ctx.strokeRect(13.5, -2.8, 8.5, 5.6);

      // Long barrel + underbarrel tube
      ctx.fillStyle = isPap ? '#d8b4fe' : '#535c66';
      ctx.fillRect(21.5, -1.8, 10.5, 3.6);
      ctx.strokeRect(21.5, -1.8, 10.5, 3.6);
      break;
    }
    case 'AN_94': {
      // Sleek AN-94 rifle + signature canted magazine
      ctx.fillStyle = isPap ? '#4a3f57' : '#262c32';
      ctx.fillRect(1, -2.6, 23, 5.2);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(1, -2.6, 23, 5.2);

      // Canted mag
      ctx.fillStyle = isPap ? '#7c3aed' : '#1a1e24';
      ctx.fillRect(11, 2.2, 6, 3.6);
      ctx.strokeRect(11, 2.2, 6, 3.6);

      // Top receiver highlight / PaP glowing circuit stripe
      ctx.fillStyle = isPap ? COMIC_PALETTE.papGlow : '#58626c';
      ctx.fillRect(4, -1.4, 13, 2.2);

      // Heavy barrel
      ctx.fillStyle = '#14171c';
      ctx.fillRect(24, -1.3, 7, 2.6);
      ctx.strokeRect(24, -1.3, 7, 2.6);
      break;
    }
    case 'HAMR': {
      // Bulky HAMR LMG + wide box drum mag + vented barrel shroud
      ctx.fillStyle = isPap ? '#4a3d58' : '#3d3a32';
      ctx.fillRect(0, -4.2, 24, 8.4);
      ctx.lineWidth = 1.9;
      ctx.strokeRect(0, -4.2, 24, 8.4);

      // Drum magazine
      ctx.fillStyle = isPap ? '#6d28d9' : '#1d2126';
      ctx.fillRect(9.5, 3.2, 7.5, 4.6);
      ctx.strokeRect(9.5, 3.2, 7.5, 4.6);

      // Shroud & heavy barrel
      ctx.fillStyle = isPap ? COMIC_PALETTE.papGlow : '#636b75';
      ctx.fillRect(24, -2.1, 10, 4.2);
      ctx.strokeRect(24, -2.1, 10, 4.2);
      break;
    }
    case 'RAY_GUN': {
      // Iconic BO2 Ray Gun (Porter's X2 chrome/magenta when Pack-a-Punched)
      ctx.fillStyle = isPap ? '#5b21b6' : '#a81c20';
      ctx.fillRect(1.5, -3.7, 18.5, 7.4);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(1.5, -3.7, 18.5, 7.4);

      ctx.fillStyle = isPap ? '#d8b4fe' : '#96a0aa';
      ctx.fillRect(19.5, -2.3, 8, 4.6);
      ctx.strokeRect(19.5, -2.3, 8, 4.6);

      // Glowing plasma coils & muzzle emitter
      ctx.fillStyle = isPap ? '#f0abfc' : COMIC_PALETTE.plasma;
      ctx.fillRect(11, -4.2, 2.3, 8.4);
      ctx.fillRect(15, -4.2, 2.3, 8.4);
      ctx.fillRect(26.5, -1.5, 3, 3);
      break;
    }
    case 'BLUNDERGAT': {
      // Iconic Mob of the Dead brass & mahogany quad-barrel Blundergat ("The Sweeper" when PaP)
      ctx.fillStyle = isPap ? '#581c87' : '#5c3317';
      ctx.fillRect(0.5, -3.8, 13, 7.6);
      ctx.lineWidth = 1.8;
      ctx.strokeRect(0.5, -3.8, 13, 7.6);

      // Ornate brass receiver & quad-barrel assembly
      ctx.fillStyle = isPap ? COMIC_PALETTE.papGlow : '#b45309';
      ctx.fillRect(13.5, -3.4, 10, 6.8);
      ctx.strokeRect(13.5, -3.4, 10, 6.8);

      // Wide flared blunderbuss bell muzzle
      ctx.fillStyle = isPap ? '#f0abfc' : '#d97706';
      ctx.beginPath();
      ctx.moveTo(23.5, -3.2);
      ctx.lineTo(30.5, -5.0);
      ctx.lineTo(30.5, 5.0);
      ctx.lineTo(23.5, 3.2);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.7, COMIC_PALETTE.inkDeep);
      break;
    }
  }
}

/** Draws the player in BO2 comic style with all 7 weapons, downed Last Stand, and sprint lean. */
export function renderPlayerComic(
  ctx: CanvasRenderingContext2D,
  player: Readonly<PlayerRenderState>,
  comic: ComicRenderContext,
  vp?: RenderViewport,
  accentColor?: string
): void {
  if (vp && !isVisibleInViewport(player.x, player.y, player.radius + 44, vp)) return;

  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);

  const isDowned = Boolean(player.isDowned);
  const isSprinting = Boolean(player.isSprinting) && !isDowned;
  const bob = Math.sin(player.walkPhase) * (isSprinting ? 2.1 : 1.4);
  const isPap = Boolean(player.activeWeaponPackAPunched);

  if (isDowned) {
    // Crimson Last Stand bleedout puddle beneath kneeling soldier
    ctx.fillStyle = 'rgba(138, 16, 20, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-2, 1, 19, 17, 0.3, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);
  }

  // Forward tactical lean when sprinting, slumped posture when downed
  if (isSprinting) {
    ctx.translate(2.4, 0);
  } else if (isDowned) {
    ctx.translate(-1.5, 0);
  }

  // 1. Graphic drop shadow
  ctx.fillStyle = 'rgba(6, 5, 7, 0.54)';
  ctx.beginPath();
  ctx.ellipse(-2.5, 3.5, isDowned ? 19 : 17.5, isDowned ? 16.5 : 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sprawled legs hint when downed
  if (isDowned) {
    ctx.fillStyle = '#333b30';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(-10, -7, 8, 4.2, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-11, 7, 8, 4.2, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 2. Olive-drab soldier shoulders with cel shading & hatch
  ctx.fillStyle = player.hurtGrace > 0.42 || isDowned ? '#8a2527' : '#4a5546';
  ctx.beginPath();
  ctx.ellipse(isSprinting ? 1 : -2, bob * 0.3, isDowned ? 11 : 12, isDowned ? 14.5 : 16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(isSprinting ? 1 : -2, bob * 0.3, isDowned ? 11 : 12, isDowned ? 14.5 : 16, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(7, 5, 5, 0.32)';
  ctx.fillRect(-15, -18, 12, 36);
  if (comic.hatchPattern) {
    ctx.fillStyle = comic.hatchPattern;
    ctx.fillRect(-15, -18, 13, 36);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(isSprinting ? 1 : -2, bob * 0.3, isDowned ? 11 : 12, isDowned ? 14.5 : 16, 0, 0, Math.PI * 2);
  strokeComicInk(ctx, 2.6, COMIC_PALETTE.inkDeep);

  // Tactical webbing straps
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-8, -9);
  ctx.lineTo(4, -7);
  ctx.moveTo(-8, 9);
  ctx.lineTo(4, 7);
  ctx.stroke();

  ctx.strokeStyle = '#6c6550';
  ctx.lineWidth = 2.0;
  ctx.stroke();

  // Co-op tactical shoulder insignia patches when accentColor is provided
  if (accentColor) {
    const patchX = isSprinting ? -0.5 : -3.0;
    const patchY = (isDowned ? 11.2 : 12.6) + bob * 0.25;
    for (const side of [-1, 1] as const) {
      ctx.save();
      ctx.translate(patchX, side * patchY);
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.moveTo(-3.2, -2.1);
      ctx.lineTo(2.4, -2.1);
      ctx.lineTo(3.8, 0);
      ctx.lineTo(2.4, 2.1);
      ctx.lineTo(-3.2, 2.1);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);
      ctx.restore();
    }
  }

  // 3. Right arm & inked weapon silhouette (recoils backward by muzzleKick, canted if sprinting)
  ctx.save();
  ctx.translate(-player.muzzleKick, isSprinting ? 3.5 : 5);
  if (isSprinting) {
    ctx.rotate(-0.24);
  } else if (isDowned) {
    ctx.rotate(-0.08);
  }
  drawPlayerWeaponComic(ctx, player, isPap);
  ctx.restore();

  // 4. Mounted tactical flashlight on left forearm (or frag cook indicator)
  ctx.save();
  if (isSprinting) {
    ctx.rotate(0.14);
  }
  ctx.fillStyle = '#242a30';
  ctx.fillRect(6, -9.2, 9.5, 3.8);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(6, -9.2, 9.5, 3.8);
  ctx.fillStyle = '#e5f0fa';
  ctx.fillRect(14, -8.6, 2.1, 2.6);

  if (player.grenadeCookRatio && player.grenadeCookRatio > 0) {
    ctx.fillStyle = player.grenadeCookRatio > 0.65 ? '#ef4444' : '#65a30d';
    ctx.beginPath();
    ctx.arc(11, -12.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.2, COMIC_PALETTE.inkDeep);
  }
  ctx.restore();

  // 5. Classic steel M1 helmet with comic ink contour & cel highlight
  const helmetX = isDowned ? -2.5 : isSprinting ? 2.0 : 0;
  const helmetY = isDowned ? 1.5 : 0;
  const helmetR = isDowned ? 8.4 : 9.1;
  ctx.fillStyle = '#3d473b';
  ctx.beginPath();
  ctx.arc(helmetX, helmetY, helmetR, 0, Math.PI * 2);
  ctx.fill();

  if (accentColor) {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(helmetX, helmetY, helmetR - 1.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(helmetX, helmetY, helmetR, 0, Math.PI * 2);
  strokeComicInk(ctx, 2.5, COMIC_PALETTE.inkDeep);

  ctx.strokeStyle = accentColor ?? '#6f7b6a';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.arc(helmetX + 1, helmetY - 1, 6.0, -1.2, 0.95);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders co-op teammates in BO2 comic style with squad-colored helmet bands/insignias,
 * compact inked callsign badges, and pulsing Last Stand bleedout/revive indicators.
 */
export function renderTeammatesComic(
  ctx: CanvasRenderingContext2D,
  teammates: readonly CoOpTeammateRenderState[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  if (teammates.length === 0) return;

  for (let i = 0; i < teammates.length; i++) {
    const t = teammates[i];
    if (t.isSpectating) continue;
    if (!isVisibleInViewport(t.x, t.y, t.radius + 70, vp)) continue;

    // 1. Draw the teammate character with squad accent color
    renderPlayerComic(ctx, t, comic, vp, t.color);

    ctx.save();

    // 2. Downed Last Stand bleedout ring & golden revive progress arc
    if (t.isDowned) {
      const bleedRatio = Math.max(0, Math.min(1, t.bleedoutRatio));
      const reviveRatio = Math.max(0, Math.min(1, t.reviveProgress));
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.5 + t.slot * 1.3);
      const ringR = t.radius + 11;

      // Dark ink backing ring
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.88)';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.arc(t.x, t.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Bleedout remaining arc (pulsing crimson/amber)
      if (bleedRatio > 0.005) {
        ctx.strokeStyle =
          bleedRatio > 0.35
            ? pulse > 0.5
              ? '#f26419'
              : '#dc2626'
            : pulse > 0.45
              ? '#dc2626'
              : '#991b1b';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(t.x, t.y, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * bleedRatio);
        ctx.stroke();
      }

      // Golden revive progress arc when an ally is actively reviving
      if (reviveRatio > 0) {
        const revR = ringR + 4.8;
        ctx.strokeStyle = COMIC_PALETTE.inkDeep;
        ctx.lineWidth = 5.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(t.x, t.y, revR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * reviveRatio);
        ctx.stroke();

        ctx.strokeStyle = '#f4b942';
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.arc(t.x, t.y, revR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * reviveRatio);
        ctx.stroke();
      }
    }

    // 3. Compact comic-inked overhead callsign badge
    const callsign = (t.name || `P${t.slot + 1}`).toUpperCase();
    ctx.font = '700 10px "Agency FB", Agdasima, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textW = ctx.measureText(callsign).width;
    const badgeW = Math.max(30, textW + 12);
    const badgeH = 15;
    const badgeX = t.x - badgeW * 0.5;
    const badgeY = t.y - t.radius - 26;

    ctx.fillStyle = '#0b0807';
    ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

    // Squad color top accent bar
    ctx.fillStyle = t.color;
    ctx.fillRect(badgeX + 1, badgeY + 1, badgeW - 2, 2.5);

    ctx.fillStyle = '#f5efe6';
    ctx.fillText(callsign, t.x, badgeY + badgeH * 0.5 + 1.2);

    // 4. Floating pulsing crimson REVIVE cross badge above callsign when downed
    if (t.isDowned) {
      const bob = Math.sin(elapsed * 6.5 + t.slot * 1.7) * 2.4;
      const revPulse = 0.5 + 0.5 * Math.sin(elapsed * 9.5 + t.slot);
      const revText = 'REVIVE';
      const revTextW = ctx.measureText(revText).width;
      const revW = revTextW + 22;
      const revH = 15;
      const revX = t.x - revW * 0.5;
      const revY = badgeY - revH - 4 + bob;

      ctx.fillStyle = revPulse > 0.5 ? '#dc2626' : '#991b1b';
      ctx.fillRect(revX, revY, revW, revH);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.0;
      ctx.strokeRect(revX, revY, revW, revH);

      // Medical cross icon on left side of REVIVE badge
      const cx = revX + 8;
      const cy = revY + revH * 0.5;
      ctx.fillStyle = '#fef2f2';
      ctx.fillRect(cx - 1.3, cy - 4.0, 2.6, 8.0);
      ctx.fillRect(cx - 4.0, cy - 1.3, 8.0, 2.6);

      ctx.fillStyle = '#fef2f2';
      ctx.textAlign = 'left';
      ctx.fillText(revText, revX + 15, cy + 0.5);
    }

    ctx.restore();
  }
}
