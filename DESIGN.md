# Crimson Line — Architecture & Design

This document explains the architecture: what each system is, why it
exists, and how the game stays extensible without rewrites. Written before
implementation, per the project brief — this is Phase 1.

## Core idea, restated as a design constraint

Two bases, one lane, energy-gated deployment, readable counters, fast
matches (2–5 min), an AI that reacts instead of spamming. Every
architecture decision below serves one of those constraints directly.

## Layered architecture

```
core/      → EventBus, shared types/enums. Zero dependencies on Phaser or React.
config/    → GameConfig: every tunable number in one file. No magic numbers elsewhere.
data/      → units/levels/upgrades as plain data. This is the "content" layer.
game/      → Phaser-only. Rendering, simulation, AI. Never imports from ui/.
  engine/    → Game bootstrap, scenes, procedural texture generation.
  entities/  → Unit, Base, UnitFactory. Pooled, data-driven.
  systems/   → Energy, Combat, Targeting, Spawn, Ability, ObjectPool. Stateless where possible.
  AI/        → AIController — the opponent's decision-making.
  effects/   → Particles, floating numbers, screen shake. "Juice."
  managers/  → LevelManager — thin accessor over level data.
services/  → SaveService, ProgressionService, AudioService. Storage/platform concerns.
ui/        → React-only. Screens, components, styles. Never imports from game/entities or game/systems.
```

**The one rule that makes this work:** `game/` (Phaser) and `ui/` (React)
never import each other directly. They communicate exclusively through
`core/EventBus` with a typed event map (`core/GameEvents.ts`). BattleScene
emits `energy:update`, `base:health`, `battle:victory`, etc.; React's HUD
subscribes to those same events. React emits `unit:deployRequest`,
`battle:pause`; BattleScene listens.

Why this matters: either side can be rebuilt independently. The renderer
could be swapped for something else without touching a single React
component, because React never held a reference to a Phaser object in the
first place. This is also what makes the single Phaser.Game instance
persist for the whole session (created once in `GameContext`, canvas
shown/hidden via CSS) instead of being torn down and rebuilt every time the
player opens a menu — expensive WebGL context creation only happens once.

## Why a single lane, and how multi-lane is not a rewrite

The battlefield is a vertical corridor: the player's base is at the bottom,
the enemy's at the top, units march toward each other and clash in the
middle (`TargetingSystem`: a unit engages the nearest living enemy unit
between it and the enemy base; once the lane ahead is clear, it marches on
the base itself). This is deliberately the simplest possible spatial model
that still produces readable, tactical battles — and it's what makes a 2–5
minute match achievable without a full RTS-style continuous-space engine.

`LevelConfig.lanes` already exists in the data schema. Extending to
multiple parallel lanes means: (1) multiple `laneX` values in
`GameConfig.world`, (2) `TargetingSystem` filtering by lane before
filtering by "ahead", (3) a lane-select control in the deploy UI. None of
that touches `Unit`, `CombatSystem`, `AIController`, or the save system —
it's additive by construction, not a rewrite.

## Entities & pooling

`Unit` is a pooled `Phaser.GameObjects.Container`. `UnitFactory` owns one
`ObjectPool<Unit>` per team and hands out/reclaims instances rather than
constructing and destroying GameObjects during battle — the single biggest
lever for avoiding GC pauses on mobile, where a 3-minute battle can easily
spawn 60+ units. `Base` is not pooled (exactly two ever exist).

Unit state (health, target, buffs, cooldowns) is generic; **combat math**
lives in `CombatSystem` (armor curve, crit, counter-bonus) and **ability
behavior** lives in `AbilitySystem` (one switch-case entry per `AbilityId`).
Splitting these out of `Unit` itself means balance changes and new
abilities never require touching animation/pooling code, and vice versa.

## Combat & the counter web

Damage formula: `damage * critMultiplier(if crit) * counterBonus(if
favorable matchup) → armor curve (100/(100+armor))`. Every unit lists two
units it's `strongAgainst` (+25% damage). These 20 directed edges form a
non-transitive web across the 10-unit roster — no single unit beats
everything, and every unit has a real answer. This list is also what the
AI's counter-play scoring reads from (see below), so balance and AI
intelligence come from the same source of truth instead of two systems
that can drift out of sync.

## The AI — a weighted decision system, not a scripted spammer

`AIController` re-evaluates the board on a fixed cadence (tightens as
`aiDifficulty` rises) and scores every unit it can currently afford:

- **+** if the unit counters something the player deployed recently (a
  short memory window, not omniscience)
- **+** for AoE units when the player has committed several units at once
- **+** for high-damage/high-HP units when either base is critically low
  (finish the game or defend it)
- **−** for spamming the same unit back-to-back
- **±** difficulty-scaled random noise — large at low difficulty (organic,
  beatable), shrinking toward zero at high difficulty (near-optimal play)

If nothing scores above a threshold, the AI deploys nothing that tick and
banks energy instead of dumping cheap units on a timer — this one rule is
what stops it from feeling like a slot machine. At higher difficulty it
sometimes commits to two units in the same tick if it can genuinely afford
both (a "combination"). The AI's own stat scaling
(`game/AI/aiScaling.ts`) is a flat multiplier off `aiDifficulty` — harder
levels change one number, not AI logic.

## Data-driven content — how 10 levels become "unlimited future levels"

`units.data.ts`, `levels.data.ts`, `upgrades.data.ts` are the entire
content of the game. Nothing in `game/` branches on a specific unit or
level id (`TextureFactory` and `AbilitySystem` switch on **type**, not on
"is this level 7", and are the only two places that even need a case added
per new unit — everything else, including the AI, is generic over the
roster array). Adding level 11 means adding one object to `LEVELS`; adding
unit 11 means one `UnitConfig` entry plus one `TextureFactory` silhouette
case. The engine, AI, save system and UI need zero changes.

