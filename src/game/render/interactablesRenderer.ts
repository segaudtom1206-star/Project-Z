import {
  BarricadeEntity,
  DoorEntity,
  ElectricTrapEntity,
  ExtractionBeaconEntity,
  FuseEntity,
  MasterKeyDropEntity,
  MysteryBoxSpot,
  OverrideConsoleEntity,
  PackAPunchMachineEntity,
  PerkMachineEntity,
  PowerSwitchEntity,
  PowerUpEntity,
  RenderViewport,
  SecretStashEntity,
  SecretWallEntity,
  SignalRelayEntity,
  VaultDoorEntity,
  WeaponId,
} from '../types';
import { COMIC_PALETTE, ComicRenderContext, strokeComicInk } from './comicStyle';

function isVisibleInViewport(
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

/**
 * Renders heavy criss-crossing dark iron lockdown chains and a pulsing crimson padlock medallion
 * over Perk, Pack-a-Punch, and Mystery Box machines locked by the Warden boss.
 */
function renderBossLockChains(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsed: number
): void {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const x0 = -hw + 2;
  const x1 = hw - 2;
  const y0 = -hh + 2;
  const y1 = hh - 2;
  const pulse = 0.65 + 0.35 * Math.sin(elapsed * 6.2);

  ctx.save();

  // Subtle crimson lockdown tint over machine face
  ctx.fillStyle = `rgba(127, 29, 29, ${0.18 + 0.08 * pulse})`;
  ctx.fillRect(-hw, -hh, w, h);

  // 1. Criss-crossing heavy iron chains ('X' shape)
  const diagonals: ReadonlyArray<readonly [number, number, number, number]> = [
    [x0, y0, x1, y1],
    [x1, y0, x0, y1],
  ];

  ctx.lineCap = 'round';
  for (let d = 0; d < diagonals.length; d++) {
    const [ax, ay, bx, by] = diagonals[d];

    // Deep comic ink shadow & outer chain contour
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Dark iron chain spine
    ctx.strokeStyle = '#3f434a';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Metallic chain link ticks & specular rivets along each diagonal
    const len = Math.hypot(bx - ax, by - ay);
    const angle = Math.atan2(by - ay, bx - ax);
    const links = Math.max(4, Math.floor(len / 8));
    for (let k = 0; k <= links; k++) {
      const t = k / links;
      const lx = ax + (bx - ax) * t;
      const ly = ay + (by - ay) * t;

      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(angle);

      ctx.fillStyle = k % 2 === 0 ? '#3f434a' : '#525862';
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Metallic link highlight tick
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(-1.4, -1.2, 2.8, 0.9);
      ctx.restore();
    }
  }

  // 2. Pulsing crimson padlock medallion halo in the center
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const lockGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, 18);
  lockGrad.addColorStop(0, `rgba(220, 38, 38, ${0.72 * pulse})`);
  lockGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.28 * pulse})`);
  lockGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
  ctx.fillStyle = lockGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Steel padlock shackle arch
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, -3.5, 4.4, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Glowing crimson padlock medallion body
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, 1.5, 6.8, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.0, COMIC_PALETTE.inkDeep);

  // Inner bright crimson rim pulse
  ctx.strokeStyle = `rgba(254, 202, 202, ${0.45 + 0.45 * pulse})`;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 1.5, 4.8, 0, Math.PI * 2);
  ctx.stroke();

  // Classic BO2 golden-amber keyhole in center
  ctx.fillStyle = '#f4b942';
  ctx.beginPath();
  ctx.arc(0, 0.2, 1.65, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-0.85, 0.6, 1.7, 3.1);

  ctx.restore();
}

/** Deterministic slight tilt angles for nailed barricade boards so each slot looks hand-boarded */
const PLANK_TILTS = [-0.045, 0.038, -0.028, 0.052, -0.032, 0.025] as const;
const PLANK_Y_OFFSETS = [-5.5, 4.5, -2.5, 2.0, -4.5, 0.5] as const;
const PLANK_COLORS = ['#6b4a31', '#7a5538', '#5e402a', '#704d33', '#4b5563', '#525e6e'] as const;

/**
 * Renders destructible/repairable cellblock barricades (0..6 planks) in BO2 Comics style:
 * heavy iron floor brackets, stacked nailed timber/steel boards, cel-shading, and stress/repair cues.
 */
export function renderBarricadesComic(
  ctx: CanvasRenderingContext2D,
  barricades: readonly BarricadeEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport
): void {
  for (let i = 0; i < barricades.length; i++) {
    const b = barricades[i];
    const span = b.orientation === 'H' ? b.width : b.height;
    const depth = b.orientation === 'H' ? b.height : b.width;
    const margin = Math.max(span, depth) + 28;
    if (!isVisibleInViewport(b.x, b.y, margin, vp)) continue;

    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.orientation === 'V') {
      ctx.rotate(Math.PI * 0.5);
    }

    const halfSpan = span * 0.5;
    const halfDepth = depth * 0.5;
    const clampedPlanks = Math.max(0, Math.min(b.maxPlanks, Math.floor(b.planks)));

    // 1. Permanent steel breach-window sill & hazard border (always blocks player even at 0 planks)
    ctx.fillStyle = 'rgba(7, 5, 5, 0.56)';
    ctx.fillRect(-halfSpan + 1, -halfDepth + 3, span - 2, depth + 2);

    ctx.fillStyle = '#1b1f24';
    ctx.fillRect(-halfSpan + 4, -halfDepth + 1, span - 8, depth - 2);
    ctx.strokeStyle = '#070505';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-halfSpan + 4, -halfDepth + 1, span - 8, depth - 2);

    // Subtle diagonal hazard dashes on the steel window sill so breach zone is unmistakably marked
    ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
    const dashStep = 14;
    for (let sx = -halfSpan + 10; sx < halfSpan - 12; sx += dashStep) {
      ctx.fillRect(sx, -halfDepth + 2, 6, 2.5);
      ctx.fillRect(sx + 4, halfDepth - 4.5, 6, 2.5);
    }

    ctx.fillStyle = '#252a30';
    ctx.fillRect(-halfSpan, -halfDepth, 8, depth);
    ctx.fillRect(halfSpan - 8, -halfDepth, 8, depth);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(-halfSpan, -halfDepth, 8, depth);
    ctx.strokeRect(halfSpan - 8, -halfDepth, 8, depth);

    // Bracket bolts
    ctx.fillStyle = '#737d87';
    ctx.fillRect(-halfSpan + 2.5, -halfDepth + 3, 3, 3);
    ctx.fillRect(-halfSpan + 2.5, halfDepth - 6, 3, 3);
    ctx.fillRect(halfSpan - 5.5, -halfDepth + 3, 3, 3);
    ctx.fillRect(halfSpan - 5.5, halfDepth - 6, 3, 3);

    if (clampedPlanks === 0) {
      // Torn wood splinters remaining in brackets when completely breached
      ctx.fillStyle = '#5a3d28';
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-halfSpan + 7, -4);
      ctx.lineTo(-halfSpan + 16, -2);
      ctx.lineTo(-halfSpan + 12, 2);
      ctx.lineTo(-halfSpan + 7, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(halfSpan - 7, -3);
      ctx.lineTo(halfSpan - 15, 0);
      ctx.lineTo(halfSpan - 11, 4);
      ctx.lineTo(halfSpan - 7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. Active nailed planks (bottom-up stack, vibrating if zombie is attacking)
    const shakeX = b.attackProgress > 0 ? Math.sin(b.attackProgress * 46) * 1.6 : 0;
    const plankLen = span - 6;
    const plankThickness = Math.max(5.5, Math.min(7.5, depth * 0.42));

    for (let p = 0; p < clampedPlanks; p++) {
      const slot = p % PLANK_TILTS.length;
      const isTopAttacked = p === clampedPlanks - 1 && b.attackProgress > 0;
      const tilt = PLANK_TILTS[slot] * (span > 70 ? 0.65 : 1.0);
      const yOff = PLANK_Y_OFFSETS[slot] * 0.65;
      const isReinforced = p >= 4;

      ctx.save();
      ctx.translate(isTopAttacked ? shakeX : 0, yOff);
      ctx.rotate(tilt);

      // Graphic drop shadow under each plank
      ctx.fillStyle = 'rgba(7, 5, 5, 0.48)';
      ctx.fillRect(-plankLen * 0.5 + 1.5, -plankThickness * 0.5 + 2.2, plankLen, plankThickness);

      // Plank body
      ctx.fillStyle = isTopAttacked && b.attackProgress > 0.55
        ? '#8f3a2a'
        : PLANK_COLORS[slot];
      ctx.fillRect(-plankLen * 0.5, -plankThickness * 0.5, plankLen, plankThickness);

      // Cel-shaded lower half + comic hatch
      ctx.fillStyle = 'rgba(7, 5, 5, 0.28)';
      ctx.fillRect(-plankLen * 0.5, 0, plankLen, plankThickness * 0.5);
      if (comic.hatchPattern && p % 2 === 1) {
        ctx.save();
        ctx.fillStyle = comic.hatchPattern;
        ctx.fillRect(-plankLen * 0.5, -plankThickness * 0.5, plankLen, plankThickness);
        ctx.restore();
      }

      // Top highlight rim
      ctx.fillStyle = isReinforced ? 'rgba(203, 213, 225, 0.26)' : 'rgba(246, 216, 168, 0.22)';
      ctx.fillRect(-plankLen * 0.5 + 2, -plankThickness * 0.5 + 0.8, plankLen - 4, 1.4);

      // Thick comic ink outline
      ctx.beginPath();
      ctx.rect(-plankLen * 0.5, -plankThickness * 0.5, plankLen, plankThickness);
      strokeComicInk(ctx, 1.9, COMIC_PALETTE.inkDeep);

      // Wood grain or steel reinforcement seam
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.45)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-plankLen * 0.28, -0.5);
      ctx.lineTo(plankLen * 0.22, 0.5);
      ctx.stroke();

      // Iron nail heads at both ends
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-plankLen * 0.5 + 4.5, -1.2, 2.4, 2.4);
      ctx.fillRect(plankLen * 0.5 - 6.9, -1.2, 2.4, 2.4);

      ctx.restore();
    }

    // 3. Repair ghost plank preview when player holds F/E
    if (b.repairProgress > 0.02 && clampedPlanks < b.maxPlanks) {
      const nextSlot = clampedPlanks % PLANK_TILTS.length;
      ctx.save();
      ctx.translate(0, PLANK_Y_OFFSETS[nextSlot] * 0.65);
      ctx.rotate(PLANK_TILTS[nextSlot] * (span > 70 ? 0.65 : 1.0));
      ctx.globalAlpha = 0.35 + Math.min(0.65, b.repairProgress * 0.65);
      ctx.fillStyle = COMIC_PALETTE.highlightWarm;
      ctx.fillRect(-plankLen * 0.5, -plankThickness * 0.5, plankLen * b.repairProgress, plankThickness);
      ctx.strokeStyle = COMIC_PALETTE.gold;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(-plankLen * 0.5, -plankThickness * 0.5, plankLen, plankThickness);
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Renders the Perk-a-Cola vending machines (including Quick Revive) in BO2 Comics style.
 * Machines requiring power appear darkened/unpowered when `powerOn === false`.
 */
export function renderPerkMachinesComic(
  ctx: CanvasRenderingContext2D,
  machines: readonly PerkMachineEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number,
  powerOn = true
): void {
  for (let i = 0; i < machines.length; i++) {
    const m = machines[i];
    const margin = Math.max(m.width, m.height) + 32;
    if (!isVisibleInViewport(m.x, m.y, margin, vp)) continue;

    const hw = m.width * 0.5;
    const hh = m.height * 0.5;
    const isPowered = m.requiresPower === false || m.perkId === 'QUICK_REVIVE' ? true : powerOn;
    const isDepleted = m.usesRemaining !== undefined && m.usesRemaining <= 0;
    const isActive = isPowered && !isDepleted;

    ctx.save();
    ctx.translate(m.x, m.y);

    // 1. Heavy graphic drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 4, -hh + 5, m.width, m.height);

    // 2. Machine base chassis color per Perk
    let bodyColor = '#991b1b';
    let trimColor = '#f5e6c8';
    let roofHighlight = '#dc2626';

    if (m.perkId === 'QUICK_REVIVE') {
      bodyColor = '#0369a1';
      trimColor = '#e0f2fe';
      roofHighlight = '#38bdf8';
    } else if (m.perkId === 'SPEED_COLA') {
      bodyColor = '#166534';
      trimColor = '#dcfce7';
      roofHighlight = '#22c55e';
    } else if (m.perkId === 'DOUBLE_TAP') {
      bodyColor = '#9a3412';
      trimColor = '#fef3c7';
      roofHighlight = '#f97316';
    } else if (m.perkId === 'STAMIN_UP') {
      bodyColor = '#a16207';
      trimColor = '#1c1917';
      roofHighlight = '#facc15';
    } else if (m.perkId === 'ELECTRIC_CHERRY') {
      bodyColor = '#881337';
      trimColor = '#fda4af';
      roofHighlight = '#e11d48';
    } else if (m.perkId === 'PHD_FLOPPER') {
      bodyColor = '#581c87';
      trimColor = '#f3e8ff';
      roofHighlight = '#a855f7';
    }

    ctx.fillStyle = bodyColor;
    ctx.fillRect(-hw, -hh, m.width, m.height);

    // Cel-shaded shadow half + comic hatch
    ctx.fillStyle = 'rgba(7, 5, 5, 0.36)';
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

    // Top-left cel rim highlight
    ctx.strokeStyle = isActive ? roofHighlight : '#475569';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-hw + 2.5, hh - 2.5);
    ctx.lineTo(-hw + 2.5, -hh + 2.5);
    ctx.lineTo(hw - 2.5, -hh + 2.5);
    ctx.stroke();

    // Cream / accent top marquee strip
    ctx.fillStyle = isActive ? trimColor : '#334155';
    ctx.fillRect(-hw + 3, -hh + 3, m.width - 6, 7);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-hw + 3, -hh + 3, m.width - 6, 7);

    if (m.perkId === 'QUICK_REVIVE') {
      ctx.font = '800 6.5px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isActive ? '#0369a1' : '#94a3b8';
      ctx.fillText('REVIVE', 0, -hh + 6.7);
    }

    // Vending bottle dispenser lip at bottom front
    ctx.fillStyle = '#181c22';
    ctx.fillRect(-hw + 5, hh - 7.5, m.width - 10, 5);
    ctx.strokeRect(-hw + 5, hh - 7.5, m.width - 10, 5);

    // Unpowered / depleted darkness wash
    if (!isActive) {
      ctx.fillStyle = 'rgba(8, 10, 14, 0.48)';
      ctx.fillRect(-hw, -hh, m.width, m.height);
    }

    // Heavy comic ink outer frame
    ctx.beginPath();
    ctx.rect(-hw, -hh, m.width, m.height);
    strokeComicInk(ctx, 2.9, COMIC_PALETTE.inkDeep);

    // 3. Central Perk emblem badge
    const pulse = isActive ? 0.88 + 0.12 * Math.sin(elapsed * 3.5 + i * 1.3) : 0.3;
    ctx.save();
    ctx.translate(0, 1);
    ctx.fillStyle = '#111318';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);

    ctx.globalAlpha = pulse;
    ctx.fillStyle = isActive ? m.accentColor : '#64748b';
    if (m.perkId === 'QUICK_REVIVE') {
      // Sky-blue revive upward chevron + crisp cross
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(5, -1);
      ctx.lineTo(2, -1);
      ctx.lineTo(2, 5.5);
      ctx.lineTo(-2, 5.5);
      ctx.lineTo(-2, -1);
      ctx.lineTo(-5, -1);
      ctx.closePath();
      ctx.fill();
    } else if (m.perkId === 'JUGGERNOG') {
      // Bold medical cross
      ctx.fillRect(-2, -5.5, 4, 11);
      ctx.fillRect(-5.5, -2, 11, 4);
    } else if (m.perkId === 'SPEED_COLA') {
      // Twin speed chevrons
      ctx.beginPath();
      ctx.moveTo(-4.5, -4);
      ctx.lineTo(0.5, 0);
      ctx.lineTo(-4.5, 4);
      ctx.moveTo(0, -4);
      ctx.lineTo(5, 0);
      ctx.lineTo(0, 4);
      ctx.strokeStyle = isActive ? m.accentColor : '#64748b';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (m.perkId === 'DOUBLE_TAP') {
      // Twin upright bullet rounds
      ctx.fillRect(-4.2, -4.5, 3, 9);
      ctx.fillRect(1.2, -4.5, 3, 9);
    } else if (m.perkId === 'ELECTRIC_CHERRY') {
      // Twin cherries with high-voltage arc
      ctx.fillStyle = isActive ? '#fb7185' : '#64748b';
      ctx.beginPath();
      ctx.arc(-3.2, 2.5, 3.0, 0, Math.PI * 2);
      ctx.arc(3.2, 2.5, 3.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isActive ? '#38bdf8' : '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2.5, -0.5);
      ctx.lineTo(0, -5.5);
      ctx.lineTo(2.5, -0.5);
      ctx.stroke();
    } else if (m.perkId === 'PHD_FLOPPER') {
      // Atomic mushroom cloud emblem
      ctx.fillStyle = isActive ? '#d8b4fe' : '#64748b';
      ctx.beginPath();
      ctx.arc(0, -2, 5.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-2.0, -2, 4.0, 7.2);
      ctx.fillRect(-4.5, 3.6, 9.0, 2.0);
    } else {
      // Stamin-Up lightning bolt
      ctx.beginPath();
      ctx.moveTo(1.5, -5.5);
      ctx.lineTo(-3.8, 0.5);
      ctx.lineTo(0, 0.5);
      ctx.lineTo(-1.5, 5.5);
      ctx.lineTo(3.8, -0.5);
      ctx.lineTo(0, -0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    if (m.lockedByBossId) {
      renderBossLockChains(ctx, m.width, m.height, elapsed);
    }

    ctx.restore();
  }
}

/**
 * Renders the Pack-a-Punch arcane weapon upgrade press in BO2 Comics style (pre-lighting world pass).
 */
export function renderPackAPunchComic(
  ctx: CanvasRenderingContext2D,
  machine: Readonly<PackAPunchMachineEntity>,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number,
  powerOn = true
): void {
  const margin = Math.max(machine.width, machine.height) + 40;
  if (!isVisibleInViewport(machine.x, machine.y, margin, vp)) return;

  const hw = machine.width * 0.5;
  const hh = machine.height * 0.5;
  const isUpgrading = powerOn && machine.state === 'UPGRADING';
  const isReady = powerOn && machine.state === 'READY';
  const jitterX = isUpgrading ? Math.sin(elapsed * 52) * 1.1 : 0;
  const jitterY = isUpgrading ? Math.cos(elapsed * 47) * 0.8 : 0;

  ctx.save();
  ctx.translate(machine.x + jitterX, machine.y + jitterY);

  // 1. Graphic drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(-hw + 4.5, -hh + 5.5, machine.width, machine.height);

  // 2. Side brass flywheels / coils
  ctx.fillStyle = powerOn ? '#92400e' : '#453528';
  ctx.fillRect(-hw - 4, -10, 6, 20);
  ctx.fillRect(hw - 2, -10, 6, 20);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(-hw - 4, -10, 6, 20);
  ctx.strokeRect(hw - 2, -10, 6, 20);

  // 3. Heavy arcane iron housing
  ctx.fillStyle = powerOn ? '#241c2e' : '#1b1920';
  ctx.fillRect(-hw, -hh, machine.width, machine.height);

  // Cel-shaded shadow & hatch
  ctx.fillStyle = 'rgba(7, 5, 5, 0.38)';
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

  // Ornate brass corner brackets
  ctx.fillStyle = powerOn ? '#ca8a04' : '#574a2b';
  const bSize = 6.5;
  ctx.fillRect(-hw + 1, -hh + 1, bSize, bSize);
  ctx.fillRect(hw - bSize - 1, -hh + 1, bSize, bSize);
  ctx.fillRect(-hw + 1, hh - bSize - 1, bSize, bSize);
  ctx.fillRect(hw - bSize - 1, hh - bSize - 1, bSize, bSize);

  // Top-left rim highlight
  ctx.strokeStyle = powerOn ? '#7e22ce' : '#3b3346';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-hw + 2.5, hh - 2.5);
  ctx.lineTo(-hw + 2.5, -hh + 2.5);
  ctx.lineTo(hw - 2.5, -hh + 2.5);
  ctx.stroke();

  // Outer thick comic ink frame
  ctx.beginPath();
  ctx.rect(-hw, -hh, machine.width, machine.height);
  strokeComicInk(ctx, 3.0, COMIC_PALETTE.inkDeep);

  // 4. Central weapon cradle / arcane roller bay
  ctx.fillStyle = '#0d0912';
  ctx.fillRect(-hw + 10, -8, machine.width - 20, 16);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-hw + 10, -8, machine.width - 20, 16);

  // Spinning press gears inside bay (stationary if powerOff)
  const gearAngle = !powerOn ? 0 : isUpgrading ? elapsed * 14 : elapsed * 1.4;
  for (const gx of [-11, 11]) {
    ctx.save();
    ctx.translate(gx, 0);
    ctx.rotate(gearAngle * (gx < 0 ? 1 : -1));
    ctx.fillStyle = isUpgrading ? COMIC_PALETTE.papGlow : powerOn ? '#6b7280' : '#374151';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-4, -4, 8, 8);
    ctx.restore();
  }

  // Weapon silhouette or core glow inside cradle during UPGRADING / READY
  if (isUpgrading || isReady) {
    ctx.fillStyle = isReady ? COMIC_PALETTE.papCore : COMIC_PALETTE.papGlow;
    ctx.fillRect(-13, -2.5, 26, 5);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-13, -2.5, 26, 5);
  }

  // Upgrade progress gauge on top marquee while UPGRADING
  if (isUpgrading) {
    const progress = Math.max(0, Math.min(1, 1 - machine.timer / 3.2));
    ctx.fillStyle = '#110b18';
    ctx.fillRect(-hw + 8, -hh + 4, machine.width - 16, 4.5);
    ctx.fillStyle = COMIC_PALETTE.papGlow;
    ctx.fillRect(-hw + 8, -hh + 4, (machine.width - 16) * progress, 4.5);
  } else {
    // Top marquee crest
    ctx.fillStyle = !powerOn ? '#334155' : isReady ? COMIC_PALETTE.gold : '#a855f7';
    ctx.fillRect(-14, -hh + 4, 28, 4);
  }

  if (machine.lockedByBossId) {
    renderBossLockChains(ctx, machine.width, machine.height, elapsed);
  }

  ctx.restore();
}

/**
 * Renders post-lighting emissive halos, neon strips, and arcane sparks for Perk-a-Cola & Pack-a-Punch machines.
 */
export function renderMachineEmissivesComic(
  ctx: CanvasRenderingContext2D,
  perks: readonly PerkMachineEntity[],
  pap: Readonly<PackAPunchMachineEntity>,
  vp: RenderViewport,
  elapsed: number,
  powerOn = true
): void {
  ctx.save();

  // 1. Perk-a-Cola neon signage & bottle-window bloom
  for (let i = 0; i < perks.length; i++) {
    const m = perks[i];
    if (!isVisibleInViewport(m.x, m.y, 90, vp)) continue;

    const isPowered = m.requiresPower === false || m.perkId === 'QUICK_REVIVE' ? true : powerOn;
    const isDepleted = m.usesRemaining !== undefined && m.usesRemaining <= 0;
    if (!isPowered || isDepleted) continue;

    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 3.1 + i * 1.4);
    const [r, g, b] = m.accentRgb;
    const hw = m.width * 0.5;
    const hh = m.height * 0.5;

    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.globalCompositeOperation = 'lighter';

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.42 * pulse})`);
    grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.16 * pulse})`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();

    // Glowing marquee neon bar
    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.85 * pulse})`;
    ctx.fillRect(-hw + 5, -hh + 4.5, m.width - 10, 4);

    // Bright center emblem core
    ctx.fillStyle = `rgba(255, 250, 240, ${0.58 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 1, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 2. Pack-a-Punch arcane bloom & state FX (active only when powerOn)
  if (powerOn && isVisibleInViewport(pap.x, pap.y, 120, vp)) {
    const isUpgrading = pap.state === 'UPGRADING';
    const isReady = pap.state === 'READY';
    const pulse = isUpgrading
      ? 0.8 + 0.2 * Math.sin(elapsed * 22)
      : isReady
      ? 0.78 + 0.22 * Math.sin(elapsed * 7.5)
      : 0.65 + 0.2 * Math.sin(elapsed * 2.8);
    const glowR = isUpgrading ? 72 : isReady ? 78 : 56;
    const [r, g, b] = isReady ? [244, 114, 182] : pap.accentRgb;

    ctx.save();
    ctx.translate(pap.x, pap.y);
    ctx.globalCompositeOperation = 'lighter';

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, glowR);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(isUpgrading || isReady ? 0.68 : 0.36) * pulse})`);
    grad.addColorStop(0.5, `rgba(168, 85, 247, ${(isUpgrading || isReady ? 0.3 : 0.14) * pulse})`);
    grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Side arcane coils
    ctx.fillStyle = `rgba(245, 208, 254, ${0.78 * pulse})`;
    ctx.fillRect(-pap.width * 0.5 - 2.5, -7, 3, 14);
    ctx.fillRect(pap.width * 0.5 - 0.5, -7, 3, 14);

    if (isUpgrading) {
      // Rotating arcane energy arcs during forging
      ctx.strokeStyle = 'rgba(245, 208, 254, 0.85)';
      ctx.lineWidth = 2.0;
      const a0 = elapsed * 10;
      ctx.beginPath();
      ctx.arc(0, 0, 20, a0, a0 + 1.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 20, a0 + Math.PI, a0 + Math.PI + 1.4);
      ctx.stroke();
    } else if (isReady) {
      // Bright ready glint cross over output cradle
      const starR = 12 + Math.sin(elapsed * 9) * 3;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-starR, 0);
      ctx.lineTo(starR, 0);
      ctx.moveTo(0, -starR);
      ctx.lineTo(0, starR);
      ctx.stroke();
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders floating, glowing BO2 Power-Up drops post-lighting, with iconic silhouettes
 * and classic < 5s despawn blink.
 */
