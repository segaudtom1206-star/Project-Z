# Contrats Techniques & Plan de Découpage — Project-Z (*Ironblock*)

Ce document est la **référence contractuelle** entre tous les agents (`orchestrator`, `gameplay-dev`, `art-render-dev`, `ui-audio-dev`, `qa-reviewer`).
Toute structure partagée vit en **source de vérité unique** dans [`src/game/types.ts`](src/game/types.ts).

---

## 1. Plan de Découpage Anti-Conflit (`src/game/engine.ts` verrouillé)

> **Règle d'or** : `src/game/engine.ts` (`2 646` lignes après intégration Sprint 2, contre `2 176` après Sprint 1 et `2 486` initialement) est **exclusivement réservé à `orchestrator`**. Aucun sous-agent ne le modifie.

Pour permettre à 3 agents d'avancer **en parallèle sans aucun conflit de merge**, `engine.ts` est progressivement allégé en **coquille d'orchestration** qui délègue à 3 couches totalement disjointes :

```text
                    ┌──────────────────────────────────────────┐
                    │       src/game/types.ts (orchestrator)   │
                    │     Source de vérité des contrats        │
                    └───────┬─────────────┬──────────────┬─────┘
                            │             │              │
       ┌────────────────────▼──┐   ┌──────▼───────────┐  ┌▼──────────────────────┐
       │   gameplay-dev        │   │  art-render-dev  │  │     ui-audio-dev      │
       │  src/game/systems/**  │   │ src/game/render/ │  │  src/components/**    │
       │  src/game/weapons.ts  │   │ lighting/gore/   │  │  src/index.css        │
       │                       │   │ prisonMap.ts     │  │  src/game/audio.ts    │
       │  LOGIQUE PURE (0 DOM) │   │  CANVAS 2D ONLY  │  │  REACT HUD + AUDIO    │
       └────────────┬──────────┘   └────────┬─────────┘  └──────────┬────────────┘
                    │                       │                       │
                    └───────────────────────┼───────────────────────┘
                                            ▼
                     ┌────────────────────────────────────────────┐
                     │    src/game/engine.ts  (orchestrator)      │
                     │  Câblage uniquement (S1-INT-01, S2-INT-01) │
                     └────────────────────────────────────────────┘
```

### Plan d'extraction progressive hors de `src/game/engine.ts`

| Phase | Responsabilité extraite de `engine.ts` | Nouveau module isolé | Propriétaire |
| --- | --- | --- | --- |
| **Sprint 1** | Normalisation des contrôles PC (ZQSD/WASD, Souris, R, F/E, 1-3) | `src/game/systems/controls.ts` | `gameplay-dev` |
| **Sprint 1** | Raycasting instantané (hitscan) + gestion tracers/impacts | `src/game/systems/ballistics.ts` | `gameplay-dev` |
| **Sprint 1** | Palette & helpers DA Comics BO2 (encre, cel-shading, halftone) | `src/game/render/comicStyle.ts` | `art-render-dev` |
| **Sprint 1** | Rendu Comics joueur, zombies, caisses, barils, yeux, douilles | `src/game/render/entitiesRenderer.ts` | `art-render-dev` |
| **Sprint 1** | Rendu Comics Bullet Tracers + Muzzle Flash multi-pointes + FX | `src/game/render/weaponFx.ts` | `art-render-dev` |
| **Sprint 1** | Ressorts Screen Shake caméra + recul HUD couplé 60 FPS | `src/game/render/cameraShake.ts` | `art-render-dev` |
| **Sprint 1** | HUD BO2 (ZQSD, E/F, Perks, Power-Ups, PaP) + nouveaux SFX | `src/components/*`, `src/index.css`, `src/game/audio.ts` | `ui-audio-dev` |
| **Sprint 2** | Barricades destructibles/réparables + Power-Ups temporaires | `src/game/systems/barricades.ts`, `src/game/systems/powerups.ts` | `gameplay-dev` |
| **Sprint 2** | Atouts Perk-a-Cola + Pack-a-Punch + stats PaP | `src/game/systems/perks.ts`, `src/game/systems/packAPunch.ts`, `src/game/weapons.ts` | `gameplay-dev` |
| **Sprint 2** | Rendu barricades/machines/power-ups + passe Comics carte/gore | `src/game/render/interactablesRenderer.ts`, `prisonMap.ts`, `gore.ts`, `lighting.ts` | `art-render-dev` |

---

## 2. Contrats de Données (`src/game/types.ts`)

### 2.1 Unions & Identifiants partagés
| Type | Valeurs | Usage |
| --- | --- | --- |
| `GamePhase` | `'TITLE_MENU' \| 'PLAYING' \| 'PAUSED' \| 'GAME_OVER'` | Cycle de vie moteur & UI |
| `WeaponId` | `'AN_94' \| 'HAMR' \| 'RAY_GUN'` | Armes, audio, HUD, render |
| `ZombieArchetype` | `'SHAMBLER' \| 'RUNNER' \| 'BRUTE'` | IA, rendu Comics, points |
| `CrateKind` | `'WEAPON_HAMR' \| 'WEAPON_RAY_GUN' \| 'AMMO_SUPPLY' \| 'MEDKIT_CRATE'` | Caisses existantes |
| `PerkId` | `'JUGGERNOG' \| 'SPEED_COLA' \| 'DOUBLE_TAP' \| 'STAMIN_UP'` | Atouts Perk-a-Cola |
| `PowerUpKind` | `'MAX_AMMO' \| 'INSTA_KILL' \| 'DOUBLE_POINTS' \| 'NUKE' \| 'CARPENTER'` | Drops zombies |
| `InteractionKind` | `'CRATE' \| 'BARRICADE' \| 'PERK' \| 'PACK_A_PUNCH'` | Style du prompt `[F / E]` |
| `RoundAnimPhase` | `'IDLE' \| 'ENDING' \| 'STARTING'` | Synchro craie BO2 / audio |
| `BarricadeAudioKind` | `'REPAIR_PLANK' \| 'BREAK_PLANK' \| 'FULL_REPAIR'` | SFX barricades |
| `PackAPunchAudioPhase` | `'INSERT' \| 'JINGLE' \| 'READY'` | SFX Pack-a-Punch |

### 2.2 Nouveaux contrats Sprint 1 (ajoutés dans `src/game/types.ts`)
- **Contrôles** : `ControlAction`, `ControlInputState`
- **Raycasting & FX de tir** : `HitscanTracer`, `MuzzleFlashFx`, `RaycastImpact`, `RaycastShotResult`
- **Caméra & Recul** : `CameraShakeState`, `CameraShakeOutput`
- **Rendu** : `PlayerRenderState`, `RenderViewport`
- **Entités BO2 préparées** : `BarricadeEntity`, `PerkMachineEntity`, `PackAPunchMachineEntity`, `PowerUpEntity`, `ActivePowerUp`
- **Extensions rétrocompatibles** :
  - `WeaponRuntimeState` : `packAPunched?: boolean`, `displayName?: string`
  - `Bullet` : `isPackAPunched?: boolean`
  - `NearbyCratePrompt` : `keyHint?: string`, `kind?: InteractionKind`, `progress?: number`
  - `HudSnapshot` : `activePerks?: PerkId[]`, `activePowerUps?: ActivePowerUp[]`, `doublePointsActive?: boolean`, `instaKillActive?: boolean`

---

## 3. Signatures Contractuelles — Sprint 1 (À respecter impérativement)

