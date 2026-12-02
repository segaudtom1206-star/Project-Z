import { CameraShakeOutput, CameraShakeState } from '../types';

export function createCameraShakeState(): CameraShakeState {
  return {
    camShakeX: 0,
    camShakeY: 0,
    camShakeVelX: 0,
    camShakeVelY: 0,
    camRoll: 0,
    camRollVel: 0,
    trauma: 0,
    hudOffX: 0,
    hudOffY: 0,
    hudVelX: 0,
    hudVelY: 0,
    hudRot: 0,
    hudVelRot: 0,
  };
}

export function resetCameraShakeState(state: CameraShakeState): void {
  state.camShakeX = 0;
  state.camShakeY = 0;
  state.camShakeVelX = 0;
  state.camShakeVelY = 0;
  state.camRoll = 0;
  state.camRollVel = 0;
  state.trauma = 0;
  state.hudOffX = 0;
  state.hudOffY = 0;
  state.hudVelX = 0;
  state.hudVelY = 0;
  state.hudRot = 0;
  state.hudVelRot = 0;
}

/**
 * Injects caliber- and fire-rate-scaled recoil impulse into both camera shake and HUD spring physics.
 */
export function addWeaponRecoilImpulse(
  state: CameraShakeState,
  aimAngle: number,
  kick: number,
  traumaAdd: number,
  rollAmp: number,
  hudScale: number,
  fireHeat: number,
  rateIntensity: number,
  rng: () => number = Math.random
): void {
  const backX = -Math.cos(aimAngle);
  const backY = -Math.sin(aimAngle);
  const jitterAngle = (rng() - 0.5) * 0.45;
  const jx = Math.cos(aimAngle + Math.PI + jitterAngle);
  const jy = Math.sin(aimAngle + Math.PI + jitterAngle);

  const scale = 1 + fireHeat * 0.34 + rateIntensity * 0.28;
  const rollSign = rng() < 0.5 ? -1 : 1;

  // World camera spring shake
  state.camShakeVelX += jx * kick * 24 * scale;
  state.camShakeVelY += jy * kick * 24 * scale;
  state.camRollVel += rollSign * rollAmp * 16 * scale;
  state.trauma = Math.min(1.0, state.trauma + traumaAdd * (0.85 + rateIntensity * 0.35));

  // Coupled HUD recoil motion (opposite firing direction + rotational kick)
  state.hudVelX += (backX * 0.8 + (rng() - 0.5) * 0.45) * kick * hudScale * 26 * scale;
  state.hudVelY += (backY * 0.8 + (rng() - 0.5) * 0.45) * kick * hudScale * 26 * scale;
  state.hudVelRot += rollSign * hudScale * (6.2 + rateIntensity * 3.5);
}

/** Injects radial explosion shockwave shake scaled by proximity to the player. */
export function addExplosionShakeImpulse(
  state: CameraShakeState,
  distToPlayer: number,
  maxRange: number,
  power = 1.0,
  rng: () => number = Math.random
): void {
  if (maxRange <= 0) return;
  const factor = Math.max(0, 1 - distToPlayer / maxRange);
  if (factor <= 0) return;

  const angle = rng() * Math.PI * 2;
  state.camShakeVelX += Math.cos(angle) * 420 * factor * power;
  state.camShakeVelY += Math.sin(angle) * 420 * factor * power;
  state.camRollVel += (rng() - 0.5) * 0.55 * factor * power;
  state.trauma = Math.min(1.0, state.trauma + 0.58 * factor * power);

  state.hudVelX += Math.cos(angle) * 320 * factor * power;
  state.hudVelY += Math.sin(angle) * 320 * factor * power;
  state.hudVelRot += (rng() - 0.5) * 26 * factor * power;
}

/** Injects heavy damage impact shake into camera and HUD. */
export function addDamageShakeImpulse(
  state: CameraShakeState,
  intensity = 1.0,
  rng: () => number = Math.random
): void {
  const scale = Math.max(0, intensity);
  if (scale <= 0) return;

  const angle = rng() * Math.PI * 2;
  state.camShakeVelX += Math.cos(angle) * 320 * scale;
  state.camShakeVelY += Math.sin(angle) * 320 * scale;
  state.trauma = Math.min(1.0, state.trauma + 0.55 * scale);

  state.hudVelX += Math.cos(angle) * 260 * scale;
  state.hudVelY += Math.sin(angle) * 260 * scale;
  state.hudVelRot += (rng() - 0.5) * 22 * scale;
}

/** Injects mechanical reload tug/snap impulse onto the coupled HUD springs. */
export function addReloadHudJolt(
  state: CameraShakeState,
  phase: 'START' | 'COMPLETE'
): void {
  if (phase === 'START') {
    state.hudVelY += 85;
    state.hudVelRot += 2.2;
  } else {
    state.hudVelY -= 120;
    state.hudVelRot -= 3.5;
  }
}

/**
 * Advances camera and HUD spring-dampers by `dt` and returns frame-ready render offsets.
 */
export function stepCameraShake(
  state: CameraShakeState,
  baseCamX: number,
  baseCamY: number,
  dt: number,
  rng: () => number = Math.random
): CameraShakeOutput {
  const safeDt = Math.max(0, Math.min(dt, 0.05));

  if (safeDt > 0) {
    // Camera recoil spring-damper
    const camStiffness = 210;
    const camDamping = 19;
    state.camShakeVelX += (-camStiffness * state.camShakeX - camDamping * state.camShakeVelX) * safeDt;
    state.camShakeVelY += (-camStiffness * state.camShakeY - camDamping * state.camShakeVelY) * safeDt;
    state.camShakeX += state.camShakeVelX * safeDt;
    state.camShakeY += state.camShakeVelY * safeDt;

    state.camRollVel += (-240 * state.camRoll - 20 * state.camRollVel) * safeDt;
    state.camRoll += state.camRollVel * safeDt;

    state.trauma = Math.max(0, state.trauma - safeDt * 2.15);

    // Coupled HUD spring-damper
    const hudStiffness = 260;
    const hudDamping = 20;
    state.hudVelX += (-hudStiffness * state.hudOffX - hudDamping * state.hudVelX) * safeDt;
    state.hudVelY += (-hudStiffness * state.hudOffY - hudDamping * state.hudVelY) * safeDt;
    state.hudOffX = Math.max(-24, Math.min(24, state.hudOffX + state.hudVelX * safeDt));
    state.hudOffY = Math.max(-24, Math.min(24, state.hudOffY + state.hudVelY * safeDt));

    state.hudVelRot += (-280 * state.hudRot - 21 * state.hudVelRot) * safeDt;
    state.hudRot = Math.max(-3.2, Math.min(3.2, state.hudRot + state.hudVelRot * safeDt));
  }

  const traumaSq = state.trauma * state.trauma;
  const jitterX = (rng() * 2 - 1) * 9.5 * traumaSq;
  const jitterY = (rng() * 2 - 1) * 9.5 * traumaSq;

  return {
    renderCamX: baseCamX + state.camShakeX + jitterX,
    renderCamY: baseCamY + state.camShakeY + jitterY,
    rollAngle: state.camRoll + (rng() * 2 - 1) * 0.014 * traumaSq,
    hudOffX: state.hudOffX,
    hudOffY: state.hudOffY,
    hudRotDeg: state.hudRot,
    trauma: state.trauma,
  };
}