export function renderPowerUpsComic(
  ctx: CanvasRenderingContext2D,
  powerUps: readonly PowerUpEntity[],
  vp: RenderViewport,
  elapsed: number
): void {
  if (powerUps.length === 0) return;

  ctx.save();
  for (let i = 0; i < powerUps.length; i++) {
    const p = powerUps[i];
    if (p.life <= 0) continue;
    if (!isVisibleInViewport(p.x, p.y, 72, vp)) continue;

    // Classic BO2 despawn warning blink during final 5 seconds
    if (p.life < 5.0) {
      const blinkFreq = p.life < 2.0 ? 24 : 12;
      if (Math.sin(elapsed * blinkFreq + p.id * 1.7) < -0.15) {
        continue;
      }
    }

    const bobY = Math.sin(elapsed * 4.2 + p.bobPhase) * 4.5;
    const pulse = 0.88 + 0.12 * Math.sin(elapsed * 6.0 + p.bobPhase);

    // Distinct accent per Power-Up while preserving classic emerald-gold aura
    let auraRgb: [number, number, number] = [34, 229, 132];
    let iconColor = '#fde047';

    switch (p.kind) {
      case 'MAX_AMMO':
        auraRgb = [34, 229, 132];
        iconColor = '#facc15';
        break;
      case 'INSTA_KILL':
        auraRgb = [239, 68, 68];
        iconColor = '#f8fafc';
        break;
      case 'DOUBLE_POINTS':
        auraRgb = [250, 204, 21];
        iconColor = '#fef08a';
        break;
      case 'NUKE':
        auraRgb = [249, 115, 22];
        iconColor = '#fed7aa';
        break;
      case 'CARPENTER':
        auraRgb = [56, 189, 248];
        iconColor = '#bae6fd';
        break;
      case 'FIRE_SALE':
        auraRgb = [251, 191, 36];
        iconColor = '#fde047';
        break;
      case 'EMPTY_PERK_BOTTLE':
        auraRgb = [245, 158, 11];
        iconColor = '#fef08a';
        break;
    }

    const [ar, ag, ab] = auraRgb;

    // 1. Ground shadow ellipse anchored at floor y
    ctx.save();
    const shadowScale = 1 - (bobY + 4.5) * 0.025;
    ctx.fillStyle = 'rgba(7, 5, 5, 0.48)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 12 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y + bobY);

    // 2. Additive radiant BO2 aura + rotating rune ring
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const haloR = 34 * pulse;
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
    grad.addColorStop(0, `rgba(255, 255, 235, ${0.58 * pulse})`);
    grad.addColorStop(0.35, `rgba(${ar}, ${ag}, ${ab}, ${0.56 * pulse})`);
    grad.addColorStop(0.75, `rgba(34, 229, 132, ${0.22 * pulse})`);
    grad.addColorStop(1, `rgba(${ar}, ${ag}, ${ab}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Rotating comic ring segments
    ctx.rotate(elapsed * 2.2 + p.bobPhase);
    ctx.strokeStyle = `rgba(${ar}, ${ag}, ${ab}, 0.85)`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 0.7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, Math.PI, Math.PI * 1.7);
    ctx.stroke();
    ctx.restore();

    // 3. Comic-inked Power-Up icon silhouette
    ctx.save();
    ctx.fillStyle = iconColor;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';

    if (p.kind === 'MAX_AMMO') {
      // Twin rifle ammo magazines
      ctx.fillRect(-7.5, -8, 6, 15);
      ctx.strokeRect(-7.5, -8, 6, 15);
      ctx.fillRect(1.5, -6, 6, 15);
      ctx.strokeRect(1.5, -6, 6, 15);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-6.5, -7, 4, 3);
      ctx.fillRect(2.5, -5, 4, 3);
    } else if (p.kind === 'INSTA_KILL') {
      // Iconic skull silhouette
      ctx.beginPath();
      ctx.arc(0, -2.5, 7.8, Math.PI * 0.85, Math.PI * 0.15, false);
      ctx.lineTo(5.2, 5.5);
      ctx.lineTo(3, 8.5);
      ctx.lineTo(-3, 8.5);
      ctx.lineTo(-5.2, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glowing eye sockets
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(-2.8, -1.5, 1.9, 0, Math.PI * 2);
      ctx.arc(2.8, -1.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'DOUBLE_POINTS') {
      // Bold comic "2X" badge
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 2.4, COMIC_PALETTE.inkDeep);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 9.6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = '900 12px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047';
      ctx.fillText('2X', 0, 0.5);
    } else if (p.kind === 'NUKE') {
      // Atomic bomb shell + tail fins
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 6.2, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tail fins & hazard stripe
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(-5.5, -1.5, 11, 3);
      ctx.fillRect(-6.5, -10.5, 13, 3.2);
      ctx.strokeRect(-6.5, -10.5, 13, 3.2);
    } else if (p.kind === 'CARPENTER') {
      // CARPENTER: Hammer silhouette
      ctx.save();
      ctx.rotate(-0.55);
      // Wood handle
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-2, -3, 4, 13);
      ctx.strokeRect(-2, -3, 4, 13);
      // Steel hammer head
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-7.5, -8.5, 15, 5.5);
      ctx.strokeRect(-7.5, -8.5, 15, 5.5);
      ctx.restore();
    } else if (p.kind === 'EMPTY_PERK_BOTTLE') {
      // Glowing Empty Perk-a-Cola Bottle (+1 Perk Cap)
      ctx.save();
      ctx.rotate(-0.18);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.moveTo(-2.4, -10.5);
      ctx.lineTo(2.4, -10.5);
      ctx.lineTo(2.6, -5.0);
      ctx.lineTo(5.6, -1.5);
      ctx.lineTo(5.6, 9.5);
      ctx.lineTo(-5.6, 9.5);
      ctx.lineTo(-5.6, -1.5);
      ctx.lineTo(-2.6, -5.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden bottle cap & +1 emblem band
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-3.2, -11.8, 6.4, 2.4);
      ctx.strokeRect(-3.2, -11.8, 6.4, 2.4);
      ctx.fillStyle = '#140f0e';
      ctx.fillRect(-4.6, 0.5, 9.2, 5.2);
      ctx.font = '900 7.5px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047';
      ctx.fillText('+1', 0, 3.2);
      ctx.restore();
    } else {
      // FIRE_SALE: Golden discount tag / mini "?" box badge
      ctx.save();
      ctx.rotate(-0.22);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(-7, -8);
      ctx.lineTo(3.5, -8);
      ctx.lineTo(9, 0);
      ctx.lineTo(3.5, 8);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tag eyelet
      ctx.fillStyle = '#140f0e';
      ctx.beginPath();
      ctx.arc(-3.5, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = '900 8.5px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#140f0e';
      ctx.fillText('10', 2.2, 0.5);
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Renders purchasable prison security doors: armored steel gates with yellow/black hazard tape
 * and chalk cost when locked, or cleanly retracted jamb tracks when opened.
 */
export function renderDoorsComic(
  ctx: CanvasRenderingContext2D,
  doors: readonly DoorEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport
): void {
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    const margin = Math.max(d.width, d.height) + 32;
    if (!isVisibleInViewport(d.x, d.y, margin, vp)) continue;

    const hw = d.width * 0.5;
    const hh = d.height * 0.5;
    const isVertical = d.orientation === 'V' || d.height > d.width;

    ctx.save();
    ctx.translate(d.x, d.y);

    if (d.opened) {
      // Retracted side gate jambs & open threshold track
      ctx.fillStyle = 'rgba(7, 5, 5, 0.25)';
      ctx.fillRect(-hw, -hh, d.width, d.height);
      ctx.fillStyle = '#252a30';
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.0;
      if (isVertical) {
        ctx.fillRect(-hw + 2, -hh, d.width - 4, 8);
        ctx.strokeRect(-hw + 2, -hh, d.width - 4, 8);
        ctx.fillRect(-hw + 2, hh - 8, d.width - 4, 8);
        ctx.strokeRect(-hw + 2, hh - 8, d.width - 4, 8);
      } else {
        ctx.fillRect(-hw, -hh + 2, 8, d.height - 4);
        ctx.strokeRect(-hw, -hh + 2, 8, d.height - 4);
        ctx.fillRect(hw - 8, -hh + 2, 8, d.height - 4);
        ctx.strokeRect(hw - 8, -hh + 2, 8, d.height - 4);
      }
      ctx.restore();
      continue;
    }

    // 1. Graphic drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 3, -hh + 4, d.width, d.height);

    // 2. Heavy armored dark iron plate backing
    ctx.fillStyle = '#1f252c';
    ctx.fillRect(-hw, -hh, d.width, d.height);

    if (comic.hatchPattern) {
      ctx.save();
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-hw, -hh, d.width, d.height);
      ctx.restore();
    }

    // 3. Reinforced iron security grille bars
    ctx.fillStyle = '#3b444f';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    if (isVertical) {
      const barCount = Math.max(3, Math.floor(d.height / 24));
      for (let b = 0; b < barCount; b++) {
        const by = -hh + ((b + 0.5) / barCount) * d.height - 3;
        ctx.fillRect(-hw + 4, by, d.width - 8, 6);
        ctx.strokeRect(-hw + 4, by, d.width - 8, 6);
      }
    } else {
      const barCount = Math.max(3, Math.floor(d.width / 24));
      for (let b = 0; b < barCount; b++) {
        const bx = -hw + ((b + 0.5) / barCount) * d.width - 3;
        ctx.fillRect(bx, -hh + 4, 6, d.height - 8);
        ctx.strokeRect(bx, -hh + 4, 6, d.height - 8);
      }
    }

    // 4. Yellow / black hazard caution tape band across center
    ctx.save();
    ctx.beginPath();
    if (isVertical) {
      ctx.rect(-7, -hh + 4, 14, d.height - 8);
    } else {
      ctx.rect(-hw + 4, -7, d.width - 8, 14);
    }
    ctx.clip();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-hw, -hh, d.width, d.height);
    ctx.fillStyle = COMIC_PALETTE.inkDeep;
    const span = Math.max(d.width, d.height);
    for (let s = -span; s < span; s += 16) {
      ctx.beginPath();
      if (isVertical) {
        ctx.moveTo(-10, s);
        ctx.lineTo(10, s + 10);
        ctx.lineTo(10, s + 18);
        ctx.lineTo(-10, s + 8);
      } else {
        ctx.moveTo(s, -10);
        ctx.lineTo(s + 10, 10);
        ctx.lineTo(s + 18, 10);
        ctx.lineTo(s + 8, -10);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outline around tape strip + heavy outer comic door frame
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    if (isVertical) {
      ctx.strokeRect(-7, -hh + 4, 14, d.height - 8);
    } else {
      ctx.strokeRect(-hw + 4, -7, d.width - 8, 14);
    }
    ctx.beginPath();
    ctx.rect(-hw, -hh, d.width, d.height);
    strokeComicInk(ctx, 3.0, COMIC_PALETTE.inkDeep);

    // 5. Chalk price slate plaque centered on gate
    ctx.fillStyle = '#14171a';
    ctx.fillRect(-20, -10, 40, 20);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(-20, -10, 40, 20);

    ctx.font = '800 12px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5f5f4';
    ctx.fillText(`${d.cost}`, 0, 0.5);

    ctx.restore();
  }
}

/**
 * Renders the prison Power Switch breaker box with red/green throw lever and blinking status lamp.
 */
export function renderPowerSwitchComic(
  ctx: CanvasRenderingContext2D,
  sw: Readonly<PowerSwitchEntity>,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  const margin = Math.max(sw.width, sw.height) + 32;
  if (!isVisibleInViewport(sw.x, sw.y, margin, vp)) return;

  const hw = sw.width * 0.5;
  const hh = sw.height * 0.5;
  const on = sw.activated;
  const blink = Math.sin(elapsed * (on ? 3.5 : 8.5)) > -0.2;

  ctx.save();
  ctx.translate(sw.x, sw.y);

  // Drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(-hw + 3.5, -hh + 4.5, sw.width, sw.height);

  // Conduit pipes
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.fillRect(-6, -hh - 5, 12, 6);
  ctx.strokeRect(-6, -hh - 5, 12, 6);

  // Steel industrial box chassis
  ctx.fillStyle = '#2d353e';
  ctx.fillRect(-hw, -hh, sw.width, sw.height);

  if (comic.hatchPattern) {
    ctx.save();
    ctx.fillStyle = comic.hatchPattern;
    ctx.fillRect(-hw, -hh, sw.width, sw.height);
    ctx.restore();
  }

  // Rim highlight
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-hw + 2, hh - 2);
  ctx.lineTo(-hw + 2, -hh + 2);
  ctx.lineTo(hw - 2, -hh + 2);
  ctx.stroke();

  // Heavy comic ink frame
  ctx.beginPath();
  ctx.rect(-hw, -hh, sw.width, sw.height);
  strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

  // Lever slot + throw arm (down/red when OFF, up/green when ON)
  ctx.fillStyle = '#0f1318';
  ctx.fillRect(-10, -8, 9, 16);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-10, -8, 9, 16);

  const handleY = on ? -7 : 7;
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(-5.5, 0);
  ctx.lineTo(-5.5, handleY);
  ctx.stroke();

  ctx.fillStyle = on ? '#22c55e' : '#ef4444';
  ctx.fillRect(-10.5, handleY - 2.5, 10, 5);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-10.5, handleY - 2.5, 10, 5);

  // Indicator status lamp on right side
  const lampX = 7;
  const lampY = -3;
  ctx.fillStyle = on ? '#22c55e' : blink ? '#ef4444' : '#450a0a';
  ctx.beginPath();
  ctx.arc(lampX, lampY, 4.2, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 1.6, COMIC_PALETTE.inkDeep);

  if (on || blink) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(lampX, lampY, 1, lampX, lampY, 16);
    g.addColorStop(0, on ? 'rgba(34, 197, 94, 0.72)' : 'rgba(239, 68, 68, 0.65)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lampX, lampY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // High-voltage bolt stencil
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.moveTo(8, 3);
  ctx.lineTo(4.5, 7);
  ctx.lineTo(7, 7);
  ctx.lineTo(5.8, 11);
  ctx.lineTo(9.8, 6.5);
  ctx.lineTo(7.4, 6.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/**
 * Renders an Electric Trap: wall switch panel, passageway Tesla electrode pylons,
 * and crackling blue-white electric arcs across the choke point when ACTIVE.
 */
export function renderElectricTrapComic(
  ctx: CanvasRenderingContext2D,
  trap: Readonly<ElectricTrapEntity>,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  // 1. Wall switch box
  if (isVisibleInViewport(trap.switchX, trap.switchY, 42, vp)) {
    ctx.save();
    ctx.translate(trap.switchX, trap.switchY);
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-9, -11, 22, 26);

    ctx.fillStyle = '#29323d';
    ctx.fillRect(-11, -13, 22, 26);
    if (comic.hatchPattern) {
      ctx.save();
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-11, -13, 22, 26);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.rect(-11, -13, 22, 26);
    strokeComicInk(ctx, 2.3, COMIC_PALETTE.inkDeep);

    // State LED
    const ledColor =
      trap.state === 'ACTIVE'
        ? '#38bdf8'
        : trap.state === 'READY'
        ? '#22c55e'
        : '#f59e0b';
    ctx.fillStyle = ledColor;
    ctx.beginPath();
    ctx.arc(0, -5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);

    // Mini lightning bolt icon
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(1.5, 1);
    ctx.lineTo(-3, 5.5);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(-1.5, 10);
    ctx.lineTo(3, 5);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 2. Passageway electrode pylons & crackling electric arcs
  const span = Math.max(trap.width, trap.height);
  if (!isVisibleInViewport(trap.x, trap.y, span + 48, vp)) return;

  const isHorizontal = trap.width >= trap.height;
  const hw = trap.width * 0.5;
  const hh = trap.height * 0.5;
  const p1x = isHorizontal ? -hw + 6 : 0;
  const p1y = isHorizontal ? 0 : -hh + 6;
  const p2x = isHorizontal ? hw - 6 : 0;
  const p2y = isHorizontal ? 0 : hh - 6;

  ctx.save();
  ctx.translate(trap.x, trap.y);

  // Subtle floor copper hazard strip
  ctx.fillStyle = 'rgba(18, 22, 28, 0.55)';
  ctx.fillRect(-hw, -hh, trap.width, trap.height);
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-hw + 1, -hh + 1, trap.width - 2, trap.height - 2);

  // Copper/steel Tesla coil emitters at both sides
  for (const [ex, ey] of [
    [p1x, p1y],
    [p2x, p2y],
  ]) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(ex, ey, 7.5, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 2.1, COMIC_PALETTE.inkDeep);

    ctx.fillStyle = trap.state === 'ACTIVE' ? '#e0f2fe' : '#b45309';
    ctx.beginPath();
    ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);
  }

  // 3. Active crackling blue-white electric arcs
  if (trap.state === 'ACTIVE') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Electrode glow bursts
    for (const [ex, ey] of [
      [p1x, p1y],
      [p2x, p2y],
    ]) {
      const eGrad = ctx.createRadialGradient(ex, ey, 1, ex, ey, 26);
      eGrad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
      eGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.45)');
      eGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = eGrad;
      ctx.beginPath();
      ctx.arc(ex, ey, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3 jagged electric arcs jumping between electrodes
    const segments = 8;
    for (let strand = 0; strand < 3; strand++) {
      const amp = strand === 0 ? 10 : 15;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      for (let s = 1; s < segments; s++) {
        const t = s / segments;
        const bx = p1x + (p2x - p1x) * t;
        const by = p1y + (p2y - p1y) * t;
        const jitter =
          Math.sin(elapsed * 44 + s * 3.7 + strand * 5.1) *
          Math.cos(elapsed * 29 + s * 2.3) *
          amp;
        ctx.lineTo(bx + (isHorizontal ? 0 : jitter), by + (isHorizontal ? jitter : 0));
      }
      ctx.lineTo(p2x, p2y);

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
      ctx.lineWidth = strand === 0 ? 5.2 : 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = strand === 0 ? 2.0 : 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Compact comic weapon silhouette + short label displayed above an open Mystery Box. */
function drawMysteryBoxWeaponIcon(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  isReady: boolean,
  elapsed: number
): void {
  let label: string = weaponId;
  let color = '#e2e8f0';

  switch (weaponId) {
    case 'M1911':
      label = 'M1911';
      color = '#cbd5e1';
      break;
    case 'MP5':
      label = 'MP5';
      color = '#38bdf8';
      break;
    case 'REMINGTON_870':
      label = 'REMINGTON 870';
      color = '#fb7185';
      break;
    case 'AN_94':
      label = 'AN-94';
      color = '#facc15';
      break;
    case 'HAMR':
      label = 'HAMR';
      color = '#fb923c';
      break;
    case 'RAY_GUN':
      label = 'RAY GUN';
      color = '#4ade80';
      break;
    case 'BLUNDERGAT':
      label = 'BLUNDERGAT';
      color = '#f59e0b';
      break;
  }

  const floatY = -12 + Math.sin(elapsed * 5.2) * 2.5;
  const tilt = isReady ? Math.sin(elapsed * 3.4) * 0.08 : Math.sin(elapsed * 16) * 0.14;

  ctx.save();
  ctx.translate(0, floatY);
  ctx.rotate(tilt);

  // Silhouette bar
  ctx.fillStyle = color;
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.0;

  if (weaponId === 'RAY_GUN') {
    ctx.fillRect(-13, -4, 20, 7);
    ctx.strokeRect(-13, -4, 20, 7);
    ctx.fillStyle = '#d4ffea';
    ctx.fillRect(7, -2.5, 6, 4);
    ctx.strokeRect(7, -2.5, 6, 4);
  } else if (weaponId === 'BLUNDERGAT') {
    ctx.fillRect(-15, -3.5, 22, 6);
    ctx.strokeRect(-15, -3.5, 22, 6);
    ctx.beginPath();
    ctx.moveTo(7, -3.5);
    ctx.lineTo(15, -5.5);
    ctx.lineTo(15, 4.5);
    ctx.lineTo(7, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (weaponId === 'M1911') {
    ctx.fillRect(-10, -4, 17, 5);
    ctx.strokeRect(-10, -4, 17, 5);
    ctx.fillRect(-9, 1, 5, 5.5);
    ctx.strokeRect(-9, 1, 5, 5.5);
  } else {
    ctx.fillRect(-15, -3.2, 30, 5.2);
    ctx.strokeRect(-15, -3.2, 30, 5.2);
    ctx.fillRect(-3, 2, 6, 4.5);
    ctx.strokeRect(-3, 2, 6, 4.5);
  }

  // Crisp comic weapon name tag
  ctx.rotate(-tilt);
  ctx.font = '800 9.5px Agdasima, "Agency FB", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3;
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.strokeText(label, 0, -9);
  ctx.fillStyle = isReady ? '#fef08a' : '#f8fafc';
  ctx.fillText(label, 0, -9);

  ctx.restore();
}

/** Iconic BO2 Teddy Bear comic silhouette shown when the Mystery Box relocates. */
function drawMysteryBoxTeddyComic(ctx: CanvasRenderingContext2D, elapsed: number): void {
  const wobble = Math.sin(elapsed * 12) * 0.12;
  const bob = -12 + Math.abs(Math.sin(elapsed * 6)) * -4;

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(wobble);

  // Ears
  ctx.fillStyle = '#78350f';
  ctx.beginPath();
  ctx.arc(-6.5, -9, 3.6, 0, Math.PI * 2);
  ctx.arc(6.5, -9, 3.6, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);

  // Round torso & stubby paws
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.ellipse(0, 4.5, 7.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.0, COMIC_PALETTE.inkDeep);

  // Stitched tan belly patch
  ctx.fillStyle = '#d6b384';
  ctx.beginPath();
  ctx.ellipse(0, 5, 4.5, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#92400e';
  ctx.beginPath();
  ctx.arc(0, -4, 7.5, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 2.1, COMIC_PALETTE.inkDeep);

  // Snout patch
  ctx.fillStyle = '#d6b384';
  ctx.beginPath();
  ctx.ellipse(0, -2, 3.8, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sinister red button X-eyes
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -6.5);
  ctx.lineTo(-1.8, -4.3);
  ctx.moveTo(-1.8, -6.5);
  ctx.lineTo(-4, -4.3);
  ctx.moveTo(1.8, -6.5);
  ctx.lineTo(4, -4.3);
  ctx.moveTo(4, -6.5);
  ctx.lineTo(1.8, -4.3);
  ctx.stroke();

  ctx.restore();
}

/**
 * Renders all Mystery Box spots in BO2 Comics style:
 * dormant pallet outline when inactive, golden "?" crate when active,
 * radiant golden-amber beam + cycling weapon icon in ROLLING/READY, and Teddy Bear in TEDDY.
 */
export function renderMysteryBoxComic(
  ctx: CanvasRenderingContext2D,
  spots: readonly MysteryBoxSpot[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number,
  fireSaleActive: boolean
): void {
  for (let i = 0; i < spots.length; i++) {
    const spot = spots[i];
    const margin = Math.max(spot.width, spot.height) + 64;
    if (!isVisibleInViewport(spot.x, spot.y, margin, vp)) continue;

    const hw = spot.width * 0.5;
    const hh = spot.height * 0.5;
    const isPresent = spot.active || fireSaleActive;

    ctx.save();
    ctx.translate(spot.x, spot.y);

    if (!isPresent) {
      // Dormant empty wooden Mystery Box pallet outline on the floor
      ctx.fillStyle = 'rgba(20, 16, 12, 0.55)';
      ctx.fillRect(-hw, -hh, spot.width, spot.height);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(-hw + 2, -hh + 2, spot.width - 4, spot.height - 4);
      ctx.setLineDash([]);
      ctx.restore();
      continue;
    }

    const isOpen = spot.state === 'ROLLING' || spot.state === 'READY' || spot.state === 'TEDDY';

    // Warm BO2 amber-gold idle glow underneath active Mystery Box
    if (!isOpen) {
      const idlePulse = 0.72 + 0.28 * Math.sin(elapsed * 2.8 + i);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const idleR = Math.max(spot.width, spot.height) * 0.85;
      const idleGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, idleR);
      idleGrad.addColorStop(0, `rgba(244, 185, 66, ${0.28 * idlePulse})`);
      idleGrad.addColorStop(0.55, `rgba(229, 169, 60, ${0.12 * idlePulse})`);
      idleGrad.addColorStop(1, 'rgba(229, 169, 60, 0)');
      ctx.fillStyle = idleGrad;
      ctx.beginPath();
      ctx.arc(0, 0, idleR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1. Graphic drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 4, -hh + 5, spot.width, spot.height);

    // 2. Weathered timber chest chassis
    ctx.fillStyle = '#4a311e';
    ctx.fillRect(-hw, -hh, spot.width, spot.height);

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
      ctx.fillRect(-hw, -hh, spot.width, spot.height);
      ctx.restore();
    }

    // Brass corner straps
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-hw + 6, -hh + 1, 5, spot.height - 2);
    ctx.fillRect(hw - 11, -hh + 1, 5, spot.height - 2);

    // Warm BO2 amber-gold lid rim highlight
    ctx.strokeStyle = '#e5a93c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw + 2.5, hh - 2.5);
    ctx.lineTo(-hw + 2.5, -hh + 2.5);
    ctx.lineTo(hw - 2.5, -hh + 2.5);
    ctx.stroke();

    // Heavy comic ink frame
    ctx.beginPath();
    ctx.rect(-hw, -hh, spot.width, spot.height);
    strokeComicInk(ctx, 2.9, COMIC_PALETTE.inkDeep);

    if (!isOpen) {
      // Closed lid with glowing warm BO2 amber-gold "?" markings
      const pulse = 0.78 + 0.22 * Math.sin(elapsed * (fireSaleActive ? 8 : 3.2) + i);
      ctx.font = '900 18px Agdasima, "Agency FB", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 3.2;

      for (const qx of [-10, 10]) {
        ctx.strokeText('?', qx, 1);
        ctx.fillStyle = fireSaleActive
          ? `rgba(74, 222, 128, ${pulse})`
          : `rgba(244, 185, 66, ${pulse})`;
        ctx.fillText('?', qx, 1);
      }
    } else {
      // Open glowing interior bay
      ctx.fillStyle = spot.state === 'TEDDY' ? '#450a0a' : '#2a1808';
      ctx.fillRect(-hw + 7, -hh + 5, spot.width - 14, spot.height - 10);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-hw + 7, -hh + 5, spot.width - 14, spot.height - 10);

      // Radiant BO2 golden-amber vertical/radial light beam
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamPulse = 0.84 + 0.16 * Math.sin(elapsed * 9);
      const beamGrad = ctx.createRadialGradient(0, -4, 2, 0, -8, 56);
      if (spot.state === 'TEDDY') {
        beamGrad.addColorStop(0, `rgba(254, 202, 202, ${0.8 * beamPulse})`);
        beamGrad.addColorStop(0.5, `rgba(239, 68, 68, ${0.42 * beamPulse})`);
        beamGrad.addColorStop(1, 'rgba(185, 28, 28, 0)');
      } else {
        beamGrad.addColorStop(0, `rgba(255, 248, 214, ${0.92 * beamPulse})`);
        beamGrad.addColorStop(0.42, `rgba(244, 185, 66, ${0.58 * beamPulse})`);
        beamGrad.addColorStop(0.75, `rgba(229, 169, 60, ${0.26 * beamPulse})`);
        beamGrad.addColorStop(1, 'rgba(229, 169, 60, 0)');
      }
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.arc(0, -6, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (spot.state === 'TEDDY') {
        drawMysteryBoxTeddyComic(ctx, elapsed);
      } else if (spot.state === 'READY' && spot.offeredMonkeyBomb) {
        // Floating Cymbal Monkey Bomb prize icon + label
        const floatY = -12 + Math.sin(elapsed * 5.2) * 2.5;
        ctx.save();
        ctx.translate(0, floatY);
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0, 2, 6.2, 0, Math.PI * 2);
        ctx.fill();
        strokeComicInk(ctx, 1.9, COMIC_PALETTE.inkDeep);
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.arc(0, -4, 5.2, 0, Math.PI * 2);
        ctx.fill();
        strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(-7.5, 1, 3.6, 0, Math.PI * 2);
        ctx.arc(7.5, 1, 3.6, 0, Math.PI * 2);
        ctx.fill();
        strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);
        ctx.font = '800 9.5px Agdasima, "Agency FB", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3;
        ctx.strokeStyle = COMIC_PALETTE.inkDeep;
        ctx.strokeText('MONKEY BOMBS', 0, -11);
        ctx.fillStyle = '#fde047';
        ctx.fillText('MONKEY BOMBS', 0, -11);
        ctx.restore();
      } else {
        const shownWeapon = spot.displayWeaponId ?? spot.offeredWeaponId ?? 'M1911';
        drawMysteryBoxWeaponIcon(ctx, shownWeapon, spot.state === 'READY', elapsed);
      }
    }

    if (spot.lockedByBossId) {
      renderBossLockChains(ctx, spot.width, spot.height, elapsed);
    }

    ctx.restore();
  }
}

/**
 * Renders all Electric Traps (wall switch panels, electrode pylons, and active arcs).
 */
export function renderElectricTrapsComic(
  ctx: CanvasRenderingContext2D,
  traps: readonly ElectricTrapEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < traps.length; i++) {
    renderElectricTrapComic(ctx, traps[i], comic, vp, elapsed);
  }
}

/**
 * Renders intact destructible secret masonry walls with dark comic-inked fractures,
 * dislodged loose stones, and a subtle shimmering BO2 chalk symbol clue.
 */
export function renderSecretWallsComic(
  ctx: CanvasRenderingContext2D,
  secretWalls: readonly SecretWallEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < secretWalls.length; i++) {
    const w = secretWalls[i];
    if (w.destroyed) continue;

    const margin = Math.max(w.width, w.height) + 32;
    if (!isVisibleInViewport(w.x, w.y, margin, vp)) continue;

    const isVertical = w.orientation === 'V' || w.height > w.width;
    const span = Math.max(w.width, w.height);
    const depth = Math.min(w.width, w.height);
    const hs = span * 0.5;
    const hd = depth * 0.5;

    ctx.save();
    ctx.translate(w.x, w.y);
    if (isVertical) {
      ctx.rotate(Math.PI * 0.5);
    }

    // 1. Subtle recessed weathered masonry shadow + comic hatch
    ctx.fillStyle = 'rgba(10, 8, 8, 0.24)';
    ctx.fillRect(-hs + 4, -hd + 3, span - 8, depth - 6);
    if (comic.hatchPattern) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-hs + 4, -hd + 3, span - 8, depth - 6);
      ctx.restore();
    }

    // 2. Dark inked structural fractures branching across the weakened wall
    const fractureCenters = [-hs * 0.52, 0, hs * 0.48];
    for (let f = 0; f < fractureCenters.length; f++) {
      const fx = fractureCenters[f];
      const dir = f % 2 === 0 ? 1 : -1;

      // Subtle pale concrete fracture lip for cel relief
      ctx.strokeStyle = 'rgba(226, 214, 198, 0.18)';
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - 14, -hd + 5);
      ctx.lineTo(fx - 3, -4 * dir);
      ctx.lineTo(fx + 6, 5 * dir);
      ctx.lineTo(fx + 15, hd - 5);
      ctx.stroke();

      // Primary deep comic ink crack
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Secondary jagged hairline splits
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fx - 3, -4 * dir);
      ctx.lineTo(fx - 13, 7 * dir);
      ctx.moveTo(fx + 6, 5 * dir);
      ctx.lineTo(fx + 16, -6 * dir);
      ctx.stroke();
    }

    // 3. A few dislodged / protruding loose stones along the fissure seams
    const looseStones = [
      { sx: -hs * 0.48, sy: -hd + 9, rw: 11, rh: 7, rot: -0.18 },
      { sx: -hs * 0.14, sy: hd - 10, rw: 10, rh: 6.5, rot: 0.24 },
      { sx: hs * 0.22, sy: -hd + 11, rw: 9.5, rh: 6.5, rot: -0.14 },
      { sx: hs * 0.54, sy: hd - 9, rw: 11, rh: 7, rot: 0.19 },
    ];
    for (let s = 0; s < looseStones.length; s++) {
      const st = looseStones[s];
      ctx.save();
      ctx.translate(st.sx, st.sy);
      ctx.rotate(st.rot);

      ctx.fillStyle = COMIC_PALETTE.shadow;
      ctx.fillRect(-st.rw * 0.5 + 1.8, -st.rh * 0.5 + 2.2, st.rw, st.rh);

      ctx.fillStyle = s % 2 === 0 ? '#4b525c' : '#3d434c';
      ctx.fillRect(-st.rw * 0.5, -st.rh * 0.5, st.rw, st.rh);
      ctx.fillStyle = 'rgba(226, 214, 198, 0.18)';
      ctx.fillRect(-st.rw * 0.5 + 1, -st.rh * 0.5 + 1, st.rw - 2, 1.5);

      ctx.beginPath();
      ctx.rect(-st.rw * 0.5, -st.rh * 0.5, st.rw, st.rh);
      strokeComicInk(ctx, 1.7, COMIC_PALETTE.inkDeep);
      ctx.restore();
    }

    // 4. Subtle shimmering BO2 chalk mark (hand-drawn chevron + scratched glyph, non-spoilery)
    const shimmer = 0.25 + 0.18 * (0.5 + 0.5 * Math.sin(elapsed * 2.7 + i * 1.9));
    ctx.save();
    if (isVertical) {
      // Keep chalk glyph upright relative to camera
      ctx.rotate(-Math.PI * 0.5);
    }
    ctx.globalAlpha = shimmer;
    ctx.strokeStyle = '#efe8dc';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Subtle chalk double-chevron / diamond clue
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(0, -8);
    ctx.lineTo(6, -3);
    ctx.moveTo(-4.5, 2);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(4.5, 2);
    ctx.stroke();

    // Small chalk tally dot
    ctx.fillStyle = '#efe8dc';
    ctx.beginPath();
    ctx.arc(0, 6.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}

/**
 * Renders hidden secret stashes (Warden's Armory Safe & Smuggler's Munitions Stash)
 * once their corresponding SecretWallEntity has been breached.
 */
export function renderSecretStashesComic(
  ctx: CanvasRenderingContext2D,
  stashes: readonly SecretStashEntity[],
  secretWalls: readonly SecretWallEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < stashes.length; i++) {
    const s = stashes[i];

    // Cull if linked secret wall has not been breached yet
    let wallDestroyed = true;
    for (let w = 0; w < secretWalls.length; w++) {
      if (secretWalls[w].id === s.secretWallId) {
        wallDestroyed = secretWalls[w].destroyed;
        break;
      }
    }
    if (!wallDestroyed) continue;

    const margin = Math.max(s.width, s.height) + 48;
    if (!isVisibleInViewport(s.x, s.y, margin, vp)) continue;

    const hw = s.width * 0.5;
    const hh = s.height * 0.5;
    const isWardenSafe = s.rewardKind === 'BLUNDERGAT_CACHE';

    ctx.save();
    ctx.translate(s.x, s.y);

    // 1. Radiant shimmer aura when unclaimed
    if (!s.claimed) {
      const pulse = 0.76 + 0.24 * Math.sin(elapsed * 3.6 + i * 2.1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = Math.max(s.width, s.height) * 0.95;
      const grad = ctx.createRadialGradient(0, 0, 3, 0, 0, glowR);
      if (isWardenSafe) {
        grad.addColorStop(0, `rgba(253, 224, 71, ${0.42 * pulse})`);
        grad.addColorStop(0.55, `rgba(234, 179, 8, ${0.2 * pulse})`);
        grad.addColorStop(1, 'rgba(180, 83, 9, 0)');
      } else {
        grad.addColorStop(0, `rgba(125, 211, 252, ${0.38 * pulse})`);
        grad.addColorStop(0.55, `rgba(56, 189, 248, ${0.18 * pulse})`);
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Graphic drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 4, -hh + 5, s.width, s.height);

    if (s.claimed) {
      // Opened & looted empty chest
      ctx.fillStyle = isWardenSafe ? '#2a1c14' : '#21272d';
      ctx.fillRect(-hw, -hh, s.width, s.height);

      // Open dark interior bay
      ctx.fillStyle = '#0b0d11';
      ctx.fillRect(-hw + 5, -hh + 4, s.width - 10, s.height - 8);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-hw + 5, -hh + 4, s.width - 10, s.height - 8);

      // Swung-open lid along back rim
      ctx.fillStyle = isWardenSafe ? '#452b1a' : '#313a44';
      ctx.fillRect(-hw + 2, -hh - 6, s.width - 4, 7);
      ctx.strokeRect(-hw + 2, -hh - 6, s.width - 4, 7);

      // Muted straps
      ctx.fillStyle = '#52525b';
      ctx.fillRect(-hw + 6, -hh, 4, s.height);
      ctx.fillRect(hw - 10, -hh, 4, s.height);

      ctx.beginPath();
      ctx.rect(-hw, -hh, s.width, s.height);
      strokeComicInk(ctx, 2.7, COMIC_PALETTE.inkDeep);
      ctx.restore();
      continue;
    }

    // 3. Unclaimed intact chest / safe
    ctx.fillStyle = isWardenSafe ? '#4a2514' : '#28333d';
    ctx.fillRect(-hw, -hh, s.width, s.height);

    // Cel-shaded bottom-right shadow half + comic hatch
    ctx.fillStyle = 'rgba(7, 5, 5, 0.35)';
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

    // Reinforced metal / gold straps
    const strapColor = isWardenSafe ? '#eab308' : '#38bdf8';
    ctx.fillStyle = strapColor;
    ctx.fillRect(-hw + 6, -hh + 1, 5, s.height - 2);
    ctx.fillRect(hw - 11, -hh + 1, 5, s.height - 2);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-hw + 6, -hh + 1, 5, s.height - 2);
    ctx.strokeRect(hw - 11, -hh + 1, 5, s.height - 2);

    // Top-left rim highlight
    ctx.strokeStyle = isWardenSafe ? '#fde047' : '#bae6fd';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, hh - 2);
    ctx.lineTo(-hw + 2, -hh + 2);
    ctx.lineTo(hw - 2, -hh + 2);
    ctx.stroke();

    // Heavy comic ink frame
    ctx.beginPath();
    ctx.rect(-hw, -hh, s.width, s.height);
    strokeComicInk(ctx, 2.9, COMIC_PALETTE.inkDeep);

    // Center clasp / emblem
    ctx.fillStyle = isWardenSafe ? '#facc15' : '#7dd3fc';
    ctx.fillRect(-6, -5, 12, 10);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-6, -5, 12, 10);

    // Keyhole / star glint
    ctx.fillStyle = COMIC_PALETTE.inkDeep;
    ctx.beginPath();
    ctx.arc(0, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-0.9, -0.5, 1.8, 3.2);

    // Subtle pulsing comic glint star at corner
    const glintAlpha = 0.55 + 0.45 * Math.sin(elapsed * 5.0 + i * 1.3);
    ctx.save();
    ctx.translate(hw - 5, -hh + 4);
    ctx.globalAlpha = glintAlpha;
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}

/**
 * Renders uncollected high-voltage industrial power coil fuses.
 * Dim when `!powerOn`, pulsing electric cyan-gold with animated sparks when `powerOn`.
 */
export function renderFusesComic(
  ctx: CanvasRenderingContext2D,
  fuses: readonly FuseEntity[],
  powerOn: boolean,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < fuses.length; i++) {
    const f = fuses[i];
    if (f.collected) continue;
    if (!isVisibleInViewport(f.x, f.y, 64, vp)) continue;

    const bob = powerOn ? Math.sin(elapsed * 4.4 + i * 1.7) * 2.0 : 0;
    const pulse = powerOn ? 0.78 + 0.22 * Math.sin(elapsed * 6.8 + i * 2.1) : 0;

    ctx.save();
    ctx.translate(f.x, f.y);

    // 1. Ground shadow
    ctx.fillStyle = 'rgba(7, 5, 5, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, bob);

    // 2. Electric cyan-gold aura when power is ON
    if (powerOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowR = 30 * (0.9 + 0.1 * pulse);
      const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, glowR);
      grad.addColorStop(0, `rgba(224, 242, 254, ${0.62 * pulse})`);
      grad.addColorStop(0.4, `rgba(56, 189, 248, ${0.46 * pulse})`);
      grad.addColorStop(0.75, `rgba(250, 204, 21, ${0.22 * pulse})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Central glass/ceramic fuse tube
    ctx.fillStyle = powerOn ? '#0c2336' : '#1b2028';
    ctx.fillRect(-10, -6.5, 20, 13);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.1;
    ctx.strokeRect(-10, -6.5, 20, 13);

    // Internal high-voltage filament core
    ctx.fillStyle = powerOn ? '#7dd3fc' : '#475569';
    ctx.fillRect(-8, -2, 16, 4);

    // Copper/gold induction coil windings
    ctx.fillStyle = powerOn ? '#facc15' : '#6b512e';
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.2;
    for (const wx of [-6.5, -2.2, 2.1, 6.4]) {
      ctx.fillRect(wx - 1.3, -6, 2.6, 12);
      ctx.strokeRect(wx - 1.3, -6, 2.6, 12);
    }

    // Heavy industrial end-caps & brass contact pins
    ctx.fillStyle = powerOn ? '#475569' : '#29303b';
    ctx.fillRect(-14, -8, 5, 16);
    ctx.fillRect(9, -8, 5, 16);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 2.0;
    ctx.strokeRect(-14, -8, 5, 16);
    ctx.strokeRect(9, -8, 5, 16);

    ctx.fillStyle = powerOn ? '#eab308' : '#5c4b2c';
    ctx.fillRect(-16.5, -3, 2.5, 6);
    ctx.fillRect(14, -3, 2.5, 6);
    ctx.strokeRect(-16.5, -3, 2.5, 6);
    ctx.strokeRect(14, -3, 2.5, 6);

    // Top tube specular rim
    ctx.fillStyle = powerOn ? 'rgba(224, 242, 254, 0.55)' : 'rgba(148, 163, 184, 0.2)';
    ctx.fillRect(-8, -5.2, 16, 1.5);

    // 4. Animated crackling sparks when power is ON
    if (powerOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let s = 0; s < 3; s++) {
        const phase = elapsed * 14 + i * 2.3 + s * 2.1;
        const angle = phase * 0.7;
        const r0 = 9;
        const r1 = 16 + Math.sin(phase * 2.4) * 3.5;
        const mx = Math.cos(angle + 0.25) * ((r0 + r1) * 0.5);
        const my = Math.sin(angle + 0.25) * ((r0 + r1) * 0.5);

        ctx.strokeStyle = s % 2 === 0 ? '#38bdf8' : '#fde047';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
        ctx.lineTo(mx, my);
        ctx.lineTo(Math.cos(angle - 0.15) * r1, Math.sin(angle - 0.15) * r1);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }
}

/**
 * Renders the Containment Pack-a-Punch Vault Door in BO2 Comics style:
 * heavy armored steel blast door with hydraulic bolts, hazard striping, 3 fuse status LEDs,
 * and "VAULT LOCKED" plate when closed; or comic-inked side jambs when opened.
 */
export function renderVaultDoorComic(
  ctx: CanvasRenderingContext2D,
  vaultDoor: Readonly<VaultDoorEntity>,
  fusesCollected: number,
  fusesTotal: number,
  powerOn: boolean,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  const margin = Math.max(vaultDoor.width, vaultDoor.height) + 48;
  if (!isVisibleInViewport(vaultDoor.x, vaultDoor.y, margin, vp)) return;

  const hw = vaultDoor.width * 0.5;
  const hh = vaultDoor.height * 0.5;

  ctx.save();
  ctx.translate(vaultDoor.x, vaultDoor.y);

  if (vaultDoor.opened) {
    // Open vault threshold rail track + inked armored side jambs
    ctx.fillStyle = 'rgba(8, 10, 14, 0.34)';
    ctx.fillRect(-hw, -hh + 6, vaultDoor.width, vaultDoor.height - 12);

    ctx.strokeStyle = 'rgba(100, 116, 139, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-hw + 14, -4);
    ctx.lineTo(hw - 14, -4);
    ctx.moveTo(-hw + 14, 4);
    ctx.lineTo(hw - 14, 4);
    ctx.stroke();

    // Left & right armored side jambs
    for (const jx of [-hw, hw - 14]) {
      ctx.fillStyle = '#262e38';
      ctx.fillRect(jx, -hh, 14, vaultDoor.height);
      if (comic.hatchPattern) {
        ctx.save();
        ctx.fillStyle = comic.hatchPattern;
        ctx.fillRect(jx, -hh, 14, vaultDoor.height);
        ctx.restore();
      }
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 2.6;
      ctx.strokeRect(jx, -hh, 14, vaultDoor.height);

      // Hydraulic socket notches
      ctx.fillStyle = '#0f1318';
      ctx.fillRect(jx + 4, -13, 6, 7);
      ctx.fillRect(jx + 4, 6, 6, 7);
    }

    // 3 green/cyan unlocked LEDs on left jamb
    for (let l = 0; l < 3; l++) {
      const ly = -9 + l * 9;
      ctx.fillStyle = '#22e584';
      ctx.beginPath();
      ctx.arc(-hw + 7, ly, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    return;
  }

  // 1. Graphic drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(-hw + 4, -hh + 5, vaultDoor.width, vaultDoor.height);

  // 2. Heavy armored steel blast-door slab
  ctx.fillStyle = '#252d38';
  ctx.fillRect(-hw, -hh, vaultDoor.width, vaultDoor.height);

  // Cel-shaded shadow lower half + comic cross-hatch
  ctx.fillStyle = 'rgba(7, 5, 5, 0.34)';
  ctx.fillRect(-hw, 0, vaultDoor.width, hh);
  if (comic.hatchPattern) {
    ctx.save();
    ctx.fillStyle = comic.hatchPattern;
    ctx.fillRect(-hw, -hh, vaultDoor.width, vaultDoor.height);
    ctx.restore();
  }

  // Top-left steel specular bevel
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-hw + 3, hh - 3);
  ctx.lineTo(-hw + 3, -hh + 3);
  ctx.lineTo(hw - 3, -hh + 3);
  ctx.stroke();

  // 3. Top & bottom yellow/black hazard caution bands
  for (const bandY of [-hh + 2, hh - 8]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-hw + 3, bandY, vaultDoor.width - 6, 6);
    ctx.clip();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-hw + 3, bandY, vaultDoor.width - 6, 6);
    ctx.fillStyle = COMIC_PALETTE.inkDeep;
    for (let sx = -hw - 12; sx < hw + 12; sx += 14) {
      ctx.beginPath();
      ctx.moveTo(sx, bandY);
      ctx.lineTo(sx + 7, bandY + 6);
      ctx.lineTo(sx + 13, bandY + 6);
      ctx.lineTo(sx + 6, bandY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-hw + 3, bandY, vaultDoor.width - 6, 6);
  }

  // Central vertical blast-door seam
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(0, -hh + 8);
  ctx.lineTo(0, hh - 8);
  ctx.stroke();

  // 4. Heavy hydraulic locking bolts on left & right wings
  for (const side of [-1, 1]) {
    const baseX = side < 0 ? -hw + 14 : hw - 52;
    for (const boltY of [-10, 6]) {
      // Piston housing
      ctx.fillStyle = '#3b4452';
      ctx.fillRect(baseX, boltY, 38, 6);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.7;
      ctx.strokeRect(baseX, boltY, 38, 6);

      // Brass hydraulic collar
      ctx.fillStyle = '#ca8a04';
      const collarX = side < 0 ? baseX + 26 : baseX + 6;
      ctx.fillRect(collarX, boltY - 1, 6, 8);
      ctx.strokeRect(collarX, boltY - 1, 6, 8);
    }
  }

  // 5. Central Lock Console with 3 LEDs + "VAULT LOCKED" text
  ctx.fillStyle = '#11151b';
  ctx.fillRect(-46, -15, 92, 30);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-46, -15, 92, 30);

  const safeTotal = Math.max(1, fusesTotal);
  const litLeds = Math.max(
    0,
    Math.min(3, Math.floor((fusesCollected / safeTotal) * 3 + 0.0001))
  );

  for (let idx = 0; idx < 3; idx++) {
    const lx = -18 + idx * 18;
    const ly = -6.5;
    const isInstalled = idx < litLeds;

    if (!powerOn) {
      ctx.fillStyle = '#1f242c';
    } else if (isInstalled) {
      ctx.fillStyle = idx % 2 === 0 ? '#22e584' : '#38bdf8';
    } else {
      const warnPulse = 0.65 + 0.35 * Math.sin(elapsed * 5.2 + idx * 0.9);
      ctx.fillStyle = warnPulse > 0.5 ? '#ef4444' : '#991b1b';
    }

    ctx.beginPath();
    ctx.arc(lx, ly, 4.0, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);

    if (powerOn) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(lx, ly, 0.5, lx, ly, 13);
      if (isInstalled) {
        grad.addColorStop(0, 'rgba(56, 239, 185, 0.78)');
        grad.addColorStop(1, 'rgba(34, 229, 132, 0)');
      } else {
        grad.addColorStop(0, 'rgba(239, 68, 68, 0.58)');
        grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // "VAULT LOCKED" text
  ctx.font = '800 10px Agdasima, "Agency FB", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.strokeText('VAULT LOCKED', 0, 7.5);
  ctx.fillStyle = !powerOn ? '#64748b' : litLeds >= 3 ? '#4ade80' : '#fca5a5';
  ctx.fillText('VAULT LOCKED', 0, 7.5);

  // 6. Heavy outer comic ink frame
  ctx.beginPath();
  ctx.rect(-hw, -hh, vaultDoor.width, vaultDoor.height);
  strokeComicInk(ctx, 3.2, COMIC_PALETTE.inkDeep);

  ctx.restore();
}

/**
 * Renders the Warden's Office armored security override console in BO2 graphic-novel style:
 * heavy comic drop shadow, steel desk frame, physical red/amber alert buttons, and state-driven monitor.
 */
export function renderOverrideConsoleComic(
  ctx: CanvasRenderingContext2D,
  consoleEntity: Readonly<OverrideConsoleEntity>,
  vaultOpened: boolean,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  const margin = Math.max(consoleEntity.width, consoleEntity.height) + 72;
  if (!isVisibleInViewport(consoleEntity.x, consoleEntity.y, margin, vp)) return;

  const hw = consoleEntity.width * 0.5;
  const hh = consoleEntity.height * 0.5;
  const baseRadius = Math.max(hw, hh);
  const pulse = 0.65 + 0.35 * Math.sin(elapsed * 6.8);

  ctx.save();
  ctx.translate(consoleEntity.x, consoleEntity.y);

  // 1. State-driven floor glow & rising amber-orange ring when ready to override
  if (vaultOpened && !consoleEntity.activated) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = baseRadius + 30;
    const auraGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, auraR);
    auraGrad.addColorStop(0, `rgba(244, 185, 66, ${0.36 * pulse})`);
    auraGrad.addColorStop(0.55, `rgba(242, 100, 25, ${0.24 * pulse})`);
    auraGrad.addColorStop(1, 'rgba(242, 100, 25, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    // Expanding rising glow ring
    const ringCycle = (elapsed * 0.85) % 1;
    const ringR = baseRadius + 6 + ringCycle * 26;
    const ringAlpha = (1 - ringCycle) * 0.72;
    ctx.strokeStyle = `rgba(244, 185, 66, ${ringAlpha})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(242, 100, 25, ${ringAlpha * 0.75})`;
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(0, 0, ringR - 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (consoleEntity.activated) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const auraR = baseRadius + 22;
    const auraGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, auraR);
    auraGrad.addColorStop(0, 'rgba(220, 38, 38, 0.34)');
    auraGrad.addColorStop(0.55, 'rgba(244, 185, 66, 0.16)');
    auraGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 2. Heavy comic drop shadow
  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(-hw + 4, -hh + 5, consoleEntity.width, consoleEntity.height);

  // 3. Armored steel console desk frame
  ctx.fillStyle = '#242b35';
  ctx.fillRect(-hw, -hh, consoleEntity.width, consoleEntity.height);

  // Cel-shaded lower bevel & cross-hatch shadow
  ctx.fillStyle = 'rgba(7, 5, 5, 0.36)';
  ctx.fillRect(-hw, 2, consoleEntity.width, hh - 2);
  if (comic.hatchPattern) {
    ctx.save();
    ctx.fillStyle = comic.hatchPattern;
    ctx.fillRect(-hw, 0, consoleEntity.width, hh);
    ctx.restore();
  }

  // Steel top-left rim bevel
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-hw + 2.5, hh - 2.5);
  ctx.lineTo(-hw + 2.5, -hh + 2.5);
  ctx.lineTo(hw - 2.5, -hh + 2.5);
  ctx.stroke();

  // Corner rivets
  ctx.fillStyle = '#94a3b8';
  for (const [rx, ry] of [
    [-hw + 4.5, -hh + 4.5],
    [hw - 4.5, -hh + 4.5],
    [-hw + 4.5, hh - 4.5],
    [hw - 4.5, hh - 4.5],
  ] as const) {
    ctx.beginPath();
    ctx.arc(rx, ry, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Recessed monitor housing (upper half)
  const monW = Math.max(26, consoleEntity.width - 14);
  const monH = Math.max(14, consoleEntity.height * 0.46);
  const monX = -monW * 0.5;
  const monY = -hh + 5;

  ctx.fillStyle = '#0d1117';
  ctx.fillRect(monX, monY, monW, monH);

  // Screen interior by quest state
  const scrX = monX + 2.5;
  const scrY = monY + 2.5;
  const scrW = monW - 5;
  const scrH = monH - 5;

  if (!vaultOpened) {
    ctx.fillStyle = '#11161e';
    ctx.fillRect(scrX, scrY, scrW, scrH);

    // Faint scanlines
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    for (let sy = scrY + 2; sy < scrY + scrH - 1; sy += 3) {
      ctx.fillRect(scrX + 1, sy, scrW - 2, 1);
    }

    ctx.font = '800 8px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#475569';
    ctx.fillText('LOCKED', 0, scrY + scrH * 0.52);
  } else if (!consoleEntity.activated) {
    // Pulsing fiery amber-orange warning terminal
    const scrGrad = ctx.createLinearGradient(scrX, scrY, scrX, scrY + scrH);
    scrGrad.addColorStop(0, '#451a03');
    scrGrad.addColorStop(0.5, '#c2410c');
    scrGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = scrGrad;
    ctx.fillRect(scrX, scrY, scrW, scrH);

    // Sweeping warning scan bar
    const scanOffset = ((elapsed * 22) % Math.max(4, scrH - 2));
    ctx.fillStyle = `rgba(244, 185, 66, ${0.42 * pulse})`;
    ctx.fillRect(scrX, scrY + scanOffset, scrW, 2.2);

    // Inner amber warning frame
    ctx.strokeStyle = pulse > 0.65 ? '#f4b942' : '#f26419';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(scrX + 1, scrY + 1, scrW - 2, scrH - 2);

    ctx.font = '800 9px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText('OVERRIDE', 0, scrY + scrH * 0.54);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('OVERRIDE', 0, scrY + scrH * 0.54);

    // Monitor bloom
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const monGlow = ctx.createRadialGradient(0, scrY + scrH * 0.5, 2, 0, scrY + scrH * 0.5, monW * 0.72);
    monGlow.addColorStop(0, `rgba(244, 185, 66, ${0.45 * pulse})`);
    monGlow.addColorStop(0.55, `rgba(242, 100, 25, ${0.24 * pulse})`);
    monGlow.addColorStop(1, 'rgba(242, 100, 25, 0)');
    ctx.fillStyle = monGlow;
    ctx.beginPath();
    ctx.arc(0, scrY + scrH * 0.5, monW * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    // Solid crimson-gold locked-in indicator
    const scrGrad = ctx.createLinearGradient(scrX, scrY, scrX, scrY + scrH);
    scrGrad.addColorStop(0, '#7f1d1d');
    scrGrad.addColorStop(0.55, '#dc2626');
    scrGrad.addColorStop(1, '#450a0a');
    ctx.fillStyle = scrGrad;
    ctx.fillRect(scrX, scrY, scrW, scrH);

    ctx.strokeStyle = '#f4b942';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(scrX + 1, scrY + 1, scrW - 2, scrH - 2);

    ctx.font = '800 8.5px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText('LOCKED IN', 0, scrY + scrH * 0.54);
    ctx.fillStyle = '#f4b942';
    ctx.fillText('LOCKED IN', 0, scrY + scrH * 0.54);
  }

  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 2.0;
  ctx.strokeRect(monX, monY, monW, monH);

  // 5. Lower control deck with physical red/amber alert buttons
  const deckY = monY + monH + 3.5;
  const deckH = Math.max(8, hh - deckY - 4);
  ctx.fillStyle = '#171c23';
  ctx.fillRect(monX, deckY, monW, deckH);
  ctx.strokeStyle = COMIC_PALETTE.inkDeep;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(monX, deckY, monW, deckH);

  const btnY = deckY + deckH * 0.5;
  // Left physical crimson alert button
  ctx.fillStyle = !vaultOpened ? '#5c1818' : consoleEntity.activated ? '#dc2626' : pulse > 0.6 ? '#ef4444' : '#b91c1c';
  ctx.beginPath();
  ctx.arc(monX + 8, btnY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 1.3, COMIC_PALETTE.inkDeep);

  // Center-right physical amber toggle buttons
  for (let b = 0; b < 3; b++) {
    const bx = monX + 16 + b * 7.5;
    if (bx + 4 > monX + monW - 3) break;
    ctx.fillStyle = !vaultOpened
      ? '#4b3b1e'
      : consoleEntity.activated
        ? b === 2
          ? '#dc2626'
          : '#f4b942'
        : b % 2 === 0
          ? '#f4b942'
          : '#f26419';
    ctx.fillRect(bx, btnY - 2.1, 4.6, 4.2);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 1.1;
    ctx.strokeRect(bx, btnY - 2.1, 4.6, 4.2);
  }

  // 6. Heavy outer comic ink border
  ctx.beginPath();
  ctx.rect(-hw, -hh, consoleEntity.width, consoleEntity.height);
  strokeComicInk(ctx, 2.9, COMIC_PALETTE.inkDeep);

  ctx.restore();
}

/**
 * Renders the bobbing ornate Warden's Skeleton Master Key drop with BO2 gold glow,
 * thick comic ink outline, key bow & teeth, and expanding rotating pulse ring.
 */
export function renderMasterKeyDropComic(
  ctx: CanvasRenderingContext2D,
  keyDrop: Readonly<MasterKeyDropEntity> | null,
  vp: RenderViewport,
  elapsed: number
): void {
  if (!keyDrop || keyDrop.collected) return;
  if (!isVisibleInViewport(keyDrop.x, keyDrop.y, 76, vp)) return;

  const bob = Math.sin(elapsed * 4.4 + keyDrop.bobPhase) * 3.8;
  const pulse = 0.78 + 0.22 * Math.sin(elapsed * 5.8 + keyDrop.bobPhase);
  const ringCycle = (elapsed * 0.8 + keyDrop.bobPhase) % 1;

  ctx.save();
  ctx.translate(keyDrop.x, keyDrop.y);

  // 1. Ground shadow (shrinks subtly as key bobs upward)
  const shadowScale = 1 - bob * 0.04;
  ctx.fillStyle = 'rgba(7, 5, 5, 0.56)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 15 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Expanding pulse ring on the ground
  const expR = 13 + ringCycle * 27;
  const expAlpha = (1 - ringCycle) * 0.72;
  ctx.strokeStyle = `rgba(7, 5, 5, ${expAlpha * 0.55})`;
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.arc(0, 4, expR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(244, 185, 66, ${expAlpha})`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 4, expR, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating segmented targeting ring
  ctx.save();
  ctx.translate(0, 4);
  ctx.rotate(elapsed * 1.45);
  ctx.lineCap = 'round';
  for (let s = 0; s < 4; s++) {
    const a0 = s * (Math.PI * 0.5) + 0.14;
    const a1 = a0 + 0.62;
    ctx.strokeStyle = s % 2 === 0 ? '#f4b942' : '#f26419';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 21, a0, a1);
    ctx.stroke();
  }
  ctx.restore();

  // Translate upward with bob
  ctx.translate(0, -4 + bob);

  // 3. Warm BO2 amber-gold additive halo
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const haloR = 38 * (0.92 + 0.1 * pulse);
  const haloGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, haloR);
  haloGrad.addColorStop(0, `rgba(254, 240, 138, ${0.72 * pulse})`);
  haloGrad.addColorStop(0.38, `rgba(244, 185, 66, ${0.52 * pulse})`);
  haloGrad.addColorStop(0.74, `rgba(242, 100, 25, ${0.26 * pulse})`);
  haloGrad.addColorStop(1, 'rgba(242, 100, 25, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(0, 0, haloR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 4. Ornate Warden's Skeleton Master Key
  ctx.save();
  ctx.rotate(-0.42);

  // Outer heavy comic ink silhouette pass
  const drawKeySilhouette = (): void => {
    // Ornate trefoil crown bow at left (-11, 0)
    ctx.beginPath();
    ctx.arc(-11, 0, 7.6, 0, Math.PI * 2);
    ctx.arc(-14.5, -5.2, 3.3, 0, Math.PI * 2);
    ctx.arc(-14.5, 5.2, 3.3, 0, Math.PI * 2);
    ctx.arc(-17.8, 0, 3.2, 0, Math.PI * 2);
    // Collar + shaft + double-bitted skeleton teeth
    ctx.rect(-5, -3.6, 3.4, 7.2);
    ctx.rect(-2, -2.1, 18.5, 4.2);
    ctx.rect(8.5, 1.8, 2.8, 6.2);
    ctx.rect(12.2, 1.8, 2.3, 4.4);
    ctx.rect(15.2, 1.8, 2.8, 7.0);
  };

  ctx.fillStyle = '#070505';
  drawKeySilhouette();
  ctx.fill();
  strokeComicInk(ctx, 4.4, '#070505');

  // Rich BO2 gold body fill
  ctx.fillStyle = '#f4b942';
  drawKeySilhouette();
  ctx.fill();

  // Cel-shaded bottom edge on shaft & teeth
  ctx.fillStyle = '#b45309';
  ctx.fillRect(-2, 0.3, 18.5, 1.8);
  ctx.fillRect(8.5, 5.2, 2.8, 2.8);
  ctx.fillRect(15.2, 5.8, 2.8, 3.0);

  // Bright gold specular highlight ridge
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-2, -1.6, 17.5, 1.2);
  ctx.beginPath();
  ctx.arc(-11, -2.2, 4.4, Math.PI * 1.05, Math.PI * 1.9);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Inner keyhole cutout & ember gem in bow
  ctx.fillStyle = '#070505';
  ctx.beginPath();
  ctx.arc(-11, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f26419';
  ctx.beginPath();
  ctx.arc(-11, 0, 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 5. Crisp comic star glint on top-left of bow
  const glintScale = 0.75 + 0.35 * Math.sin(elapsed * 7.2 + keyDrop.bobPhase);
  ctx.save();
  ctx.translate(-11, -7);
  ctx.scale(glintScale, glintScale);
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4.5, 0);
  ctx.lineTo(4.5, 0);
  ctx.moveTo(0, -4.5);
  ctx.lineTo(0, 4.5);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Renders Signal Relay transceivers and active Soul-Capture perimeter circles
 * with twin antenna coils, circular soul progress arc, and `x/12` bone-gold readout.
 */
export function renderSignalRelaysComic(
  ctx: CanvasRenderingContext2D,
  relays: readonly SignalRelayEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  for (let i = 0; i < relays.length; i++) {
    const r = relays[i];
    const margin = Math.max(r.radius, 64) + 36;
    if (!isVisibleInViewport(r.x, r.y, margin, vp)) continue;

    const isCharging = r.state === 'CHARGING';
    const isCompleted = r.state === 'COMPLETED';
    const isLocked = r.state === 'LOCKED';
    const safeReq = Math.max(1, r.killsRequired);
    const ratio = Math.max(0, Math.min(1, r.kills / safeReq));
    const pulse = 0.72 + 0.28 * Math.sin(elapsed * 5.2 + i * 1.4);

    ctx.save();
    ctx.translate(r.x, r.y);

    // 1. Prominent floor Soul-Capture Circle when CHARGING
    if (isCharging) {
      // Subtle warm red floor wash (~0.08 alpha)
      const washGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, r.radius);
      washGrad.addColorStop(0, 'rgba(239, 68, 68, 0.04)');
      washGrad.addColorStop(0.75, 'rgba(220, 38, 38, 0.08)');
      washGrad.addColorStop(1, 'rgba(242, 100, 25, 0.12)');
      ctx.fillStyle = washGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.fill();

      // Ink contrast ring beneath dashed perimeter
      ctx.save();
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.52)';
      ctx.lineWidth = 5.4;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Animated dashed crimson outer ring
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.0;
      ctx.setLineDash([16, 12]);
      ctx.lineDashOffset = -elapsed * 38;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Counter-rotating dashed amber-orange inner accent ring
      ctx.strokeStyle = '#f26419';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([9, 19]);
      ctx.lineDashOffset = elapsed * 28;
      ctx.beginPath();
      ctx.arc(0, 0, r.radius - 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Rotating cardinal ticks around the capture perimeter
      ctx.save();
      ctx.rotate(elapsed * 0.72);
      for (let t = 0; t < 8; t++) {
        const isMajor = t % 2 === 0;
        const tickLen = isMajor ? 11 : 6.5;
        const tickHalfW = isMajor ? 4.2 : 2.6;
        ctx.save();
        ctx.rotate((t * Math.PI) / 4);
        ctx.fillStyle = isMajor ? '#f4b942' : '#f26419';
        ctx.beginPath();
        ctx.moveTo(r.radius - tickLen, 0);
        ctx.lineTo(r.radius + 3, -tickHalfW);
        ctx.lineTo(r.radius + 3, tickHalfW);
        ctx.closePath();
        ctx.fill();
        strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. Armored radio transceiver unit at (r.x, r.y)
    const w = 42;
    const h = 36;
    const hw = w * 0.5;
    const hh = h * 0.5;

    // Ground drop shadow
    ctx.fillStyle = COMIC_PALETTE.shadow;
    ctx.fillRect(-hw + 4, -hh + 5, w, h);

    // Twin antenna coils mounted on top
    for (const ax of [-12, 12]) {
      // Mast stem
      ctx.fillStyle = isLocked ? '#374151' : '#475569';
      ctx.fillRect(ax - 2, -hh - 17, 4, 18);
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(ax - 2, -hh - 17, 4, 18);

      // Induction coil windings
      const coilColor = isCompleted ? '#f4b942' : isCharging ? '#f26419' : isLocked ? '#4b5563' : '#d97706';
      ctx.fillStyle = coilColor;
      for (let c = 0; c < 3; c++) {
        const cy = -hh - 13 + c * 4.2;
        ctx.fillRect(ax - 4, cy, 8, 2.4);
        ctx.strokeStyle = COMIC_PALETTE.inkDeep;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(ax - 4, cy, 8, 2.4);
      }

      // Antenna tip beacon
      ctx.fillStyle = isCompleted
        ? '#fde047'
        : isCharging
          ? pulse > 0.6
            ? '#ef4444'
            : '#f26419'
          : isLocked
            ? '#374151'
            : '#f4b942';
      ctx.beginPath();
      ctx.arc(ax, -hh - 18.5, 3.1, 0, Math.PI * 2);
      ctx.fill();
      strokeComicInk(ctx, 1.4, COMIC_PALETTE.inkDeep);

      // Glowing golden-amber antenna pulse when COMPLETED (or subtle warm standby pulse when IDLE)
      if (isCompleted || r.state === 'IDLE') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tipR = isCompleted ? 18 * (0.9 + 0.18 * pulse) : 11;
        const tipAlpha = isCompleted ? 0.65 * pulse : 0.34 * pulse;
        const tipGrad = ctx.createRadialGradient(ax, -hh - 18.5, 1, ax, -hh - 18.5, tipR);
        tipGrad.addColorStop(0, `rgba(254, 240, 138, ${tipAlpha})`);
        tipGrad.addColorStop(0.5, `rgba(244, 185, 66, ${tipAlpha * 0.6})`);
        tipGrad.addColorStop(1, 'rgba(242, 100, 25, 0)');
        ctx.fillStyle = tipGrad;
        ctx.beginPath();
        ctx.arc(ax, -hh - 18.5, tipR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Expanding signal wave arc above antennas when COMPLETED
    if (isCompleted) {
      const waveT = (elapsed * 1.15 + i * 0.4) % 1;
      ctx.save();
      ctx.strokeStyle = `rgba(244, 185, 66, ${(1 - waveT) * 0.78})`;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(0, -hh - 18, 10 + waveT * 18, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.restore();
    }

    // Main steel transceiver housing
    ctx.fillStyle = isLocked ? '#242830' : '#2a323d';
    ctx.fillRect(-hw, -hh, w, h);

    // Lower cel-shaded shadow + comic hatch
    ctx.fillStyle = 'rgba(7, 5, 5, 0.36)';
    ctx.fillRect(-hw, 1, w, hh - 1);
    if (comic.hatchPattern) {
      ctx.save();
      ctx.fillStyle = comic.hatchPattern;
      ctx.fillRect(-hw, -hh, w, h);
      ctx.restore();
    }

    // Top-left steel specular bevel
    ctx.strokeStyle = isLocked ? '#4b5563' : '#64748b';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-hw + 2, hh - 2);
    ctx.lineTo(-hw + 2, -hh + 2);
    ctx.lineTo(hw - 2, -hh + 2);
    ctx.stroke();

    // Heavy comic ink frame
    ctx.beginPath();
    ctx.rect(-hw, -hh, w, h);
    strokeComicInk(ctx, 2.8, COMIC_PALETTE.inkDeep);

    // 3. Circular soul progress dial directly on machine face
    const dialY = 1;
    const dialR = 12.2;
    ctx.fillStyle = '#0c1016';
    ctx.beginPath();
    ctx.arc(0, dialY, dialR, 0, Math.PI * 2);
    ctx.fill();
    strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);

    // Dial track
    ctx.strokeStyle = isLocked ? '#1f2937' : '#1e293b';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(0, dialY, dialR - 2.4, 0, Math.PI * 2);
    ctx.stroke();

    // Soul progress arc
    if (!isLocked && ratio > 0) {
      ctx.strokeStyle = isCompleted ? '#f4b942' : isCharging ? '#f26419' : '#eab308';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, dialY, dialR - 2.4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    // Crisp x/12 label in bone-gold directly on the face
    const countLabel = `${r.kills}/${r.killsRequired}`;
    ctx.font = '800 9px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText(countLabel, 0, dialY + 0.5);
    ctx.fillStyle = isLocked ? '#6b7280' : '#f4b942';
    ctx.fillText(countLabel, 0, dialY + 0.5);

    // 4. Status plate below transceiver
    if (isCompleted) {
      ctx.fillStyle = '#1c1509';
      ctx.fillRect(-30, hh + 3, 60, 11);
      ctx.strokeStyle = '#f4b942';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-30, hh + 3, 60, 11);

      ctx.font = '800 8.5px Agdasima, "Agency FB", sans-serif';
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.strokeText('SIGNAL READY', 0, hh + 8.8);
      ctx.fillStyle = '#f4b942';
      ctx.fillText('SIGNAL READY', 0, hh + 8.8);
    } else if (isLocked) {
      ctx.fillStyle = '#1f242c';
      ctx.fillRect(-20, hh + 3, 40, 10);
      ctx.strokeStyle = '#374151';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-20, hh + 3, 40, 10);

      ctx.font = '800 7.5px Agdasima, "Agency FB", sans-serif';
      ctx.fillStyle = '#6b7280';
      ctx.fillText('IRON LOCK', 0, hh + 8.3);
    }

    ctx.restore();
  }
}

/**
 * Renders the Courtyard tactical helipad Extraction Beacon, weathered painted 'H' circle,
 * holdout flare/smoke burst, and extraction boarding progress gauge.
 */
export function renderExtractionBeaconComic(
  ctx: CanvasRenderingContext2D,
  beacon: Readonly<ExtractionBeaconEntity>,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void {
  const margin = beacon.zoneRadius + 72;
  if (!isVisibleInViewport(beacon.x, beacon.y, margin, vp)) return;

  const r = beacon.zoneRadius;
  const state = beacon.state;
  const pulse = 0.7 + 0.3 * Math.sin(elapsed * 5.8);

  ctx.save();
  ctx.translate(beacon.x, beacon.y);

  // 1. Weathered painted faded yellow-bone helipad circle & 'H' markings on asphalt
  const markAlpha =
    state === 'EXTRACT_READY' || state === 'ESCAPED'
      ? 0.56
      : state === 'HOLDOUT'
        ? 0.42
        : state === 'READY'
          ? 0.34
          : 0.24;

  // Faded outer circle stencil
  ctx.save();
  ctx.strokeStyle = `rgba(244, 185, 66, ${markAlpha})`;
  ctx.lineWidth = 5.5;
  ctx.setLineDash([28, 10, 18, 12]);
  ctx.beginPath();
  ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
  ctx.stroke();

  // Inner weathered bone ring
  ctx.strokeStyle = `rgba(246, 216, 168, ${markAlpha * 0.7})`;
  ctx.lineWidth = 2.0;
  ctx.setLineDash([14, 14]);
  ctx.beginPath();
  ctx.arc(0, 0, r - 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Large painted faded yellow-bone 'H' marking
  const hScale = Math.max(0.65, Math.min(1.35, r / 110));
  ctx.save();
  ctx.scale(hScale, hScale);
  ctx.fillStyle = `rgba(244, 185, 66, ${markAlpha * 0.88})`;
  ctx.strokeStyle = `rgba(7, 5, 5, ${markAlpha * 0.75})`;
  ctx.lineWidth = 2.4;

  // Left upright, right upright, crossbar of 'H'
  for (const [bx, by, bw, bh] of [
    [-34, -44, 14, 88],
    [20, -44, 14, 88],
    [-20, -7, 40, 14],
  ] as const) {
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
  }
  if (comic.halftonePattern) {
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = comic.halftonePattern;
    ctx.fillRect(-36, -46, 72, 92);
  }
  ctx.restore();
  ctx.restore();

  // 2. State-specific perimeter effects
  if (state === 'READY') {
    // Subtle warm perimeter glow
    ctx.save();
    ctx.strokeStyle = `rgba(244, 185, 66, ${0.28 + 0.22 * pulse})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (state === 'HOLDOUT') {
    // Pulsing fiery red extraction perimeter circle
    ctx.save();
    ctx.fillStyle = `rgba(220, 38, 38, ${0.06 + 0.04 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(7, 5, 5, 0.65)';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pulse > 0.65 ? '#ef4444' : '#dc2626';
    ctx.lineWidth = 3.6;
    ctx.setLineDash([20, 10]);
    ctx.lineDashOffset = -elapsed * 48;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating amber hazard chevrons around perimeter
    ctx.rotate(elapsed * 0.9);
    for (let k = 0; k < 4; k++) {
      ctx.save();
      ctx.rotate((k * Math.PI) / 2);
      ctx.fillStyle = '#f26419';
      ctx.beginPath();
      ctx.moveTo(r - 12, 0);
      ctx.lineTo(r + 3, -5);
      ctx.lineTo(r + 3, 5);
      ctx.closePath();
      ctx.fill();
      strokeComicInk(ctx, 1.5, COMIC_PALETTE.inkDeep);
      ctx.restore();
    }
    ctx.restore();
  } else if (state === 'EXTRACT_READY' || state === 'ESCAPED') {
    // Swept spotlight aura + intense warm golden-amber helipad ring
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Warm golden floor wash
    const spotGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, r * 1.15);
    spotGrad.addColorStop(0, 'rgba(254, 240, 138, 0.36)');
    spotGrad.addColorStop(0.55, 'rgba(244, 185, 66, 0.22)');
    spotGrad.addColorStop(1, 'rgba(242, 100, 25, 0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Rotating twin swept helicopter spotlight cones
    ctx.save();
    ctx.rotate(elapsed * 1.15);
    for (const dir of [0, Math.PI]) {
      ctx.save();
      ctx.rotate(dir);
      const coneGrad = ctx.createLinearGradient(0, 0, r * 1.1, 0);
      coneGrad.addColorStop(0, 'rgba(254, 249, 195, 0.28)');
      coneGrad.addColorStop(1, 'rgba(244, 185, 66, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 1.1, -r * 0.34);
      ctx.lineTo(r * 1.1, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ctx.restore();

    // Intense warm golden-amber helipad ring
    ctx.strokeStyle = 'rgba(7, 5, 5, 0.65)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f4b942';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 3. Weathered tactical helipad beacon housing at center
  const bw = 34;
  const bh = 30;
  const hbw = bw * 0.5;
  const hbh = bh * 0.5;

  ctx.fillStyle = COMIC_PALETTE.shadow;
  ctx.fillRect(-hbw + 3.5, -hbh + 4.5, bw, bh);

  ctx.fillStyle = state === 'LOCKED' ? '#242932' : '#2c3440';
  ctx.fillRect(-hbw, -hbh, bw, bh);

  if (comic.hatchPattern) {
    ctx.save();
    ctx.fillStyle = comic.hatchPattern;
    ctx.fillRect(-hbw, -hbh, bw, bh);
    ctx.restore();
  }

  // Hazard corner accents
  ctx.fillStyle = state === 'LOCKED' ? '#6b5b2a' : '#eab308';
  ctx.fillRect(-hbw + 2, -hbh + 2, 7, 3.5);
  ctx.fillRect(hbw - 9, -hbh + 2, 7, 3.5);
  ctx.fillRect(-hbw + 2, hbh - 5.5, 7, 3.5);
  ctx.fillRect(hbw - 9, hbh - 5.5, 7, 3.5);

  ctx.beginPath();
  ctx.rect(-hbw, -hbh, bw, bh);
  strokeComicInk(ctx, 2.7, COMIC_PALETTE.inkDeep);

  // Central flare canister / emitter dome
  ctx.fillStyle = '#11151b';
  ctx.beginPath();
  ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();
  strokeComicInk(ctx, 1.8, COMIC_PALETTE.inkDeep);

  const coreColor =
    state === 'EXTRACT_READY' || state === 'ESCAPED'
      ? '#fde047'
      : state === 'HOLDOUT'
        ? '#f26419'
        : state === 'READY'
          ? '#f4b942'
          : '#374151';
  ctx.fillStyle = coreColor;
  ctx.beginPath();
  ctx.arc(0, 0, 4.3, 0, Math.PI * 2);
  ctx.fill();

  // 4. Center state effects (READY prompt / HOLDOUT smoke & flare burst / EXTRACT_READY hold gauge)
  if (state === 'READY') {
    // Pulsing orange-gold flare canister aura
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const readyGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 28 * (0.9 + 0.15 * pulse));
    readyGrad.addColorStop(0, `rgba(244, 185, 66, ${0.68 * pulse})`);
    readyGrad.addColorStop(0.55, `rgba(242, 100, 25, ${0.34 * pulse})`);
    readyGrad.addColorStop(1, 'rgba(242, 100, 25, 0)');
    ctx.fillStyle = readyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle CALL EXTRACTION badge
    ctx.font = '800 9.5px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText('CALL EXTRACTION', 0, hbh + 11);
    ctx.fillStyle = `rgba(244, 185, 66, ${0.76 + 0.24 * pulse})`;
    ctx.fillText('CALL EXTRACTION', 0, hbh + 11);
  } else if (state === 'HOLDOUT') {
    // Blazing crimson-orange emergency smoke & flare burst at center
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const flareFlicker = 0.82 + 0.18 * Math.sin(elapsed * 18.5);
    const flareR = 48 * flareFlicker;
    const flareGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, flareR);
    flareGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    flareGrad.addColorStop(0.28, 'rgba(242, 100, 25, 0.72)');
    flareGrad.addColorStop(0.65, 'rgba(220, 38, 38, 0.36)');
    flareGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = flareGrad;
    ctx.beginPath();
    ctx.arc(0, 0, flareR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Animated billowing crimson-orange emergency smoke puffs
    for (let p = 0; p < 5; p++) {
      const life = (elapsed * 0.9 + p * 0.2) % 1;
      const angle = p * 1.26 + Math.sin(elapsed * 1.5 + p) * 0.3;
      const dist = 6 + life * 26;
      const px = Math.cos(angle) * dist;
      const py = Math.sin(angle) * dist - life * 14;
      const puffR = 7 + life * 11;
      const alpha = (1 - life) * 0.44;
      ctx.fillStyle = p % 2 === 0 ? `rgba(220, 38, 38, ${alpha})` : `rgba(242, 100, 25, ${alpha})`;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state === 'EXTRACT_READY' || state === 'ESCAPED') {
    // Circular hold progress gauge showing exact boarding progress (0..1)
    const progress = state === 'ESCAPED' ? 1 : Math.max(0, Math.min(1, beacon.extractProgress));
    const gaugeR = 34;

    // Heavy ink backing ring
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR, 0, Math.PI * 2);
    ctx.stroke();

    // Recessed gauge track
    ctx.strokeStyle = '#1f242c';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, 0, gaugeR, 0, Math.PI * 2);
    ctx.stroke();

    // Golden-amber boarding progress arc
    if (progress > 0) {
      ctx.strokeStyle = progress >= 0.98 ? '#fef08a' : '#f4b942';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, gaugeR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
      ctx.stroke();
    }

    const pctText = `${Math.round(progress * 100)}%`;
    ctx.font = '800 10.5px Agdasima, "Agency FB", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.strokeText(pctText, 0, hbh + 14);
    ctx.fillStyle = '#fde047';
    ctx.fillText(pctText, 0, hbh + 14);
  }

  ctx.restore();
}
