import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE } from './prisonMap';
import { COMIC_PALETTE } from './render/comicStyle';

/**
 * Persistent offscreen Gore & Decal Layer (BO2 Comics Graphic-Novel pass).
 * Permanently stamps ink-rimmed directional arterial splatters, cel-shaded dark blood pools,
 * inked bone/flesh gibs, Ray Gun plasma scorch craters, wall impacts, and brass shell casings.
 */
export class GoreLayer {
  public readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = MAP_WIDTH;
    this.canvas.height = MAP_HEIGHT;
    this.ctx = this.canvas.getContext('2d')!;
    this.reset();
  }

  public reset(): void {
    this.ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
    this.seedInitialHorrorDecals();
  }

  /** Pre-seeds dried bloodstains & drag marks near breached cells so the prison feels haunted immediately */
  private seedInitialHorrorDecals(): void {
    const spots: Array<[number, number, number]> = [
      [21.6 * TILE_SIZE, 10.6 * TILE_SIZE, 1.3],
      [13.4 * TILE_SIZE, 5.4 * TILE_SIZE, 1.0],
      [26.5 * TILE_SIZE, 25.8 * TILE_SIZE, 1.1],
      [12.8 * TILE_SIZE, 15.6 * TILE_SIZE, 0.9],
      [30.5 * TILE_SIZE, 16.3 * TILE_SIZE, 1.2],
      [7.2 * TILE_SIZE, 14.5 * TILE_SIZE, 1.0],
      [37.2 * TILE_SIZE, 15.6 * TILE_SIZE, 1.2],
    ];

    for (const [x, y, scale] of spots) {
      this.ctx.save();
      // Graphic dark crimson dried bloodstain with crisp comic ink rim
      this.ctx.fillStyle = 'rgba(72, 10, 12, 0.72)';
      this.ctx.beginPath();
      this.ctx.ellipse(x, y, 16 * scale, 10 * scale, scale * 1.4, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(10, 6, 7, 0.65)';
      this.ctx.lineWidth = 1.4;
      this.ctx.stroke();

      // Subtle dried drag streak with inked edges
      this.ctx.strokeStyle = 'rgba(64, 9, 10, 0.45)';
      this.ctx.lineWidth = 6 * scale;
      this.ctx.lineCap = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(x, y);
      this.ctx.lineTo(x + Math.cos(scale * 2.3) * 34, y + Math.sin(scale * 2.3) * 34);
      this.ctx.stroke();

      this.ctx.strokeStyle = 'rgba(10, 6, 7, 0.42)';
      this.ctx.lineWidth = 1.1;
      this.ctx.beginPath();
      this.ctx.moveTo(x + 2, y + 2);
      this.ctx.lineTo(x + Math.cos(scale * 2.3) * 32, y + Math.sin(scale * 2.3) * 32);
      this.ctx.stroke();
      this.ctx.restore();
    }
  }

  /** Directional arterial bullet-exit blood splatter (BO2 comic-inked drops) */
  public stampBloodSplatter(x: number, y: number, impactAngle: number, force = 1.0): void {
    const ctx = this.ctx;
    ctx.save();
    const drops = Math.round(7 + force * 7);
    for (let i = 0; i < drops; i++) {
      const spread = (Math.random() - 0.5) * 0.95;
      const a = impactAngle + spread;
      const dist = (6 + Math.random() * 34) * force;
      const px = x + Math.cos(a) * dist;
      const py = y + Math.sin(a) * dist;
      const rx = 1.8 + Math.random() * 4.2 * Math.min(force, 1.7);
      const ry = rx * (0.45 + Math.random() * 0.55);

      const dark = Math.random() < 0.45;
      ctx.fillStyle = dark
        ? `rgba(74, 10, 12, ${0.65 + Math.random() * 0.25})`
        : `rgba(148, 18, 22, ${0.62 + Math.random() * 0.28})`;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, a, 0, Math.PI * 2);
      ctx.fill();

      // Comic ink rim on larger arterial blobs
      if (rx > 2.6) {
        ctx.strokeStyle = 'rgba(8, 5, 6, 0.62)';
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Permanent blood pool + gore chunks stamped when a zombie dies */
  public stampCorpseGore(
    x: number,
    y: number,
    killAngle: number,
    gibbed: boolean,
    isPlasma: boolean
  ): void {
    const ctx = this.ctx;
    ctx.save();

    if (isPlasma) {
      // Charred scorch crater with eerie comic phosphor-emerald residue ring & inked scorch rim
      const scorch = ctx.createRadialGradient(x, y, 2, x, y, 36);
      scorch.addColorStop(0, 'rgba(8, 12, 10, 0.9)');
      scorch.addColorStop(0.55, 'rgba(22, 64, 38, 0.52)');
      scorch.addColorStop(1, 'rgba(10, 22, 16, 0)');
      ctx.fillStyle = scorch;
      ctx.beginPath();
      ctx.arc(x, y, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(7, 5, 5, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Irregular dark arterial pool with comic ink border & cel-highlight crescent
    const poolCount = gibbed ? 5 : 3;
    for (let i = 0; i < poolCount; i++) {
      const ox = (Math.random() - 0.5) * (gibbed ? 22 : 12);
      const oy = (Math.random() - 0.5) * (gibbed ? 22 : 12);
      const r1 = (gibbed ? 14 : 11) + Math.random() * 14;
      const r2 = r1 * (0.65 + Math.random() * 0.35);
      const rot = Math.random() * Math.PI;
      ctx.fillStyle = i === 0 ? 'rgba(64, 8, 10, 0.9)' : 'rgba(116, 14, 18, 0.8)';
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, r1, r2, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(9, 5, 6, 0.74)';
      ctx.lineWidth = 1.35;
      ctx.stroke();

      if (i === 0) {
        // Subtle graphic specular blood sheen
        ctx.strokeStyle = 'rgba(205, 34, 38, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(x + ox, y + oy, r1 * 0.65, r2 * 0.65, rot, -0.8, 0.7);
        ctx.stroke();
      }
    }

    // Heavy directional spray along killing shot
    this.stampBloodSplatter(x, y, killAngle, gibbed ? 2.1 : 1.35);

    // Chunks of meat & bleached bone shards with crisp comic ink contours
    const chunkCount = gibbed ? 9 : 3;
    for (let i = 0; i < chunkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const dist = Math.random() * (gibbed ? 34 : 14);
      const gx = x + Math.cos(a) * dist;
      const gy = y + Math.sin(a) * dist;
      const isBone = gibbed && i % 3 === 0;
      ctx.fillStyle = isBone ? 'rgba(216, 206, 184, 0.94)' : 'rgba(128, 22, 24, 0.95)';
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(Math.random() * Math.PI);
      if (isBone) {
        ctx.fillRect(-4.2, -1.4, 8.4, 2.8);
        ctx.strokeStyle = COMIC_PALETTE.inkDeep;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-4.2, -1.4, 8.4, 2.8);
      } else {
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.6 + Math.random() * 3.5, 1.9 + Math.random() * 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COMIC_PALETTE.inkDeep;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /** Faint blood footprint / drag mark left by wounded zombies */
  public stampBloodDrip(x: number, y: number): void {
    const r = 1.8 + Math.random() * 2.2;
    this.ctx.fillStyle = 'rgba(110, 14, 18, 0.58)';
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.strokeStyle = 'rgba(8, 5, 6, 0.45)';
    this.ctx.lineWidth = 0.85;
    this.ctx.stroke();
  }

  /** Wall bullet chip or Ray Gun plasma burn mark */
  public stampImpactMark(x: number, y: number, isPlasma: boolean): void {
    const ctx = this.ctx;
    ctx.save();
    if (isPlasma) {
      const g = ctx.createRadialGradient(x, y, 1, x, y, 26);
      g.addColorStop(0, 'rgba(8, 12, 10, 0.9)');
      g.addColorStop(0.5, 'rgba(22, 68, 42, 0.48)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(7, 5, 5, 0.65)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const r = 2.4 + Math.random() * 1.4;
      ctx.fillStyle = 'rgba(10, 12, 14, 0.82)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = COMIC_PALETTE.inkDeep;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Permanent spent brass casing settled on prison floor (matches renderCasingsComic) */
  public stampShellCasing(x: number, y: number, angle: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(216, 180, 84, 0.82)';
    ctx.fillRect(-2.5, -1.05, 5.0, 2.1);
    ctx.strokeStyle = COMIC_PALETTE.inkDeep;
    ctx.lineWidth = 0.95;
    ctx.strokeRect(-2.5, -1.05, 5.0, 2.1);
    ctx.restore();
  }
}