### 3.1 `gameplay-dev` → `src/game/systems/controls.ts`
Module pur (zéro import DOM/React/Canvas) traduisant des codes clavier (`KeyboardEvent.code`) et états souris en état normalisé + file d'actions ponctuelles.

```ts
import { ControlAction, ControlInputState, GamePhase } from '../types';

export interface ControlsBuffer {
  keysHeld: Set<string>;
  mouseDown: boolean;
  mouseScreenX: number;
  mouseScreenY: number;
  pendingActions: ControlAction[];
}

export function createControlsBuffer(): ControlsBuffer;
export function clearControlsBuffer(buf: ControlsBuffer): void;
export function handleKeyDownCode(buf: ControlsBuffer, code: string, phase: GamePhase): ControlAction | null;
export function handleKeyUpCode(buf: ControlsBuffer, code: string): void;
export function handleMouseButton(buf: ControlsBuffer, button: number, pressed: boolean, phase: GamePhase): void;
export function handleMousePosition(buf: ControlsBuffer, x: number, y: number): void;
export function handleWheelDelta(buf: ControlsBuffer, deltaY: number, phase: GamePhase): ControlAction | null;
export function sampleControlInput(buf: ControlsBuffer): ControlInputState;
export function drainControlActions(buf: ControlsBuffer): ControlAction[];
```
**Règles métier exigées** :
- Déplacement : `KeyW` / `ArrowUp` (haut, correspond à **Z** en AZERTY), `KeyS` / `ArrowDown` (bas), `KeyA` / `ArrowLeft` (gauche, **Q** en AZERTY), `KeyD` / `ArrowRight` (droite), vecteur normalisé (`hypot <= 1`).
- Interactions : **`KeyF` et `KeyE`** émettent tous les deux `INTERACT` à l'appui **et** activent `interactHeld = true` tant qu'au moins une des deux touches est maintenue (pour réparation continue de barricades).
- Rechargement : `KeyR` → `'RELOAD'`. Armes : `Digit1`/`Digit2`/`Digit3`, molette → `'WEAPON_NEXT'` / `'WEAPON_PREV'`. Système : `Escape` → `'PAUSE'`, `KeyM` → `'MUTE'`.

### 3.2 `gameplay-dev` → `src/game/systems/ballistics.ts`
Module pur (zéro import DOM/Canvas/Audio) gérant le **raycasting instantané (hitscan)** pour les armes balistiques (`AN_94`, `HAMR`) et les helpers d'impact géométriques.

```ts
import { FireSource, HitscanTracer, MuzzleFlashFx, RaycastShotResult, WeaponSpec, Zombie } from '../types';
import { TileType } from '../prisonMap';

export interface BallisticsWorld {
  grid: readonly (readonly TileType[])[];
  fires: readonly FireSource[];
  zombies: readonly Zombie[];
}

export interface HitscanShotParams {
  shotId: number;
  playerX: number;
  playerY: number;
  muzzleX: number;
  muzzleY: number;
  angle: number;
  spec: WeaponSpec;
  isPackAPunched: boolean;
  damageMultiplier?: number; // ex. 2.0 Double Tap ou 9999 Insta-Kill
  maxRange?: number;         // défaut ~1400 px
  maxPenetration?: number;   // défaut 1 (2 si HAMR ou PaP)
  seed?: number;
}

export function resolveHitscanShot(world: BallisticsWorld, params: HitscanShotParams): RaycastShotResult;
export function updateHitscanTracers(tracers: HitscanTracer[], dt: number): void;
export function updateMuzzleFlashes(flashes: MuzzleFlashFx[], dt: number): void;
```
**Règles métier exigées** :
- Vérification de l'obstruction entre `(playerX, playerY)` et `(muzzleX, muzzleY)` (impossible de tirer à travers un mur en se collant dessus).
- Intersection rayon-grille (DDA ou pas fin `<= 4 px` sur `isSolidForBullets`) + rayon-cercle sur les barils solides (`f.solidRadius > 0`) pour obtenir la distance maximale libre `wallDist`.
- Intersection exacte rayon-cercle sur tous les zombies vivants à distance `<= wallDist`, triés par distance croissante.
- Support pénétration contrôlée (`maxPenetration`, avec décroissance de dégâts ex. `-30%` par zombie traversé) et détection d'impact centré (`isCritical` si distance perpendiculaire `< z.radius * 0.38`, bonus `×1.35`).
- Retourne un `HitscanTracer` (durée `0.065–0.095 s`, teinte magenta/violet si `isPackAPunched`) et un `MuzzleFlashFx` (durée `0.045–0.075 s`). Ne mute PAS directement `zombies` : renvoie les `impacts` afin que `engine.ts` applique dégâts, gore, points et audio sans couplage circulaire.

### 3.3 `art-render-dev` → `src/game/render/comicStyle.ts`
Helpers visuels **Comics Call of Duty: Zombies** + caches offscreen (0 création de canvas pendant le jeu).

```ts
export const COMIC_PALETTE: {
  readonly ink: string;
  readonly inkDeep: string;
  readonly shadow: string;
  readonly highlightWarm: string;
  readonly crimson: string;
  readonly lava: string;
  readonly gold: string;
  readonly plasma: string;
  readonly papCore: string;
  readonly papGlow: string;
};

export interface ComicRenderContext {
  halftonePattern: CanvasPattern | null;
  hatchPattern: CanvasPattern | null;
}

export function createComicRenderContext(ctx: CanvasRenderingContext2D): ComicRenderContext;
export function strokeComicInk(ctx: CanvasRenderingContext2D, lineWidth?: number, color?: string): void;
export function drawComicPanelVignette(
  ctx: CanvasRenderingContext2D,
  comic: ComicRenderContext,
  viewWidth: number,
  viewHeight: number,
  damageFlash: number,
  lowHpRatio: number,
  elapsed: number
): void;
```