## Progression, upgrades, and why they're a separate multiplier layer

`ProgressionService.getEffectiveStats(unitConfig)` applies purchased
upgrades as percentage/flat modifiers **on top of** the base
`UnitConfig.stats` at deploy time — base balance in `units.data.ts` never
mutates. This keeps two concerns cleanly separated: "is Archer vs. Mage a
fair fight" (balance, in data) and "how much stronger is a level-20 player
than a fresh one" (meta-progression, in `ProgressionService`). The AI never
reads player upgrades — its scaling is difficulty-only — so upgrades affect
*how the player plays*, not *what the AI has to deal with in absolute
terms*, keeping every level's difficulty curve predictable.

## Save system

`ISaveService` is a two-method interface (`load`/`save`/`reset`);
`LocalStorageSaveService` is the only implementation today.
`ProgressionService` is the single writer of `PlayerProgress` and the only
thing that touches the save service — a future `CloudSaveService`
implementing the same interface is a one-line swap in `GameContext.tsx`,
with an obvious merge point for conflict resolution when local and cloud
saves disagree.

## Visual identity, honestly

There is no external art pipeline available in this environment. Rather
than ship placeholder gray rectangles, every texture — units, bases,
background parallax layers, particles, projectiles — is generated at boot
by `TextureFactory` using `Phaser.Graphics` against one shared palette
(`palette.ts`): flat-shaded silhouettes, gradient fills, team-colored rim
outlines, WebGL `postFX` glow on top. Each unit has a distinct, readable
silhouette (a spear unit reads differently from a robed caster from a
hulking giant) built from a small set of parametric drawing functions
rather than 10 fully bespoke illustrations.

Animation is tween-driven against these static composites rather than
frame-by-frame sprite sheets: idle bob, walk cycle, attack lunge, hit-flash,
crit shake + camera shake, spawn scale-in, death fall-and-fade, and a
per-ability glow/particle burst are all `scene.tweens` acting on
scale/rotation/tint. This is a legitimate, common technique for stylized
mobile games and keeps texture memory and draw calls low — it is not a
substitute for hand-authored animation, and that trade-off is deliberate
given the constraints, not hidden.

## Audio architecture

`AudioService` synthesizes SFX at runtime via WebAudio (oscillator + gain
envelope "recipes" per event: deploy, hit, crit, death, ability, victory,
defeat, coin, upgrade, UI tap, base hit) so the game is never silent and
every action has immediate feedback with zero asset loading cost.
`playMusic` / `playAmbience` / `playVoiceLine` are real methods with a real
manifest (`AUDIO_MANIFEST`) wired to Phaser's sound manager; they're no-ops
today only because there are no authored tracks to point them at — dropping
files into `src/assets/audio/` and registering keys is the entire
integration step, no call site changes.

## Performance choices for 60fps on mobile

- **Object pooling** for units (biggest win — see above) and for floating
  damage text.
- **Phaser's built-in particle pooling** (`scene.add.particles` +
  `.explode()`) instead of hand-rolled particle GameObjects.
- **Baked textures, not per-frame redraws**: `TextureFactory` runs once at
  boot; nothing re-generates a texture during gameplay.
- **Self-clamped frame delta** (`BattleScene.update`, capped at 150ms):
  protects against a single huge time-jump (tab backgrounded and resumed,
  a GC pause) turning into teleporting units or a base taking damage
  "in the future," without relying on Phaser's own focus-based delta
  smoothing, which is disabled (`smoothStep: false`) because it can
  silently run the whole simulation in slow motion in some embedding
  contexts — a real bug found and fixed during this build (see git log).
- **Single manual `strict` TypeScript build** with `noUnusedLocals` /
  `noUnusedParameters` — catches dead code before it ships.

## Mobile & PWA

`vite.config.ts` sets `server.host: true` (LAN-reachable dev server) and a
production PWA config (`vite-plugin-pwa`): manifest with portrait
orientation and standalone display, generated icon set (192/512/512
maskable), offline precaching via a generated service worker. `index.html`
sets `viewport-fit=cover` and `apple-mobile-web-app-capable` for Dynamic
Island / notch safe areas, which the CSS then respects via
`env(safe-area-inset-*)` on every full-screen UI panel. Touch targets in
the HUD are sized for thumb reach; `touch-action: manipulation` and
disabled text-selection avoid the double-tap-zoom and long-press-select
behaviors that make web games feel non-native on iOS Safari.

## Future systems — why they don't require a rewrite

| System | Extension point |
|---|---|
| PvP / online multiplayer | `AIController`'s decisions are already pure functions of a `AIBoardSnapshot` — a networked opponent replaces the AI's *decision source*, not the battle simulation. `EventBus` payloads are already serializable. |
| Daily missions / achievements | New service alongside `ProgressionService`, reading the same `PlayerProgress.stats` that's already tracked (battles played/won, damage dealt, units deployed). |
| Battle Pass / Store / Inventory / Cosmetics | `UnitConfig` already separates `color` (visual) from `stats` (balance) — skins are a second texture-generation pass keyed by an owned-cosmetics list in `PlayerProgress`, not a new unit system. |
| Clans / Leaderboards | Additive services behind the same `ISaveService`-style interface pattern, feeding off existing `stats`. |
| Heroes / additional factions / seasonal content / new campaigns | All content, no engine change: new `UnitConfig`/`LevelConfig` entries, following the exact pattern the current 10 units and 10 levels already use. |

## Known, deliberate scope limits

See the "What's actually implemented" section of `README.md`. In short:
procedurally generated art and synthesized audio (no external pipeline
available here), single lane rendered today (multi-lane data-ready), and
the future-systems list above is architected for but not built.
