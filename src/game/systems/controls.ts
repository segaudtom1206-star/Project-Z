import { ControlAction, ControlInputState, GamePhase } from '../types';

export interface ControlsBuffer {
  keysHeld: Set<string>;
  mouseDown: boolean;
  mouseScreenX: number;
  mouseScreenY: number;
  pendingActions: ControlAction[];
  grenadeArmed: boolean;
  aimMode: 'MOUSE' | 'STICK';
  virtualMoveX: number;
  virtualMoveY: number;
  virtualSprint: boolean;
  virtualAimActive: boolean;
  virtualAimAngle: number;
  virtualFiring: boolean;
  virtualAutoFireSemi: boolean;
  virtualInteractHeld: boolean;
  virtualGrenadeCooking: boolean;
}

/** Creates an empty pure input buffer with no DOM dependencies. */
export function createControlsBuffer(): ControlsBuffer {
  return {
    keysHeld: new Set<string>(),
    mouseDown: false,
    mouseScreenX: 0,
    mouseScreenY: 0,
    pendingActions: [],
    grenadeArmed: false,
    aimMode: 'MOUSE',
    virtualMoveX: 0,
    virtualMoveY: 0,
    virtualSprint: false,
    virtualAimActive: false,
    virtualAimAngle: 0,
    virtualFiring: false,
    virtualAutoFireSemi: false,
    virtualInteractHeld: false,
    virtualGrenadeCooking: false,
  };
}

/** Clears held keys, mouse button state, virtual holds, and queued one-shot actions (e.g. on blur/pause). */
export function clearControlsBuffer(buf: ControlsBuffer): void {
  buf.keysHeld.clear();
  buf.mouseDown = false;
  buf.pendingActions.length = 0;
  buf.grenadeArmed = false;
  buf.virtualMoveX = 0;
  buf.virtualMoveY = 0;
  buf.virtualSprint = false;
  buf.virtualAimActive = false;
  buf.virtualFiring = false;
  buf.virtualAutoFireSemi = false;
  buf.virtualInteractHeld = false;
  buf.virtualGrenadeCooking = false;
}

function enqueueAction(buf: ControlsBuffer, action: ControlAction): ControlAction {
  buf.pendingActions.push(action);
  return action;
}

/**
 * Processes a KeyboardEvent.code press for the current game phase.
 * Uses physical `KeyboardEvent.code` so AZERTY (ZQSD) and QWERTY (WASD) share KeyW/A/S/D.
 */
export function handleKeyDownCode(
  buf: ControlsBuffer,
  code: string,
  phase: GamePhase
): ControlAction | null {
  if (code === 'KeyM') {
    return enqueueAction(buf, 'MUTE');
  }

  if (code === 'Escape') {
    if (phase === 'PLAYING' || phase === 'PAUSED') {
      return enqueueAction(buf, 'PAUSE');
    }
    return null;
  }

  if (phase !== 'PLAYING') {
    return null;
  }

  const wasHeld = buf.keysHeld.has(code);
  buf.keysHeld.add(code);

  if (wasHeld) {
    return null;
  }

  switch (code) {
    case 'KeyR':
      return enqueueAction(buf, 'RELOAD');
    case 'KeyF':
    case 'KeyE':
      return enqueueAction(buf, 'INTERACT');
    case 'KeyV':
      return enqueueAction(buf, 'KNIFE');
    case 'KeyG':
      buf.grenadeArmed = true;
      return null;
    case 'KeyQ':
      return enqueueAction(buf, 'MONKEY_THROW');
    case 'KeyC':
      return enqueueAction(buf, 'PING');
    case 'Tab':
      return enqueueAction(buf, 'TOGGLE_MAP');
    case 'Digit1':
      return enqueueAction(buf, 'WEAPON_1');
    case 'Digit2':
      return enqueueAction(buf, 'WEAPON_2');
    case 'Digit3':
      return enqueueAction(buf, 'WEAPON_3');
    default:
      return null;
  }
}

