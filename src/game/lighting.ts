import {
  BeaconLight,
  Bullet,
  CrateEntity,
  FireSource,
  FlickerLightFixture,
  Segment,
  SparkFixture,
  TransientLight,
} from './types';

export interface LightingRenderOptions {
  powerOn?: boolean;
  dogRoundFog?: number;
  lightningFlash?: number;
  nukeFlash?: number;
  courtyardSearchlight?: boolean;
  extraLights?: readonly BeaconLight[];
  extraFlashlights?: ReadonlyArray<{ x: number; y: number; angle: number; flicker: number }>;
  flickerLights?: readonly FlickerLightFixture[];
  bossActive?: boolean;
  extractionHoldout?: boolean;
  extractionBeamPos?: { x: number; y: number; ready: boolean } | null;
  brownoutIntensity?: number;
}

interface RayHit {
  x: number;
  y: number;
}

/**
 * 2D Raycasted Lighting & Bullet Path-Traced Illumination Renderer.
 * Renders dim smoky visibility with a tight high-contrast tactical flashlight beam,
 * dynamic raycasted moving lights for every fired bullet, muzzle flash bursts,
 * plasma explosions, and flickering raycasted firelight pools from burning barrels and floor fires.
 */
export class LightingEngine {
  private lightCanvas: HTMLCanvasElement;
  private lightCtx: CanvasRenderingContext2D;
  private scale = 0.65;
  private rayScale = 1.0;
  private nearbySegments: Segment[] = [];

  constructor() {
    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = 640;
    this.lightCanvas.height = 360;
    this.lightCtx = this.lightCanvas.getContext('2d')!;
  }

  public setQualityScale(canvasScale: number, rayScale: number): void {
    const clampedCanvasScale = Math.max(
      0.3,
      Math.min(0.85, Number.isFinite(canvasScale) ? canvasScale : 0.65)
    );
    const clampedRayScale = Math.max(
      0.4,
      Math.min(1.0, Number.isFinite(rayScale) ? rayScale : 1.0)
    );
    this.scale = clampedCanvasScale;
    this.rayScale = clampedRayScale;
  }

  public resize(viewWidth: number, viewHeight: number): void {
    const targetW = Math.max(160, Math.round(viewWidth * this.scale));
    const targetH = Math.max(90, Math.round(viewHeight * this.scale));
    if (this.lightCanvas.width !== targetW || this.lightCanvas.height !== targetH) {
      this.lightCanvas.width = targetW;
      this.lightCanvas.height = targetH;
    }
  }

  private filterSegments(segments: Segment[], ox: number, oy: number, radius: number): Segment[] {
    const out = this.nearbySegments;
    out.length = 0;
    const minX = ox - radius;
    const maxX = ox + radius;
    const minY = oy - radius;
    const maxY = oy + radius;

    for (let i = 0; i < segments.length; i++) {
      const s = segments[i];
      if (
        (s.ax < minX && s.bx < minX) ||
        (s.ax > maxX && s.bx > maxX) ||
        (s.ay < minY && s.by < minY) ||
        (s.ay > maxY && s.by > maxY)
      ) {
        continue;
      }
      out.push(s);
    }
    return out;
  }

