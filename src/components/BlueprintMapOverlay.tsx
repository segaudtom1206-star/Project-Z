import {
  MouseEvent as ReactMouseEvent,
  TouchEvent as ReactTouchEvent,
  WheelEvent as ReactWheelEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Check,
  Compass,
  Crosshair,
  Flame,
  KeyRound,
  Lock,
  Minus,
  Plus,
  Radio,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  MapFilterCategory,
  MapViewportTransform,
  clampMapTransform,
  computeFitTransform,
  filterBlueprintMarkers,
  findSectorAtWorldPoint,
  hitTestMarker,
  isSecretSectorName,
  isSecretSectorRevealed,
  renderTacticalPrisonMap,
  screenToWorld,
} from '../game/render/tacticalMapRenderer';
import {
  BlueprintMarker,
  BlueprintSnapshot,
  EscapeQuestHudState,
  LockdownObjective,
} from '../game/types';

export interface BlueprintMapOverlayProps {
  mapOpen: boolean;
  blueprint?: BlueprintSnapshot;
  escapeQuest?: EscapeQuestHudState;
  sectorName?: string;
  powerOn?: boolean;
  fusesCollected?: number;
  fusesTotal?: number;
  vaultOpen?: boolean;
  secretsFound?: number;
  secretsTotal?: number;
  onClose?: () => void;
  onUiHover?: () => void;
  onUiClick?: () => void;
}

interface SectorDossierMeta {
  title: string;
  subtitle: string;
  imageUrl: string;
  unlockCostHint: string;
  summary: string;
}

const SECTOR_DOSSIER_META: Record<string, SectorDossierMeta> = {
  'CENTRAL ROTUNDA': {
    title: 'CENTRAL ROTUNDA',
    subtitle: 'Penitentiary Hub · Cellblock Core',
    imageUrl: '/assets/lockdown/panels/panel_spawn.jpg',
    unlockCostHint: 'OPEN',
    summary: 'Starting rotunda with Quick Revive, Wall Weapons, and two Electric Traps guarding the central corridors.',
  },
  'NORTH CELLBLOCK A': {
    title: 'NORTH CELLBLOCK A',
    subtitle: 'Detention Tier · Cellblock Corridor',
    imageUrl: '/assets/lockdown/panels/panel_spawn.jpg',
    unlockCostHint: 'OPEN',
    summary: 'Upper cellblock walkway connecting west to the Infirmary and east toward the Warden’s Security Office.',
  },
  'INFIRMARY & SHOWERS': {
    title: 'INFIRMARY & SHOWERS',
    subtitle: 'Medical & Decontamination Wing',
    imageUrl: '/assets/lockdown/panels/panel_infirmary.jpg',
    unlockCostHint: '750 PTS',
    summary: 'Houses Juggernog (215 HP), Remington 870 Wall Buy, Vault Fuse #2, and Signal Relay #1.',
  },
  "WARDEN'S OFFICE & ARMORY": {
    title: "WARDEN'S OFFICE & ARMORY",
    subtitle: 'Administrative Security Wing',
    imageUrl: '/assets/lockdown/panels/panel_warden.jpg',
    unlockCostHint: '750 PTS',
    summary: 'Houses Speed Cola, Armory Weapons, Vault Fuse #1, and the Main Security Override Console.',
  },
  'CONTAINMENT VAULT': {
    title: 'CONTAINMENT VAULT',
    subtitle: 'Armored Pack-a-Punch Chamber',
    imageUrl: '/assets/lockdown/panels/panel_vault.jpg',
    unlockCostHint: '1000 PTS',
    summary: 'Contains the sealed blast door requiring 3 energized Power Coil Fuses to access the Pack-a-Punch.',
  },
  'MESS HALL & KITCHEN': {
    title: 'MESS HALL & KITCHEN',
    subtitle: 'Cafeteria & Service Wing',
    imageUrl: '/assets/lockdown/panels/panel_mess.jpg',
    unlockCostHint: '1000 PTS',
    summary: 'Houses Double Tap II, active Mystery Box locations, AN-94 Wall Buy, and Signal Relay #2.',
  },
  'EXERCISE COURTYARD': {
    title: 'EXERCISE COURTYARD',
    subtitle: 'Nocturnal Exterior Compound',
    imageUrl: '/assets/lockdown/panels/panel_courtyard.jpg',
    unlockCostHint: '1250 PTS',
    summary: 'Houses Stamin-Up, Vault Fuse #3, and the Helipad Extraction Beacon for the final 75s Holdout.',
  },
  'GENERATOR SUBLEVEL': {
    title: 'GENERATOR SUBLEVEL',
    subtitle: 'Main Power & Turbine Sublevel',
    imageUrl: '/assets/lockdown/panels/panel_generator.jpg',
    unlockCostHint: '1250 PTS',
    summary: 'Flip the Main Power Switch here to energize Perks, Traps, and Vault Fuses. Also houses Signal Relay #3.',
  },
  "WARDEN'S SAFE ROOM": {
    title: "WARDEN'S SAFE ROOM",
    subtitle: 'Breached Hidden Armory',
    imageUrl: '/assets/lockdown/panels/panel_secret.jpg',
    unlockCostHint: 'FRAG BREACH',
    summary: 'Secret vault behind cracked masonry inside Warden’s Office containing the Blundergat Wonder Weapon.',
  },
  "SMUGGLER'S TUNNEL": {
    title: "SMUGGLER'S TUNNEL",
    subtitle: 'Breached Escape Excavation',
    imageUrl: '/assets/lockdown/panels/panel_secret.jpg',
    unlockCostHint: 'FRAG BREACH',
    summary: 'Hidden subterranean contraband cache discovered via explosive breach.',
  },
};