/** Releases a physical key code from the held-keys set. */
export function handleKeyUpCode(buf: ControlsBuffer, code: string): void {
  if (code === 'KeyG') {
    if (buf.keysHeld.has('KeyG') && buf.grenadeArmed) {
      enqueueAction(buf, 'GRENADE_THROW');
    }
    buf.grenadeArmed = false;
  }
  buf.keysHeld.delete(code);
}

/** Updates primary firing (button 0), middle-click ping (button 1), and right-click knife (button 2) during PLAYING phase. */
export function handleMouseButton(
  buf: ControlsBuffer,
  button: number,
  pressed: boolean,
  phase: GamePhase
): void {
  if (button === 1) {
    if (pressed && phase === 'PLAYING') {
      enqueueAction(buf, 'PING');
    }
    return;
  }
  if (button === 2) {
    if (pressed && phase === 'PLAYING') {
      enqueueAction(buf, 'KNIFE');
    }
    return;
  }
  if (button !== 0) return;
  if (!pressed) {
    buf.mouseDown = false;
    return;
  }
  buf.mouseDown = phase === 'PLAYING';
}

/** Records cursor coordinates relative to the canvas viewport. */
export function handleMousePosition(buf: ControlsBuffer, x: number, y: number): void {
  if (Number.isFinite(x) && Number.isFinite(y)) {
    if (x !== buf.mouseScreenX || y !== buf.mouseScreenY) {
      buf.aimMode = 'MOUSE';
    }
    buf.mouseScreenX = x;
    buf.mouseScreenY = y;
  } else {
    if (Number.isFinite(x)) buf.mouseScreenX = x;
    if (Number.isFinite(y)) buf.mouseScreenY = y;
  }
}

/** Updates virtual left-stick movement vector, sprint state, and stick-only forward aim. */
export function setVirtualMove(
  buf: ControlsBuffer,
  x: number,
  y: number,
  sprinting: boolean
): void {
  const sx = Number.isFinite(x) ? x : 0;
  const sy = Number.isFinite(y) ? y : 0;
  const rawMag = Math.hypot(sx, sy);
  buf.virtualMoveX = rawMag > 1 ? sx / rawMag : sx;
  buf.virtualMoveY = rawMag > 1 ? sy / rawMag : sy;
  const clampedMag = Math.hypot(buf.virtualMoveX, buf.virtualMoveY);
  buf.virtualSprint = sprinting && clampedMag > 0.15;

  if (buf.aimMode === 'STICK' && !buf.virtualAimActive && clampedMag > 0.2) {
    buf.virtualAimAngle = Math.atan2(buf.virtualMoveY, buf.virtualMoveX);
  }
}

/** Updates virtual right-stick aim direction and auto-fire state. */
export function setVirtualAim(
  buf: ControlsBuffer,
  x: number,
  y: number,
  autoFire: boolean
): void {
  buf.aimMode = 'STICK';
  buf.virtualAimActive = true;
  const sx = Number.isFinite(x) ? x : 0;
  const sy = Number.isFinite(y) ? y : 0;
  if (Math.hypot(sx, sy) > 0.08) {
    buf.virtualAimAngle = Math.atan2(sy, sx);
  }
  buf.virtualFiring = autoFire;
  buf.virtualAutoFireSemi = autoFire;
}

/** Releases the virtual aim stick while preserving the last stick aim angle. */
export function releaseVirtualAim(buf: ControlsBuffer): void {
  buf.virtualAimActive = false;
  buf.virtualFiring = false;
  buf.virtualAutoFireSemi = false;
}

/** Updates virtual interact hold state and enqueues a discrete INTERACT press on rising edge. */
export function setVirtualInteractHeld(
  buf: ControlsBuffer,
  held: boolean,
  phase: GamePhase
): void {
  if (phase !== 'PLAYING') {
    buf.virtualInteractHeld = false;
    return;
  }
  if (held && !buf.virtualInteractHeld) {
    enqueueAction(buf, 'INTERACT');
  }
  buf.virtualInteractHeld = held;
}