  /** Fast ray-segment intersection returning closest distance <= maxDist */
  private castRay(
    ox: number,
    oy: number,
    dx: number,
    dy: number,
    maxDist: number,
    segs: Segment[]
  ): RayHit {
    let closestT = maxDist;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const sx = s.bx - s.ax;
      const sy = s.by - s.ay;
      const denom = dx * sy - dy * sx;
      if (denom > -1e-7 && denom < 1e-7) continue;

      const qpx = s.ax - ox;
      const qpy = s.ay - oy;
      const t = (qpx * sy - qpy * sx) / denom;
      if (t <= 0 || t >= closestT) continue;

      const u = (qpx * dy - qpy * dx) / denom;
      if (u >= 0 && u <= 1) {
        closestT = t;
      }
    }
    return { x: ox + dx * closestT, y: oy + dy * closestT };
  }

  /**
   * Draws a shadow-occluded radial light using angular ray sweeping against nearby wall & bar segments.
   */
  private drawRaycastRadialLight(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    radius: number,
    rgb: [number, number, number],
    intensity: number,
    rayCount: number,
    segments: Segment[],
    camX: number,
    camY: number
  ): void {
    const segs = this.filterSegments(segments, wx, wy, radius);
    const s = this.scale;
    const sx = (wx - camX) * s;
    const sy = (wy - camY) * s;
    const sr = radius * s;

    ctx.save();
    ctx.beginPath();
    const effectiveRays = Math.max(10, Math.round(rayCount * this.rayScale));
    const step = (Math.PI * 2) / effectiveRays;
    for (let i = 0; i < effectiveRays; i++) {
      const angle = i * step;
      const hit = this.castRay(wx, wy, Math.cos(angle), Math.sin(angle), radius, segs);
      const px = (hit.x - camX) * s;
      const py = (hit.y - camY) * s;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.clip();

    const [r, g, b] = rgb;
    const grad = ctx.createRadialGradient(sx, sy, sr * 0.04, sx, sy, sr);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(1, intensity)})`);
    grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${Math.min(1, intensity * 0.65)})`);
    grad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, ${Math.min(1, intensity * 0.22)})`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

    ctx.fillStyle = grad;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.restore();
  }

  /**
   * Draws the player's tight, high-contrast tactical flashlight cone with crisp shadow casting
   * through prison bars and around concrete pillars.
   */
  private drawFlashlightCone(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    aimAngle: number,
    flicker: number,
    segments: Segment[],
    camX: number,
    camY: number,
    alphaMult = 1.0
  ): void {
    const effFlicker = flicker * alphaMult;
    const reach = 610;
    const halfCone = 0.36;
    const penumbraHalf = 0.54;
    const segs = this.filterSegments(segments, ox, oy, reach);
    const s = this.scale;
    const sx = (ox - camX) * s;
    const sy = (oy - camY) * s;
    const sr = reach * s;

    // 1. Soft outer penumbra cone
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const penumbraRays = Math.max(18, Math.round(54 * this.rayScale));
    for (let i = 0; i <= penumbraRays; i++) {
      const a = aimAngle - penumbraHalf + (penumbraHalf * 2 * i) / penumbraRays;
      const hit = this.castRay(ox, oy, Math.cos(a), Math.sin(a), reach * 0.74, segs);
      ctx.lineTo((hit.x - camX) * s, (hit.y - camY) * s);
    }
    ctx.closePath();
    ctx.clip();

    const pGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, sr * 0.74);
    pGrad.addColorStop(0, `rgba(186, 204, 218, ${0.42 * effFlicker})`);
    pGrad.addColorStop(0.55, `rgba(138, 160, 180, ${0.18 * effFlicker})`);
    pGrad.addColorStop(1, 'rgba(95, 115, 138, 0)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.restore();

    // 2. Primary tight high-contrast flashlight beam (dense ray fan for sharp jail-bar stripes)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const mainRays = Math.max(40, Math.round(128 * this.rayScale));
    for (let i = 0; i <= mainRays; i++) {
      const a = aimAngle - halfCone + (halfCone * 2 * i) / mainRays;
      const hit = this.castRay(ox, oy, Math.cos(a), Math.sin(a), reach, segs);
      ctx.lineTo((hit.x - camX) * s, (hit.y - camY) * s);
    }
    ctx.closePath();
    ctx.clip();

    const mGrad = ctx.createRadialGradient(sx, sy, 6, sx, sy, sr);
    mGrad.addColorStop(0, `rgba(248, 246, 242, ${0.98 * effFlicker})`);
    mGrad.addColorStop(0.3, `rgba(232, 236, 240, ${0.88 * effFlicker})`);
    mGrad.addColorStop(0.68, `rgba(184, 198, 210, ${0.50 * effFlicker})`);
    mGrad.addColorStop(0.92, `rgba(128, 146, 162, ${0.14 * effFlicker})`);
    mGrad.addColorStop(1, 'rgba(80, 100, 118, 0)');
    ctx.fillStyle = mGrad;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    ctx.restore();

    // 3. Close-range player body halo so immediate prison surroundings remain readable
    this.drawRaycastRadialLight(
      ctx,
      ox,
      oy,
      128,
      [182, 186, 192],
      0.40 * effFlicker,
      36,
      segments,
      camX,
      camY
    );
  }

  /** Draws beacon lights inside the low-res raycasted lighting buffer. */
  private renderBeaconLightsInBuffer(
    lctx: CanvasRenderingContext2D,
    beacons: readonly BeaconLight[] | undefined,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    segments: Segment[],
    time: number
  ): void {
    if (!beacons || beacons.length === 0) return;
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const margin = b.radius + 40;
      if (
        b.x < camX - margin ||
        b.x > camX + viewWidth + margin ||
        b.y < camY - margin ||
        b.y > camY + viewHeight + margin
      ) {
        continue;
      }
      const pulse =
        b.pulsePhase !== undefined ? 0.84 + 0.16 * Math.sin(time * 3.2 + b.pulsePhase) : 1.0;
      const effIntensity = Math.min(1, b.intensity * pulse);

      if (b.radius >= 110) {
        this.drawRaycastRadialLight(
          lctx,
          b.x,
          b.y,
          b.radius,
          b.rgb,
          effIntensity,
          28,
          segments,
          camX,
          camY
        );
      } else {
        const sx = (b.x - camX) * this.scale;
        const sy = (b.y - camY) * this.scale;
        const sr = b.radius * this.scale;
        const [r, g, bl] = b.rgb;
        const grad = lctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${effIntensity})`);
        grad.addColorStop(0.58, `rgba(${r}, ${g}, ${bl}, ${effIntensity * 0.42})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
        lctx.fillStyle = grad;
        lctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      }
    }
  }

  /** Draws subtle additive bloom halos for beacon lights after the multiply pass. */
  private renderBeaconLightsBloom(
    mainCtx: CanvasRenderingContext2D,
    beacons: readonly BeaconLight[] | undefined,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    time: number
  ): void {
    if (!beacons || beacons.length === 0) return;
    for (let i = 0; i < beacons.length; i++) {
      const b = beacons[i];
      const sx = b.x - camX;
      const sy = b.y - camY;
      const glowR = b.radius * 0.48;
      if (sx < -glowR || sx > viewWidth + glowR || sy < -glowR || sy > viewHeight + glowR) continue;
      const pulse =
        b.pulsePhase !== undefined ? 0.84 + 0.16 * Math.sin(time * 3.2 + b.pulsePhase) : 1.0;
      const alpha = Math.min(0.42, b.intensity * 0.32) * pulse;
      const [r, g, bl] = b.rgb;
      const grad = mainCtx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${alpha})`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${bl}, ${alpha * 0.38})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
      mainCtx.fillStyle = grad;
      mainCtx.beginPath();
      mainCtx.arc(sx, sy, glowR, 0, Math.PI * 2);
      mainCtx.fill();
    }
  }

  /** Computes deterministic horror flicker RGB and intensity for a ceiling/emergency light fixture. */
  private computeFlickerLightState(
    fixture: FlickerLightFixture,
    powerOn: boolean,
    bossActive: boolean,
    extractionHoldout: boolean,
    brownoutIntensity: number,
    time: number
  ): { rgb: [number, number, number]; intensity: number } {
    const p = fixture.phase;

    if (fixture.kind === 'FLUORESCENT') {
      if (!powerOn || brownoutIntensity > 0.72) {
        // Almost dead when power is off or brownout hits, with brief faint sputter flashes
        const sputterA = Math.sin(time * 5.7 + p);
        const sputterB = Math.sin(time * 23.3 + p * 1.9);
        const active = sputterA > 0.86 && sputterB > 0.62;
        return {
          rgb: [200, 215, 195],
          intensity: active ? 0.22 * (1 - brownoutIntensity * 0.55) : 0,
        };
      }

      // Deterministic horror tube curve: steady harsh sickly white punctuated by crisp rapid double-flicker dips
      const slow = Math.sin(time * 1.9 + p);
      const med = Math.sin(time * 7.3 + p);
      const fast = Math.sin(time * 31.0 + p * 2.7);
      const inDoubleFlickerDip = slow > 0.45 && med > 0.12 && fast < 0.08;
      const inSingleGlitch = slow < -0.9 && fast > 0.72;
      let intensity = inDoubleFlickerDip ? 0.06 : inSingleGlitch ? 0.18 : 0.56;
      if (brownoutIntensity > 0.02) {
        // Severe dying-tube sputter as brownout ramps in/out
        const dyingFlicker = Math.sin(time * 42 + p * 3.1) > -0.15 ? 1 : 0.12;
        intensity *= Math.max(0, 1 - brownoutIntensity * 1.25) * dyingFlicker;
      }

      return {
        rgb: [220, 224, 206],
        intensity,
      };
    }

    // EMERGENCY_RED: amplified aggressive sweeping lockdown strobe during extraction holdout or brownout
    if (extractionHoldout || brownoutIntensity > 0.25) {
      const rapidSweep = Math.pow(0.5 + 0.5 * Math.sin(time * 11.4 + p), 1.65);
      const strobeSpike = Math.sin(time * 22.8 + p * 1.3) > 0.72 ? 0.08 : 0;
      const scale = extractionHoldout ? 1.0 : Math.max(0.65, brownoutIntensity);
      const intensity = Math.min(0.84, Math.max(0.22, (0.24 + 0.58 * rapidSweep + strobeSpike) * scale));
      return {
        rgb: [238, 30, 22],
        intensity,
      };
    }

    // Standard crimson strobe pulse (dramatic alarm sweep when power is off or Warden boss is active)
    const alarmSpeed = !powerOn || bossActive ? 6.4 : 3.1;
    const sweep = Math.pow(0.5 + 0.5 * Math.sin(time * alarmSpeed + p), 2.1);
    const intensity = !powerOn || bossActive ? 0.1 + 0.54 * sweep : 0.06 + 0.22 * sweep;

    return {
      rgb: [228, 28, 22],
      intensity,
    };
  }

  /**
   * Renders prison ceiling fluorescent tubes and emergency red strobes:
   * - Phase A (`lctx` non-null): casts real raycasted shadows through prison walls & cell bars (28 rays).
   * - Phase B (`mainCtx` non-null): subtle additive localized ceiling halo.
   */
  private renderFlickerLights(
    lctx: CanvasRenderingContext2D | null,
    mainCtx: CanvasRenderingContext2D | null,
    options: LightingRenderOptions | undefined,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    segments: Segment[],
    time: number
  ): void {
    const fixtures = options?.flickerLights;
    if (!fixtures || fixtures.length === 0) return;

    const powerOn = options?.powerOn !== false;
    const bossActive = Boolean(options?.bossActive);
    const extractionHoldout = options?.extractionHoldout === true;
    const brownoutIntensity = Math.max(0, Math.min(1, options?.brownoutIntensity ?? 0));

    if (lctx) {
      for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const effRadius =
          (extractionHoldout || brownoutIntensity > 0.3) && fixture.kind === 'EMERGENCY_RED'
            ? fixture.radius * 1.18
            : fixture.radius;
        const margin = effRadius + 40;
        if (
          fixture.x < camX - margin ||
          fixture.x > camX + viewWidth + margin ||
          fixture.y < camY - margin ||
          fixture.y > camY + viewHeight + margin
        ) {
          continue;
        }

        const { rgb, intensity } = this.computeFlickerLightState(
          fixture,
          powerOn,
          bossActive,
          extractionHoldout,
          brownoutIntensity,
          time
        );
        if (intensity <= 0.005) continue;

        this.drawRaycastRadialLight(
          lctx,
          fixture.x,
          fixture.y,
          effRadius,
          rgb,
          intensity,
          28,
          segments,
          camX,
          camY
        );
      }
    }

    if (mainCtx) {
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < fixtures.length; i++) {
        const fixture = fixtures[i];
        const sx = fixture.x - camX;
        const sy = fixture.y - camY;
        const isHoldoutRed = (extractionHoldout || brownoutIntensity > 0.3) && fixture.kind === 'EMERGENCY_RED';
        const haloR =
          fixture.kind === 'EMERGENCY_RED'
            ? Math.min(isHoldoutRed ? 54 : 36, fixture.radius * (isHoldoutRed ? 0.34 : 0.24))
            : Math.min(44, fixture.radius * 0.26);

        if (sx < -haloR || sx > viewWidth + haloR || sy < -haloR || sy > viewHeight + haloR) {
          continue;
        }

        const { rgb, intensity } = this.computeFlickerLightState(
          fixture,
          powerOn,
          bossActive,
          extractionHoldout,
          brownoutIntensity,
          time
        );
        if (intensity <= 0.005) continue;

        const maxHaloAlpha = isHoldoutRed ? 0.28 : 0.16;
        const alpha = Math.min(maxHaloAlpha, intensity * (isHoldoutRed ? 0.35 : 0.25));
        const [r, g, b] = rgb;
        const grad = mainCtx.createRadialGradient(sx, sy, 1.5, sx, sy, haloR);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
        grad.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${alpha * 0.42})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        mainCtx.fillStyle = grad;
        mainCtx.beginPath();
        mainCtx.arc(sx, sy, haloR, 0, Math.PI * 2);
        mainCtx.fill();
      }

      mainCtx.restore();
    }
  }

  /**
   * Renders the extraction helipad flare or overhead rescue helicopter spotlight
   * in either the shadow-raycasted lighting buffer (`lctx`) or volumetric bloom (`mainCtx`).
   */
  private renderExtractionBeam(
    lctx: CanvasRenderingContext2D | null,
    mainCtx: CanvasRenderingContext2D | null,
    beam: { x: number; y: number; ready: boolean } | null | undefined,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    segments: Segment[],
    time: number
  ): void {
    if (!beam) return;

    const rgb: [number, number, number] = beam.ready ? [255, 242, 195] : [255, 130, 36];
    const [r, g, b] = rgb;
    const poolRadius = beam.ready
      ? 350 + Math.sin(time * 3.8) * 12
      : 280 + Math.sin(time * 14.5) * 18;
    const margin = poolRadius + 140;

    if (
      beam.x < camX - margin ||
      beam.x > camX + viewWidth + margin ||
      beam.y < camY - margin ||
      beam.y > camY + viewHeight + margin
    ) {
      return;
    }

    if (lctx) {
      const flicker = beam.ready
        ? 0.94 + 0.06 * Math.sin(time * 5.2)
        : 0.78 + 0.18 * Math.sin(time * 18.0) + 0.06 * Math.sin(time * 31.0);
      this.drawRaycastRadialLight(
        lctx,
        beam.x,
        beam.y,
        poolRadius,
        rgb,
        Math.min(1, flicker),
        52,
        segments,
        camX,
        camY
      );
    }

    if (mainCtx) {
      const sx = beam.x - camX;
      const sy = beam.y - camY;
      const bloomR = beam.ready ? 265 : 215;
      const coreAlpha = beam.ready ? 0.34 : 0.38 * (0.86 + 0.14 * Math.sin(time * 17.0));

      // Ground searchlight / flare bloom pool
      const poolGrad = mainCtx.createRadialGradient(sx, sy, 6, sx, sy, bloomR);
      poolGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${coreAlpha})`);
      poolGrad.addColorStop(0.42, `rgba(${r}, ${g}, ${b}, ${coreAlpha * 0.45})`);
      poolGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      mainCtx.fillStyle = poolGrad;
      mainCtx.beginPath();
      mainCtx.arc(sx, sy, bloomR, 0, Math.PI * 2);
      mainCtx.fill();

      // Overhead descending helicopter spotlight shaft when ready === true
      if (beam.ready) {
        const hoverX = sx - 165 + Math.sin(time * 1.35) * 42;
        const hoverY = sy - 390 + Math.cos(time * 1.1) * 18;
        const dx = sx - hoverX;
        const dy = sy - hoverY;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = -dy / dist;
        const ny = dx / dist;

        const shaftGrad = mainCtx.createLinearGradient(hoverX, hoverY, sx, sy);
        shaftGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.24)`);
        shaftGrad.addColorStop(0.65, `rgba(${r}, ${g}, ${b}, 0.14)`);
        shaftGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0.04)`);
        mainCtx.fillStyle = shaftGrad;
        mainCtx.beginPath();
        mainCtx.moveTo(hoverX + nx * 16, hoverY + ny * 16);
        mainCtx.lineTo(hoverX - nx * 16, hoverY - ny * 16);
        mainCtx.lineTo(sx - nx * 155, sy - ny * 155);
        mainCtx.lineTo(sx + nx * 155, sy + ny * 155);
        mainCtx.closePath();
        mainCtx.fill();
      }
    }
  }

  /**
   * Renders subtle nocturnal moonlight wash & sweeping guard-tower searchlight
   * strictly clipped to the outdoor Exercise Courtyard (`x < 28*52, y >= 30*52`).
   */
  private drawCourtyardNocturnalPass(
    lctx: CanvasRenderingContext2D,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    time: number,
    powerOn: boolean
  ): void {
    const YARD_MAX_X = 28 * 52;
    const YARD_MIN_Y = 30 * 52;
    const YARD_MAX_Y = 54 * 52;
    if (!(camX < YARD_MAX_X && camY + viewHeight > YARD_MIN_Y && camX + viewWidth > 0 && camY < YARD_MAX_Y)) {
      return;
    }

    const s = this.scale;
    const x0 = Math.max(0, (0 - camX) * s);
    const y0 = Math.max(0, (YARD_MIN_Y - camY) * s);
    const x1 = Math.min(this.lightCanvas.width, (YARD_MAX_X - camX) * s);
    const y1 = Math.min(this.lightCanvas.height, (YARD_MAX_Y - camY) * s);
    if (x1 <= x0 || y1 <= y0) return;

    lctx.save();
    lctx.beginPath();
    lctx.rect(x0, y0, x1 - x0, y1 - y0);
    lctx.clip();

    // 1. Faint cold blue-indigo night sky ambient wash (preserves dramatic darkness)
    lctx.fillStyle = powerOn ? 'rgba(22, 36, 62, 0.36)' : 'rgba(14, 24, 46, 0.28)';
    lctx.fillRect(x0, y0, x1 - x0, y1 - y0);

    // 2. Sweeping watchtower searchlight ground pool & high-angle beam
    const towerX = 2.0 * 52;
    const towerY = 31.2 * 52;
    const spotX = 14.5 * 52 + Math.sin(time * 0.42) * 8.2 * 52;
    const spotY = 41.2 * 52 + Math.cos(time * 0.27) * 5.4 * 52;

    const tx = (towerX - camX) * s;
    const ty = (towerY - camY) * s;
    const sx = (spotX - camX) * s;
    const sy = (spotY - camY) * s;
    const poolR = 235 * s;

    const dx = sx - tx;
    const dy = sy - ty;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;

    // Overhead searchlight beam cone from guard tower
    const beamAlpha = powerOn ? 0.14 : 0.08;
    const beamGrad = lctx.createLinearGradient(tx, ty, sx, sy);
    beamGrad.addColorStop(0, `rgba(175, 212, 250, ${beamAlpha * 1.25})`);
    beamGrad.addColorStop(1, `rgba(165, 205, 245, ${beamAlpha * 0.45})`);
    lctx.fillStyle = beamGrad;
    lctx.beginPath();
    lctx.moveTo(tx + nx * 8 * s, ty + ny * 8 * s);
    lctx.lineTo(tx - nx * 8 * s, ty - ny * 8 * s);
    lctx.lineTo(sx - nx * 135 * s, sy - ny * 135 * s);
    lctx.lineTo(sx + nx * 135 * s, sy + ny * 135 * s);
    lctx.closePath();
    lctx.fill();

    // Soft elliptical spotlight pool on courtyard concrete
    const spotAlpha = powerOn ? 0.34 : 0.2;
    const spotGrad = lctx.createRadialGradient(sx, sy, 6 * s, sx, sy, poolR);
    spotGrad.addColorStop(0, `rgba(195, 224, 252, ${spotAlpha})`);
    spotGrad.addColorStop(0.55, `rgba(135, 178, 228, ${spotAlpha * 0.46})`);
    spotGrad.addColorStop(1, 'rgba(70, 110, 165, 0)');
    lctx.fillStyle = spotGrad;
    lctx.beginPath();
    lctx.arc(sx, sy, poolR, 0, Math.PI * 2);
    lctx.fill();

    lctx.restore();
  }

  public renderLighting(
    mainCtx: CanvasRenderingContext2D,
    viewWidth: number,
    viewHeight: number,
    camX: number,
    camY: number,
    flashlightOrigin: { x: number; y: number; angle: number; flicker: number },
    bullets: Bullet[],
    transientLights: TransientLight[],
    crates: CrateEntity[],
    sparks: SparkFixture[],
    fires: FireSource[],
    segments: Segment[],
    time: number,
    extraBeacons?: readonly BeaconLight[],
    options?: LightingRenderOptions
  ): void {
    this.resize(viewWidth, viewHeight);
    const lctx = this.lightCtx;
    const lw = this.lightCanvas.width;
    const lh = this.lightCanvas.height;

    const powerOn = options?.powerOn !== false;
    const dogRoundFog = Math.max(0, Math.min(1, options?.dogRoundFog ?? 0));
    const lightningFlash = Math.max(0, Math.min(1, options?.lightningFlash ?? 0));
    const nukeFlash = Math.max(0, Math.min(1, options?.nukeFlash ?? 0));
    const brownoutIntensity = Math.max(0, Math.min(1, options?.brownoutIntensity ?? 0));

    // 1. Ambient darkness floor (colder & darker before Power Switch; near pitch-black during Generator Brownout)
    const baseR = powerOn ? 34 : 14;
    const baseG = powerOn ? 28 : 18;
    const baseB = powerOn ? 26 : 26;
    const fogTargetR = powerOn ? 44 : 24;
    const fogTargetG = powerOn ? 18 : 13;
    const fogTargetB = powerOn ? 14 : 15;
    const preR = baseR + (fogTargetR - baseR) * dogRoundFog;
    const preG = baseG + (fogTargetG - baseG) * dogRoundFog;
    const preB = baseB + (fogTargetB - baseB) * dogRoundFog;
    const ambR = Math.round(preR + (5 - preR) * brownoutIntensity);
    const ambG = Math.round(preG + (6 - preG) * brownoutIntensity);
    const ambB = Math.round(preB + (9 - preB) * brownoutIntensity);

    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgb(${ambR}, ${ambG}, ${ambB})`;
    lctx.fillRect(0, 0, lw, lh);

    // 2. Additive light accumulation inside the lighting buffer
    lctx.globalCompositeOperation = 'lighter';

    // Nocturnal outdoor courtyard moonlight wash & sweeping watchtower searchlight
    if (options?.courtyardSearchlight !== false && brownoutIntensity < 0.85) {
      this.drawCourtyardNocturnalPass(
        lctx,
        viewWidth,
        viewHeight,
        camX,
        camY,
        time,
        powerOn && brownoutIntensity < 0.25
      );
    }

    // Tight high-contrast player flashlight cone
    this.drawFlashlightCone(
      lctx,
      flashlightOrigin.x,
      flashlightOrigin.y,
      flashlightOrigin.angle,
      flashlightOrigin.flicker,
      segments,
      camX,
      camY
    );

    // Co-op teammate raycasted flashlight cones & close body halos
    const extraFlashlights = options?.extraFlashlights;
    if (extraFlashlights && extraFlashlights.length > 0) {
      const margin = 560;
      for (let i = 0; i < extraFlashlights.length; i++) {
        const fl = extraFlashlights[i];
        if (
          fl.x < camX - margin ||
          fl.x > camX + viewWidth + margin ||
          fl.y < camY - margin ||
          fl.y > camY + viewHeight + margin
        ) {
          continue;
        }
        this.drawFlashlightCone(
          lctx,
          fl.x,
          fl.y,
          fl.angle,
          fl.flicker,
          segments,
          camX,
          camY,
          0.78
        );
      }
    }

    // Flickering raycasted firelight pools from burning oil barrels & floor fires
    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      if (
        f.x < camX - f.lightRadius - 40 ||
        f.x > camX + viewWidth + f.lightRadius + 40 ||
        f.y < camY - f.lightRadius - 40 ||
        f.y > camY + viewHeight + f.lightRadius + 40
      ) {
        continue;
      }
      const waveA = Math.sin(time * 7.2 + f.phase);
      const waveB = Math.sin(time * 14.8 + f.phase * 2.3);
      const waveC = Math.sin(time * 24.5 + f.phase * 0.7);
      const flicker = 0.84 + waveA * 0.08 + waveB * 0.05 + waveC * 0.03;
      const effRadius = f.lightRadius * (0.94 + waveA * 0.06);
      const effIntensity = Math.min(0.95, f.intensity * flicker);

      this.drawRaycastRadialLight(
        lctx,
        f.x,
        f.y,
        effRadius,
        [255, 118, 36],
        effIntensity,
        44,
        segments,
        camX,
        camY
      );
    }

    // Dynamic path-traced / raycasted illumination for EVERY flying bullet
    const pad = 340;
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      if (
        b.x < camX - pad ||
        b.x > camX + viewWidth + pad ||
        b.y < camY - pad ||
        b.y > camY + viewHeight + pad
      ) {
        continue;
      }
      const rays = b.isPlasma ? 56 : 36;
      this.drawRaycastRadialLight(
        lctx,
        b.x,
        b.y,
        b.lightRadius,
        b.lightRgb,
        b.lightIntensity,
        rays,
        segments,
        camX,
        camY
      );
    }

    // Muzzle flashes, wall-impact bounce flashes, and Ray Gun plasma blast illuminations
    for (let i = 0; i < transientLights.length; i++) {
      const tl = transientLights[i];
      if (
        tl.x < camX - tl.radius ||
        tl.x > camX + viewWidth + tl.radius ||
        tl.y < camY - tl.radius ||
        tl.y > camY + viewHeight + tl.radius
      ) {
        continue;
      }
      const ratio = Math.max(0, tl.life / tl.maxLife);
      const effIntensity = tl.intensity * (tl.isExplosion ? Math.pow(ratio, 0.7) : ratio);
      if (tl.castShadows) {
        this.drawRaycastRadialLight(
          lctx,
          tl.x,
          tl.y,
          tl.radius,
          tl.rgb,
          effIntensity,
          tl.isExplosion ? 64 : 44,
          segments,
          camX,
          camY
        );
      } else {
        const sx = (tl.x - camX) * this.scale;
        const sy = (tl.y - camY) * this.scale;
        const sr = tl.radius * this.scale;
        const [r, g, b] = tl.rgb;
        const grad = lctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
        grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${Math.min(1, effIntensity)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
        lctx.fillStyle = grad;
        lctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      }
    }

    // Weapon Crate landmark beacons
    for (let i = 0; i < crates.length; i++) {
      const c = crates[i];
      if (
        c.x < camX - 160 ||
        c.x > camX + viewWidth + 160 ||
        c.y < camY - 160 ||
        c.y > camY + viewHeight + 160
      ) {
        continue;
      }
      const pulse = 0.30 + 0.12 * Math.sin(time * 2.4 + i * 1.7);
      const sx = (c.x - camX) * this.scale;
      const sy = (c.y - camY) * this.scale;
      const sr = (c.kind === 'WEAPON_RAY_GUN' ? 130 : 98) * this.scale;
      const [r, g, b] = c.accentRgb;
      const grad = lctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${pulse})`);
      grad.addColorStop(0.6, `rgba(${r}, ${g}, ${b}, ${pulse * 0.38})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      lctx.fillStyle = grad;
      lctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    }

    // Smoldering TranZit lava-orange ember fissures at prison wing junctions
    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      if (
        sp.x < camX - 240 ||
        sp.x > camX + viewWidth + 240 ||
        sp.y < camY - 240 ||
        sp.y > camY + viewHeight + 240
      ) {
        continue;
      }
      const breathe = 0.28 + 0.14 * Math.sin(time * 2.2 + sp.phase);
      const flare =
        Math.sin(time * 3.7 + sp.phase) * Math.sin(time * 15.3 + sp.phase * 2.1) > 0.78 ? 0.24 : 0;
      const strength = Math.min(0.68, (breathe + flare) * sp.intensity);
      this.drawRaycastRadialLight(
        lctx,
        sp.x,
        sp.y,
        195,
        [242, 96, 26],
        strength,
        32,
        segments,
        camX,
        camY
      );
    }

    // Extra BO2 landmark beacons (Perk-a-Cola machines, Pack-a-Punch, Power-Up drops, Fuses, Stashes)
    this.renderBeaconLightsInBuffer(
      lctx,
      extraBeacons,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );
    this.renderBeaconLightsInBuffer(
      lctx,
      options?.extraLights,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );

    // Flickering fluorescent tubes & red emergency alarm lights (Phase A: raycasted 28-ray shadows)
    this.renderFlickerLights(
      lctx,
      null,
      options,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );

    // Extraction helipad flare / overhead rescue helicopter searchlight (Phase A: raycasted shadows)
    this.renderExtractionBeam(
      lctx,
      null,
      options?.extractionBeamPos,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );

    // Boost light buffer during instantaneous lightning strike or Nuke detonation
    if (lightningFlash > 0.005) {
      lctx.fillStyle = `rgba(190, 222, 255, ${Math.min(1, lightningFlash * 0.9)})`;
      lctx.fillRect(0, 0, lw, lh);
    }
    if (nukeFlash > 0.005) {
      lctx.fillStyle = `rgba(255, 244, 200, ${Math.min(1, nukeFlash)})`;
      lctx.fillRect(0, 0, lw, lh);
    }

    // 3. Multiply the darkness & raycasted lighting buffer directly onto the main scene
    mainCtx.save();
    mainCtx.globalCompositeOperation = 'multiply';
    mainCtx.imageSmoothingEnabled = true;
    mainCtx.drawImage(this.lightCanvas, 0, 0, viewWidth, viewHeight);
    mainCtx.restore();

    // 4. Additive volumetric bloom pass for fires, bullets, muzzle blasts & Ray Gun plasma
    mainCtx.save();
    mainCtx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < fires.length; i++) {
      const f = fires[i];
      const sx = f.x - camX;
      const sy = f.y - camY;
      const glowR = f.radius * 4.4;
      if (sx < -glowR || sx > viewWidth + glowR || sy < -glowR || sy > viewHeight + glowR) continue;
      const pulse = 0.85 + 0.15 * Math.sin(time * 11.4 + f.phase);
      const grad = mainCtx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
      grad.addColorStop(0, `rgba(255, 165, 62, ${0.34 * pulse})`);
      grad.addColorStop(0.45, `rgba(242, 86, 22, ${0.14 * pulse})`);
      grad.addColorStop(1, 'rgba(200, 40, 10, 0)');
      mainCtx.fillStyle = grad;
      mainCtx.beginPath();
      mainCtx.arc(sx, sy, glowR, 0, Math.PI * 2);
      mainCtx.fill();
    }

    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      const sx = b.x - camX;
      const sy = b.y - camY;
      if (sx < -120 || sx > viewWidth + 120 || sy < -120 || sy > viewHeight + 120) continue;
      const [r, g, bl] = b.lightRgb;
      const glowR = b.isPlasma ? 78 : 42;
      const grad = mainCtx.createRadialGradient(sx, sy, 1, sx, sy, glowR);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${b.isPlasma ? 0.52 : 0.28})`);
      grad.addColorStop(0.5, `rgba(${r}, ${g}, ${bl}, ${b.isPlasma ? 0.16 : 0.08})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
      mainCtx.fillStyle = grad;
      mainCtx.beginPath();
      mainCtx.arc(sx, sy, glowR, 0, Math.PI * 2);
      mainCtx.fill();
    }

    for (let i = 0; i < transientLights.length; i++) {
      const tl = transientLights[i];
      const sx = tl.x - camX;
      const sy = tl.y - camY;
      const ratio = Math.max(0, tl.life / tl.maxLife);
      const glowR = tl.radius * (tl.isExplosion ? 0.62 : 0.35);
      if (sx < -glowR || sx > viewWidth + glowR || sy < -glowR || sy > viewHeight + glowR) continue;
      const [r, g, bl] = tl.rgb;
      const grad = mainCtx.createRadialGradient(sx, sy, 2, sx, sy, glowR);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${bl}, ${(tl.isExplosion ? 0.55 : 0.34) * ratio})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${bl}, 0)`);
      mainCtx.fillStyle = grad;
      mainCtx.beginPath();
      mainCtx.arc(sx, sy, glowR, 0, Math.PI * 2);
      mainCtx.fill();
    }

    this.renderBeaconLightsBloom(mainCtx, extraBeacons, viewWidth, viewHeight, camX, camY, time);
    this.renderBeaconLightsBloom(
      mainCtx,
      options?.extraLights,
      viewWidth,
      viewHeight,
      camX,
      camY,
      time
    );

    // Flickering fluorescent tubes & red emergency alarm lights (Phase B: localized ceiling halo)
    this.renderFlickerLights(
      null,
      mainCtx,
      options,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );

    // Extraction helipad flare / overhead rescue helicopter searchlight (Phase B: volumetric bloom & shaft)
    this.renderExtractionBeam(
      null,
      mainCtx,
      options?.extractionBeamPos,
      viewWidth,
      viewHeight,
      camX,
      camY,
      segments,
      time
    );

    // Subtle atmospheric searchlight haze shaft across the outdoor Exercise Courtyard
    if (
      options?.courtyardSearchlight !== false &&
      camX < 28 * 52 &&
      camY + viewHeight > 30 * 52 &&
      camX + viewWidth > 0 &&
      camY < 54 * 52
    ) {
      const yx0 = Math.max(0, 0 - camX);
      const yy0 = Math.max(0, 30 * 52 - camY);
      const yx1 = Math.min(viewWidth, 28 * 52 - camX);
      const yy1 = Math.min(viewHeight, 54 * 52 - camY);
      if (yx1 > yx0 && yy1 > yy0) {
        const tx = 2.0 * 52 - camX;
        const ty = 31.2 * 52 - camY;
        const sx = 14.5 * 52 + Math.sin(time * 0.42) * 8.2 * 52 - camX;
        const sy = 41.2 * 52 + Math.cos(time * 0.27) * 5.4 * 52 - camY;
        const dx = sx - tx;
        const dy = sy - ty;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = -dy / dist;
        const ny = dx / dist;

        mainCtx.save();
        mainCtx.beginPath();
        mainCtx.rect(yx0, yy0, yx1 - yx0, yy1 - yy0);
        mainCtx.clip();

        const shaftAlpha = powerOn ? 0.065 : 0.038;
        const shaftGrad = mainCtx.createLinearGradient(tx, ty, sx, sy);
        shaftGrad.addColorStop(0, `rgba(190, 224, 255, ${shaftAlpha * 1.4})`);
        shaftGrad.addColorStop(0.7, `rgba(165, 208, 248, ${shaftAlpha})`);
        shaftGrad.addColorStop(1, 'rgba(130, 180, 230, 0)');
        mainCtx.fillStyle = shaftGrad;
        mainCtx.beginPath();
        mainCtx.moveTo(tx + nx * 6, ty + ny * 6);
        mainCtx.lineTo(tx - nx * 6, ty - ny * 6);
        mainCtx.lineTo(sx - nx * 115, sy - ny * 115);
        mainCtx.lineTo(sx + nx * 115, sy + ny * 115);
        mainCtx.closePath();
        mainCtx.fill();
        mainCtx.restore();
      }
    }
    mainCtx.restore();

    // 5. Hellhound Dog-Round oppressive smoky orange-red fog
    if (dogRoundFog > 0.01) {
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'source-over';
      const cx = viewWidth * 0.5;
      const cy = viewHeight * 0.5;
      const outerR = Math.hypot(cx, cy);

      const fogVig = mainCtx.createRadialGradient(cx, cy, outerR * 0.16, cx, cy, outerR);
      fogVig.addColorStop(0, `rgba(116, 36, 14, ${0.12 * dogRoundFog})`);
      fogVig.addColorStop(0.58, `rgba(88, 22, 10, ${0.26 * dogRoundFog})`);
      fogVig.addColorStop(1, `rgba(42, 10, 6, ${0.46 * dogRoundFog})`);
      mainCtx.fillStyle = fogVig;
      mainCtx.fillRect(0, 0, viewWidth, viewHeight);

      // Slow drifting ember-smoke banks
      for (let k = 0; k < 3; k++) {
        const fx = cx + Math.sin(time * 0.36 + k * 2.15) * viewWidth * 0.32;
        const fy = cy + Math.cos(time * 0.29 + k * 1.75) * viewHeight * 0.28;
        const fr = Math.max(viewWidth, viewHeight) * (0.38 + 0.08 * k);
        const plume = mainCtx.createRadialGradient(fx, fy, 10, fx, fy, fr);
        plume.addColorStop(0, `rgba(186, 62, 20, ${0.16 * dogRoundFog})`);
        plume.addColorStop(0.55, `rgba(112, 30, 12, ${0.09 * dogRoundFog})`);
        plume.addColorStop(1, 'rgba(60, 14, 8, 0)');
        mainCtx.fillStyle = plume;
        mainCtx.beginPath();
        mainCtx.arc(fx, fy, fr, 0, Math.PI * 2);
        mainCtx.fill();
      }
      mainCtx.restore();
    }

    // 6. Instantaneous Dog-Round white-blue lightning flash
    if (lightningFlash > 0.005) {
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';
      mainCtx.fillStyle = `rgba(205, 232, 255, ${Math.min(0.65, lightningFlash * 0.52)})`;
      mainCtx.fillRect(0, 0, viewWidth, viewHeight);
      mainCtx.restore();
    }

    // 7. Nuke white/gold screen over-illumination
    if (nukeFlash > 0.005) {
      mainCtx.save();
      mainCtx.globalCompositeOperation = 'lighter';
      const cx = viewWidth * 0.5;
      const cy = viewHeight * 0.5;
      const outerR = Math.hypot(cx, cy);
      const nukeGrad = mainCtx.createRadialGradient(cx, cy, 12, cx, cy, outerR);
      nukeGrad.addColorStop(0, `rgba(255, 253, 240, ${Math.min(0.95, nukeFlash * 0.9)})`);
      nukeGrad.addColorStop(0.55, `rgba(255, 232, 160, ${Math.min(0.8, nukeFlash * 0.7)})`);
      nukeGrad.addColorStop(1, `rgba(251, 191, 36, ${Math.min(0.6, nukeFlash * 0.48)})`);
      mainCtx.fillStyle = nukeGrad;
      mainCtx.fillRect(0, 0, viewWidth, viewHeight);
      mainCtx.restore();
    }
  }
}