const FILTER_TABS: readonly { id: MapFilterCategory; label: string }[] = [
  { id: 'ALL', label: 'ALL' },
  { id: 'QUEST', label: 'QUEST' },
  { id: 'PERKS', label: 'PERKS' },
  { id: 'WEAPONS', label: 'WEAPONS' },
  { id: 'DOORS', label: 'DOORS' },
];

function getStatusPillForMarker(m: BlueprintMarker): { text: string; toneClass: string } {
  if (m.locked) {
    return { text: 'BOSS LOCK', toneClass: 'bg-[#cc1f1a] text-[#fff8ee]' };
  }
  if (m.kind === 'DOOR') {
    return m.active
      ? { text: 'OPEN', toneClass: 'bg-[#e5a93c] text-[#070505]' }
      : { text: `${m.cost ?? ''} PTS`, toneClass: 'bg-[#f27c1e] text-[#fff8ee]' };
  }
  if (m.kind === 'POWER' || m.kind === 'VAULT' || m.kind === 'PAP') {
    return m.active
      ? { text: 'ONLINE', toneClass: 'bg-[#f4b942] text-[#070505]' }
      : { text: 'OFFLINE', toneClass: 'bg-[#1f1916] text-[#d6c7b9]' };
  }
  if (m.kind === 'RELAY' || m.kind === 'EXTRACT' || m.kind === 'OVERRIDE') {
    return m.active
      ? { text: 'ACTIVE', toneClass: 'bg-[#f4b942] text-[#070505]' }
      : { text: 'LOCKED', toneClass: 'bg-[#1f1916] text-[#d6c7b9]' };
  }
  if (typeof m.cost === 'number' && m.cost > 0) {
    return { text: `${m.cost} PTS`, toneClass: 'bg-[#070505] text-[#f4b942]' };
  }
  return { text: 'READY', toneClass: 'bg-[#f4b942] text-[#070505]' };
}

function buildFallbackObjectives(
  powerOn: boolean,
  fusesCollected: number,
  fusesTotal: number,
  vaultOpen: boolean,
  secretsFound: number,
  secretsTotal: number,
  escapeQuest?: EscapeQuestHudState
): LockdownObjective[] {
  const list: LockdownObjective[] = [
    {
      id: 'obj_power',
      label: 'Restore Facility Power',
      detail: 'Flip main breaker in Generator Sublevel',
      done: powerOn,
      progressText: powerOn ? 'ON' : 'OFF',
    },
    {
      id: 'obj_fuses',
      label: 'Collect 3 Power Coil Fuses',
      detail: 'Find energized fuses across Warden, Infirmary & Yard',
      done: fusesCollected >= fusesTotal,
      progressText: `${fusesCollected}/${fusesTotal}`,
    },
    {
      id: 'obj_vault',
      label: 'Unlock Containment PaP Vault',
      detail: 'Open blast door in Containment Vault',
      done: vaultOpen,
      progressText: vaultOpen ? 'OPEN' : 'LOCKED',
    },
  ];

  if (escapeQuest) {
    const stage = escapeQuest.stage;
    const overrideAndKeyDone =
      escapeQuest.hasMasterKey &&
      stage !== 'LOCKED_VAULT' &&
      stage !== 'READY_FOR_OVERRIDE' &&
      stage !== 'HUNT_KEYKEEPER' &&
      stage !== 'PICKUP_KEY';
    list.push(
      {
        id: 'obj_override_key',
        label: 'Security Override & Master Key',
        detail: "Activate Warden's Override & defeat Keykeeper",
        done: overrideAndKeyDone,
        progressText: escapeQuest.hasMasterKey ? 'KEY CLAIMED' : vaultOpen ? 'READY' : 'LOCKED',
      },
      {
        id: 'obj_relays',
        label: 'Charge 3 Signal Relays',
        detail: 'Feed 12 zombie souls into each relay ring',
        done: escapeQuest.relaysCompleted >= escapeQuest.relaysTotal && escapeQuest.relaysTotal > 0,
        progressText: `${escapeQuest.relaysCompleted}/${escapeQuest.relaysTotal}`,
      },
      {
        id: 'obj_extraction',
        label: 'Courtyard Helipad Extraction',
        detail: 'Hold Courtyard 75s and board chopper',
        done: stage === 'ESCAPED',
        progressText:
          stage === 'EXTRACT_READY'
            ? 'BOARD NOW'
            : stage === 'HOLDOUT'
              ? `${Math.ceil(escapeQuest.holdoutRemaining)}s`
              : stage === 'READY_FOR_EXTRACTION'
                ? 'READY'
                : 'LOCKED',
      }
    );
  }

  list.push({
    id: 'obj_secrets',
    label: 'Discover Hidden Rooms',
    detail: 'Blast cracked walls with grenades',
    done: secretsFound >= secretsTotal,
    progressText: `${secretsFound}/${secretsTotal}`,
  });

  return list;
}