/** Updates virtual grenade hold-to-cook state and enqueues GRENADE_THROW on release. */
export function setVirtualGrenadeHeld(
  buf: ControlsBuffer,
  held: boolean,
  phase: GamePhase
): void {
  if (phase !== 'PLAYING') {
    buf.virtualGrenadeCooking = false;
    buf.grenadeArmed = false;
    return;
  }
  if (held) {
    buf.virtualGrenadeCooking = true;
    buf.grenadeArmed = true;
  } else {
    if (buf.grenadeArmed) {
      enqueueAction(buf, 'GRENADE_THROW');
    }
    buf.virtualGrenadeCooking = false;
    buf.grenadeArmed = false;
  }
}

/** Triggers a discrete virtual button action gated by current game phase. */
export function triggerVirtualAction(
  buf: ControlsBuffer,
  action: ControlAction,
  phase: GamePhase
): void {
  if (action === 'MUTE') {
    enqueueAction(buf, action);
    return;
  }
  if (action === 'PAUSE') {
    if (phase === 'PLAYING' || phase === 'PAUSED') {
      enqueueAction(buf, action);
    }
    return;
  }
  if (phase !== 'PLAYING') {
    return;
  }
  enqueueAction(buf, action);
}

/** Translates mouse wheel deltaY into weapon cycling actions during active gameplay. */
export function handleWheelDelta(
  buf: ControlsBuffer,
  deltaY: number,
  phase: GamePhase
): ControlAction | null {
  if (phase !== 'PLAYING' || !Number.isFinite(deltaY) || deltaY === 0) {
    return null;
  }
  return enqueueAction(buf, deltaY > 0 ? 'WEAPON_NEXT' : 'WEAPON_PREV');
}

/** Samples normalized movement vector (hypot <= 1), hold flags, and aim/cursor state. */
export function sampleControlInput(buf: ControlsBuffer): ControlInputState {
  let rawX = buf.virtualMoveX;
  let rawY = buf.virtualMoveY;

  if (buf.keysHeld.has('KeyA') || buf.keysHeld.has('ArrowLeft')) rawX -= 1;
  if (buf.keysHeld.has('KeyD') || buf.keysHeld.has('ArrowRight')) rawX += 1;
  if (buf.keysHeld.has('KeyW') || buf.keysHeld.has('ArrowUp')) rawY -= 1;
  if (buf.keysHeld.has('KeyS') || buf.keysHeld.has('ArrowDown')) rawY += 1;

  const mag = Math.hypot(rawX, rawY);
  const moveX = mag > 1 ? rawX / mag : rawX;
  const moveY = mag > 1 ? rawY / mag : rawY;

  return {
    moveX,
    moveY,
    firing: buf.mouseDown || buf.virtualFiring,
    autoFireSemi: buf.virtualAutoFireSemi,
    aimOverrideAngle: buf.aimMode === 'STICK' ? buf.virtualAimAngle : null,
    interactHeld: buf.keysHeld.has('KeyF') || buf.keysHeld.has('KeyE') || buf.virtualInteractHeld,
    sprinting: buf.keysHeld.has('ShiftLeft') || buf.keysHeld.has('ShiftRight') || buf.virtualSprint,
    grenadeCooking: buf.keysHeld.has('KeyG') || buf.virtualGrenadeCooking,
    mapOpen: buf.keysHeld.has('Tab'),
    mouseScreenX: buf.mouseScreenX,
    mouseScreenY: buf.mouseScreenY,
  };
}

/** Returns and clears all queued discrete actions since the previous drain. */
export function drainControlActions(buf: ControlsBuffer): ControlAction[] {
  if (buf.pendingActions.length === 0) {
    return [];
  }
  const drained = buf.pendingActions.slice();
  buf.pendingActions.length = 0;
  return drained;
}