### 3.4 `art-render-dev` → `src/game/render/entitiesRenderer.ts`
Rendu Comics BO2 (traits d'encre épais, cel-shading tranché, hachures) avec culling viewport.

```ts
import { CrateEntity, FireSource, PlayerRenderState, RenderViewport, ShellCasing, Zombie } from '../types';
import { ComicRenderContext } from './comicStyle';

export function renderFirePropsComic(ctx: CanvasRenderingContext2D, fires: readonly FireSource[], vp: RenderViewport): void;
export function renderFireFlamesComic(ctx: CanvasRenderingContext2D, fires: readonly FireSource[], vp: RenderViewport, elapsed: number): void;
export function renderCratesComic(ctx: CanvasRenderingContext2D, crates: readonly CrateEntity[], comic: ComicRenderContext, vp: RenderViewport, elapsed: number): void;
export function renderCasingsComic(ctx: CanvasRenderingContext2D, casings: readonly ShellCasing[], vp: RenderViewport): void;
export function renderZombiesComic(ctx: CanvasRenderingContext2D, zombies: readonly Zombie[], comic: ComicRenderContext, vp: RenderViewport): void;
export function renderZombieEyeGlintsComic(ctx: CanvasRenderingContext2D, zombies: readonly Zombie[], playerX: number, playerY: number, vp: RenderViewport): void;
export function renderPlayerComic(ctx: CanvasRenderingContext2D, player: Readonly<PlayerRenderState>, comic: ComicRenderContext): void;
```

### 3.5 `art-render-dev` → `src/game/render/weaponFx.ts`
Rendu Comics des tirs : **Bullet Tracers** raycastés, projectiles plasma Ray Gun, et **Muzzle Flash** multi-pointes orienté selon le calibre (et variante Pack-a-Punch).

```ts
import { Bullet, HitscanTracer, MuzzleFlashFx, RenderViewport } from '../types';

export function renderHitscanTracersComic(
  ctx: CanvasRenderingContext2D,
  tracers: readonly HitscanTracer[],
  vp: RenderViewport
): void;

export function renderMuzzleFlashesComic(
  ctx: CanvasRenderingContext2D,
  flashes: readonly MuzzleFlashFx[],
  vp: RenderViewport
): void;

export function renderProjectilesComic(
  ctx: CanvasRenderingContext2D,
  bullets: readonly Bullet[],
  vp: RenderViewport,
  elapsed: number
): void;
```

### 3.6 `art-render-dev` → `src/game/render/cameraShake.ts`
Physique autonome de **Screen Shake** et recul HUD couplé (extrait de `engine.ts`), calibrée par arme et par explosion.

```ts
import { CameraShakeOutput, CameraShakeState } from '../types';

export function createCameraShakeState(): CameraShakeState;
export function resetCameraShakeState(state: CameraShakeState): void;
export function addWeaponRecoilImpulse(
  state: CameraShakeState,
  aimAngle: number,
  kick: number,
  traumaAdd: number,
  rollAmp: number,
  hudScale: number,
  fireHeat: number,
  rateIntensity: number,
  rng?: () => number
): void;
export function addExplosionShakeImpulse(
  state: CameraShakeState,
  distToPlayer: number,
  maxRange: number,
  power?: number,
  rng?: () => number
): void;
export function addDamageShakeImpulse(state: CameraShakeState, intensity?: number, rng?: () => number): void;
export function addReloadHudJolt(state: CameraShakeState, phase: 'START' | 'COMPLETE'): void;
export function stepCameraShake(
  state: CameraShakeState,
  baseCamX: number,
  baseCamY: number,
  dt: number,
  rng?: () => number
): CameraShakeOutput;
```

### 3.7 `ui-audio-dev` → `src/game/audio.ts` & `src/components/**`
**Protections absolues** : conserver intacts tous les fichiers de `public/audio/` et `public/assets/aistudio/` et toutes les méthodes publiques actuelles de `HorrorAudio`.

Nouvelles méthodes à ajouter sur `HorrorAudio` (`src/game/audio.ts`) :
```ts
// Extension rétrocompatible (paramètre optionnel isPackAPunched = false)
public playGunshot(weaponId: WeaponId, isPackAPunched?: boolean): void;

// Nouveaux SFX Web Audio synthétisés (routés via masterGain -> compressor)
public playBarricadePlank(kind: BarricadeAudioKind): void;
public playPerkJingle(perkId: PerkId): void;
public playPowerUp(kind: PowerUpKind): void;
public playPackAPunch(phase: PackAPunchAudioPhase): void;
```

Exigences UI (`GameHud.tsx`, `GameModals.tsx`, `TitleOverlay.tsx`, `WeaponSilhouette.tsx`, `src/index.css`) :
- Conserver `recoilRef` intact et sans re-render React à 60 FPS.
- Mettre à jour tous les rappels de contrôles en **`ZQSD / WASD`**, **`F / E`** (réparer / acheter), `R`, `1-3`, `Esc`.
- Afficher les badges **`hud.activePerks`** en bas à gauche (au-dessus/à côté des marques de craie BO2) avec palette dédiée (Juggernog rouge, Speed Cola vert, Double Tap orange, Stamin-Up jaune).
- Afficher les timers **`hud.activePowerUps`** en bas au centre (au-dessus du prompt d'interaction) avec clignotement visuel quand `remaining < 5 s`.
- Supporter `nearbyCrate.keyHint` (défaut `F / E`) et `nearbyCrate.progress` (barre de réparation de barricade) dans le prompt d'interaction.
- Habiller l'arme active quand `activeState.packAPunched === true` (nom `activeState.displayName`, aura/bordure magenta-violet Pack-a-Punch sur le panneau et `WeaponSilhouette`).

---

## 4. Signatures Contractuelles — Sprint 2 (Mécaniques BO2 & Comics Carte/Objets)

> **Compilation stricte active** : `"strict": true` est activé dans `tsconfig.json`. Tout nouveau code Sprint 2 doit passer `npx tsc --noEmit` en mode strict sans `any`.

### 4.1 `gameplay-dev` (`S2-GAME-01`) → `src/game/systems/barricades.ts`
Module pur (0 DOM/Canvas/Audio) gérant les **10 barricades** des portes de cellules Nord (`r = 5`) et Sud (`r = 26`).

```ts
import { BarricadeEntity, BarricadeEvent, NearbyCratePrompt, Zombie } from '../types';

export interface BarricadesState {
  barricades: BarricadeEntity[];
  repairPointsThisWave: number;
  repairCapThisWave: number;
}

export function createBarricadesState(wave?: number): BarricadesState;
export function resetBarricadesForNewWave(state: BarricadesState, wave: number): void;
export function getNearestBarricade(
  state: Readonly<BarricadesState>,
  playerX: number,
  playerY: number,
  maxDist?: number
): BarricadeEntity | null;
export function getBarricadePrompt(
  barricade: Readonly<BarricadeEntity> | null,
  repairPointsRemaining: number
): NearbyCratePrompt | null;
export function updateBarricades(
  state: BarricadesState,
  playerX: number,
  playerY: number,
  interactHeld: boolean,
  zombies: Zombie[],
  dt: number
): BarricadeEvent[];
export function repairAllBarricades(state: BarricadesState): BarricadeEvent[];
export function resolveBarricadeCollisionForZombie(
  barricades: readonly BarricadeEntity[],
  z: Zombie
): boolean; // retourne true si le zombie est bloqué contre une barricade intacte (planks > 0)
```
**Règles métier exigées** :
- **10 emplacements exacts** (`TILE_SIZE = 52`, `maxPlanks = 6`, `planks = 6` au départ) :
  - Nord (`y = 5.5 * TILE_SIZE`, `orientation: 'H'`, `sector: 'NORTH CELLBLOCK A'`) : `x = 13.5, 17.5, 22.0 (width 104), 26.5, 30.5` × `TILE_SIZE` (`width = 52`, `height = 18` pour les simples).
  - Sud (`y = 26.5 * TILE_SIZE`, `orientation: 'H'`, `sector: 'SOUTH CELLBLOCK B'`) : mêmes abscisses `x = 13.5, 17.5, 22.0 (width 104), 26.5, 30.5` × `TILE_SIZE`.
- **Réparation joueur** : à portée `<= 82 px` d'une barricade avec `planks < maxPlanks` et `interactHeld === true`, remplit `repairProgress` en `0.72 s` par planche ; récompense `+10 pts` tant que `repairPointsThisWave < repairCapThisWave` (plafond BO2 : `Math.min(150, 40 + wave * 10)`). Émet `PLANK_REPAIRED`.
- **Destruction zombie** : un zombie côté cellule qui atteint une barricade avec `planks > 0` est retenu et arrache 1 planche toutes les `1.15 s` (`0.75 s` pour `BRUTE`). Émet `PLANK_BROKEN`. Une fois `planks === 0`, les zombies franchissent librement la brèche.
- **Carpenter** : `repairAllBarricades` remet toutes les barricades à `maxPlanks` et émet les événements appropriés.

### 4.2 `gameplay-dev` (`S2-GAME-01`) → `src/game/systems/powerups.ts`
Module pur (0 DOM/Canvas/Audio) gérant les **5 Power-Ups BO2** (*Max Ammo*, *Insta-Kill*, *Double Points*, *Nuke*, *Carpenter*).

```ts
import { ActivePowerUp, PowerUpEntity, PowerUpEvent, PowerUpKind } from '../types';

export interface PowerUpsState {
  drops: PowerUpEntity[];
  active: ActivePowerUp[];
  dropsThisWave: number;
  maxDropsPerWave: number;
  lastDroppedKind: PowerUpKind | null;
  nextDropId: number;
}

export function createPowerUpsState(): PowerUpsState;
export function resetPowerUpsForNewWave(state: PowerUpsState): void;
export function trySpawnPowerUpOnKill(
  state: PowerUpsState,
  x: number,
  y: number,
  wave: number,
  rng?: () => number
): PowerUpEvent | null;
export function updatePowerUps(
  state: PowerUpsState,
  playerX: number,
  playerY: number,
  dt: number
): PowerUpEvent[];
export function getPointsMultiplier(state: Readonly<PowerUpsState>): 1 | 2;
export function isInstaKillActive(state: Readonly<PowerUpsState>): boolean;
export function getActivePowerUpsSnapshot(state: Readonly<PowerUpsState>): ActivePowerUp[];
```
**Règles métier exigées** :
- Proba de drop sur kill : `~7%` (`0.07`), max `4` drops par manche, évite deux fois de suite le même `PowerUpKind`.
- Durée au sol d'un drop : `24 s` (`maxLife = 24`). Rayon de ramassage : `34 px`.
- Durées actives : `INSTA_KILL` = `30 s`, `DOUBLE_POINTS` = `30 s` (rafraîchies à `30 s` si ramassées à nouveau).
- Effets instantanés signalés par `PICKED_UP` (`engine.ts` exécute l'effet monde/points) : `MAX_AMMO`, `NUKE` (`+400 pts` + tue les zombies vivants), `CARPENTER` (`+200 pts` + `repairAllBarricades`).

### 4.3 `gameplay-dev` (`S2-GAME-02`) → `src/game/weapons.ts`, `src/game/systems/perks.ts`, `src/game/systems/packAPunch.ts`
Modules purs (0 DOM/Canvas/Audio).

1. **`src/game/weapons.ts`** : conserver `WEAPON_ORDER` et `WEAPONS` intacts, et ajouter :
```ts
export const PACK_A_PUNCH_WEAPONS: Record<WeaponId, WeaponSpec>;
export function getEffectiveWeaponSpec(id: WeaponId, packAPunched?: boolean): WeaponSpec;
```
   - `AN_94` → `ACTUATED NEUTRALIZER 94000` (`magSize: 50`, `maxReserve: 450`, `damage: 72`, `reloadTime: 1.5`, `bulletLightRgb: [217, 70, 239]`)
   - `HAMR` → `SLDG HAMR` (`magSize: 125`, `maxReserve: 625`, `damage: 84`, `reloadTime: 2.45`, `shakeKick: 8.4`, `bulletLightRgb: [217, 70, 239]`)
   - `RAY_GUN` → `PORTER'S X2 RAY GUN` (`magSize: 40`, `maxReserve: 200`, `damage: 260`, `splashDamage: 210`, `splashRadius: 145`, `reloadTime: 1.9`, `bulletLightRgb: [232, 70, 210]`)

2. **`src/game/systems/perks.ts`** :
```ts
import { NearbyCratePrompt, PerkId, PerkMachineEntity, PerkModifiers } from '../types';

export interface PerksState {
  machines: PerkMachineEntity[];
  owned: PerkId[];
}

export function createPerksState(): PerksState;
export function getNearestPerkMachine(
  state: Readonly<PerksState>,
  playerX: number,
  playerY: number,
  maxDist?: number
): PerkMachineEntity | null;
export function getPerkPrompt(
  state: Readonly<PerksState>,
  machine: Readonly<PerkMachineEntity> | null,
  points: number
): NearbyCratePrompt | null;
export function tryPurchasePerk(
  state: PerksState,
  machine: Readonly<PerkMachineEntity>,
  points: number
): { ok: true; perkId: PerkId; cost: number; bannerText: string } | { ok: false; reason: 'ALREADY_OWNED' | 'INSUFFICIENT_POINTS'; message: string };
export function computePerkModifiers(owned: readonly PerkId[]): PerkModifiers;
```
   - **4 machines aux coordonnées vérifiées (`TILE_SIZE = 52`)** :
     - `JUGGERNOG` (`2 500 pts`, `#ef4444`, `[239, 68, 68]`) : `x = 10.6 * TILE_SIZE, y = 7.5 * TILE_SIZE` → `maxHp = 250`
     - `SPEED_COLA` (`3 000 pts`, `#22c55e`, `[34, 197, 94]`) : `x = 33.4 * TILE_SIZE, y = 7.5 * TILE_SIZE` → `reloadTimeMult = 0.5`
     - `DOUBLE_TAP` (`2 000 pts`, `#f97316`, `[249, 115, 22]`) : `x = 33.4 * TILE_SIZE, y = 24.5 * TILE_SIZE` → `fireIntervalMult = 0.78`, `damageMult = 1.5`
     - `STAMIN_UP` (`2 000 pts`, `#facc15`, `[250, 204, 21]`) : `x = 10.6 * TILE_SIZE, y = 24.5 * TILE_SIZE` → `moveSpeedMult = 1.2`

3. **`src/game/systems/packAPunch.ts`** :
```ts
import { NearbyCratePrompt, PackAPunchEvent, PackAPunchMachineEntity, WeaponId, WeaponRuntimeState } from '../types';

export const PACK_A_PUNCH_COST = 5000;

export function createPackAPunchMachine(): PackAPunchMachineEntity;
export function isNearPackAPunch(
  machine: Readonly<PackAPunchMachineEntity>,
  playerX: number,
  playerY: number,
  maxDist?: number
): boolean;
export function getPackAPunchPrompt(
  machine: Readonly<PackAPunchMachineEntity>,
  activeWeapon: Readonly<WeaponRuntimeState>,
  points: number
): NearbyCratePrompt | null;
export function interactPackAPunch(
  machine: PackAPunchMachineEntity,
  activeWeapon: WeaponRuntimeState,
  points: number
): { ok: true; event: PackAPunchEvent } | { ok: false; message: string };
export function updatePackAPunch(
  machine: PackAPunchMachineEntity,
  weapons: Record<WeaponId, WeaponRuntimeState>,
  dt: number
): PackAPunchEvent[];
```
   - Emplacement vérifié : `x = 28.5 * TILE_SIZE, y = 11.6 * TILE_SIZE, width = 54, height = 42` (Rotonde Centrale Nord-Est, `accentColor: '#d946ef'`, `accentRgb: [217, 70, 239]`).
   - Cycle : `IDLE` → insertion (`5 000 pts`, `UPGRADING` `3.2 s`) → `READY` (`12 s` pour récupérer avec `F`/`E`, sinon `AUTO_RETURNED` automatique dans l'inventaire pour éviter tout softlock). À la récupération, `packAPunched = true`, `displayName = spec.name`, `ammoInMag = spec.magSize`, `ammoReserve = spec.maxReserve`.

### 4.4 `art-render-dev` (`S2-ART-01`) → `src/game/render/interactablesRenderer.ts`, `prisonMap.ts`, `gore.ts`, `lighting.ts`
1. **`src/game/render/interactablesRenderer.ts`** :
```ts
import {
  BarricadeEntity,
  PackAPunchMachineEntity,
  PerkMachineEntity,
  PowerUpEntity,
  RenderViewport,
} from '../types';
import { ComicRenderContext } from './comicStyle';

export function renderBarricadesComic(
  ctx: CanvasRenderingContext2D,
  barricades: readonly BarricadeEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport
): void;

export function renderPerkMachinesComic(
  ctx: CanvasRenderingContext2D,
  machines: readonly PerkMachineEntity[],
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void;

export function renderPackAPunchComic(
  ctx: CanvasRenderingContext2D,
  machine: Readonly<PackAPunchMachineEntity>,
  comic: ComicRenderContext,
  vp: RenderViewport,
  elapsed: number
): void;

export function renderMachineEmissivesComic(
  ctx: CanvasRenderingContext2D,
  perks: readonly PerkMachineEntity[],
  pap: Readonly<PackAPunchMachineEntity>,
  vp: RenderViewport,
  elapsed: number
): void;

export function renderPowerUpsComic(
  ctx: CanvasRenderingContext2D,
  powerUps: readonly PowerUpEntity[],
  vp: RenderViewport,
  elapsed: number
): void;
```
2. **`src/game/lighting.ts`** : Ajouter un paramètre **optionnel** en fin de `renderLighting(..., extraBeacons?: readonly BeaconLight[])` pour illuminer les machines Perk-a-Cola, Pack-a-Punch et Power-Ups au sol (100 % rétrocompatible avec l'appel existant dans `engine.ts`).
3. **`src/game/prisonMap.ts` & `src/game/gore.ts`** : Appliquer la passe Direction Artistique **Comics BO2** (contours encrés noirs épais sur murs/piliers/tables/barreaux, contrastes renforcés, éclaboussures/mares/gibs à contours encrés sombres) sans casser aucune signature exportée ni `TILE_SIZE` / `grid` / `segments`.

---

## 5. Points d'entrée & API de `src/game/engine.ts` (Verrouillé)

- Constructeur : `new IronblockEngine(canvas, { onHudUpdate, onRecoilFrame })`
- Méthodes publiques : `destroy()`, `startNewGame()`, `resumeGame()`, `pauseGame()`, `togglePause()`, `toggleMute()`, `selectWeapon(id)`.
- **Modules Sprint 1 branchés (`S1-INT-01` DONE)** :
  - `src/game/systems/controls.ts` (entrées clavier/souris/molette ZQSD + `F`/`E`, `interactHeld`)
  - `src/game/systems/ballistics.ts` (raycasting hitscan `AN_94`/`HAMR`, tracers & muzzle flashes, alimenté par `damageMultiplier`)
  - `src/game/render/comicStyle.ts`, `entitiesRenderer.ts`, `weaponFx.ts`, `cameraShake.ts` (rendu Comics BO2 complet + ressorts caméra/HUD 60 FPS)
  - `src/game/audio.ts` (`playGunshot(id, isPackAPunched)` câblé)
- **Modules Sprint 2 branchés (`S2-INT-01` DONE)** :
  - `src/game/systems/barricades.ts` (`createBarricadesState`, `resetBarricadesForNewWave`, `resolveBarricadeCollisionForZombie` + garde mêlée `isSegmentBlockedByBarricade`, `updateBarricades` avec `interactHeld`, `repairAllBarricades`, `getNearestBarricade`/`getBarricadePrompt`)
  - `src/game/systems/powerups.ts` (`createPowerUpsState`, `resetPowerUpsForNewWave`, `trySpawnPowerUpOnKill`, `updatePowerUps` pour `MAX_AMMO` / `INSTA_KILL` / `DOUBLE_POINTS` / `NUKE` / `CARPENTER`, `getPointsMultiplier`, `isInstaKillActive`, `getActivePowerUpsSnapshot`)
  - `src/game/systems/perks.ts` (`createPerksState`, `getNearestPerkMachine`, `getPerkPrompt`, `tryPurchasePerk`, `computePerkModifiers` : Juggernog `250 HP` + heal `+150`, Speed Cola `0.5×` reload, Double Tap II `0.78×` cadence / `1.5×` dégâts, Stamin-Up `1.2×` vitesse)
  - `src/game/systems/packAPunch.ts` & `src/game/weapons.ts` (`createPackAPunchMachine`, `isNearPackAPunch`, `getPackAPunchPrompt`, `interactPackAPunch`, `updatePackAPunch`, `PACK_A_PUNCH_WEAPONS` & `getEffectiveWeaponSpec` sur tirs/reloads/caisses/munitions)
  - Priorité d'interaction `[F / E]` unifiée (`PACK_A_PUNCH > PERK > CRATE > BARRICADE` endommagée) et `HudSnapshot` complet (`activePerks`, `activePowerUps`, `doublePointsActive`, `instaKillActive`, `nearbyCrate`)
  - `src/game/render/interactablesRenderer.ts` (`renderBarricadesComic`, `renderPerkMachinesComic`, `renderPackAPunchComic`, `renderMachineEmissivesComic`, `renderPowerUpsComic`), `src/game/lighting.ts` (`extraBeacons` via `beaconBuffer` réutilisable) et SFX Sprint 2 (`playBarricadePlank`, `playPerkJingle`, `playPowerUp`, `playPackAPunch`)
- **Sprint 3 — Audio BO2 Zombies HD, Spatialisation & Mixer (`S3-AUDIO-01` & `S3-INT-01` DONE)** :
  - `IronblockEngine` expose désormais `setAudioMixer(partial: Partial<AudioMixerSettings>)` et `resetAudioMixer()` consommés par `App.tsx` / `GameModals.tsx` et reflétés dans `HudSnapshot.audioMixer`.
  - `HorrorAudio` (`src/game/audio.ts`) : bus séparés (`musicBus`, `sfxBus`, `voxBus`, `reverbSendBus` → `ConvolverNode` prison béton `2.35 s`), persistance `localStorage` (`ironblock_audio_mixer_v1`), spatialisation stéréo + atténuation distance + occlusion murale lowpass (`hasLineOfSight` sur `map.grid`), bruits de pas joueur & zombies (`playPlayerStep`, `playZombieStep`), 35+ vocalisations zombies (`playZombieVocal` : `AMB`/`TAUNT`/`SPRINT`/`BEHIND`/`ATTACK`/`DEATH`/`ELEC`), `playZombieMeleeSwing`, `playWallImpact`, `playShellBounce`, `playPowerUpSpawn`, `playPurchaseDeny`, `playPackAPunchDeny`, `playGameOver()`, `startGameAmbience()`, `playDogRoundStart/End()` et `playMysteryBox()` pré-câblés.
  - Documentation des assets manquants (jingles musicaux Perk-a-Cola `.sabs`) dans `AUDIO_MISSING.txt` ; `0` erreur 404 garantie.

---

## 6. Contrats Sprint 4 (4 Workers Parallèles — 0 Chevauchement)

### 6.1 `S4-GAME-01` (`gameplay-dev` #1) → `weapons.ts`, `systems/mysteryBox.ts`, `systems/perks.ts`, `systems/powerups.ts`, `systems/packAPunch.ts`
- **`src/game/weapons.ts`** : 7 armes BO2 (`M1911`, `MP5`, `REMINGTON_870`, `AN_94`, `HAMR`, `RAY_GUN`, `BLUNDERGAT`) + 7 variantes PaP (*Mustang & Sally*, *MP115 Kollider*, *Refitted-870 MCS*, *Actuated Neutralizer 94000*, *SLDG HAMR*, *Porter's X2 Ray Gun*, *The Sweeper*) + `createInitialWeaponsState(): Record<WeaponId, WeaponRuntimeState>` (`M1911` débloquée uniquement).
- **`src/game/systems/mysteryBox.ts`** : `MYSTERY_BOX_COST = 950`, `FIRE_SALE_BOX_COST = 10`, `createMysteryBoxState(customSpots?)`, `getNearestMysteryBox`, `getMysteryBoxPrompt`, `interactMysteryBox(state, spot, points, loadout, fireSaleActive, rng?)`, `updateMysteryBox(state, dt, fireSaleActive, rng?)` (Teddy Bear après 4–8 tirages hors Fire Sale → remboursement & relocalisation).
- **`src/game/systems/perks.ts`** : ajout `QUICK_REVIVE` (`500 pts`, `requiresPower: false`, `usesRemaining: 3`), verrou `powerOn` sur les 4 autres Perks, `consumeQuickReviveOnDown(state): boolean`, `computePerkModifiers` étendu (`sprintSpeedMult`, `staminaDurationMult`, `hasQuickRevive`).
- **`src/game/systems/powerups.ts`** : ajout `'FIRE_SALE'` (`30 s`), `isFireSaleActive(state)`, `forceSpawnPowerUp(state, kind, x, y)`.
- **`src/game/systems/packAPunch.ts`** : support paramètre optionnel `powerOn = true` sur `getPackAPunchPrompt` et `interactPackAPunch`.

### 6.2 `S4-GAME-02` (`gameplay-dev` #2) → `systems/controls.ts`, `systems/ballistics.ts`, `systems/combatTools.ts`, `systems/mapProgression.ts`, `systems/waveDirector.ts`
- **`src/game/systems/controls.ts`** : `KeyV`/Clic droit (`'KNIFE'`), `KeyG` maintien (`grenadeCooking`) + relâchement (`'GRENADE_THROW'`), `ShiftLeft`/`ShiftRight` (`sprinting`).
- **`src/game/systems/ballistics.ts`** : `resolveMultiPelletHitscanShot(params)` (`pelletCount` pour `REMINGTON_870` & `BLUNDERGAT`), rétrocompatible avec `resolveHitscanShot`.
- **`src/game/systems/combatTools.ts`** : `StaminaState` (`createStaminaState`, `updateStamina`), `performKnifeSlash` (`150` dmg, `+130` pts kill), `GrenadesState` (`createGrenadesState`, `restockGrenadesForNewWave`, `startCookingGrenade`, `updateGrenadeCooking`, `throwCookedGrenade`, `updateGrenades`, `shouldBecomeCrawler`).
- **`src/game/systems/mapProgression.ts`** : data-driven `MapProgressionState` (`5` portes achetables `750`–`1 250 pts`, `PowerSwitch`, `ElectricTrap` `1 000 pts` / `25 s`), `applyDoorsToGrid`, prompts & interactions.
- **`src/game/systems/waveDirector.ts`** : `createWaveDirectorState`, `isDogRoundWave` (manche 5 puis toutes les 5–6 manches), `configureWave`, `rollZombieSpawnSpec` (inclut `HELLHOUND`).

### 6.3 `S4-ART-01` (`art-render-dev`) → `prisonMap.ts`, `lighting.ts`, `render/entitiesRenderer.ts`, `render/interactablesRenderer.ts`, `render/weaponFx.ts`
- `prisonMap.ts` : exporter `rebuildOccluderSegments(grid)` + nouveaux wall-buys (`WEAPON_MP5`, `WEAPON_REMINGTON_870`, `WEAPON_AN_94`, `WEAPON_HAMR`, `WEAPON_RAY_GUN`).
- `lighting.ts` : paramètre optionnel `options?: { powerOn?: boolean; dogRoundFog?: number; lightningFlash?: number; nukeFlash?: number }`.
- `entitiesRenderer.ts` : `HELLHOUND`, `isCrawler`, `isBurning`, joueur 7 armes + `isDowned`/`isSprinting`, caisses multi-armes.
- `interactablesRenderer.ts` : `QUICK_REVIVE`, état `powerOn`, `FIRE_SALE`, `renderDoorsComic`, `renderPowerSwitchComic`, `renderElectricTrapComic`, `renderMysteryBoxComic`.
- `weaponFx.ts` : `renderKnifeSlashesComic`, `renderGrenadesComic`, muzzle flashes 7 armes.

### 6.4 `S4-UI-01` (`ui-audio-dev`) → `audio.ts`, `GameHud.tsx`, `WeaponSilhouette.tsx`, `GameModals.tsx`, `index.css`
- `audio.ts` : routage `ambienceAudio` via Web Audio `GainNode` pour volume ambiant bien audible, Nuke massif (`S4-FX-01`), SFX 7 armes + PaP, couteau, grenades, portes, Power Switch, piège électrique, Hellhounds, Teddy Bear, Quick Revive, Fire Sale (0 URL inexistante).
- `WeaponSilhouette.tsx` & UI : 7 silhouettes, loadout 2 slots, flash blanc plein écran Nuke, hitmarker, indicateurs directionnels dégâts, grenades + cuisson, jauge sprint, `Last Stand`, `POWER ON/OFF`, `FIRE_SALE`.

- Compilateur : **`"strict": true` activé dans `tsconfig.json`** (`S2-ARCH-01` DONE). `npx tsc --noEmit` et `npm run build` validés à 0 erreur après `S4-INT-01`.

---

## 7. Contrats Sprint 5 — Grande Carte `76×54` (*Ironwood Penitentiary v2*), Quête 3 Fusibles PaP, Zones Cachées & Blueprint `Tab`

### 7.1 Source de vérité géométrique (`src/game/mapLayout.ts`)
- Export `IRONWOOD_COLS = 76`, `IRONWOOD_ROWS = 54`, `IRONWOOD_TILE_SIZE = 52`, `IRONWOOD_WIDTH`, `IRONWOOD_HEIGHT`, `createIronwoodV2Layout()`.
- Contient `playerStart`, `sectors` (8 secteurs + 2 salles secrètes), `doors` (`10` portes), `secretWalls` (`2` murs fissurés), `secretStashes` (`2` caches secrètes), `fuses` (`3` fusibles), `vaultDoor`, `powerSwitch`, `electricTraps` (`2` pièges), `packAPunchPos`, `perks` (`5`), `mysteryBoxSpots` (`4`), `barricades` (`21`), `spawns` (`21`), `crates` (`7`), `fires` (`13`), `sparks` (`5`).

### 7.2 Workers Sprint 5 (0 chevauchement)
- **`S5-MAP-01` (`prisonMap.ts`)** : étend `TileType` (`FLOOR_YARD`, `FLOOR_OFFICE`, `FLOOR_GENERATOR`, `WALL_CRACKED`), génère `mapCanvas` `76×54`, exporte `patchMapCanvasTiles(mapCanvas, grid, tiles)`.
- **`S5-GAME-01` (`controls.ts`, `mapProgression.ts`, `barricades.ts`, `perks.ts`, `mysteryBox.ts`, `packAPunch.ts`)** : `Tab` (`mapOpen`), systèmes branchés sur `IRONWOOD_V2_LAYOUT`, `applyProgressionToGrid`, `tryBlastSecretWalls`, `getNearestSecretStash`/`tryClaimSecretStash`, `getNearestFuse`/`tryCollectFuse` (ouvre `vaultDoor` à `3/3`), `isNearLockedVaultDoor`, `updateElectricTraps` multi-pièges.
- **`S5-ART-01` (`interactablesRenderer.ts`, `entitiesRenderer.ts`, `lighting.ts`)** : `renderSecretWallsComic`, `renderSecretStashesComic`, `renderFusesComic`, `renderVaultDoorComic`, `renderElectricTrapsComic`, éclairage nocturne extérieur Courtyard.
- **`S5-UI-01` (`BlueprintMapOverlay.tsx`, `GameHud.tsx`, `GameModals.tsx`, `audio.ts`, `index.css`)** : Blueprint `Tab`, pill Fusibles & Secrets, `playSecretWallBreak`, `playFusePickup`, `playVaultUnlock`, `playSecretStash`.
- Compilateur & Assets : `npx tsc --noEmit` (0 erreur), `vite build` (OK) et audit `162/162` URLs audio + `7/7` assets protégés validés après `S5-INT-01`.

---

## 8. Contrats Sprint 6 — *LOCKDOWN : Ironwood Penitentiary*

### 8.1 Assets IA, Police & Géométrie (`public/assets/lockdown/*`, `public/fonts/AgencyFB-Bold.ttf`, `mapLayout.ts`)
- Police locale `AgencyFB-Bold.ttf` enregistrée via `@font-face` (`'Agency FB'`) dans `src/index.css`.
- Assets IA traités dans `public/assets/lockdown/` : `logo_lockdown.png`, `comic_map_prison.jpg`, `blood_overlay_screen.png`, `ui_metal_grunge.jpg`, 6 textures carte `256×256`, 6 icônes `icons/perk_*.png`, 6 icônes `icons/pu_*.png`, 4 sprites `props/*.png`.
- `IRONWOOD_V2_LAYOUT` (`mapLayout.ts`) étendu avec `props: MapPropEntity[]` et `graffiti: WallGraffitiEntity[]` (8 graffitis craie/sang).

### 8.2 Modules Sprint 6
- **`S6-MAP-01` (`prisonMap.ts`, `render/mapPropsRenderer.ts`)** : `loadLockdownMapTextures`, `rebakeMapCanvas`, encrage `#070505` + ombres SE `7px`, `renderMapGroundPropsComic`, `renderMapSolidPropsComic`.
- **`S6-GAME-01` (`systems/barricades.ts`, `systems/mapProgression.ts`)** : `resolveBarricadeCollisionForPlayer` (blocage permanent joueur même à `0/6` planches), `resolvePropsCollision`, `getUnlockedSectors`, `getLockdownObjectives`.
- **`S6-UI-HUD-01` & `S6-UI-SCREENS-01`** : Rebranding **`LOCKDOWN — Ironwood Penitentiary`**, suppression barre de PV, sang progressif + gouttes sous `34 %` PV, HUD BO2 métal usé, Pause 2 colonnes, Game Over BO2 + scoreboard, Carte Comics `Tab` à cases dévoilées + Objectifs/Intel, `playUiHover` / `playUiClick`.
- Compilateur & Assets : `tsc.cmd --noEmit` (0 erreur, `strict: true`, zéro `any`), `vite.cmd build` (OK), 100 % URLs sur disque (0 erreur 404), 7/7 assets protégés intacts.

---

## 9. Contrats Sprint 7 — HUD Maquette BO2, Éclairages Clignotants, Difficulté 3/6 Coups & Boss Manche 20+

### 9.1 Assets IA & Lumières (`public/assets/lockdown/*`, `types.ts`, `mapLayout.ts`)
- Nouveaux assets IA détourés : `survivor_portrait_bo2.png` (`160×160`) et `score_splatter_bo2.png` (`480×140`).
- Nouveaux contrats dans `types.ts` : `ZombieArchetype` étendu (`'WARDEN' | 'ELECTRO_WARDEN'`), `BossProjectile`, `BossHudState`, `FlickerLightFixture`, `lockedByBossId` sur Perks / Mystery Box / Pack-a-Punch, `activeBosses` & `lockedMachinesCount` sur `HudSnapshot`.
- `IRONWOOD_V2_LAYOUT` enrichi avec 14 `flickerLights` et palette BO2 unifiée (accents cyan supprimés sur `crate_mp5`, `stash_tunnel`, `graf_gen_live`).

### 9.2 Modules Sprint 7
- **`S7-DIFF-01` (`waveDirector.ts`, `perks.ts`, `mysteryBox.ts`, `packAPunch.ts`)** : `computeBaseZombieHp` exponentiel (`×1.11` dès R10), `getBossSpawnsForWave`, `createBossSpawnSpec`, Juggernog `215 HP` vs `36 dmg` (`3/6` coups), `tryUnlockPerkMachine`, `tryUnlockMysteryBoxSpot`, `tryUnlockPackAPunch`.
- **`S7-ART-01` (`lighting.ts`, `entitiesRenderer.ts`, `interactablesRenderer.ts`)** : `renderFlickerLights` raycasté (`FLUORESCENT` + `EMERGENCY_RED`), rendu `WARDEN` / `ELECTRO_WARDEN` + `renderBossProjectilesComic`, `renderBossLockChains` sur machines cadenassées.
- **`S7-HUD-01` & `S7-SCREENS-01`** : HUD fidèle maquette BO2 100 % Anglais sans couleurs hors-thème, `BossHealthBars`, balles individuelles, icônes blanches équipement, chevrons `.bo2-perk-shield`, SFX Boss (`playBossSpawn`, `playBossSlam`, `playBossHelmetBreak`, `playBossShockBolt`, `playMachineLockdown`).
- Compilateur & Assets : `tsc.cmd --noEmit` (0 erreur, `strict: true`, zéro `any`), `vite.cmd build` (OK), `191/191` URLs sur disque (0 erreur 404), `7/7` assets protégés intacts.

---

## 10. Contrats Sprint 8 — Quête d'Évasion, Carte Planche BD, Tutoriel & Mode Infini

### 10.1 Contrats & Assets (`types.ts`, `mapLayout.ts`, `public/assets/lockdown/*`)
- Nouveaux contrats dans `types.ts` : `'VICTORY'` dans `GamePhase`, `'OVERRIDE_CONSOLE' | 'MASTER_KEY' | 'SIGNAL_RELAY' | 'EXTRACTION_BEACON'` dans `InteractionKind`, `EscapeQuestStage`, `OverrideConsoleEntity`, `MasterKeyDropEntity`, `SignalRelayEntity`, `ExtractionBeaconEntity`, `EscapeQuestHudState`, `isKeykeeper?: boolean` sur `Zombie`, marqueurs `'OVERRIDE' | 'KEY' | 'RELAY' | 'EXTRACT'` dans `BlueprintMarker`, et champs `escapeQuest`, `runElapsedSec`, `bestEscapeSec`, `hasEscaped` sur `HudSnapshot`.
- `IRONWOOD_V2_LAYOUT` (`mapLayout.ts`) étendu avec `overrideConsole`, 3 `signalRelays` (*Infirmary*, *Mess Hall*, *Generator*) et `extractionBeacon` (*Courtyard*).
- 9 illustrations IA traitées sur disque : `victory_escape_comic.jpg` (`1600×900`) et `panels/panel_{spawn,generator,infirmary,vault,warden,mess,courtyard,secret}.jpg` (`640×400`).

### 10.2 Modules & Persistance Sprint 8
- **`S8-QUEST-01` (`systems/escapeQuest.ts`, `systems/mapProgression.ts`)** : `createEscapeQuestState`, `syncEscapeQuestWithVault`, `isNearOverrideConsole` / `getOverrideConsolePrompt` / `tryActivateOverrideConsole`, `spawnMasterKeyDrop` / `isNearMasterKeyDrop` / `getMasterKeyPrompt` / `tryPickupMasterKey`, `getNearestInteractableRelay` / `getSignalRelayPrompt` / `tryActivateSignalRelay` / `recordSoulKillNearRelays`, `isNearExtractionBeacon` / `getExtractionBeaconPrompt` / `tryStartExtractionHoldout` / `tryConfirmExtraction` / `updateExtractionHoldout`, `buildEscapeQuestHudState`, et `getLockdownObjectives(state, escapeQuest?)`.
- **`S8-ART-01` (`render/interactablesRenderer.ts`, `lighting.ts`)** : `renderOverrideConsoleComic`, `renderMasterKeyDropComic`, `renderSignalRelaysComic`, `renderExtractionBeaconComic`, plus `extractionHoldout` & `extractionBeamPos` sur `LightingRenderOptions` (strobe d'alarme rouge + projecteur hélico).
- **`S8-MAP-UI-01` (`BlueprintMapOverlay.tsx`, `GameHud.tsx`, `index.css`)** : planche BD `.bo2-comic-sheet` / `.bo2-comic-caption-bar`, SVG `ComicArrowsOverlay`, checklist `OBJECTIVES` + `MAP LEGEND`, bannière extraction cour & tags HUD `ENDLESS MASTER` / `MASTER KEY` / `RELAYS`.
- **`S8-MENU-AUDIO-01` & `S8-INT-01` (`TitleOverlay.tsx`, `GameModals.tsx`, `audio.ts`, `engine.ts`, `App.tsx`)** : `BeginnerTutorialDialog` (`HOW TO PLAY`, 4 onglets), écran `VICTORY` + `continueEndlessAfterEscape()` (`5 Perks` + `Max Ammo` + `+5 000 pts`), persistance `localStorage` `'lockdown_escape_record_v1'`, et 6 SFX synthétisés (`playKeyPickup`, `playSoulAbsorb`, `playRelayComplete`, `playExtractionSiren`, `playChopperApproach`, `playVictoryFanfare`).
- Compilateur & Assets : `tsc.cmd --noEmit` (0 erreur, `strict: true`, zéro `any`), `vite.cmd build` (OK), `200/200` URLs statiques vérifiées sur disque (0 erreur 404), `7/7` assets protégés intacts.

---

## 11. Contrats Sprint 9 — Map Interactive `[TAB]` & Lanceur

### 11.1 Contrats & Contrôles (`types.ts`, `systems/controls.ts`, `engine.ts`)
- `ControlAction` étendu avec `'TOGGLE_MAP'` sur appui `Tab` pendant `'PLAYING'`.
- `BlueprintMarker['kind']` étendu avec `'WEAPON'` (Wall Buys) et champs optionnels `sector`, `detail`, `iconUrl`, `locked`.
- `BlueprintSnapshot` étendu avec `tileCols`, `tileRows`, `tileSize`, `tileGrid` (sanitizé sans spoiler sur `WALL_CRACKED` ni sur les chambres secrètes intactes), `activeRelayInfo`, et `extractionPad`.
- `IronblockEngine` expose `toggleMap()` et `closeMap()`, gèle `updatePlaying` et coupe tir/molette pendant `mapOpen === true`.

### 11.2 Moteur Plan Top-Down, UI & Lanceur (`tacticalMapRenderer.ts`, `BlueprintMapOverlay.tsx`, `LOCKDOWN.exe`)
- **`render/tacticalMapRenderer.ts`** : `MapFilterCategory`, `MapViewportTransform`, `computeFitTransform`, `clampMapTransform`, `worldToScreen`, `screenToWorld`, `filterBlueprintMarkers`, `hitTestMarker`, `findSectorAtWorldPoint`, `renderTacticalPrisonMap` avec cache hors-écran `76×54`, portes, marqueurs cliquables, cône joueur et boussole.
- **`components/BlueprintMapOverlay.tsx`** : layout 2 colonnes (plan interactif zoom/pan/survol/filtres + fiche secteur BD illustrée avec inventaire cliquable et `OBJECTIVES`).
- Compilateur & Assets : `tsc.cmd --noEmit` (0 erreur, `strict: true`, zéro `any`), `vite.cmd build` (OK), `LOCKDOWN.exe` à jour sur `dist/`, `200/200` URLs statiques sur disque et `7/7` assets protégés intacts.

---

## 12. Contrats Sprint 10 — Multijoueur Co-op P2P 4 Joueurs

### 12.1 Contrats Types & Pathfinding (`types.ts`, `prisonMap.ts`, `waveDirector.ts`)
- `InteractionKind` étendu avec `'REVIVE'`, `Bullet` avec `ownerPeerId?: string`, `BlueprintSnapshot` avec `extraPlayers?: BlueprintPlayerMarker[]`.
- Nouveaux contrats Co-op dans `types.ts` : `NetworkRole` (`'SOLO' | 'COOP_HOST' | 'COOP_CLIENT'`), `CoOpConnectionStatus`, `CoOpLobbyPlayer`, `CoOpLobbyState`, `CoOpPlayerHud`, `CoOpTeammateRenderState`, et champs HUD (`networkRole`, `roomCode`, `coopPlayers`, `isSpectating`, `spectatingTargetName`, `bleedoutRatio`).
- `computeMultiSourceFlowField(grid, targets, outDist)` dans `prisonMap.ts` ; `configureWave(state, waveNum, playerCount = 1, rng = Math.random)` dans `waveDirector.ts`.

### 12.2 Protocole, Transport & Simulation (`net/coopProtocol.ts`, `net/coopTransport.ts`, `net/coopSimHelpers.ts`, `engine.ts`)
- **`net/coopProtocol.ts`** : `COOP_SLOT_COLORS`, `generateRoomCode()`, `formatRoomCode()`, `roomCodeToPeerId()`, `isCoOpWireMessage()`, `CoOpInputPacket`, `CoOpSerializedPlayer`, `CoOpSerializedZombie`, `CoOpWorldSnapshot`, `CoOpNetEvent`, `CoOpWireMessage`.
- **`net/coopTransport.ts`** : `CoOpTransport` sur `PeerJS` (`peerjs`) avec ICE STUN Google, max 4 slots, gestion `HOST`/`JOIN`/`KICK`/`START_MATCH` et reconnexion/déconnexion propre.
- **`engine.ts` (`IronblockEngine`)** : méthodes publiques `hostCoOpRoom`, `joinCoOpRoom`, `launchCoOpMatch`, `kickCoOpPlayer`, `leaveCoOpLobby`, `leaveCoOpMatch`, `getCoOpLobbyState`, plus `EngineCallbacks.onLobbyUpdate`.
- Compilateur & Audits Sprint 10 : `tsc.cmd --noEmit` (0 erreur, `strict: true`, zéro `any`), `vite.cmd build` (`dist/` généré), `35/35` `/assets/lockdown/*` URLs statiques vérifiées sur disque.
