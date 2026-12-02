# Game Design Document (GDD) — Project-Z (*Ironblock*)

> **État du document** : Mis à jour par `orchestrator` après intégration complète du Sprint 2 (`S2-INT-01`).
> **Dernière mise à jour** : Sprint 2 intégré (`barricades`, `powerups`, `perks`, `packAPunch`, `PACK_A_PUNCH_WEAPONS`, `interactablesRenderer`, `extraBeacons`, passe Comics carte/gore, `HudSnapshot` complet) — prêt pour QA navigateur manuelle (`S2-QA-01`).

---

## 1. Vision Produit & Piliers

- **Concept** : Top-down zombie shooter en **arène fixe** (pénitencier abandonné *Ironwood Penitentiary — Cellblock D*), fidèle aux mécaniques, au rythme et à l'ambiance de **Call of Duty: Black Ops 2 Zombies** (*TranZit* / *Mob of the Dead*).
- **Contrôles PC** :
  - **ZQSD** (et WASD / Flèches) : Déplacement omnidirectionnel fluide avec glissement mural.
  - **Souris** : Visée 360° + tir (clic gauche maintenu).
  - **R** : Rechargement manuel (plus auto-reload sur chargeur vide).
  - **F ou E** : Interactions contextuelles (réparation de barricades planche par planche, achat d'armes, atouts Perk-a-Cola, Pack-a-Punch, munitions, medkit).
  - **1 / 2 / 3 ou Molette** : Changement d'arme. **Esc** : Pause. **M** : Mute audio.
- **Mécaniques BO2 indispensables** :
  - Manches progressives infinies avec archétypes zombies et transitions audio BO2 authentiques.
  - Économie de points BO2 (impacts `+10`, kills, gibs, réparations de barricades plafonnées par manche, bonus de manche et power-ups).
  - Barricades destructibles par les zombies et réparables planche par planche par le joueur.
  - Arsenal inspiré de BO2 (`AN-94`, `HAMR`, `Ray Gun` et futures armes BO2).
  - Machine **Pack-a-Punch** (`5 000 pts`) modifiant les statistiques, le nom, les effets visuels (tracers/flash) et le son des armes.
  - **Atouts (Perk-a-Cola)** : *Juggernog*, *Speed Cola*, *Double Tap II*, *Stamin-Up*.
  - **Power-Ups** lâchés par les zombies : *Max Ammo*, *Insta-Kill*, *Double Points*, *Nuke*, *Carpenter*.
- **Feeling des tirs** :
  - **Raycasting instantané (hitscan)** pour les armes balistiques (`AN-94`, `HAMR`) détectant instantanément murs, barils et zombies (le `Ray Gun` conserve son projectile plasma iconique avec splash).
  - **Bullet Tracers** visibles reliant le canon à l'impact, **Muzzle Flash** géométrique + lumière raycastée éclairant les couloirs, et **Screen Shake** (+ recul HUD couplé 60 FPS) calibré selon l'arme.
- **Direction Artistique** :
  - Style **Comics « Call of Duty: Zombies »** (façon écrans de chargement BO2 comme `bo2_prison_loading_screen`) appliqué à la carte, au joueur, aux zombies et aux effets : traits d'encre noirs épais, forts contrastes, ombrages cel-shading/hachures stylisés, trames halftone, palette sombre et saturée.
- **Audio & UI** :
  - HUD et sound design fidèles à BO2 Zombies en exploitant les fichiers audio déjà présents dans `public/audio/` et `public/assets/aistudio/`, complétés par une synthèse Web Audio propre pour les nouvelles mécaniques.

---

## 2. Matrice Comparative : Vision vs Code Existant

| Pilier / Fonctionnalité | Statut | Ce qui existe déjà dans le code | Ce qui manque / Écart à combler |
| --- | :---: | --- | --- |
| **Arène fixe & Navigation** | **FAIT** | Carte `44×32` tuiles (`2288×1664 px`) dans `prisonMap.ts`, 5 secteurs, 14 spawns zombies, 11 feux/barils, 10 barricades sur brèches Nord/Sud, 4 Perk-a-Cola + Pack-a-Punch, collisions cercle-tuiles, Flow Field BFS (`0.16 s`). | — |
| **Contrôles PC (ZQSD, Souris, R, F/E)** | **FAIT** | Isolés dans `systems/controls.ts` et branchés dans `engine.ts` : `ZQSD / WASD / Flèches`, Souris 360° + tir, `R` reload, **`F` et `E`** (appui court + `interactHeld` pour réparation continue), `1-3`/molette, `Esc`/`M`. Libellés UI harmonisés (`ZQSD / WASD`, `F / E`). | — |
| **Manches progressives BO2** | **FAIT** | Formule `6 + floor(wave × 3.4)`, 3 archétypes (`SHAMBLER`, `RUNNER`, `BRUTE`), scaling PV/vitesse, spawns derrière les 10 barricades, synchro exacte `bo2_round_end.mp3` & `bo2_round_start.mp3`, reset caps barricades/drops par manche, `bestWave`. | *(Optionnel futur)* Extraction vers `systems/waveDirector.ts`. |
| **Économie de points BO2** | **FAIT** | `500 pts` départ, `+10 pts`/impact, kill + `+20` gib, `+10 pts`/planche réparée plafonné à `min(150, 40 + wave×10)`/manche, bonus fin de manche `150 + wave × 50`, **Double Points (`×2`)**, **Nuke (`+400`)**, **Carpenter (`+200`)**, ticks flottants HUD. | — |
| **Barricades destructibles & réparables** | **FAIT** | `systems/barricades.ts` + `render/interactablesRenderer.ts` : 10 `BarricadeEntity` (0–6 planches) sur `r = 5` & `r = 26`, blocage collision & garde mêlée zombie tant que `planks > 0`, démontage par zombies (`1.15 s` / `0.75 s` Brute), maintien `F`/`E` (`0.72 s`/planche), `repairAllBarricades` (Carpenter) & SFX bois. | — |
| **Arsenal BO2 (AN-94, HAMR, Ray Gun)** | **FAIT** | `weapons.ts` : `AN-94` (hyperburst 2 coups), `HAMR` (7 coups initiaux rapides, poids `0.89×`), `Ray Gun` (plasma splash + auto-dégâts proches), `PACK_A_PUNCH_WEAPONS` et `getEffectiveWeaponSpec` câblés sur tirs, rechargements et caisses. | *(Optionnel futur)* Élargissement arsenal BO2. |
| **Pack-a-Punch (stats + visuel/son)** | **FAIT** | `systems/packAPunch.ts` + `interactablesRenderer.ts` : machine Rotonde NE (`5 000 pts`), cycle `IDLE → UPGRADING (3.2s) → READY (12s)` avec `AUTO_RETURNED` anti-softlock, 3 armes PaP (*Actuated Neutralizer 94000*, *SLDG HAMR*, *Porter's X2 Ray Gun*), tracers/muzzle/plasma magenta-rose, couche audio laser PaP + jingle, badge HUD. | — |
| **Atouts / Perk-a-Cola** | **FAIT** | `systems/perks.ts` + `interactablesRenderer.ts` : 4 machines (*Juggernog* 250 PV, *Speed Cola* reload ×0.5, *Double Tap II* cadence ×0.78 / dégâts ×1.5, *Stamin-Up* vitesse +20%), achat unique, badges HUD bas-gauche, jingles audio & beacons raycastés. | — |
| **Power-Ups zombies** | **FAIT** | `systems/powerups.ts` + `interactablesRenderer.ts` : 5 drops sur kills (`~7%`, max 4/manche, sans doublon consécutif) — *Max Ammo*, *Insta-Kill* (`30 s`), *Double Points* (`30 s`), *Nuke* (`+400 pts`, flash/shake), *Carpenter* (`+200 pts`, rebuild 10 barricades) — vie au sol `24 s` (clignotement `< 5 s`), timers HUD, SFX & beacons. | — |
| **Feeling des tirs : Raycasting** | **FAIT** | `systems/ballistics.ts` branché dans `engine.ts` : DDA murs/barreaux + barils + zombies triés par distance, blocage canon contre mur, pénétration contrôlée (`HAMR` / PaP), critique centré (`×1.35`), alimenté par `Double Tap II` (`×1.5`) et `Insta-Kill`. | — |
| **Feeling des tirs : Tracers, Muzzle Flash, Screen Shake** | **FAIT** | `render/weaponFx.ts` (Bullet Tracers hitscan comics + Muzzle Flash multi-pointes calibré + variantes PaP magenta/violet), lumière raycastée dans `lighting.ts`, et `render/cameraShake.ts` (ressorts caméra + recul HUD 60 FPS + impulsion Nuke). | — |
| **Direction Artistique Comics BO2** | **FAIT** | Passe Comics complète : écran titre, `comicStyle.ts`, `entitiesRenderer.ts`, `interactablesRenderer.ts` (barricades, Perks, PaP, Power-Ups), passe Comics sur `prisonMap.ts` & `gore.ts`, et beacons raycastés dans `lighting.ts` (`extraBeacons`). | — |
| **Audio BO2 (`public/audio/` & `public/assets/aistudio/`)** | **FAIT** | `audio.ts` conserve tous les clips BO2 intacts et déclenche désormais `playGunshot(id, isPackAPunched)`, `playBarricadePlank`, `playPerkJingle`, `playPowerUp` et `playPackAPunch`. | — |
| **UI / HUD BO2 Zombies** | **FAIT** | HUD Comics BO2 complet (`GameHud.tsx`, `GameModals.tsx`, `TitleOverlay.tsx`, `WeaponSilhouette.tsx`, `index.css`) alimenté en temps réel par `engine.ts` (`activePerks`, `activePowerUps`, `doublePointsActive`, `instaKillActive`, `nearbyCrate` unifié, `packAPunched`). | Validation QA navigateur (`S2-QA-01`). |

---

## 3. Détail de l'Existant (Référence Technique)

### 3.1 Carte & Environnement (`src/game/prisonMap.ts`)
- **Grille** : `44 × 32` tuiles de `52 px` (`2 288 × 1 664 px`), pré-rendue sur `mapCanvas` (PRNG `mulberry32`).
- **5 secteurs** : `CENTRAL ROTUNDA`, `NORTH CELLBLOCK A`, `SOUTH CELLBLOCK B`, `INFIRMARY & SHOWERS`, `MESS HALL · CONTAINMENT`.
- **4 caisses interactives existantes** : Munitions (`450 pts`), Medkit (`600 pts`), Armory HAMR (`1 200 pts` / `500 pts` ammo), Containment Ray Gun (`2 500 pts` / `750 pts` ammo).
- **Éclairage (`src/game/lighting.ts`) & Gore (`src/game/gore.ts`)** : Raycasting 2D sur buffer `0.65×` (lampe torche 54+128+36 rayons, barreaux striés, lumières de tirs/feux/explosions, bloom `lighter`) et calque gore persistant taille carte.

### 3.2 Arsenal actuel (`src/game/weapons.ts`) & Cibles Pack-a-Punch
| Arme | Slot | Coût | Base (Mag / Rés. / Dmg) | Cible Pack-a-Punch (`5 000 pts`) |
| --- | :---: | :---: | --- | --- |
| **AN-94** | 1 | Départ | 30 / 240 / 38 (hyperburst 2 coups) | **Actuated Neutralizer 94000** — 50 / 450 / 72 (`0.092s` / `0.036s` burst, `1.5s` reload), tracer magenta `#d946ef`, son laser |
| **HAMR** | 2 | 1 200 pts | 75 / 375 / 44 (7 coups initiaux rapides) | **SLDG HAMR** — 125 / 625 / 84 (`0.088s` / `0.056s` burst, `2.45s` reload, recul `8.4`), tracer magenta `#d946ef`, son lourd laser |
| **RAY GUN** | 3 | 2 500 pts | 20 / 140 / 145 + 120 splash | **Porter's X2 Ray Gun** — 40 / 200 / 260 + 210 splash (`145 px` rayon, `1.9s` reload, anneaux & flash magenta-rose `#e846d2`) |

### 3.3 Assets audio & visuels protégés (Intouchables)
- `public/audio/bo2_round_end.mp3` & `public/audio/bo2_round_start.mp3`
- `public/assets/aistudio/Call_of_Duty_Black_Ops_Zombies_Main_Menu_Theme_d550d518.mp3`
- `public/assets/aistudio/ShivaMeTimbers_-_Call_of_Duty_Zombies_-_Round_Change_Sound_Effect_8a0542c2.m4a`
- `public/assets/aistudio/wpn_an94_shot_plr.LN65.pc.snd_cfc4316f.wav`
- `public/assets/aistudio/wpn_hamr_shot_plr.LN65.pc.snd_8b92f9e7.wav`
- `src/assets/images/bo2_prison_loading_screen_1795556782241.jpg`

---

## 4. Feuille de Route par Sprints

### Sprint 1 — Fondations Feeling, DA Comics & HUD/Audio BO2 (**DONE**)
1. **Gameplay (`gameplay-dev`)** : Contrôles PC ZQSD/WASD + `E`/`F` (appui & maintien) dans `systems/controls.ts` + Balistique **Raycasting instantané** dans `systems/ballistics.ts` (**DONE**).
2. **Art & Rendu (`art-render-dev`)** : Direction Artistique **Comics BO2** (`render/comicStyle.ts`, `render/entitiesRenderer.ts`), effets de tir **Tracers + Muzzle Flash multi-pointes** (`render/weaponFx.ts`) et module **Screen Shake** extrait (`render/cameraShake.ts`) (**DONE**).
3. **UI & Audio (`ui-audio-dev`)** : HUD/Modales mis à jour (`ZQSD/WASD`, `E/F`, emplacements Perks/Power-Ups/Pack-a-Punch, finition Comics BO2) + extensions Web Audio dans `audio.ts` (Pack-a-Punch, barricades, Perks, Power-Ups) sans toucher aux assets existants (**DONE**).
4. **Intégration (`orchestrator`) & QA (`qa-reviewer`)** : Câblage complet dans `engine.ts` (`S1-INT-01` **DONE**) et validation navigateur bout-en-bout (`S1-QA-01` **DONE**).

### Sprint 2 — Mécaniques BO2 Zombies Complètes (**DONE**)
1. **Gameplay (`gameplay-dev`)** : Barricades destructibles/réparables (`systems/barricades.ts`), Power-Ups (`systems/powerups.ts`), Perk-a-Cola (`systems/perks.ts`) et Pack-a-Punch (`systems/packAPunch.ts` + `weapons.ts`) (`S2-GAME-01` & `S2-GAME-02` **DONE**).
2. **Art & Rendu (`art-render-dev`)** : Passe Comics sur `prisonMap.ts` & `gore.ts`, rendu des barricades/machines/power-ups (`render/interactablesRenderer.ts`) et éclairage dédié (`lighting.ts` `extraBeacons`) (`S2-ART-01` **DONE**).
3. **Intégration (`orchestrator`) & QA (`qa-reviewer`)** : Câblage complet dans `engine.ts` (`2 646` lignes) & `App.tsx`, activation `"strict": true` dans `tsconfig.json`, `tsc --noEmit` & `vite build` verts (`S2-INT-01` **DONE**), et passe QA navigateur validée par l'utilisateur (`S2-QA-01` **DONE**).

### Sprint 3 — Refonte Audio BO2 Zombies HD, Spatialisation & Panneau de Contrôle (**DONE**)
1. **Assets Audio & Extraction `.sabl` (`S3-AUDIO-01` DONE)** : Extraction automatisée depuis `audio/sounds/*.sabl` (Treyarch `2UX#` PCM 48 kHz résolu via BO2 Sound Studio hashes) + copie sélective vers `public/audio/bo2/` (`159` fichiers, `52.82 MB`, archive `audio/` conservée intacte, assets protégés préservés) :
   - **Armes & Balistique** : couches mécaniques/feu/rechargement `AN-94`, `HAMR`, `Ray Gun` (tirs, reload, dry fire, explosions), impacts chair/métal/mur et rebonds de douilles au sol.
   - **Ambiance & Transitions BO2** : thème menu protégé + ambiance horreur *Nacht Der Untoten*, *Round Start* (`mus_zombie_round_start.wav`), *Round Over* (`mus_zombie_round_over.wav`), *Game Over* (`dierise_gameover.wav` + `laughter.wav`).
   - **Voix, Pas & Événements** : annonceur Power-Ups Richtofen (`max_ammo`, `insta_kill`, `double_points`, `nuke`, `carpenter`, spawn), bruits de pas joueur & zombies, 35+ vocalisations zombies (`AMB`, `SPRINT`, `TAUNT`, `BEHIND`, `ATTACK`, `DEATH`, `ELEC`), barricades, Pack-a-Punch, et clips *Mystery Box* / *Dog Round* pré-câblés pour la suite.
   - **Manquants documentés (`AUDIO_MISSING.txt`)** : jingles musicaux des 4 Perk-a-Cola (absents des `.sabl`, situés dans `.sabs`) avec fallback Web Audio propre et **0 erreur 404**.
2. **Moteur Audio Spatial & UI Mixer (`S3-AUDIO-01` & `S3-INT-01` DONE)** : Bus dédiés (`musicBus`, `sfxBus`, `voxBus`, `reverbSendBus` → `ConvolverNode` prison béton 2.35s), spatialisation stéréo + atténuation distance + occlusion murale lowpass (`hasLineOfSight` sur `map.grid`), battement cardiaque basse santé et panneau **Audio Control Mixer** dans la modale Pause (`Master`, `Ambience & Music`, `Weapons & SFX`, `Zombies & Announcer`, `Prison Reverb`, `Reset`, persisté en `localStorage`).
3. **QA Navigateur (`S3-QA-01` DONE)** : Validation utilisateur dans le navigateur confirmée.

### Sprint 4 — Arsenal BO2, Mystery Box, Hellhounds, Portes/Power, Couteau/Grenades & Nuke Polish (**DONE**)
1. **Arsenal 7 Armes & Inventaire 2 Slots (`S4-GAME-01`)** : Départ au `M1911` (→ *Mustang & Sally*), `MP5`, `Remington 870 MCS`, `AN-94`, `HAMR`, `Ray Gun` et `Blundergat` (→ *The Sweeper*), plus **Mystery Box (`950 pts` / `10 pts` Fire Sale)** avec roulette, Teddy Bear mobile et Power-Up **Fire Sale**.
2. **Manches Spéciales Hellhounds (`S4-GAME-02`)** : Manches de chiens enflammés rapides toutes les 5–6 manches avec brume rouge, éclairs, audio officiel BO2 et **Max Ammo** garanti.
3. **Combat Rapproché & Survie (`S4-GAME-02`, `S4-UI-01`)** : Couteau (`V`/Clic droit, `+130 pts`/kill), Grenades à fragmentation (`G`, cuisson, rebonds et création de *Crawlers*), Sprint (`Shift`) avec barre d'endurance, Hitmarker dynamique et indicateur directionnel de dégâts.
4. **Progression Prison & Quick Revive Solo (`S4-GAME-02`, `S4-ART-01`)** : Départ en Rotonde + Nord, 5 portes achetables (mise à jour dynamique `map.grid` / ombres / Flow Field prête pour la grande carte), **Power Switch** allumant la prison/Perks/PaP, **Piège Électrique (`1 000 pts`)** et **Quick Revive Solo (`500 pts`, max 3 usages, Last Stand `4.5 s`)**.
5. **Nuke & Ambiance Audio (`S4-UI-01`)** : Amplification nette de la bande-son *Nacht Der Untoten* + impact Nuke sub-bass/onde de choc massif et flash blanc aveuglant plein écran.

### Sprint 5 — Extension Majeure de la Carte (`76×54`), Quête Fusibles PaP, Zones Cachées & Blueprint `Tab` (**DONE**)
1. **Grande Carte *Ironwood Penitentiary v2* (`76×54` tuiles)** : Surface ~×3 répartie sur **8 secteurs** (`CENTRAL ROTUNDA`, `NORTH CELLBLOCK A`, `WARDEN'S OFFICE & ARMORY`, `INFIRMARY & SHOWERS`, `EXERCISE COURTYARD` extérieure nocturne, `MESS HALL & KITCHEN`, `GENERATOR SUBLEVEL`, `CONTAINMENT VAULT`) avec 10 portes achetables, 21 barricades/spawns, 4 spots *Mystery Box* et 2 *Pièges Électriques*.
2. **Quête 3 Fusibles Pack-a-Punch** : Allumer le courant dans `GENERATOR SUBLEVEL` met sous tension 3 fusibles cachés à collecter pour ouvrir la porte blindée de la *Containment Vault* renfermant le **Pack-a-Punch**.
3. **Zones Cachées & Murs Destructibles** : 2 murs fissurés (`WALL_CRACKED`) destructibles à la grenade ou arme explosive révélant le *Warden's Safe Room* (récompense *Blundergat* + pts) et le *Smuggler's Tunnel* (+pts & munitions).
4. **Plan Blueprint (`Tab`)** : Overlay Comics en maintenant `Tab` affichant secteurs, position joueur, portes, machines, fusibles et secrets découverts.

### Sprint 6 — *LOCKDOWN* : Refonte Visuelle BO2 Zombies × Comics, Carte Vivante & UI Authentique (**DONE**)
- **Rebranding `LOCKDOWN — Ironwood Penitentiary`** : logo IA incandescente, police officielle `AgencyFB-Bold.ttf`, cohérence visuelle 100 % Black Ops 2 Zombies.
- **Spawns Zombies Verrouillés** : collision joueur permanente sur les 21 fenêtres/barricades (même à `0/6` planches) pour empêcher l'accès aux zones de spawn tout en gardant tirs et réparations intacts.
- **Carte Vivante & Textures IA** : textures Comics pré-rendues sur `mapCanvas` + ~75 props détaillés par secteur (lits, bureaux, réfectoire, infirmerie, cour, turbines, armurerie) + 8 graffitis craie/sang + encrage renforcé.
- **Écran Sanglant Progressif & HUD Épuré** : suppression de la barre de PV numérique, éclaboussures de sang Comics progressives + pulsation cardiaque + gouttes qui tombent sous 30 % PV, bannière d'entrée de secteur `2 s`, icônes IA Perks & Power-Ups, Pause BO2 2 colonnes et **Game Over BO2 Zombies**.
- **Carte `Tab` Comics à Cases Dévoilables** : illustration top-down IA style graphic-novel divisée en cases qui se révèlent secteur par secteur (et secrets découverts), accompagnée du panneau Objectifs & Intel.

### Sprint 7 — HUD Maquette BO2 Authentique, Lumières Clignotantes, Difficulté 3/6 Coups & Boss Manche 20+ (**DONE**)
- **HUD Fidèle Maquette BO2 Zombies (100 % Anglais, 0 couleur hors-thème)** : suppression des boîtes superflues, texte brut secteur/courant en haut-gauche, portrait crâne IA + éclaboussure de sang + score orange + bâtons rouges en bas-gauche, prompt flottant sans cadre + écussons Perks en chevrons en bas-centre, balles individuelles + icônes d'équipement blanches + plaque fumée arme en bas-droite.
- **Éclairages Clignotants d'Horreur** : 14 fixtures `FLUORESCENT` (scintillements électriques) et `EMERGENCY_RED` (gyrophares rouges d'alarme) raycastées dans toute la prison.
- **Difficulté Véritable COD BO2 Zombies** : zombies amplifiés à chaque manche (`R1: 11` → `R20: 139` → `R30: 247`, jusqu'à `52` actifs), PV exponentiels `×1.11` dès R10, jusqu'à 76 % de Super-Sprinters, biais de spawn proche et **équilibre 3 coups sans Juggernog / 6 coups avec Juggernog (`215 HP / 36 dmg`)**.
- **Boss Manche 20+ (*THE WARDEN* & *ELECTRO-WARDEN*)** : arrivée garantie à la manche 20 (puis toutes les 4–5 manches, doubles boss dès R30+), casque destructible, onde de choc au sol, projectiles électriques esquivables (`ELECTRO_WARDEN`), verrouillage de machines façon *Mob of the Dead* déverrouillable (`1 000 pts` ou mort du boss) et drop Power-Up garanti.

### Sprint 8 — Quête d'Évasion *BREAK THE LOCKDOWN*, Carte `Tab` Planche BD Comics, Tutoriel & Écran Victoire (**DONE**)
- **Quête Principale en 5 Actes (*BREAK THE LOCKDOWN*)** : une fois la *Containment PaP Vault* ouverte, activer l'Override Console dans `WARDEN'S OFFICE & ARMORY` → éliminer le **Keykeeper Warden** → ramasser la **Master Key** → alimenter **3 Relais Soul-Box** (`12 kills` dans chacun des cercles en *Infirmary*, *Mess Hall* et *Generator Sublevel*, +500 pts/relais) → déclencher le **Holdout Extraction 75 s** en `EXERCISE COURTYARD` (pression continue + 1 *Warden* à 45 s restantes et 1 *Electro-Warden* à 20 s restantes) → embarquer dans l'hélicoptère à 0 s (`3 s` dans la zone ou `F / E`).
- **Écran Victoire & Mode Infini (*LOCKDOWN BROKEN*)** : illustration BD pleine page `victory_escape_comic.jpg`, tableau des scores final + chrono d'évasion sauvegardé (`BEST ESCAPE MM:SS`), et option **`CONTINUE ENDLESS`** octroyant les **5 Perks**, **Max Ammo** et **+5 000 pts**.
- **Carte `[TAB] - MAP & OBJECTIVES` Planche BD Papier Vieilli** : refonte totale inspirée du style comic-sheet BO2 avec 8 cases sectorielles illustrées par IA (`panel_*.jpg`), flèches blanches pointillées + bulles de coûts, voile halftone sur secteurs verrouillés, secrets classifiés avant brèche, bloc `OBJECTIVES` dynamique et `MAP LEGEND`.
- **Tutoriel Débutant `HOW TO PLAY`** : accessible depuis l'écran titre et le menu Pause en 4 onglets (*Controls*, *Survival Basics*, *Perks & Secrets*, *Escape Quest*).

### Sprint 9 — Map Interactive `[TAB]` : Plan Top-Down BD Fidèle & Fiche Secteur (**IMPLÉMENTÉ — QA EN ATTENTE**)
- **Ouverture / Fermeture par Toggle `Tab` (Pause Tactique)** : un appui sur `Tab` ouvre la carte et fige proprement la simulation, les timers et l'audio (fermeture par `Tab`, `Esc` ou clic sur le bouton dédié / fond sombre).
- **Vrai Plan Topographique de la Prison (`76×54` tuiles)** : rendu Canvas 2D style bande dessinée encrée sur parchemin vieilli généré directement depuis la grille réelle du niveau (murs, barreaux, tables, piliers, portes avec coût affiché sur la porte, zones Relais & Hélipad à l'échelle, voile sombre sur secteurs verrouillés, secrets masqués jusqu'à l'explosion).
- **Navigation & Inspection Live** : position exacte du joueur avec cône de visée/torche orienté en direct, zoom molette (`~100 %`–`280 %`), déplacement clic-glisser, recentrage rapide (`YOU` / `RESET`), filtres (`ALL`, `QUEST`, `PERKS`, `WEAPONS`, `DOORS`), infobulle au survol et fiche illustrée du secteur cliqué à droite avec inventaire détaillé et checklist `OBJECTIVES`.

---

## Multijoueur Coopératif 4 Joueurs — Sprint 10 (`HOST CO-OP` / `JOIN CO-OP`)
- **Connexion P2P sans serveur dédié (`PeerJS` WebRTC)** : l'hôte génère un code `IRON-XXXX` partageable en un clic (LAN ou Internet via Google STUN ICE), jusqu'à **4 joueurs max**.
- **Architecture Host-Authoritative** : l'hôte simule toute la prison (`1–4` joueurs, vagues scalées `1.0×` / `1.45×` / `1.85×` / `2.25×`, flow field multi-sources `computeMultiSourceFlowField`, boss, boîtes, PaP et quête d'évasion), diffuse un `CoOpWorldSnapshot` à `20 Hz` + des `CoOpNetEvent` instantanés (tirs, explosions, couteau, audio) et reçoit les `CoOpInputPacket` clients à `30 Hz`.
- **Règles BO2 Co-op authentiques** :
  - **Monde partagé, économie individuelle** : portes, courant, 3 fusibles, Vault, murs secrets, pièges, relais et hélico sont synchronisés pour toute l'escouade ; chacun possède ses propres points, armes, Perks, kills, downs et revives. Power-ups globaux (`Max Ammo`, `Double Points`, `Insta-Kill`, `Nuke`, `Carpenter`, `Fire Sale`) partagés à toute l'équipe.
  - **À terre (`45 s`), Réanimation & Spectateur** : tomber à `0 HP` met en Last Stand (`M1911`, perte des Perks) ; un coéquipier debout maintient `F`/`E` (`3.5 s`, ou `1.8 s` avec *Quick Revive*, `+100 PTS`). Au bout de `45 s`, le joueur passe en **Mode Spectateur** (clic gauche pour changer de coéquipier) et réapparaît automatiquement au début de la manche suivante (`100 HP`, `M1911`, `≥ 500 PTS`). **Game Over** uniquement si tous les survivants tombent simultanément.
  - **Interface sans pause forcée** : `Tab` (carte tactique) et `Esc` (menu/mixeur audio) n'interrompent jamais les coéquipiers pendant la partie.
