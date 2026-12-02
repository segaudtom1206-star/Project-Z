# Règles d'Architecture Multi-Agents — Project-Z (Ironblock)

Ces règles s'appliquent à **tous** les agents intervenant sur cet espace de travail. Toute déviation doit être explicitement validée par l'agent `orchestrator`.

---

## 1. Stack technique & Qualité obligatoire

- **Stack imposée** : TypeScript strict, React 19, Vite 8, Tailwind CSS 4, Canvas 2D natif, Web Audio API.
- **Vérification de compilation obligatoire** : Avant de clôturer un ticket, exécuter :
  ```bash
  npx tsc --noEmit
  ```
  *(Sur Windows PowerShell si l'exécution de scripts `.ps1` est restreinte, utiliser `npx.cmd tsc --noEmit` ou `npm.cmd run lint`.)*
- **Zéro erreur TypeScript, zéro `any` implicite** : Tout nouveau code dans `src/game/systems/`, `src/game/render/` et `src/components/` doit respecter les règles TypeScript strictes (typage explicite des paramètres, null-safety, exhaustivité sur les unions discriminées).
- **Performance cible** : 60 FPS stables sur le canvas de jeu. Éviter les allocations d'objets inutiles dans la boucle chaude (`update` / `render`) et ne jamais déclencher de re-render React à chaque frame (le HUD synchrone utilise `HudSnapshot` throttlé à ~15 Hz et `recoilRef` en DOM direct à 60 FPS).

---

## 2. Règle anti-conflit critique — Verrouillage de `src/game/engine.ts`

> **FICHIER VERROUILLÉ** : `src/game/engine.ts` (~81 Ko, 2 486 lignes) est un fichier monolithique critique.

1. **Seul l'agent maître (`orchestrator`) — ou un ticket explicitement dédié à l'intégration — a le droit de modifier `src/game/engine.ts`.**
2. **Interdiction d'ajouter de la logique métier ou de rendu inline dans `engine.ts`** : `engine.ts` ne doit servir que de chef d'orchestre technique (boucle `requestAnimationFrame`, gestion du cycle de vie, branchement des appels de fonctions vers les systèmes et renderers).
3. **Isolation obligatoire des nouvelles fonctionnalités** :
   - Toute nouvelle mécanique gameplay doit être codée dans un module isolé sous `src/game/systems/` (ex. `src/game/systems/barricades.ts`, `src/game/systems/perks.ts`, `src/game/systems/powerups.ts`, `src/game/systems/packAPunch.ts`).
   - Tout nouveau module de rendu visuel (DA comics, tracers, muzzle flash, effets caméra) doit être codé dans un module isolé sous `src/game/render/`.
4. **Aucun chevauchement de fichiers** : Deux tickets actifs simultanément ne doivent jamais cibler le même fichier.

---

## 3. Protection absolue des assets existants

- **NE JAMAIS supprimer, renommer ni déplacer** les assets existants dans :
  - `public/audio/` (`bo2_round_end.mp3`, `bo2_round_start.mp3`)
  - `public/assets/aistudio/` (`Call_of_Duty_Black_Ops_Zombies_Main_Menu_Theme_d550d518.mp3`, `ShivaMeTimbers_-_Call_of_Duty_Zombies_-_Round_Change_Sound_Effect_8a0542c2.m4a`, `wpn_an94_shot_plr.LN65.pc.snd_cfc4316f.wav`, `wpn_hamr_shot_plr.LN65.pc.snd_8b92f9e7.wav`)
  - `src/assets/images/` (`bo2_prison_loading_screen_1795556782241.jpg`)
- Les ajouts d'assets sont autorisés uniquement par ajout de nouveaux fichiers sans casser les URLs existantes référencées dans `src/game/audio.ts` et `src/components/TitleOverlay.tsx`.

---

## 4. Contrats de données & Source de vérité

- **Toute modification ou ajout d'une structure de données partagée** (types d'entités, champs de `HudSnapshot`, identifiants d'armes/atouts/power-ups, interfaces de systèmes) doit :
  1. Être validée et ajoutée d'abord dans `src/game/types.ts` (piloté par `orchestrator`).
  2. Être documentée immédiatement dans `CONTRACTS.md`.
- Les agents spécialisés ne doivent **pas** inventer de types parallèles incompatibles avec `src/game/types.ts`.

---

## 5. Matrice de propriété exclusive des fichiers

| Agent | Fichiers / Dossiers autorisés en écriture | Lecture |
| --- | --- | --- |
| `orchestrator` | `GDD.md`, `CONTRACTS.md`, `TASKS.md`, `src/game/types.ts`, `src/game/engine.ts`, `src/App.tsx`, `tsconfig.json` | Tout le repo |
| `gameplay-dev` | `src/game/weapons.ts`, `src/game/systems/**` | Tout le repo |
| `art-render-dev` | `src/game/lighting.ts`, `src/game/gore.ts`, `src/game/prisonMap.ts`, `src/game/render/**` | Tout le repo |
| `ui-audio-dev` | `src/components/**`, `src/index.css`, `src/game/audio.ts` | Tout le repo |
| `qa-reviewer` | `TASKS.md` (section bugs / statuts QA uniquement) | Tout le repo |

---

## 6. Protocole de suivi & Clôture d'un ticket (`TASKS.md`)

Avant de marquer un ticket `DONE` dans `TASKS.md`, l'agent responsable doit :
1. Vérifier qu'il n'a modifié **que** les fichiers déclarés dans la colonne `Fichiers cibles`.
2. Exécuter `npx tsc --noEmit` sans erreur.
3. Si des interfaces publiques ont été ajoutées, vérifier leur alignement avec `CONTRACTS.md`.
4. Mettre à jour le statut du ticket dans `TASKS.md` (`TODO` → `IN_PROGRESS` → `REVIEW` → `DONE`) dès qu'il est terminé, avec une note brève si une intégration dans `engine.ts` par `orchestrator` est requise.
