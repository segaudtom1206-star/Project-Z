import { PointerEvent as ReactPointerEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Hand, MapPin, RefreshCw, Repeat, ShieldAlert, Swords } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import iconMonkeyBombImg from '../assets/images/icon_monkey_bomb_1796300049597.jpg';

export interface TouchControlsOverlayProps {
  hud: HudSnapshot;
  onMove: (x: number, y: number, sprinting: boolean) => void;
  onAim: (x: number, y: number, autoFire: boolean) => void;
  onReleaseAim: () => void;
  onInteractHeld: (held: boolean) => void;
  onGrenadeHeld: (held: boolean) => void;
  onThrowMonkey?: () => void;
  onPing?: () => void;
  onReload: () => void;
  onKnife: () => void;
  onSwapWeapon: () => void;
  onCycleSpectate: () => void;
  onUnlockAudio: () => void;
}

interface FloatingStickVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
  mag: number;
  angle: number;
}

const IDLE_FLOATING_STICK: FloatingStickVisual = {
  active: false,
  originX: 0,
  originY: 0,
  knobX: 0,
  knobY: 0,
  mag: 0,
  angle: 0,
};

const STICK_MAX_RADIUS = 52;
const STICK_DEADZONE = 0.08;
const MOVE_FULL_DEFLECTION = 0.72;
const SPRINT_THRESHOLD = 0.82;
const AUTOFIRE_THRESHOLD = 0.24;

function triggerMicroHaptic(ms: number): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore vibration errors on unsupported devices
    }
  }
}

function clampFloatingOrigin(
  x: number,
  y: number,
  half: 'LEFT' | 'RIGHT'
): { cx: number; cy: number } {
  const w = typeof window !== 'undefined' ? window.innerWidth : 844;
  const h = typeof window !== 'undefined' ? window.innerHeight : 390;
  const pad = STICK_MAX_RADIUS + 14;
  const minX = half === 'LEFT' ? pad : w * 0.5 + pad * 0.5;
  const maxX = half === 'LEFT' ? w * 0.5 - pad * 0.5 : w - pad;
  const minY = Math.max(72 + STICK_MAX_RADIUS, pad);
  const maxY = h - pad;
  return {
    cx: Math.max(minX, Math.min(maxX, x)),
    cy: Math.max(minY, Math.min(maxY, y)),
  };
}

function stepFloatingStick(
  clientX: number,
  clientY: number,
  originX: number,
  originY: number
): {
  nextOriginX: number;
  nextOriginY: number;
  nx: number;
  ny: number;
  mag: number;
  knobX: number;
  knobY: number;
  angle: number;
} {
  let ox = originX;
  let oy = originY;
  let dx = clientX - ox;
  let dy = clientY - oy;
  let dist = Math.hypot(dx, dy);

  // Soft dynamic follow (Brawl Stars / COD Mobile feel): dragging past rim shifts center smoothly
  if (dist > STICK_MAX_RADIUS) {
    const excess = dist - STICK_MAX_RADIUS;
    const ux = dx / dist;
    const uy = dy / dist;
    ox += ux * excess * 0.92;
    oy += uy * excess * 0.92;
    dx = clientX - ox;
    dy = clientY - oy;
    dist = Math.hypot(dx, dy);
  }

  const mag = Math.min(1, dist / STICK_MAX_RADIUS);
  const ux = dist > 0.0001 ? dx / dist : 0;
  const uy = dist > 0.0001 ? dy / dist : 0;

  return {
    nextOriginX: ox,
    nextOriginY: oy,
    nx: ux,
    ny: uy,
    mag,
    knobX: ux * Math.min(dist, STICK_MAX_RADIUS),
    knobY: uy * Math.min(dist, STICK_MAX_RADIUS),
    angle: dist > 0.0001 ? Math.atan2(dy, dx) : 0,
  };
}

