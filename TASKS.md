# Tableau de Suivi des Tâches — Project-Z (*Ironblock*)

> **Règle de suivi** : Chaque agent met à jour le statut de son ticket dès qu'il commence (`IN_PROGRESS`), soumet (`REVIEW`) ou termine (`DONE` après `npx tsc --noEmit`).
> **Règle anti-conflit** : Aucun chevauchement de `Fichiers cibles` entre deux tickets actifs. Seul `orchestrator` modifie `src/game/engine.ts` et `src/game/types.ts`.

## Légende des statuts
- `TODO` : Prêt à être pris en charge (ou en attente de dépendance indiquée).
- `IN_PROGRESS` : En cours d'exécution par l'agent assigné.
- `REVIEW` : Code prêt et compilé (`npx tsc --noEmit`), en attente d'intégration `engine.ts` ou de validation QA.
- `DONE` : Validé et clôturé.
- `BUG` : Anomalie consignée par `qa-reviewer`, à corriger par l'agent propriétaire.

---

## Sprint 1 — Fondations Parallèles (Feeling Raycast, DA Comics BO2, HUD & Audio BO2)

> **Parallélisme garanti (0 conflit)** : Les 3 tickets `S1-GAME-01`, `S1-ART-01` et `S1-UI-01` peuvent tourner **simultanément** dans 3 onglets distincts. Aucun ne touche `src/game/engine.ts` ni `src/game/types.ts` (déjà préparés par `orchestrator`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S1-ARCH-01` | `orchestrator` | `GDD.md`, `CONTRACTS.md`, `src/game/types.ts`, `TASKS.md` | **DONE** | Audit vision vs existant, plan de découpage anti-conflit de `engine.ts`, ajout des contrats partagés rétrocompatibles dans `types.ts` et lancement Sprint 1. |
| `S1-GAME-01` | `gameplay-dev` | `src/game/systems/controls.ts`, `src/game/systems/ballistics.ts` | **DONE** | **Contrôles PC + Raycasting instantané** : (1) Créer `controls.ts` pur (0 DOM) gérant ZQSD/WASD/Flèches, Souris 360°+tir, `R`, **`F` et `E`** (appui court + `interactHeld` pour réparation), `1-3`/molette, `Esc`/`M`. (2) Créer `ballistics.ts` pur implémentant `resolveHitscanShot` (raycasting instantané murs/barils/zombies triés par distance, blocage canon contre mur, pénétration contrôlée, critique centré, génération `HitscanTracer` & `MuzzleFlashFx`) + `updateHitscanTracers` / `updateMuzzleFlashes`. Conformité stricte aux signatures §3.1–3.2 de `CONTRACTS.md` et `npx tsc --noEmit` OK. *(Intégré via `S1-INT-01`.)* |
| `S1-ART-01` | `art-render-dev` | `src/game/render/comicStyle.ts`, `src/game/render/entitiesRenderer.ts`, `src/game/render/weaponFx.ts`, `src/game/render/cameraShake.ts` | **DONE** | **Direction Artistique Comics BO2 + FX Tir + Screen Shake** : (1) `comicStyle.ts` : palette sombre/saturée, traits d'encre noirs épais, motif halftone & hachures pré-calculés offscreen (0 création canvas en boucle), vignette comic. (2) `entitiesRenderer.ts` : rendu Comics BO2 (contours encrés + cel-shading) du joueur (AN-94/HAMR/Ray Gun + PaP), zombies (`SHAMBLER`/`RUNNER`/`BRUTE` + yeux), caisses, barils/flammes et douilles avec culling viewport. (3) `weaponFx.ts` : rendu Comics des `HitscanTracer`, projectiles plasma et **Muzzle Flash** multi-pointes calibré par arme (et variante magenta/violet PaP). (4) `cameraShake.ts` : ressorts Screen Shake + recul HUD couplé extraits proprement. Conformité §3.3–3.6 de `CONTRACTS.md` et `npx tsc --noEmit` OK. *(Intégré via `S1-INT-01`.)* |
| `S1-UI-01` | `ui-audio-dev` | `src/components/GameHud.tsx`, `src/components/GameModals.tsx`, `src/components/TitleOverlay.tsx`, `src/components/WeaponSilhouette.tsx`, `src/index.css`, `src/game/audio.ts` | **DONE** | **HUD Comics BO2 + Extensions Audio BO2** : (1) UI : libellés contrôles `ZQSD / WASD` et `F / E`, style Comics BO2 renforcé (contours encrés/charred), support dans `GameHud.tsx` de `activePerks` (badges bas-gauche), `activePowerUps` (timers bas-centre clignotants `< 5 s`), `nearbyCrate.keyHint` & `progress` (jauge réparation), et habillage Pack-a-Punch sur l'arme active + `WeaponSilhouette` (sans toucher `recoilRef`). (2) `audio.ts` : étendre `playGunshot(weaponId, isPackAPunched?)` (couche laser PaP par-dessus les WAV AN-94/HAMR existants) et ajouter `playBarricadePlank`, `playPerkJingle`, `playPowerUp`, `playPackAPunch`. Ne jamais toucher aux fichiers de `public/audio/` ni `public/assets/aistudio/`. Conformité §3.7 de `CONTRACTS.md` et `npx tsc --noEmit` OK. *(Intégré via `S1-INT-01`.)* |
| `S1-INT-01` | `orchestrator` | `src/game/engine.ts`, `CONTRACTS.md`, `GDD.md` | **DONE** | Brancher `controls.ts`, `ballistics.ts`, `comicStyle.ts`, `entitiesRenderer.ts`, `weaponFx.ts` et `cameraShake.ts` dans `src/game/engine.ts`, supprimer le code inline remplacé (`2 486 → 2 176` lignes) et valider `tsc --noEmit` + `vite build` (0 erreur). |
| `S1-QA-01` | `qa-reviewer` | `TASKS.md` | **DONE** | Passe QA validée (`npx tsc --noEmit`, `npm run build`, `npm run dev` navigateur) : écran titre + audio, ZQSD/WASD, interactions `F`/`E`, hitscan AN-94/HAMR (tracers, muzzle flash multi-pointes, screen shake, impacts) + Ray Gun plasma, rendu Comics BO2 fluide 60 FPS, transitions manches audio, Pause/Game Over + Play Again, 0 erreur console et 0 erreur 404 `/audio/*` & `/assets/aistudio/*`. |

---

## Sprint 2 — Mécaniques BO2 Zombies Complètes (Parallèle : 3 tickets 0 conflit)

> **Parallélisme garanti (0 conflit)** : Les 3 tickets `S2-GAME-01`, `S2-GAME-02` et `S2-ART-01` peuvent tourner **simultanément** dans 3 onglets distincts. Aucun ne touche `src/game/engine.ts` ni `src/game/types.ts` (déjà préparés par `orchestrator` avec `"strict": true`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S2-ARCH-01` | `orchestrator` | `tsconfig.json`, `src/game/types.ts`, `CONTRACTS.md`, `TASKS.md` | **DONE** | Activation de `"strict": true` dans `tsconfig.json` (0 erreur), ajout des contrats d'événements/modificateurs Sprint 2 dans `types.ts` et figeage des signatures §4.1–4.4 dans `CONTRACTS.md`. |
| `S2-GAME-01` | `gameplay-dev` | `src/game/systems/barricades.ts`, `src/game/systems/powerups.ts` | **DONE** | **Barricades + Power-Ups BO2** : (1) `barricades.ts` pur : 10 barricades sur brèches Nord/Sud (`r=5` & `r=26`), démontage par zombies, blocage collision tant que `planks > 0`, réparation planche par planche (`interactHeld`, `+10 pts` plafonné par manche), `repairAllBarricades` (Carpenter) et prompt `[F / E]`. (2) `powerups.ts` pur : table de drop 5 Power-Ups (*Max Ammo*, *Insta-Kill* 30s, *Double Points* 30s, *Nuke*, *Carpenter*), vie au sol `24 s`, ramassage joueur, helpers multiplicateur/Insta-Kill. Conformité §4.1–4.2 de `CONTRACTS.md` + `npx tsc --noEmit` strict OK. *(Intégré via `S2-INT-01`.)* |
| `S2-GAME-02` | `gameplay-dev` | `src/game/systems/perks.ts`, `src/game/systems/packAPunch.ts`, `src/game/weapons.ts` | **DONE** | **Perk-a-Cola + Pack-a-Punch** : (1) `weapons.ts` : `PACK_A_PUNCH_WEAPONS` (*Actuated Neutralizer 94000*, *SLDG HAMR*, *Porter's X2 Ray Gun*) et `getEffectiveWeaponSpec`. (2) `perks.ts` pur : 4 machines aux coordonnées vérifiées (`JUGGERNOG`, `SPEED_COLA`, `DOUBLE_TAP`, `STAMIN_UP`), achat sans doublon, `computePerkModifiers`, prompts. (3) `packAPunch.ts` pur : machine Rotonde NE (`5 000 pts`), cycle `IDLE → UPGRADING (3.2s) → READY (12s / auto-return)`, prompts. Conformité §4.3 de `CONTRACTS.md` + `npx tsc --noEmit` strict OK. *(Intégré via `S2-INT-01`.)* |
| `S2-ART-01` | `art-render-dev` | `src/game/render/interactablesRenderer.ts`, `src/game/prisonMap.ts`, `src/game/gore.ts`, `src/game/lighting.ts` | **DONE** | **DA Comics Carte/Gore + Rendu Barricades/Machines/Power-Ups** : (1) `interactablesRenderer.ts` : rendu Comics BO2 (encrage épais, cel-shading, culling) des barricades (0–6 planches), 4 machines Perks, machine Pack-a-Punch, émissifs machines et 5 Power-Ups lumineux flottants (clignotement `< 5 s`). (2) Passe Comics BO2 (encrage/contrastes) sur `prisonMap.ts` et `gore.ts` sans changer `grid`/`TILE_SIZE`/`segments`. (3) Paramètre optionnel `extraBeacons?: readonly BeaconLight[]` dans `lighting.ts`. Conformité §4.4 de `CONTRACTS.md` + `npx tsc --noEmit` strict OK. *(Intégré via `S2-INT-01`.)* |
| `S2-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/App.tsx`, `GDD.md`, `CONTRACTS.md` | **DONE** | Câblage complet dans `engine.ts` (`2 646` lignes) et `INITIAL_HUD` (`src/App.tsx`) : barricades (collision zombie, garde mêlée, `interactHeld`, points/SFX), 5 Power-Ups (`trySpawnPowerUpOnKill`, `INSTA_KILL`, `DOUBLE_POINTS`, `MAX_AMMO`, `NUKE`, `CARPENTER`), 4 Perk-a-Cola (`PerkModifiers`, `JUGGERNOG` +150/250 HP, jingles), Pack-a-Punch (`IDLE → UPGRADING → READY/AUTO_RETURNED`, `getEffectiveWeaponSpec`, PaP FX/SFX), priorité `[F / E]` (`PACK_A_PUNCH > PERK > CRATE > BARRICADE`), render layers 3/4/5 + `beaconBuffer`, et `HudSnapshot` Sprint 2. Validé avec `npx tsc --noEmit` et `npm run build` (0 erreur). |
| `S2-QA-01` | `qa-reviewer` | `TASKS.md` | **DONE** | Passe QA navigateur manuelle validée par l'utilisateur : barricades (10 brèches destructibles/réparables), 5 Power-Ups, 4 Perk-a-Cola, Pack-a-Punch (cycle complet + 3 armes améliorées), DA Comics carte/gore/éclairage, 0 erreur console/réseau et fluidité 60 FPS confirmés. |

---

## Sprint 3 — Audio BO2 Zombies HD, Spatialisation, Réverbération Prison & Mixer

> **Sources préservées** : Le dossier `audio/` reste intact comme archive source ; seuls les sons exploités sont extraits (`.sabl` → PCM 48 kHz `.wav`) ou copiés dans `public/audio/bo2/`. Aucun asset protégé existant (`public/audio/bo2_round_*.mp3`, `public/assets/aistudio/*`, `src/assets/images/*`) n'a été altéré.

| ID | Agent | Fichiers cibles | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S3-AUDIO-01` | `ui-audio-dev` / `orchestrator` | `public/audio/bo2/*`, `AUDIO_MISSING.txt`, `src/game/types.ts`, `src/game/audio.ts` | **DONE** | **Extraction `.sabl` + Moteur Audio Spatial BO2** : Extraction de 159 fichiers (`52.82 MB`) vers `public/audio/bo2/` (armes AN-94/HAMR/Ray Gun + mécas/impacts/douilles, 35+ vocalisations zombies + attaques/morts, pas humains/zombies, ambiance *Nacht Der Untoten*, *Round Start/Over*, *Game Over* + rire, annonceur Power-Ups Richtofen, *Mystery Box*, *Dog Round* pré-câblés). Bus mixer (`music`, `sfx`, `vox`, `reverb` via `ConvolverNode` prison 2.35s) + spatialisation stéréo/distance + occlusion murale lowpass (`hasLineOfSight` sur `map.grid`) + cœur HP bas + `AUDIO_MISSING.txt` (jingles Perks `.sabs`), 0 erreur 404. |
| `S3-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/components/GameModals.tsx`, `src/components/GameHud.tsx`, `src/App.tsx`, `src/index.css` | **DONE** | **Câblage Moteur & Panneau Audio Pause** : Panneau de contrôle audio BO2 dans la modale Pause (`Master`, `Ambience & Music`, `Weapons & SFX`, `Zombies & Announcer`, `Prison Reverb` + `Reset` persistés en `localStorage`), position listener + occlusion murale, bruits de pas joueur & zombies avec réverbération prison, spatialisation des impacts/douilles/barricades/Power-Ups/PaP/voix zombies (`BEHIND`, `TAUNT`, `SPRINT`, `ATTACK`, `DEATH`, `ELEC`), `playGameOver()`, `roundEndWindow` ajusté à `mus_zombie_round_over.wav`, fix jauge low-ammo PaP dans `GameHud.tsx`. Validé avec `npx tsc --noEmit` + `npm run build` (0 erreur). |
| `S3-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | **Passe QA Audio Navigateur** : Validée manuellement par l'utilisateur — qualité audio, mixer Pause, réverbération prison & occlusion murale, bruits de pas, voix zombies, armes/impacts, transitions de manche, annonceur Power-Ups et Game Over (0 erreur console / 0 erreur 404). *(Feedback noté pour Sprint 4 : `S4-FX-01` impact audio + flash écran Nuke.)* |

---

## Sprint 4 — Arsenal BO2, Mystery Box, Hellhounds, Portes/Power, Couteau/Grenades & Nuke Polish

> **Parallélisme garanti (0 conflit)** : Les 4 workers `S4-GAME-01`, `S4-GAME-02`, `S4-ART-01` et `S4-UI-01` travaillent simultanément sur des fichiers strictement exclusifs. Aucun ne modifie `src/game/engine.ts`, `src/App.tsx` ni `src/game/types.ts`.

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S4-ARCH-01` | `orchestrator` | `src/game/types.ts`, `CONTRACTS.md`, `TASKS.md`, `GDD.md` | **DONE** | Définition complète des contrats stricts Sprint 4 (`7` armes, Mystery Box, Hellhounds, Portes/Power/Piège Électrique, Quick Revive Solo, Couteau/Grenades/Crawlers/Sprint, `Hitmarker`, `NukeFlash`) + feuille de route Sprint 5 (*Grande Carte & Zones Cachées*). |
| `S4-GAME-01` | `gameplay-dev` | `src/game/weapons.ts`, `src/game/systems/mysteryBox.ts`, `src/game/systems/perks.ts`, `src/game/systems/powerups.ts`, `src/game/systems/packAPunch.ts` | **DONE** | **Arsenal 7 armes + Mystery Box + Quick Revive Solo + Fire Sale** : `M1911` (→ *Mustang & Sally*), `MP5`, `Remington 870`, `AN-94`, `HAMR`, `Ray Gun`, `Blundergat` (→ *The Sweeper*), Mystery Box (`950 pts` / `10 pts` Fire Sale, roulette, Teddy Bear + téléportation), 5e Perk `QUICK_REVIVE` (sans courant, 3 achats solo), verrou `powerOn` sur Perks/PaP, `FIRE_SALE` & `forceSpawnPowerUp`. *(Intégré via `S4-INT-01`.)* |
| `S4-GAME-02` | `gameplay-dev` | `src/game/systems/controls.ts`, `src/game/systems/ballistics.ts`, `src/game/systems/combatTools.ts`, `src/game/systems/mapProgression.ts`, `src/game/systems/waveDirector.ts` | **DONE** | **Couteau, Grenades, Crawlers, Sprint, Portes/Power/Piège & Hellhounds** : Touches `V`/Clic droit (couteau `+130 pts`), `G` (cuisson grenade + rebonds + Crawlers), `Shift` (sprint/endurance), hitscan multi-plombs, 5 portes achetables data-driven + `PowerSwitch` + `ElectricTrap`, et `waveDirector.ts` (manches Hellhounds toutes les 5–6 manches). *(Intégré via `S4-INT-01`.)* |
| `S4-ART-01` | `art-render-dev` | `src/game/render/entitiesRenderer.ts`, `src/game/render/interactablesRenderer.ts`, `src/game/render/weaponFx.ts`, `src/game/lighting.ts`, `src/game/prisonMap.ts` | **DONE** | **DA Comics Sprint 4 + Éclairage dynamique** : `rebuildOccluderSegments(grid)`, nouveaux wall-buys `MP5`/`Remington`/`AN-94`, rendu `HELLHOUND`, `isCrawler`, `isBurning`, portes de prison, `PowerSwitch`, `ElectricTrap`, `MysteryBox` (+ Teddy Bear), couteau/grenades, brume + éclairs Dog Round et surtension `nukeFlash`. *(Intégré via `S4-INT-01`.)* |
| `S4-UI-01` | `ui-audio-dev` | `src/game/audio.ts`, `src/components/GameHud.tsx`, `src/components/WeaponSilhouette.tsx`, `src/components/GameModals.tsx`, `src/index.css` | **DONE** | **Audio Nuke massif + Ambiance boostée + HUD Sprint 4** : Ambiance *Nacht Der Untoten* routée via Web Audio `GainNode` (`2.55×`), Nuke massif (`S4-FX-01`) + flash blanc plein écran HUD, SFX 7 armes/couteau/grenades/portes/Power/piège/Hellhounds (0 erreur 404), loadout 2 slots, hitmarker, indicateur directionnel dégâts, barre sprint, grenades, `Last Stand` & 7 silhouettes SVG. *(Intégré via `S4-INT-01`.)* |
| `S4-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/App.tsx` | **DONE** | Intégration complète dans `engine.ts` et `App.tsx` (2-slot loadout `M1911`, doors + `rebuildOccluderSegments` + `computeFlowField` + filtrage des spawns accessibles, Power Switch, Piège Électrique, Mystery Box + Teddy Bear + Fire Sale, Quick Revive Last Stand `4.5 s`, couteau/grenades/Crawlers/sprint, hitscan multi-plombs, Mustang & Sally explosif, Dog Rounds + Max Ammo, Nuke flash blanc + flammes). Validé par `tsc --noEmit`, `vite build` et audit 162/162 fichiers audio (0 erreur). |
| `S4-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur validée par l'utilisateur + 3 correctifs post-QA appliqués (`wall-buys` MP5/Remington/AN-94 fixés directement sur les murs en plaques craie BO2, suppression du silence initial des clips d'achat `purchase_accept.wav` pour cha-ching instantané, et boucle sonore spatialisée continue + arcs électriques sur le Piège Électrique actif). |

---

## Sprint 5 — Grande Carte `76×54` (*Ironwood Penitentiary v2*), Quête 3 Fusibles PaP, Zones Cachées & Blueprint `Tab`

> **Parallélisme garanti (0 conflit)** : Source de vérité unique dans `src/game/mapLayout.ts`, puis 4 workers simultanés sans chevauchement (`S5-MAP-01`, `S5-GAME-01`, `S5-ART-01`, `S5-UI-01`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S5-ARCH-01` | `orchestrator` | `src/game/types.ts`, `src/game/mapLayout.ts`, `CONTRACTS.md`, `TASKS.md`, `GDD.md` | **DONE** | Contrats Sprint 5 (`WALL_CRACKED`, caches secrètes, 3 fusibles, porte Vault PaP, Blueprint `Tab`) et source géométrique unique `IRONWOOD_V2_LAYOUT` (`76×54` tuiles, 8 secteurs + 2 salles secrètes). |
| `S5-MAP-01` | `art-render-dev` | `src/game/prisonMap.ts` | **DONE** | Refonte `76×54` tuiles depuis `mapLayout.ts`, nouvelles tuiles Comics (`FLOOR_YARD`, `FLOOR_OFFICE`, `FLOOR_GENERATOR`, `WALL_CRACKED`), `patchMapCanvasTiles` lors des destructions explosives, 21 barricades/spawns, 13 feux. |
| `S5-GAME-01` | `gameplay-dev` | `src/game/systems/controls.ts`, `src/game/systems/mapProgression.ts`, `src/game/systems/barricades.ts`, `src/game/systems/perks.ts`, `src/game/systems/mysteryBox.ts`, `src/game/systems/packAPunch.ts` | **DONE** | Touche `Tab` (`mapOpen`), alimentation data-driven depuis `IRONWOOD_V2_LAYOUT`, 10 portes, 2 pièges électriques, murs fissurés destructibles aux explosifs, 2 caches secrètes (*Blundergat* + munitions), quête 3 fusibles ouvrant le Vault Pack-a-Punch. |
| `S5-ART-01` | `art-render-dev` | `src/game/render/interactablesRenderer.ts`, `src/game/render/entitiesRenderer.ts`, `src/game/lighting.ts` | **DONE** | Rendu Comics `renderSecretWallsComic`, `renderSecretStashesComic`, `renderFusesComic`, `renderVaultDoorComic` (3 LEDs), `renderElectricTrapsComic`, éclairage nocturne Cour extérieure. |
| `S5-UI-01` | `ui-audio-dev` | `src/components/BlueprintMapOverlay.tsx`, `src/components/GameHud.tsx`, `src/components/GameModals.tsx`, `src/game/audio.ts`, `src/index.css` | **DONE** | Overlay Blueprint prison en maintenant `Tab`, compteur Fusibles `0/3` & Secrets sur HUD, rappel touche `Tab` en Pause, SFX mur détruit / fusible / ouverture Vault / cache secrète (0 erreur 404). |
| `S5-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/App.tsx` | **DONE** | Câblage complet dans `engine.ts` et `App.tsx`, audit géométrique (`0..75 / 0..53`) + `tsc --noEmit` (0 erreur) + `vite build` + audit 162/162 URLs audio sur disque et 7/7 assets protégés. |
| `S5-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur validée par l'utilisateur (carte `76×54`, portes, fusibles/Vault PaP, murs fissurés, plan `Tab`). Retours visuels notés pour le **Sprint 6** : enrichir les décors/props de la carte (trop vide) et refondre la DA de la carte + UI/HUD vers un vrai style **COD Zombies × Comics**. |

---

## Sprint 6 — *LOCKDOWN* : Refonte BO2 Zombies × Comics, Carte Vivante, Barricades Bloquées & Écran Sanglant

> **Parallélisme garanti (0 conflit)** : Contrats & catalogue de props dans `mapLayout.ts` + assets IA générés (`S6-ARCH-01`, `S6-ASSETS-01`), puis 4 workers simultanés sans chevauchement (`S6-MAP-01`, `S6-GAME-01`, `S6-UI-HUD-01`, `S6-UI-SCREENS-01`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S6-ARCH-01` | `orchestrator` | `public/fonts/AgencyFB-Bold.ttf`, `src/game/types.ts`, `src/game/mapLayout.ts`, `CONTRACTS.md`, `TASKS.md`, `GDD.md` | **DONE** | Police `AgencyFB-Bold.ttf`, contrats props/graffitis/objectifs/intel/bannière de secteur, et placement déclaratif des ~75 props & 8 graffitis craie/sang dans `IRONWOOD_V2_LAYOUT`. |
| `S6-ASSETS-01` | `image-generator` / `orchestrator` | `public/assets/lockdown/*`, `icons/*`, `props/*` | **DONE** | Génération IA & découpe alpha : `logo_lockdown.png`, `comic_map_prison.jpg`, `blood_overlay_screen.png`, `ui_metal_grunge.jpg`, 6 textures carte `256×256`, 6 icônes Perks/PaP, 6 icônes Power-Ups, 4 sprites props détourés. |
| `S6-MAP-01` | `art-render-dev` | `src/game/prisonMap.ts`, `src/game/render/mapPropsRenderer.ts` | **DONE** | Chargement & composition des 6 textures IA sur `mapCanvas` + ombres/encrage Comics renforcé, rendu détaillé des ~75 props & 8 graffitis (`renderMapGroundPropsComic`, `renderMapSolidPropsComic`) et validation BFS 100 % accessible. |
| `S6-GAME-01` | `gameplay-dev` | `src/game/systems/barricades.ts`, `src/game/systems/mapProgression.ts` | **DONE** | Blocage permanent joueur sur les 21 barricades (`resolveBarricadeCollisionForPlayer` même à `0/6` planches), collision glissante sur props solides (`resolvePropsCollision`), liste d'objectifs & secteurs débloqués. |
| `S6-UI-HUD-01` | `ui-audio-dev` | `index.html`, `src/index.css`, `src/components/GameHud.tsx`, `src/components/WeaponSilhouette.tsx` | **DONE** | Renommage `LOCKDOWN`, `@font-face` `AgencyFB-Bold.ttf`, suppression barre de PV, overlay sanglant progressif + gouttes animées sous 34 % HP, HUD métal usé 100 % BO2 Zombies + icônes IA + bannière secteur. |
| `S6-UI-SCREENS-01` | `ui-audio-dev` | `src/components/TitleOverlay.tsx`, `src/components/GameModals.tsx`, `src/components/BlueprintMapOverlay.tsx`, `src/game/audio.ts` | **DONE** | Écran titre `LOCKDOWN`, Pause 2 colonnes BO2, Game Over BO2 Zombies + scoreboard, carte `Tab` Comics à cases dévoilées secteur par secteur + panneau Objectifs/Intel, SFX survol/clic BO2. |
| `S6-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/game/render/interactablesRenderer.ts`, `src/App.tsx` | **DONE** | Câblage complet moteur + UI + collision barricades/props + rebords métalliques barricades, `tsc --noEmit` (0 erreur), `vite build` (OK), audit 100 % URLs & 7/7 assets protégés. |
| `S6-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur validée par l'utilisateur pour **LOCKDOWN** Sprint 6 (blocage permanent des 21 barricades, UI/HUD BO2 Zombies, écran sanglant progressif + gouttes, carte `Tab` Comics à cases dévoilables, Game Over BO2, densité de décors & textures IA). |

---

## Sprint 7 — HUD Maquette BO2 Authentique, Discipline Chromatique, Éclairages Clignotants, Difficulté 3/6 Coups & Boss Manche 20+

> **Parallélisme garanti (0 conflit)** : Contrats, lumières & portrait/splatter IA (`S7-ARCH-01`, `S7-ASSETS-01`), puis 4 workers simultanés sans chevauchement (`S7-DIFF-01`, `S7-ART-01`, `S7-HUD-01`, `S7-SCREENS-01`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S7-ARCH-01` | `orchestrator` | `src/game/types.ts`, `src/game/mapLayout.ts`, `CONTRACTS.md`, `TASKS.md`, `GDD.md` | **DONE** | Contrats Boss (`WARDEN`, `ELECTRO_WARDEN`, `BossProjectile`, `BossHudState`, `lockedByBossId`), 14 `FlickerLightFixture` dans `IRONWOOD_V2_LAYOUT`, palette BO2 unifiée (suppression accents cyan sur MP5/crates). |
| `S7-ASSETS-01` | `image-generator` / `orchestrator` | `public/assets/lockdown/survivor_portrait_bo2.png`, `public/assets/lockdown/score_splatter_bo2.png` | **DONE** | Portrait survivant crâne BO2 détouré (`160×160`) et trace de sang/encre horizontale BO2 (`480×140`) détourée. |
| `S7-DIFF-01` | `s7-gameplay-dev` | `src/game/systems/waveDirector.ts`, `src/game/systems/perks.ts`, `src/game/systems/mysteryBox.ts`, `src/game/systems/packAPunch.ts` | **DONE** | Vagues exponentielles BO2 (`×1.11` HP dès R10, zombies croissants/manche, 76 % Super-Sprinters R20+), équilibre **3 coups sans Jugg / 6 coups avec Jugg (`215 HP / 36 dmg`)**, spawns Boss R20+ (`WARDEN` & `ELECTRO_WARDEN`), verrouillage machines. |
| `S7-ART-01` | `s7-art-dev` | `src/game/lighting.ts`, `src/game/render/entitiesRenderer.ts`, `src/game/render/interactablesRenderer.ts` | **DONE** | Néons clignotants & gyrophares rouges d'alarme raycastés, rendu Comics des Boss (`WARDEN` & `ELECTRO_WARDEN`, casque destructible, onde de choc, projectiles électriques), chaînes/cadenas sur machines verrouillées. |
| `S7-HUD-01` | `s7-ui-dev` | `src/index.css`, `src/components/GameHud.tsx`, `src/components/WeaponSilhouette.tsx` | **DONE** | Refonte HUD fidèle maquette BO2 100 % Anglais sans boîtes encombrantes : haut-gauche brut, portrait + splatter + score + tally bas-gauche, prompt flottant + Perks chevrons bas-centre, balles individuelles + équipement blanc + plaque fumée bas-droite, barre Boss, 0 couleur cyan/bleue hors Perks. |
| `S7-SCREENS-01` | `s7-ui-dev` | `src/components/BlueprintMapOverlay.tsx`, `src/components/GameModals.tsx`, `src/components/TitleOverlay.tsx`, `src/game/audio.ts` | **DONE** | Unification stricte palette BO2 & 100 % Anglais sur Carte `Tab`, Pause et Écran Titre ; SFX Boss (`playBossSpawn`, `playBossSlam`, `playBossHelmetBreak`, `playBossShockBolt`, `playMachineLockdown`). |
| `S7-INT-01` | `orchestrator` | `src/game/engine.ts` | **DONE** | Boucle de combat Boss complète (casque, slam, projectiles, verrouillage/déverrouillage machines, drop garanti), lumières clignotantes, biais de spawn proche, `tsc --noEmit` (0 erreur), `vite build` (OK) et audits `191/191` URLs + `7/7` protégés. |
| `S7-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur validée par l'utilisateur pour **LOCKDOWN** Sprint 7 (fidélité HUD maquette BO2, discipline chromatique sans couleurs hors-thème, éclairages clignotants, difficulté 3/6 coups & Boss manche 20+ *Warden* / *Electro-Warden*). |

---

## Sprint 8 — Quête d'Évasion *BREAK THE LOCKDOWN*, Carte `Tab` Planche BD Comics, Tutoriel & Écran Victoire

> **Parallélisme garanti (0 conflit)** : Contrats quête & illustrations Comics IA (`S8-ARCH-01`, `S8-ASSETS-01`), puis 4 workers simultanés sans chevauchement (`S8-QUEST-01`, `S8-ART-01`, `S8-MAP-UI-01`, `S8-MENU-AUDIO-01`).

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S8-ARCH-01` | `orchestrator` | `src/game/types.ts`, `src/game/mapLayout.ts`, `CONTRACTS.md`, `TASKS.md`, `GDD.md` | **DONE** | Contrats `VICTORY`, `EscapeQuestStage`, `OverrideConsoleEntity`, `MasterKeyDropEntity`, `SignalRelayEntity`, `ExtractionBeaconEntity` et positions quête dans `IRONWOOD_V2_LAYOUT`. |
| `S8-ASSETS-01` | `image-generator` / `orchestrator` | `public/assets/lockdown/victory_escape_comic.jpg`, `public/assets/lockdown/panels/panel_*.jpg` | **DONE** | Génération IA & redimensionnement Comics de `victory_escape_comic.jpg` (`1600×900`) et des 8 planches sectorielles `640×400` style graphic-novel BO2. |
| `S8-QUEST-01` | `s8-quest-dev` | `src/game/systems/escapeQuest.ts`, `src/game/systems/mapProgression.ts` | **DONE** | Quête complète : Override Console → Keykeeper Warden → Master Key → 3 Relais Soul-Box (`12 kills`/relais) → Holdout Cour `75 s` (*Warden* à 45 s, *Electro-Warden* à 20 s) → Extraction `3 s` + récompense Endless (`5 Perks` + `+5 000 pts`). |
| `S8-ART-01` | `s8-art-dev` | `src/game/render/interactablesRenderer.ts`, `src/game/lighting.ts` | **DONE** | Rendu Comics monde (`renderOverrideConsoleComic`, `renderMasterKeyDropComic`, `renderSignalRelaysComic`, `renderExtractionBeaconComic`) + alarme rouge maximale & projecteur hélico en Holdout. |
| `S8-MAP-UI-01` | `s8-ui-dev` | `src/components/BlueprintMapOverlay.tsx`, `src/components/GameHud.tsx`, `src/index.css` | **DONE** | Refonte carte `[TAB] - MAP & OBJECTIVES` planche BD papier vieilli + cases IA + flèches pointillées + checklist `OBJECTIVES` + légende visuelle, et HUD chrono d'extraction / Master Key. |
| `S8-MENU-AUDIO-01` | `s8-ui-dev` | `src/components/TitleOverlay.tsx`, `src/components/GameModals.tsx`, `src/game/audio.ts` | **DONE** | Tutoriel débutant `HOW TO PLAY` (4 onglets), écran de victoire Comics `LOCKDOWN BROKEN` (`CONTINUE ENDLESS`, `PLAY AGAIN`, `MAIN MENU`), badge `ESCAPED · BEST MM:SS` et SFX quête synthétisés. |
| `S8-INT-01` | `orchestrator` | `src/game/engine.ts`, `src/App.tsx` | **DONE** | Boucle quête complète, captures d'âmes, Holdout 75 s, reprise Endless 5 Perks, `tsc --noEmit` (0 erreur), `vite build` (OK), audit `200/200` URLs & `7/7` assets protégés. |
| `S8-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur validée par l'utilisateur pour **LOCKDOWN** Sprint 8 (Tutoriel `HOW TO PLAY`, planche BD `[TAB]`, quête d'évasion 5 actes jusqu'à l'hélico, mode infini & lanceur `LOCKDOWN.exe`). |

---

## Sprint 9 — Map Interactive `[TAB]` (Plan Top-Down BD Fidèle & Fiche Secteur)

> **Objectif** : Remplacer la planche de cartes statiques du Sprint 8 par une vraie carte topographique interactive de toute la prison (`76×54` tuiles) dessinée façon BD encrée sur parchemin vieilli, avec toggle `Tab` (pause propre), zoom/pan, filtres et fiche secteur illustrée.

| ID | Agent | Fichiers cibles (exclusifs) | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S9-ARCH-01` | `orchestrator` | `src/game/types.ts`, `src/game/systems/controls.ts` | **DONE** | Action `'TOGGLE_MAP'`, marqueur `'WEAPON'` + `sector`/`detail`/`iconUrl`/`locked` sur `BlueprintMarker`, `tileCols`/`tileRows`/`tileSize`/`tileGrid`/`activeRelayInfo`/`extractionPad` sur `BlueprintSnapshot`. |
| `S9-ENGINE-01` | `orchestrator` | `src/game/engine.ts`, `src/App.tsx`, `src/components/GameHud.tsx` | **DONE** | Toggle `Tab` mettant le jeu/audio en pause proprement (`toggleMap`, `closeMap`), blocage tir/molette pendant l'inspection, grille `tileGrid` sanitizée (zéro spoiler des murs/salles secrètes), wall-buys + couleurs strictement BO2. |
| `S9-MAP-RENDER-01` | `orchestrator` | `src/game/render/tacticalMapRenderer.ts` | **DONE** | Moteur Canvas 2D haute netteté : cache statique `76×54` encré sur parchemin, barreaux de cellules, voiles sur secteurs verrouillés, zones Relais/Extraction à l'échelle, portes & coûts, marqueurs avec icônes Perks/PaP, joueur + cône torche orienté & boussole. |
| `S9-MAP-UI-01` | `orchestrator` | `src/components/BlueprintMapOverlay.tsx`, `src/index.css`, `src/components/GameModals.tsx` | **DONE** | Interface 2 colonnes : plan interactif zoom/pan/survol/clic + filtres (`ALL`, `QUEST`, `PERKS`, `WEAPONS`, `DOORS`) à gauche ; fiche secteur BD illustrée (`panel_*.jpg`), inventaire cliquable et clipboard `OBJECTIVES` à droite ; cohérence `TAB` dans le tutoriel. |
| `S9-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA navigateur Sprint 9 validée par l'utilisateur (`Tab` carte tactique top-down sombre BO2, fiches sectorielles BD, zoom/pan/filtres). |

---

## Sprint 10 — Multijoueur Coopératif en Ligne jusqu'à 4 Joueurs (P2P WebRTC / PeerJS)

> **Objectif** : Ajouter un mode Co-op en ligne jusqu'à **4 joueurs** sans serveur dédié via WebRTC P2P (`PeerJS`, codes `IRON-XXXX`), en conservant le mode Solo 100 % intact. Architecture Host-Authoritative avec réanimation BO2 (`45 s` bleedout + `Hold F`), Spectate, respawn inter-manche, scaling `1–4` joueurs et pathfinding multi-cibles.

| ID | Agent | Fichiers cibles | Statut | Description & Critères d'acceptation |
| --- | --- | --- | :---: | --- |
| `S10-FOUND-01` | `orchestrator` | `package.json`, `src/game/types.ts`, `src/game/prisonMap.ts`, `src/game/systems/waveDirector.ts` | **DONE** | Dépendance `peerjs`, contrats réseau/HUD/lobby/rendu/map, `computeMultiSourceFlowField` multi-survivants et scaling des vagues (`1.0×` / `1.45×` / `1.85×` / `2.25×`). |
| `S10-NET-01` | `s10-net-dev` | `src/game/net/coopProtocol.ts`, `src/game/net/coopTransport.ts` | **DONE** | Codes `IRON-XXXX`, protocole typé (`CoOpWorldSnapshot`, `CoOpNetEvent`, `CoOpInputPacket`, `CoOpWireMessage`) avec type guards stricts et transport PeerJS hôte/client STUN ICE. |
| `S10-RENDER-01` | `s10-render-dev` | `src/game/render/entitiesRenderer.ts`, `src/game/lighting.ts`, `src/game/render/tacticalMapRenderer.ts` | **DONE** | Rendu des coéquipiers avec couleurs de slot (`#f4b942`, `#f26419`, `#ef4444`, `#a3b18a`), callsigns, anneaux `REVIVE`, torches multiples raycastées et marqueurs sur carte `Tab`. |
| `S10-UI-01` | `s10-ui-dev` | `src/components/CoOpLobbyModal.tsx`, `src/components/TitleOverlay.tsx`, `src/components/GameHud.tsx`, `src/components/GameModals.tsx` | **DONE** | Boutons `HOST CO-OP` / `JOIN CO-OP`, modale Lobby (`IRON-XXXX`, 4 slots, kick, launch), stack coéquipiers bas-gauche BO2, bannières bleedout/spectate, `Esc` non bloquant et tableau des scores 4 joueurs. |
| `S10-ENGINE-01` | `orchestrator` | `src/game/net/coopSimHelpers.ts`, `src/game/engine.ts`, `src/App.tsx` | **DONE** | Simulation Host autoritaire multi-joueurs (armes, grenades, couteau, achats, PaP, Boîte, réanimation `3.5s`/`1.8s` Quick Revive, bleedout `45s`, Spectate, respawn fin de manche), miroir Client interpolé (`20 Hz` snapshot / `30 Hz` input) + replay FX/audio, zéro `any`, `tsc --noEmit` & `vite build` OK. |
| `S10-QA-01` | `qa-reviewer` / Utilisateur | `TASKS.md` | **DONE** | Passe QA Sprint 10 validée par l'utilisateur : transport hybride 3 couches (`BroadcastChannel` + relais HTTP LAN `/__coop/*` + `PeerJS`), UI/HUD responsive sans coupure multi-résolutions et `LOCKDOWN.exe`. |

---

## Journal des Bugs (maintenu par `qa-reviewer`)

| ID | Agent | Fichiers cibles | Statut | Description |
| --- | --- | --- | :---: | --- |
| *(Aucun bug consigné pour l'instant)* | — | — | — | Consigner ici tout bug `BUG-XXX` détecté lors des passes QA navigateur / performance. |