export function BlueprintMapOverlay({
  mapOpen,
  blueprint,
  escapeQuest,
  sectorName,
  powerOn: powerOnProp,
  fusesCollected: fusesCollectedProp,
  fusesTotal: fusesTotalProp,
  vaultOpen: vaultOpenProp,
  secretsFound: secretsFoundProp,
  secretsTotal: secretsTotalProp,
  onClose,
  onUiHover,
  onUiClick,
}: BlueprintMapOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasSizeRef = useRef<{ width: number; height: number }>({ width: 780, height: 540 });
  const fitScaleRef = useRef<number>(0.18);
  const viewportRef = useRef<MapViewportTransform>({ scale: 0.18, offsetX: 0, offsetY: 0 });
  const initializedRef = useRef<boolean>(false);

  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
  });

  const touchStateRef = useRef<{
    mode: 'NONE' | 'PAN' | 'PINCH';
    moved: boolean;
    startX: number;
    startY: number;
    origOffsetX: number;
    origOffsetY: number;
    prevPinchDist: number;
  }>({
    mode: 'NONE',
    moved: false,
    startX: 0,
    startY: 0,
    origOffsetX: 0,
    origOffsetY: 0,
    prevPinchDist: 0,
  });

  const detectedSector =
    sectorName ||
    (blueprint
      ? findSectorAtWorldPoint(
          blueprint.playerX,
          blueprint.playerY,
          blueprint.sectors,
          blueprint.revealedSecretIds
        )?.name
      : undefined) ||
    'CENTRAL ROTUNDA';

  const [filter, setFilter] = useState<MapFilterCategory>('ALL');
  const [selectedSectorName, setSelectedSectorName] = useState<string>(detectedSector);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(null);
  const [hoveredSectorName, setHoveredSectorName] = useState<string | null>(null);
  const [hoveredMarkerId, setHoveredMarkerId] = useState<string | null>(null);
  const [cursorTooltip, setCursorTooltip] = useState<{
    x: number;
    y: number;
    title: string;
    subtitle: string;
  } | null>(null);
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const renderStateRef = useRef({
    blueprint,
    filter,
    hoveredSectorName,
    selectedSectorName,
    hoveredMarkerId,
    selectedMarkerId,
  });
  renderStateRef.current = {
    blueprint,
    filter,
    hoveredSectorName,
    selectedSectorName,
    hoveredMarkerId,
    selectedMarkerId,
  };

  // Sync default selected sector to player's current sector whenever map opens
  useEffect(() => {
    if (mapOpen) {
      setSelectedSectorName(detectedSector);
      setSelectedMarkerId(null);
      setHoveredMarkerId(null);
      setHoveredSectorName(null);
      setCursorTooltip(null);
      initializedRef.current = false;
    }
  }, [mapOpen, detectedSector]);

  const unlockedSet = useMemo(() => {
    if (!blueprint) return new Set<string>(['CENTRAL ROTUNDA', 'NORTH CELLBLOCK A']);
    return new Set<string>(
      blueprint.unlockedSectors && blueprint.unlockedSectors.length > 0
        ? blueprint.unlockedSectors
        : ['CENTRAL ROTUNDA', 'NORTH CELLBLOCK A']
    );
  }, [blueprint]);

  const visibleMarkers = useMemo(() => {
    if (!blueprint) return [];
    return filterBlueprintMarkers(
      blueprint.markers,
      filter,
      blueprint.revealedSecretIds,
      blueprint.sectors
    );
  }, [blueprint, filter]);

  const applyZoom = useCallback(
    (factor: number, focalScreenX?: number, focalScreenY?: number) => {
      if (!blueprint) return;
      const { width, height } = canvasSizeRef.current;
      const baseFit = fitScaleRef.current;
      const minScale = baseFit * 0.96;
      const maxScale = baseFit * 2.8;
      const prev = viewportRef.current;
      const nextScale = Math.max(minScale, Math.min(maxScale, prev.scale * factor));
      const fx = focalScreenX ?? width * 0.5;
      const fy = focalScreenY ?? height * 0.5;
      const worldPt = screenToWorld(fx, fy, prev);
      const rawNext: MapViewportTransform = {
        scale: nextScale,
        offsetX: fx - worldPt.x * nextScale,
        offsetY: fy - worldPt.y * nextScale,
      };
      viewportRef.current = clampMapTransform(
        rawNext,
        width,
        height,
        blueprint.mapWidth,
        blueprint.mapHeight
      );
      setZoomPercent(Math.round((viewportRef.current.scale / baseFit) * 100));
    },
    [blueprint]
  );

  const resetView = useCallback(() => {
    if (!blueprint) return;
    const { width, height } = canvasSizeRef.current;
    const fit = computeFitTransform(width, height, blueprint.mapWidth, blueprint.mapHeight, 24);
    fitScaleRef.current = fit.scale;
    viewportRef.current = fit;
    setZoomPercent(100);
  }, [blueprint]);

  const centerOnPlayer = useCallback(() => {
    if (!blueprint) return;
    const { width, height } = canvasSizeRef.current;
    const targetScale = Math.max(viewportRef.current.scale, fitScaleRef.current * 1.65);
    const raw: MapViewportTransform = {
      scale: targetScale,
      offsetX: width * 0.5 - blueprint.playerX * targetScale,
      offsetY: height * 0.5 - blueprint.playerY * targetScale,
    };
    viewportRef.current = clampMapTransform(
      raw,
      width,
      height,
      blueprint.mapWidth,
      blueprint.mapHeight
    );
    setZoomPercent(Math.round((viewportRef.current.scale / fitScaleRef.current) * 100));
    setSelectedSectorName(detectedSector);
    setSelectedMarkerId(null);
  }, [blueprint, detectedSector]);

  // ResizeObserver + animated 60fps canvas loop while map is open (never tears down on hover!)
  useEffect(() => {
    if (!mapOpen) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const startTs = performance.now();

    const drawCurrentFrame = (now: number) => {
      const state = renderStateRef.current;
      const bp = state.blueprint;
      if (!bp) return;

      const { width, height } = canvasSizeRef.current;
      const fit = computeFitTransform(width, height, bp.mapWidth, bp.mapHeight, 24);
      fitScaleRef.current = fit.scale;

      if (!initializedRef.current) {
        viewportRef.current = fit;
        setZoomPercent(100);
        initializedRef.current = true;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderTacticalPrisonMap(ctx, width, height, bp, {
        viewport: viewportRef.current,
        filter: state.filter,
        hoveredSectorName: state.hoveredSectorName,
        selectedSectorName: state.selectedSectorName,
        hoveredMarkerId: state.hoveredMarkerId,
        selectedMarkerId: state.selectedMarkerId,
        elapsedSec: (now - startTs) / 1000,
      });
      ctx.restore();
    };

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      canvasSizeRef.current = { width: w, height: h };

      const bp = renderStateRef.current.blueprint;
      if (bp) {
        const fit = computeFitTransform(w, h, bp.mapWidth, bp.mapHeight, 24);
        fitScaleRef.current = fit.scale;
        if (initializedRef.current) {
          viewportRef.current = clampMapTransform(
            viewportRef.current,
            w,
            h,
            bp.mapWidth,
            bp.mapHeight
          );
        }
      }

      drawCurrentFrame(performance.now());
    };

    updateSize();
    const ro = new ResizeObserver(() => updateSize());
    ro.observe(container);

    let rafId = 0;
    const tick = (now: number) => {
      drawCurrentFrame(now);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [mapOpen]);

  if (!mapOpen || !blueprint) return null;

  const powerOn = powerOnProp ?? Boolean(blueprint.markers.find((m) => m.kind === 'POWER')?.active);
  const vaultOpen = vaultOpenProp ?? Boolean(blueprint.markers.find((m) => m.kind === 'VAULT')?.active);
  const fusesTotal = fusesTotalProp ?? 3;
  const fusesCollected = fusesCollectedProp ?? (vaultOpen ? fusesTotal : 0);
  const secretsTotal = secretsTotalProp ?? 2;
  const secretsFound = secretsFoundProp ?? blueprint.revealedSecretIds.length;

  const objectives =
    blueprint.objectives && blueprint.objectives.length > 0
      ? blueprint.objectives
      : buildFallbackObjectives(
          powerOn,
          fusesCollected,
          fusesTotal,
          vaultOpen,
          secretsFound,
          secretsTotal,
          escapeQuest
        );

  const selectedMarker = selectedMarkerId
    ? blueprint.markers.find((m) => m.id === selectedMarkerId) ?? null
    : null;

  const activeSectorMeta =
    SECTOR_DOSSIER_META[selectedSectorName] ?? SECTOR_DOSSIER_META['CENTRAL ROTUNDA'];
  const isSelectedUnlocked = unlockedSet.has(selectedSectorName);
  const isSelectedCurrent = selectedSectorName === detectedSector;
  const isSelectedHiddenSecret =
    isSecretSectorName(selectedSectorName) &&
    !isSecretSectorRevealed(selectedSectorName, blueprint.revealedSecretIds);

  // Markers belonging to the currently inspected sector (excluding open doors for cleanliness)
  const sectorContents = blueprint.markers.filter((m) => {
    const markerSec =
      m.sector ??
      findSectorAtWorldPoint(
        m.x,
        m.y,
        blueprint.sectors,
        blueprint.revealedSecretIds,
        true
      )?.name;
    if (markerSec !== selectedSectorName) return false;
    if (m.kind === 'DOOR' && m.active) return false;
    return true;
  });

  const handleCanvasMouseDown = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: sx,
      startY: sy,
      origOffsetX: viewportRef.current.offsetX,
      origOffsetY: viewportRef.current.offsetY,
    };
  };

  const handleCanvasMouseMove = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (dragStateRef.current.active) {
      const dx = sx - dragStateRef.current.startX;
      const dy = sy - dragStateRef.current.startY;
      if (Math.hypot(dx, dy) > 4) {
        dragStateRef.current.moved = true;
      }
      if (dragStateRef.current.moved) {
        const { width, height } = canvasSizeRef.current;
        viewportRef.current = clampMapTransform(
          {
            scale: viewportRef.current.scale,
            offsetX: dragStateRef.current.origOffsetX + dx,
            offsetY: dragStateRef.current.origOffsetY + dy,
          },
          width,
          height,
          blueprint.mapWidth,
          blueprint.mapHeight
        );
        setCursorTooltip(null);
        return;
      }
    }

    const worldPt = screenToWorld(sx, sy, viewportRef.current);
    const hitM = hitTestMarker(worldPt.x, worldPt.y, visibleMarkers, viewportRef.current.scale);
    const hitS = findSectorAtWorldPoint(
      worldPt.x,
      worldPt.y,
      blueprint.sectors,
      blueprint.revealedSecretIds,
      false
    );

    setHoveredMarkerId(hitM ? hitM.id : null);
    setHoveredSectorName(hitS ? hitS.name : null);

    if (hitM) {
      const pill = getStatusPillForMarker(hitM);
      setCursorTooltip({
        x: sx,
        y: sy,
        title: hitM.label,
        subtitle: hitM.detail ? `${pill.text} · ${hitM.detail}` : pill.text,
      });
    } else if (hitS) {
      const openState = unlockedSet.has(hitS.name) ? 'UNLOCKED' : 'LOCKED SECTOR';
      setCursorTooltip({
        x: sx,
        y: sy,
        title: hitS.name,
        subtitle: `${openState} · Click to inspect sector`,
      });
    } else {
      setCursorTooltip(null);
    }
  };

  const inspectAtScreenPoint = (sx: number, sy: number) => {
    const worldPt = screenToWorld(sx, sy, viewportRef.current);

    const hitM = hitTestMarker(worldPt.x, worldPt.y, visibleMarkers, viewportRef.current.scale);
    if (hitM) {
      onUiClick?.();
      setSelectedMarkerId(hitM.id);
      const sec =
        hitM.sector ??
        findSectorAtWorldPoint(
          hitM.x,
          hitM.y,
          blueprint.sectors,
          blueprint.revealedSecretIds,
          false
        )?.name;
      if (sec) setSelectedSectorName(sec);
      return;
    }

    const hitS = findSectorAtWorldPoint(
      worldPt.x,
      worldPt.y,
      blueprint.sectors,
      blueprint.revealedSecretIds,
      false
    );
    if (hitS) {
      onUiClick?.();
      setSelectedSectorName(hitS.name);
      setSelectedMarkerId(null);
    }
  };

  const handleCanvasMouseUp = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    dragStateRef.current.moved = false;
    if (wasMoved || e.button !== 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    inspectAtScreenPoint(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleCanvasTouchStart = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchStateRef.current = {
        mode: 'PAN',
        moved: false,
        startX: t.clientX - rect.left,
        startY: t.clientY - rect.top,
        origOffsetX: viewportRef.current.offsetX,
        origOffsetY: viewportRef.current.offsetY,
        prevPinchDist: 0,
      };
    } else if (e.touches.length >= 2) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      touchStateRef.current = {
        mode: 'PINCH',
        moved: true,
        startX: 0,
        startY: 0,
        origOffsetX: viewportRef.current.offsetX,
        origOffsetY: viewportRef.current.offsetY,
        prevPinchDist: Math.max(1, dist),
      };
    }
  };

  const handleCanvasTouchMove = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (touchStateRef.current.mode === 'PINCH' && e.touches.length >= 2) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const nextDist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const midX = (t0.clientX + t1.clientX) * 0.5 - rect.left;
      const midY = (t0.clientY + t1.clientY) * 0.5 - rect.top;
      if (touchStateRef.current.prevPinchDist > 0 && nextDist > 0) {
        applyZoom(nextDist / touchStateRef.current.prevPinchDist, midX, midY);
      }
      touchStateRef.current.prevPinchDist = Math.max(1, nextDist);
      setCursorTooltip(null);
      return;
    }

    if (touchStateRef.current.mode === 'PAN' && e.touches.length === 1) {
      const t = e.touches[0];
      const sx = t.clientX - rect.left;
      const sy = t.clientY - rect.top;
      const dx = sx - touchStateRef.current.startX;
      const dy = sy - touchStateRef.current.startY;
      if (Math.hypot(dx, dy) >= 10) {
        touchStateRef.current.moved = true;
      }
      if (touchStateRef.current.moved) {
        const { width, height } = canvasSizeRef.current;
        viewportRef.current = clampMapTransform(
          {
            scale: viewportRef.current.scale,
            offsetX: touchStateRef.current.origOffsetX + dx,
            offsetY: touchStateRef.current.origOffsetY + dy,
          },
          width,
          height,
          blueprint.mapWidth,
          blueprint.mapHeight
        );
        setCursorTooltip(null);
      }
    }
  };

  const handleCanvasTouchEnd = (e: ReactTouchEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.touches.length === 1 && touchStateRef.current.mode === 'PINCH') {
      const t = e.touches[0];
      touchStateRef.current = {
        mode: 'PAN',
        moved: true,
        startX: t.clientX - rect.left,
        startY: t.clientY - rect.top,
        origOffsetX: viewportRef.current.offsetX,
        origOffsetY: viewportRef.current.offsetY,
        prevPinchDist: 0,
      };
      return;
    }

    if (e.touches.length === 0) {
      const wasPan = touchStateRef.current.mode === 'PAN';
      const wasMoved = touchStateRef.current.moved;
      const tapX = touchStateRef.current.startX;
      const tapY = touchStateRef.current.startY;
      touchStateRef.current.mode = 'NONE';
      touchStateRef.current.moved = false;
      if (wasPan && !wasMoved) {
        inspectAtScreenPoint(tapX, tapY);
      }
    }
  };

  const handleCanvasWheel = (e: ReactWheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    applyZoom(e.deltaY < 0 ? 1.15 : 0.87, sx, sy);
  };

  const focusMarker = (m: BlueprintMarker) => {
    onUiClick?.();
    setSelectedMarkerId(m.id);
    const { width, height } = canvasSizeRef.current;
    const targetScale = Math.max(viewportRef.current.scale, fitScaleRef.current * 1.45);
    viewportRef.current = clampMapTransform(
      {
        scale: targetScale,
        offsetX: width * 0.5 - m.x * targetScale,
        offsetY: height * 0.5 - m.y * targetScale,
      },
      width,
      height,
      blueprint.mapWidth,
      blueprint.mapHeight
    );
    setZoomPercent(Math.round((viewportRef.current.scale / fitScaleRef.current) * 100));
  };

  return (
    <div
      className="fixed inset-0 z-35 pointer-events-auto flex flex-col items-center justify-center p-2 sm:p-3 lg:p-4 bg-[#050404]/86 backdrop-blur-[2px] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Ironwood Penitentiary Interactive Map"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose?.();
        }
      }}
    >
      {/* Top Centered Beveled BO2 Steel Header Bar */}
      <div className="relative z-30 w-full max-w-[1340px] flex items-center justify-between gap-3 mb-[-6px] px-1 sm:px-2 shrink-0">
        <div
          className="bo2-metal-plate px-4 sm:px-7 py-1.5 border-[3px] border-[#070505] flex items-center gap-3 shadow-[4px_4px_0_#070505]"
          style={{
            boxShadow: '4px 4px 0 #070505, inset 0 0 0 1px rgba(229, 169, 60, 0.45)',
          }}
        >
          <Compass className="w-4 h-4 text-[#f4b942] shrink-0" aria-hidden="true" />
          <span className="font-bo2 text-sm sm:text-lg font-bold uppercase tracking-[0.16em] text-[#f4b942] bo2-hud-shadow leading-none">
            [TAB] — IRONWOOD TACTICAL BLUEPRINT
          </span>
          <span className="hidden md:inline-block px-2 py-0.5 bg-[#f26419] border border-[#070505] font-bo2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#fff8ee] leading-none">
            GAME PAUSED
          </span>
        </div>

        <button
          type="button"
          onMouseEnter={() => onUiHover?.()}
          onClick={() => onClose?.()}
          className="bo2-menu-btn px-3.5 sm:px-5 py-1.5 flex items-center gap-2 font-bo2 text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#f0e8dd] hover:text-white cursor-pointer"
        >
          <span>CLOSE [TAB / ESC]</span>
          <X className="w-4 h-4 text-[#f26419]" aria-hidden="true" />
        </button>
      </div>

      {/* Gritty Dark BO2 Zombies Map Frame */}
      <div className="bo2-metal-plate bg-[#0e0a09]/98 border-[3px] border-[#070505] ring-1 ring-[#5a3b2c] shadow-[10px_10px_0_#070505,0_24px_64px_rgba(0,0,0,0.94)] relative w-full max-w-[1360px] h-[min(88dvh,860px)] max-h-[min(94dvh,calc(100dvh-44px))] flex flex-col sm:grid sm:grid-cols-[1fr_248px] md:grid-cols-[1fr_290px] lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_410px] overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#dc2626] via-[#f26419] to-[#f4b942] z-30 pointer-events-none"
        />
        {/* Left Column: Interactive Top-Down Prison Map */}
        <div className="relative flex flex-col min-h-0 flex-1 border-b-[3px] sm:border-b-0 sm:border-r-[3px] border-[#070505] bg-[#0a0706] overflow-hidden pt-1">
          {/* Top Toolbar: Filters + Zoom/Center Controls */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 bg-[#16100e] border-b-[3px] border-[#070505]">
            <div className="flex flex-wrap items-center gap-1.5">
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onMouseEnter={() => onUiHover?.()}
                    onClick={() => {
                      onUiClick?.();
                      setFilter(tab.id);
                    }}
                    className={`px-2.5 py-1 border-2 border-[#070505] font-bo2 text-xs font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f4b942] text-[#070505] shadow-[2px_2px_0_#070505]'
                        : 'bg-[#261b17] text-[#dcd2c4] hover:bg-[#36251f] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                title="Zoom Out"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  applyZoom(0.84);
                }}
                className="w-7 h-7 flex items-center justify-center bg-[#261b17] hover:bg-[#382720] text-[#efe6d2] border-2 border-[#070505] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <span className="px-2 font-mono-num text-xs font-bold text-[#f4b942] min-w-[44px] text-center">
                {zoomPercent}%
              </span>
              <button
                type="button"
                title="Zoom In"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  applyZoom(1.18);
                }}
                className="w-7 h-7 flex items-center justify-center bg-[#261b17] hover:bg-[#382720] text-[#efe6d2] border-2 border-[#070505] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  centerOnPlayer();
                }}
                className="px-2.5 h-7 flex items-center gap-1 bg-[#f26419] hover:bg-[#f67c33] text-[#fff8ee] border-2 border-[#070505] font-bo2 text-[11px] font-bold uppercase tracking-[0.1em] shadow-[2px_2px_0_#070505] cursor-pointer"
              >
                <Crosshair className="w-3 h-3" aria-hidden="true" />
                <span>YOU</span>
              </button>
              <button
                type="button"
                title="Reset View"
                onMouseEnter={() => onUiHover?.()}
                onClick={() => {
                  onUiClick?.();
                  resetView();
                }}
                className="w-7 h-7 flex items-center justify-center bg-[#261b17] hover:bg-[#382720] text-[#efe6d2] border-2 border-[#070505] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Top-Down Canvas Viewport */}
          <div ref={containerRef} className="relative flex-1 overflow-hidden touch-zone">
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={() => {
                dragStateRef.current.active = false;
                dragStateRef.current.moved = false;
                setHoveredMarkerId(null);
                setHoveredSectorName(null);
                setCursorTooltip(null);
              }}
              onWheel={handleCanvasWheel}
              onTouchStart={handleCanvasTouchStart}
              onTouchMove={handleCanvasTouchMove}
              onTouchEnd={handleCanvasTouchEnd}
              onTouchCancel={handleCanvasTouchEnd}
              className="block w-full h-full touch-zone cursor-grab active:cursor-grabbing"
            />

            {/* Crisp Comic Cursor Hover Tooltip */}
            {cursorTooltip && (
              <div
                className="pointer-events-none absolute z-30 max-w-[260px] px-2.5 py-1.5 bg-[#120d0b]/96 border-2 border-[#070505] shadow-[3px_3px_0_#070505]"
                style={{
                  left: Math.min(
                    Math.max(12, cursorTooltip.x + 14),
                    Math.max(12, canvasSizeRef.current.width - 270)
                  ),
                  top: Math.min(
                    Math.max(12, cursorTooltip.y + 14),
                    Math.max(12, canvasSizeRef.current.height - 64)
                  ),
                }}
              >
                <div className="font-bo2 text-xs font-bold uppercase tracking-[0.12em] text-[#f4b942] leading-tight">
                  {cursorTooltip.title}
                </div>
                <div className="mt-0.5 font-bo2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#efe6d2] leading-tight">
                  {cursorTooltip.subtitle}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Compact Legend Strip */}
          <div className="px-3 py-1.5 bg-[#120d0c] border-t-2 border-[#3a261d] flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bo2 font-bold uppercase tracking-[0.08em] text-[#d6c7b9]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rotate-45 bg-[#f4b942] border border-[#070505] inline-block" />
                PLAYER CONE
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="px-1 bg-[#f27c1e] text-[#fff8ee] border border-[#070505] text-[9px]">
                  750
                </span>
                DOOR COST
              </span>
              <span className="inline-flex items-center gap-1">
                <Flame className="w-3 h-3 text-[#f27c1e]" aria-hidden="true" />
                WALL BUY
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-3.5 h-3.5 bg-[#f4b942] border border-[#070505] text-[#070505] inline-flex items-center justify-center text-[9px]">
                  ?
                </span>
                MYSTERY BOX
              </span>
              <span className="inline-flex items-center gap-1">
                <Radio className="w-3 h-3 text-[#f26419]" aria-hidden="true" />
                SIGNAL RELAY
              </span>
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3 h-3 text-[#cc1f1a]" aria-hidden="true" />
                POWER / EXTRACT
              </span>
            </div>
            <span className="text-[#9e8b7d]">SCROLL TO ZOOM · DRAG TO PAN · CLICK TO INSPECT</span>
          </div>
        </div>

        {/* Right Column: Gritty Dark BO2 Illustrated Sector Dossier + Objectives */}
        <aside className="flex flex-col min-h-0 max-h-[38dvh] sm:max-h-none bg-[#0f0b0a] pt-1 overflow-hidden">
          {/* Sector Comic Dossier */}
          <div className="flex-1 min-h-0 flex flex-col p-3 gap-2.5 overflow-y-auto bo2-map-scroll">
            <section className="border-2 border-[#070505] ring-1 ring-[#4a3126] bg-[#140f0d] shadow-[4px_4px_0_#070505] overflow-hidden shrink-0">
              {/* Gritty Dark-Ember Sector Caption Header */}
              <div className="px-2.5 py-1.5 bg-gradient-to-r from-[#58110c] via-[#8f2910] to-[#b54512] border-b-2 border-[#070505] flex items-center justify-between gap-2 text-xs sm:text-sm font-bo2 font-bold uppercase tracking-[0.12em] text-[#fff8ee] leading-none">
                <span className="truncate drop-shadow-[1px_1px_0_#070505]">
                  {activeSectorMeta.title}
                </span>
                {isSelectedCurrent ? (
                  <span className="px-1.5 py-[2px] bg-[#f4b942] text-[#070505] border border-[#070505] font-mono-num text-[10px] font-bold shrink-0">
                    YOU ARE HERE
                  </span>
                ) : isSelectedUnlocked ? (
                  <span className="px-1.5 py-[2px] bg-[#0e0a09] text-[#f4b942] border border-[#f4b942]/45 font-mono-num text-[10px] font-bold shrink-0">
                    UNLOCKED
                  </span>
                ) : (
                  <span className="px-1.5 py-[2px] bg-[#0e0a09] text-[#ef4444] border border-[#dc2626] font-mono-num text-[10px] font-bold shrink-0">
                    LOCKED · {activeSectorMeta.unlockCostHint}
                  </span>
                )}
              </div>

              {/* Large AI Room Artwork Showcase */}
              <div className="relative h-[130px] lg:h-[168px] xl:h-[192px] w-full overflow-hidden bg-[#090706]">
                <img
                  src={activeSectorMeta.imageUrl}
                  alt={activeSectorMeta.title}
                  draggable={false}
                  className={`w-full h-full object-cover select-none ${
                    isSelectedHiddenSecret
                      ? 'brightness-[0.14] contrast-150 saturate-0'
                      : !isSelectedUnlocked
                        ? 'brightness-[0.46] contrast-115 saturate-50'
                        : 'brightness-[0.98] contrast-105'
                  }`}
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(7,5,5,0.14) 0%, rgba(7,5,5,0.04) 48%, rgba(7,5,5,0.92) 100%)',
                  }}
                />

                {!isSelectedUnlocked && !isSelectedHiddenSecret && (
                  <div className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 bg-[#120d0b]/92 border-2 border-[#f4b942] shadow-[2px_2px_0_#070505] text-[#f4b942] font-bo2 text-[10px] font-bold uppercase tracking-[0.12em]">
                    <Lock className="w-3 h-3 text-[#f27c1e]" aria-hidden="true" />
                    <span>DOOR {activeSectorMeta.unlockCostHint}</span>
                  </div>
                )}

                {isSelectedHiddenSecret && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#070505]/82 bo2-comic-halftone">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#151110] border-2 border-[#070505] text-[#f4b942] font-bo2 text-xs font-bold uppercase tracking-[0.14em]">
                      <Sparkles className="w-3.5 h-3.5 text-[#f27c1e]" aria-hidden="true" />
                      CLASSIFIED SECRET
                    </span>
                  </div>
                )}

                <div className="absolute bottom-0 inset-x-0 px-2.5 py-1.5">
                  <div className="font-bo2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#f4b942]">
                    {activeSectorMeta.subtitle}
                  </div>
                  <p className="text-[11px] leading-snug text-[#efe6d2]/95 line-clamp-2">
                    {activeSectorMeta.summary}
                  </p>
                </div>
              </div>
            </section>

            {/* Selected Marker Highlight Callout */}
            {selectedMarker && (
              <section className="px-2.5 py-2 bg-[#1a1311] border-2 border-[#070505] ring-1 ring-[#f4b942] shadow-[3px_3px_0_#070505] shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bo2 text-xs font-bold uppercase tracking-[0.12em] text-[#f4b942] truncate">
                    {selectedMarker.label}
                  </span>
                  <span
                    className={`px-1.5 py-[1px] font-mono-num text-[10px] font-bold uppercase border border-[#070505] shrink-0 ${
                      getStatusPillForMarker(selectedMarker).toneClass
                    }`}
                  >
                    {getStatusPillForMarker(selectedMarker).text}
                  </span>
                </div>
                {selectedMarker.detail && (
                  <div className="mt-1 font-bo2 text-[11px] font-bold uppercase tracking-[0.06em] text-[#dcd2c4]">
                    {selectedMarker.detail}
                  </div>
                )}
              </section>
            )}

            {/* Gritty Dark BO2 Sector Intel List */}
            <section className="bg-[#15100e] border-2 border-[#070505] ring-1 ring-[#3d2920] p-2.5 shadow-[3px_3px_0_#070505] shrink-0">
              <div className="flex items-center justify-between border-b border-[#34221a] pb-1.5 mb-2">
                <span className="font-bo2 text-xs font-bold uppercase tracking-[0.14em] text-[#f4b942]">
                  SECTOR INTEL ({sectorContents.length})
                </span>
                <span className="font-bo2 text-[10px] font-bold uppercase tracking-[0.08em] text-[#b5a599]">
                  CLICK TO LOCATE
                </span>
              </div>

              {sectorContents.length === 0 ? (
                <div className="py-2 text-xs font-bo2 font-bold uppercase tracking-[0.08em] text-[#8d7d72]">
                  No active stations or unlocked caches in this sector.
                </div>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {sectorContents.map((item) => {
                    const pill = getStatusPillForMarker(item);
                    const isFocused = selectedMarkerId === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onMouseEnter={() => onUiHover?.()}
                          onClick={() => focusMarker(item)}
                          className={`w-full px-2 py-1.5 border border-[#070505] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isFocused
                              ? 'bg-[#f4b942] text-[#070505] ring-1 ring-[#fff8ee]/60'
                              : 'bg-[#1d1512] hover:bg-[#2a1d18] text-[#f0e8dd]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.iconUrl ? (
                              <img
                                src={item.iconUrl}
                                alt=""
                                className="w-4 h-4 object-contain shrink-0"
                              />
                            ) : (
                              <span
                                className="w-3 h-3 border border-[#070505] shrink-0"
                                style={{ backgroundColor: item.color }}
                              />
                            )}
                            <span className="font-bo2 text-xs font-bold uppercase tracking-[0.08em] truncate">
                              {item.label}
                            </span>
                          </div>
                          <span
                            className={`px-1.5 py-[1px] border border-[#070505] font-mono-num text-[10px] font-bold uppercase shrink-0 ${pill.toneClass}`}
                          >
                            {pill.text}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* Dark Charred BO2 OBJECTIVES Checklist */}
            <section className="bg-[#140f0d] border-2 border-[#070505] ring-1 ring-[#4a3126] p-2.5 shadow-[4px_4px_0_#070505] shrink-0">
              <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-[#34221a]">
                <div className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#dc2626]" aria-hidden="true" />
                  <h3 className="font-bo2 text-sm font-bold uppercase tracking-[0.16em] text-[#f4b942] leading-none">
                    OBJECTIVES
                  </h3>
                </div>
                <span className="px-1.5 py-0.5 bg-[#0a0706] border border-[#4a3126] text-[#f4b942] font-mono-num text-[10px] font-bold uppercase leading-none">
                  {objectives.filter((o) => o.done).length}/{objectives.length} DONE
                </span>
              </div>

              {escapeQuest && (
                <div className="mb-2 px-2 py-1 bg-[#0b0807] border border-[#5a3b2c] flex items-center justify-between gap-2">
                  <span className="font-bo2 text-[11px] font-bold uppercase tracking-[0.09em] text-[#f26419] truncate">
                    {escapeQuest.objectiveHeadline}
                  </span>
                  {escapeQuest.hasMasterKey && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-[1px] bg-[#f4b942] text-[#070505] font-bo2 text-[9px] font-bold uppercase shrink-0">
                      <KeyRound className="w-2.5 h-2.5" aria-hidden="true" />
                      KEY
                    </span>
                  )}
                </div>
              )}

              <ul className="flex flex-col gap-1.5">
                {objectives.map((obj) => (
                  <li key={obj.id} className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`w-4 h-4 border border-[#070505] flex items-center justify-center shrink-0 ${
                          obj.done
                            ? 'bg-[#f4b942] text-[#070505]'
                            : 'bg-[#1c1411] border-[#5a3b2c] text-[#f0e8dd]'
                        }`}
                        aria-hidden="true"
                      >
                        {obj.done ? <Check className="w-3 h-3 stroke-[3]" /> : null}
                      </span>
                      <span
                        className={`font-bo2 text-[11px] font-bold uppercase tracking-[0.06em] truncate ${
                          obj.done ? 'text-[#8c7b70] line-through' : 'text-[#f0e8dd]'
                        }`}
                      >
                        {obj.label}
                      </span>
                    </div>
                    {obj.progressText && (
                      <span
                        className={`font-mono-num text-[10px] font-bold uppercase shrink-0 ${
                          obj.done ? 'text-[#f4b942]' : 'text-[#f26419]'
                        }`}
                      >
                        [{obj.progressText}]
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