export function TouchControlsOverlay({
  hud,
  onMove,
  onAim,
  onReleaseAim,
  onInteractHeld,
  onGrenadeHeld,
  onThrowMonkey,
  onPing,
  onReload,
  onKnife,
  onSwapWeapon,
  onCycleSpectate,
  onUnlockAudio,
}: TouchControlsOverlayProps) {
  const leftPointerIdRef = useRef<number | null>(null);
  const rightPointerIdRef = useRef<number | null>(null);
  const interactPointerIdRef = useRef<number | null>(null);
  const grenadePointerIdRef = useRef<number | null>(null);

  const leftOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rightOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const grenadeOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const wasAutoFiringRef = useRef(false);

  const [leftStick, setLeftStick] = useState<FloatingStickVisual>(IDLE_FLOATING_STICK);
  const [rightStick, setRightStick] = useState<FloatingStickVisual>(IDLE_FLOATING_STICK);
  const [interactPressed, setInteractPressed] = useState(false);
  const [grenadePressed, setGrenadePressed] = useState(false);
  const [monkeyImgFailed, setMonkeyImgFailed] = useState(false);

  const clearAllInputs = useCallback(() => {
    leftPointerIdRef.current = null;
    rightPointerIdRef.current = null;
    interactPointerIdRef.current = null;
    grenadePointerIdRef.current = null;
    wasAutoFiringRef.current = false;
    setLeftStick(IDLE_FLOATING_STICK);
    setRightStick(IDLE_FLOATING_STICK);
    setInteractPressed(false);
    setGrenadePressed(false);
    onMove(0, 0, false);
    onReleaseAim();
    onInteractHeld(false);
    onGrenadeHeld(false);
  }, [onGrenadeHeld, onInteractHeld, onMove, onReleaseAim]);

  useEffect(() => {
    const handleBlur = () => clearAllInputs();
    const handleVisibility = () => {
      if (document.hidden) clearAllInputs();
    };
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearAllInputs();
    };
  }, [clearAllInputs]);

  useEffect(() => {
    if (hud.isSpectating) {
      clearAllInputs();
    }
  }, [hud.isSpectating, clearAllInputs]);

  // --- LEFT FLOATING MOVEMENT ZONE (left 50% below top HUD) ---
  const emitLeftMove = (nx: number, ny: number, mag: number) => {
    if (mag < STICK_DEADZONE) {
      onMove(0, 0, false);
      return;
    }
    const speedMag = Math.min(1, (mag - STICK_DEADZONE) / (MOVE_FULL_DEFLECTION - STICK_DEADZONE));
    onMove(nx * speedMag, ny * speedMag, mag >= SPRINT_THRESHOLD);
  };

  const handleLeftPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leftPointerIdRef.current !== null) return;
    e.preventDefault();
    onUnlockAudio();
    leftPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
    const { cx, cy } = clampFloatingOrigin(e.clientX, e.clientY, 'LEFT');
    leftOriginRef.current = { x: cx, y: cy };
    const step = stepFloatingStick(e.clientX, e.clientY, cx, cy);
    leftOriginRef.current = { x: step.nextOriginX, y: step.nextOriginY };
    setLeftStick({
      active: true,
      originX: step.nextOriginX,
      originY: step.nextOriginY,
      knobX: step.knobX,
      knobY: step.knobY,
      mag: step.mag,
      angle: step.angle,
    });
    emitLeftMove(step.nx, step.ny, step.mag);
  };

  const handleLeftPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leftPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const cur = leftOriginRef.current;
    const step = stepFloatingStick(e.clientX, e.clientY, cur.x, cur.y);
    leftOriginRef.current = { x: step.nextOriginX, y: step.nextOriginY };
    setLeftStick({
      active: true,
      originX: step.nextOriginX,
      originY: step.nextOriginY,
      knobX: step.knobX,
      knobY: step.knobY,
      mag: step.mag,
      angle: step.angle,
    });
    emitLeftMove(step.nx, step.ny, step.mag);
  };

  const handleLeftPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (leftPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    leftPointerIdRef.current = null;
    setLeftStick(IDLE_FLOATING_STICK);
    onMove(0, 0, false);
  };

  // --- RIGHT FLOATING AIM + AUTO-FIRE ZONE (right 50% below top HUD) ---
  const emitRightAim = (nx: number, ny: number, mag: number) => {
    if (mag < STICK_DEADZONE) {
      wasAutoFiringRef.current = false;
      onReleaseAim();
      return;
    }
    const firing = mag >= AUTOFIRE_THRESHOLD;
    if (firing && !wasAutoFiringRef.current) {
      triggerMicroHaptic(8);
    }
    wasAutoFiringRef.current = firing;
    onAim(nx * mag, ny * mag, firing);
  };

  const handleRightPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (rightPointerIdRef.current !== null) return;
    e.preventDefault();
    onUnlockAudio();
    rightPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
    const { cx, cy } = clampFloatingOrigin(e.clientX, e.clientY, 'RIGHT');
    rightOriginRef.current = { x: cx, y: cy };
    const step = stepFloatingStick(e.clientX, e.clientY, cx, cy);
    rightOriginRef.current = { x: step.nextOriginX, y: step.nextOriginY };
    setRightStick({
      active: true,
      originX: step.nextOriginX,
      originY: step.nextOriginY,
      knobX: step.knobX,
      knobY: step.knobY,
      mag: step.mag,
      angle: step.angle,
    });
    emitRightAim(step.nx, step.ny, step.mag);
  };

  const handleRightPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (rightPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const cur = rightOriginRef.current;
    const step = stepFloatingStick(e.clientX, e.clientY, cur.x, cur.y);
    rightOriginRef.current = { x: step.nextOriginX, y: step.nextOriginY };
    setRightStick({
      active: true,
      originX: step.nextOriginX,
      originY: step.nextOriginY,
      knobX: step.knobX,
      knobY: step.knobY,
      mag: step.mag,
      angle: step.angle,
    });
    emitRightAim(step.nx, step.ny, step.mag);
  };

  const handleRightPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (rightPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    rightPointerIdRef.current = null;
    wasAutoFiringRef.current = false;
    setRightStick(IDLE_FLOATING_STICK);
    onReleaseAim();
  };

  // --- CONTEXTUAL INTERACT ---
  const handleInteractDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (interactPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    onUnlockAudio();
    triggerMicroHaptic(12);
    interactPointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    setInteractPressed(true);
    onInteractHeld(true);
  };

  const handleInteractEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (interactPointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    interactPointerIdRef.current = null;
    setInteractPressed(false);
    onInteractHeld(false);
  };

  // --- FRAG GRENADE (hold to cook + drag to aim throw direction, release to throw) ---
  const handleGrenadeDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if ((hud.grenades ?? 0) <= 0 || grenadePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    onUnlockAudio();
    triggerMicroHaptic(10);
    grenadePointerIdRef.current = e.pointerId;
    grenadeOriginRef.current = { x: e.clientX, y: e.clientY };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    setGrenadePressed(true);
    onGrenadeHeld(true);
  };

  const handleGrenadeMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (grenadePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - grenadeOriginRef.current.x;
    const dy = e.clientY - grenadeOriginRef.current.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      onAim(dx / dist, dy / dist, false);
    }
  };

  const handleGrenadeEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (grenadePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    grenadePointerIdRef.current = null;
    setGrenadePressed(false);
    onGrenadeHeld(false);
    onReleaseAim();
  };

  if (hud.isSpectating) {
    return (
      <div className="fixed inset-0 z-25 pointer-events-none flex items-end justify-center safe-area-hud">
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            onUnlockAudio();
            triggerMicroHaptic(10);
            onCycleSpectate();
          }}
          className="pointer-events-auto touch-zone mb-4 px-6 py-3 rounded-full bo2-metal-plate bg-[#140e0c]/90 border-2 border-[#070505] ring-1 ring-[#f4b942]/70 shadow-[0_4px_18px_rgba(0,0,0,0.75)] font-bo2 text-base font-bold uppercase tracking-[0.16em] text-[#f4b942] active:scale-95 transition-transform cursor-pointer"
        >
          TAP TO SWITCH SURVIVOR
        </button>
      </div>
    );
  }

  const activeWeaponState = hud.weapons[hud.activeWeaponId];
  const ammoInMag = activeWeaponState?.ammoInMag ?? 0;
  const ammoReserve = activeWeaponState?.ammoReserve ?? 0;
  const needsReload = !hud.reloading && ammoInMag === 0 && ammoReserve > 0;
  const grenades = hud.grenades ?? 0;
  const monkeyBombs = hud.monkeyBombs ?? 0;
  const monkeyBombsUnlocked = Boolean(hud.monkeyBombsUnlocked);
  const cookRatio = Math.max(0, Math.min(1, hud.grenadeCookRatio ?? 0));
  const cookUrgent = cookRatio > 0.65;

  const nearby = hud.nearbyCrate;
  const interactProgress =
    nearby && typeof nearby.progress === 'number'
      ? Math.max(0, Math.min(1, nearby.progress))
      : null;
  const interactColor =
    nearby?.kind === 'PACK_A_PUNCH'
      ? '#d946ef'
      : nearby?.kind === 'REVIVE'
        ? '#ef4444'
        : '#f4b942';

  const loadout = hud.loadout && hud.loadout.length > 0 ? hud.loadout : [hud.activeWeaponId];
  const canSwap = loadout.length > 1;

  const isSprinting = leftStick.active && leftStick.mag >= SPRINT_THRESHOLD;
  const isAiming = rightStick.active && rightStick.mag >= STICK_DEADZONE;
  const isAutoFiring = rightStick.active && rightStick.mag >= AUTOFIRE_THRESHOLD;
  const reloadPct = Math.round(Math.max(0, Math.min(1, hud.reloadProgress)) * 100);

  return (
    <div className="fixed inset-0 z-25 pointer-events-none select-none overflow-hidden">
      {/* FULL LEFT-HALF FLOATING MOVEMENT PAD */}
      <div
        onPointerDown={handleLeftPointerDown}
        onPointerMove={handleLeftPointerMove}
        onPointerUp={handleLeftPointerEnd}
        onPointerCancel={handleLeftPointerEnd}
        aria-label="Floating movement pad"
        className="pointer-events-auto touch-zone fixed left-0 top-[64px] bottom-0 w-1/2 z-25"
      >
        {/* Subtle low-opacity natural thumb pocket ghost when idle */}
        {!leftStick.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-6 bottom-6 w-24 h-24 rounded-full border border-[#f0e8dd]/20 bg-[#0d0a09]/25 flex items-center justify-center opacity-55"
          >
            <div className="w-9 h-9 rounded-full border border-[#f0e8dd]/25 bg-[#1b1512]/35" />
          </div>
        )}

        {/* Active Floating Stick directly under thumb */}
        {leftStick.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed rounded-full flex items-center justify-center"
            style={{
              left: leftStick.originX - STICK_MAX_RADIUS,
              top: leftStick.originY - STICK_MAX_RADIUS,
              width: STICK_MAX_RADIUS * 2,
              height: STICK_MAX_RADIUS * 2,
              backgroundColor: 'rgba(13, 10, 9, 0.45)',
              border: `2px solid ${isSprinting ? '#f4b942' : 'rgba(242, 100, 25, 0.72)'}`,
              boxShadow: isSprinting
                ? '0 0 22px rgba(244, 185, 66, 0.45)'
                : '0 4px 18px rgba(0, 0, 0, 0.55)',
            }}
          >
            <svg viewBox="0 0 104 104" className="absolute inset-0 w-full h-full">
              <circle
                cx="52"
                cy="52"
                r="47"
                fill="none"
                stroke={isSprinting ? '#f4b942' : 'rgba(240,232,221,0.18)'}
                strokeWidth={isSprinting ? 2.5 : 1}
                strokeDasharray="10 6"
              />
            </svg>
            <div
              className="w-11 h-11 rounded-full border"
              style={{
                transform: `translate3d(${leftStick.knobX.toFixed(1)}px, ${leftStick.knobY.toFixed(1)}px, 0)`,
                background: isSprinting
                  ? 'radial-gradient(circle at 38% 34%, #fef3c7 0%, #f4b942 65%, #b45309 100%)'
                  : 'radial-gradient(circle at 38% 34%, #fed7aa 0%, #f26419 65%, #7c2d12 100%)',
                borderColor: isSprinting ? '#fff8ee' : 'rgba(7,5,5,0.85)',
                boxShadow: isSprinting
                  ? '0 0 16px rgba(244, 185, 66, 0.9)'
                  : '0 0 12px rgba(242, 100, 25, 0.65)',
              }}
            />
          </div>
        )}
      </div>

      {/* FULL RIGHT-HALF FLOATING AIM & AUTO-FIRE PAD (sits beneath z-30 action buttons) */}
      <div
        onPointerDown={handleRightPointerDown}
        onPointerMove={handleRightPointerMove}
        onPointerUp={handleRightPointerEnd}
        onPointerCancel={handleRightPointerEnd}
        aria-label="Floating aim and auto-fire pad"
        className="pointer-events-auto touch-zone fixed right-0 top-[64px] bottom-0 w-1/2 z-25"
      >
        {/* Subtle low-opacity natural thumb pocket ghost when idle */}
        {!rightStick.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-6 bottom-6 w-24 h-24 rounded-full border border-[#f26419]/25 bg-[#0d0a09]/25 flex items-center justify-center opacity-55"
          >
            <div className="w-9 h-9 rounded-full border border-[#f26419]/35 bg-[#1b1512]/35 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[#f26419]/60" />
            </div>
          </div>
        )}

        {/* Active Floating Aim + Auto-Fire Stick */}
        {rightStick.active && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed rounded-full flex items-center justify-center"
            style={{
              left: rightStick.originX - STICK_MAX_RADIUS,
              top: rightStick.originY - STICK_MAX_RADIUS,
              width: STICK_MAX_RADIUS * 2,
              height: STICK_MAX_RADIUS * 2,
              backgroundColor: 'rgba(13, 10, 9, 0.45)',
              border: `2px solid ${
                isAutoFiring
                  ? '#ef4444'
                  : isAiming
                    ? '#f4b942'
                    : 'rgba(240, 232, 221, 0.28)'
              }`,
              boxShadow: isAutoFiring
                ? '0 0 24px rgba(239, 68, 68, 0.6), inset 0 0 14px rgba(242, 100, 25, 0.25)'
                : isAiming
                  ? '0 0 14px rgba(244, 185, 66, 0.35)'
                  : '0 4px 18px rgba(0, 0, 0, 0.55)',
            }}
          >
            {/* Directional Aim Chevron + Auto-Fire Inner Threshold */}
            <svg viewBox="0 0 104 104" className="absolute inset-0 w-full h-full">
              <circle
                cx="52"
                cy="52"
                r={52 * AUTOFIRE_THRESHOLD}
                fill="none"
                stroke={isAiming && !isAutoFiring ? '#f4b942' : 'rgba(240,232,221,0.16)'}
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              {isAiming && (
                <g transform={`translate(52 52) rotate(${(rightStick.angle * 180) / Math.PI})`}>
                  <polygon
                    points="48,0 38,-6 38,6"
                    fill={isAutoFiring ? '#ef4444' : '#f4b942'}
                    opacity="0.92"
                  />
                </g>
              )}
            </svg>
            <div
              className="w-11 h-11 rounded-full border flex items-center justify-center"
              style={{
                transform: `translate3d(${rightStick.knobX.toFixed(1)}px, ${rightStick.knobY.toFixed(1)}px, 0)`,
                background: isAutoFiring
                  ? 'radial-gradient(circle at 38% 34%, #fecaca 0%, #ef4444 52%, #991b1b 100%)'
                  : isAiming
                    ? 'radial-gradient(circle at 38% 34%, #fef3c7 0%, #f4b942 65%, #92400e 100%)'
                    : 'radial-gradient(circle at 38% 34%, #3d2c25 0%, #1c1411 75%, #0a0706 100%)',
                borderColor: isAutoFiring ? '#fff8ee' : 'rgba(7,5,5,0.85)',
                boxShadow: isAutoFiring
                  ? '0 0 16px rgba(239, 68, 68, 0.9)'
                  : isAiming
                    ? '0 0 10px rgba(244, 185, 66, 0.7)'
                    : 'none',
              }}
            >
              <div
                className={`w-2 h-2 rounded-full ${
                  isAutoFiring ? 'bg-white' : isAiming ? 'bg-[#070505]' : 'bg-[#f26419]/75'
                }`}
              />
            </div>
          </div>
        )}
      </div>

      {/* ERGONOMIC RIGHT-INNER GLASS ACTION ARC (z-30 above floating aim pad) */}
      <div
        className="pointer-events-none fixed z-30"
        style={{
          right: 'env(safe-area-inset-right, 0px)',
          bottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        {/* RELOAD — bottom-right-inner beside natural thumb pocket */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onUnlockAudio();
            triggerMicroHaptic(10);
            onReload();
          }}
          aria-label="Reload weapon"
          style={{ right: '146px', bottom: '18px' }}
          className={`pointer-events-auto touch-zone absolute w-[54px] h-[54px] rounded-full backdrop-blur-[2px] border flex flex-col items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 transition-transform cursor-pointer ${
            needsReload
              ? 'bg-[#7f1d1d]/85 border-[#ef4444] text-[#fecaca] bo2-blood-pulse'
              : hud.reloading
                ? 'bg-[#2a1711]/85 border-[#f26419] text-[#f4b942]'
                : 'bg-[#0d0a09]/60 border-[#f0e8dd]/25 text-[#f0e8dd]'
          }`}
        >
          {hud.reloading && (
            <svg
              viewBox="0 0 54 54"
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              aria-hidden="true"
            >
              <circle
                cx="27"
                cy="27"
                r="23"
                fill="none"
                stroke="#f26419"
                strokeWidth="3"
                strokeDasharray={144.5}
                strokeDashoffset={144.5 * (1 - Math.max(0, Math.min(1, hud.reloadProgress)))}
              />
            </svg>
          )}
          <RefreshCw
            className={`w-4 h-4 ${
              needsReload
                ? 'text-[#fecaca]'
                : hud.reloading
                  ? 'text-[#f26419] animate-spin'
                  : 'text-[#f4b942]'
            }`}
            aria-hidden="true"
          />
          <span className="font-mono-num text-[9px] font-bold uppercase leading-none mt-0.5">
            {hud.reloading ? `${reloadPct}%` : 'R'}
          </span>
        </button>

        {/* KNIFE — curved above-left of right stick */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onUnlockAudio();
            triggerMicroHaptic(14);
            onKnife();
          }}
          aria-label="Knife melee"
          style={{ right: '132px', bottom: '84px' }}
          className="pointer-events-auto touch-zone absolute w-12 h-12 rounded-full bg-[#0d0a09]/60 backdrop-blur-[2px] border border-[#f26419]/45 flex items-center justify-center text-[#f0e8dd] shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 active:border-[#f4b942] transition-transform cursor-pointer"
        >
          <Swords className="w-5 h-5 text-[#f26419]" aria-hidden="true" />
        </button>

        {/* FRAG — upper-right arc; hold to cook + drag to aim throw */}
        <button
          type="button"
          disabled={grenades <= 0}
          onPointerDown={handleGrenadeDown}
          onPointerMove={handleGrenadeMove}
          onPointerUp={handleGrenadeEnd}
          onPointerCancel={handleGrenadeEnd}
          aria-label="Frag grenade (hold & drag to aim)"
          style={{ right: '80px', bottom: '130px' }}
          className={`pointer-events-auto touch-zone absolute w-12 h-12 rounded-full backdrop-blur-[2px] border flex flex-col items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 transition-transform ${
            grenades <= 0
              ? 'bg-[#0d0a09]/35 border-[#f0e8dd]/10 text-[#6b5c52] opacity-40'
              : cookRatio > 0
                ? cookUrgent
                  ? 'bg-[#7f1d1d]/90 border-[#ef4444] text-[#fecaca] bo2-cook-alert cursor-pointer'
                  : 'bg-[#3b1c0e]/90 border-[#f26419] text-[#fde68a] cursor-pointer'
                : grenadePressed
                  ? 'bg-[#2a1711]/85 border-[#f4b942] text-[#f4b942] cursor-pointer'
                  : 'bg-[#0d0a09]/60 border-[#f0e8dd]/25 text-[#f0e8dd] cursor-pointer'
          }`}
        >
          {cookRatio > 0 && (
            <svg
              viewBox="0 0 48 48"
              className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              aria-hidden="true"
            >
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={cookUrgent ? '#ef4444' : '#f26419'}
                strokeWidth="3"
                strokeDasharray={125.66}
                strokeDashoffset={125.66 * (1 - cookRatio)}
              />
            </svg>
          )}
          <Flame
            className={`w-4 h-4 ${
              cookUrgent ? 'text-[#ef4444]' : grenades > 0 ? 'text-[#f26419]' : 'text-[#6b5c52]'
            }`}
            aria-hidden="true"
          />
          <span className="font-mono-num text-[10px] font-bold leading-none mt-0.5">
            {grenades}
          </span>
        </button>

        {/* MONKEY BOMB — shown on upper-inner right arc once unlocked from Mystery Box */}
        {monkeyBombsUnlocked && onThrowMonkey && (
          <button
            type="button"
            disabled={monkeyBombs <= 0}
            onPointerDown={(e) => {
              if (monkeyBombs <= 0) return;
              e.preventDefault();
              e.stopPropagation();
              onUnlockAudio();
              triggerMicroHaptic(14);
              onThrowMonkey();
            }}
            aria-label="Throw Monkey Bomb"
            style={{ right: '142px', bottom: '144px' }}
            className={`pointer-events-auto touch-zone absolute w-12 h-12 rounded-full backdrop-blur-[2px] border flex flex-col items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 transition-transform ${
              monkeyBombs > 0
                ? 'bg-[#21180d]/85 border-[#f4b942] text-[#f4b942] cursor-pointer'
                : 'bg-[#0d0a09]/35 border-[#f0e8dd]/10 text-[#6b5c52] opacity-40'
            }`}
          >
            {!monkeyImgFailed ? (
              <img
                src={iconMonkeyBombImg}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setMonkeyImgFailed(true)}
                className="w-5 h-5 rounded-full object-cover border border-[#070505] select-none"
                draggable={false}
              />
            ) : (
              <span className="font-bo2 text-[10px] font-bold leading-none">MB</span>
            )}
            <span className="font-mono-num text-[10px] font-bold leading-none mt-0.5">
              {monkeyBombs}
            </span>
          </button>
        )}

        {/* SWAP — compact circle at top of arc, hidden unless player holds >1 weapon */}
        {canSwap && (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onUnlockAudio();
              triggerMicroHaptic(8);
              onSwapWeapon();
            }}
            aria-label="Swap weapon"
            style={{ right: '20px', bottom: '142px' }}
            className="pointer-events-auto touch-zone absolute w-11 h-11 rounded-full bg-[#0d0a09]/60 backdrop-blur-[2px] border border-[#f4b942]/45 flex items-center justify-center text-[#f4b942] shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 transition-transform cursor-pointer"
          >
            <Repeat className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* LEFT-SIDE TACTICAL PING BUTTON (above left movement pocket, >=44px target) */}
      {onPing && (
        <div
          className="pointer-events-none fixed z-30"
          style={{
            left: 'env(safe-area-inset-left, 0px)',
            bottom: 'env(safe-area-inset-bottom, 0px)',
          }}
        >
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onUnlockAudio();
              triggerMicroHaptic(10);
              onPing();
            }}
            aria-label="Tactical ping"
            style={{ left: '16px', bottom: '136px' }}
            className="pointer-events-auto touch-zone absolute w-11 h-11 rounded-full bg-[#0d0a09]/65 backdrop-blur-[2px] border border-[#f4b942]/55 flex flex-col items-center justify-center text-[#f4b942] shadow-[0_4px_14px_rgba(0,0,0,0.6)] active:scale-90 transition-transform cursor-pointer"
          >
            <MapPin className="w-4 h-4" aria-hidden="true" />
            <span className="font-bo2 text-[8px] font-bold uppercase leading-none mt-0.5">
              PING
            </span>
          </button>
        </div>
      )}

      {/* CONTEXTUAL BOTTOM-CENTER INTERACT PILL (Only visible when near an interactive object) */}
      {nearby && (
        <div
          className="pointer-events-none fixed left-1/2 -translate-x-1/2 z-30"
          style={{ bottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          <button
            type="button"
            onPointerDown={handleInteractDown}
            onPointerUp={handleInteractEnd}
            onPointerCancel={handleInteractEnd}
            aria-label={nearby.actionText}
            className="pointer-events-auto touch-zone min-w-[148px] max-w-[240px] px-4 py-2.5 rounded-full bg-[#120d0b]/90 backdrop-blur-[2px] border-2 flex flex-col items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.75)] transition-transform cursor-pointer"
            style={{
              borderColor: interactColor,
              boxShadow: `0 6px 22px rgba(0,0,0,0.75), 0 0 18px ${interactColor}4d`,
              transform: interactPressed ? 'scale(0.95)' : undefined,
            }}
          >
            <div className="flex items-center gap-1.5 max-w-full">
              {nearby.kind === 'REVIVE' ? (
                <ShieldAlert
                  className="w-4 h-4 shrink-0"
                  style={{ color: interactColor }}
                  aria-hidden="true"
                />
              ) : (
                <Hand
                  className="w-4 h-4 shrink-0"
                  style={{ color: interactColor }}
                  aria-hidden="true"
                />
              )}
              <span
                className="font-bo2 text-xs sm:text-sm font-bold uppercase tracking-[0.08em] leading-none truncate"
                style={{ color: interactColor }}
              >
                {nearby.actionText}
              </span>
              {nearby.cost > 0 && (
                <span
                  className={`font-mono-num text-xs sm:text-sm font-bold leading-none shrink-0 ${
                    nearby.canAfford ? 'text-[#f4b942]' : 'text-[#ef4444]'
                  }`}
                >
                  [{nearby.cost}]
                </span>
              )}
            </div>
            {interactProgress !== null && (
              <div className="mt-1.5 w-full h-1.5 rounded-full bg-[#070505] overflow-hidden">
                <div
                  className="h-full"
                  style={{
                    width: `${interactProgress * 100}%`,
                    backgroundColor: interactColor,
                  }}
                />
              </div>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
