# Graph Report - ashborn  (2026-11-27)

## Corpus Check
- 193 files · ~148,772 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 5, .gd 2, .graphify-bak 1)

## Summary
- 1627 nodes · 3065 edges · 119 communities (98 shown, 21 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 125 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e5fee16b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- refs.py
- autopilot.py
- GameScene.ts
- check_docs.py
- re
- MetaScenes.ts
- envcheck.py
- mover.ts
- GameScene
- json
- learn.py
- package.json
- tools/capture.mjs
- KairView
- StudioCapture
- web/capture.mjs
- example_prop.py
- studioigor — agent game-development pipeline
- hall.py
- preview.py
- Master Router — Game-Development Skill Dispatcher
- studioigor/README.md
- HallScene
- argparse
- board.py
- subprocess
- main.ts
- Ashborn: карта 13 шагов гайда автора (studioigor) для нашей игры
- Phaser 4 core
- Input systems
- Performance optimization
- Phaser 4 Arcade Physics
- Save systems
- compilerOptions
- Camera systems
- Game UI/UX
- Shader programming (cross-engine)
- Audio design
- Dialogue systems
- Game feel (juice)
- Level design
- Pipeline — phases and gates
- Art bible — Ashborn
- Pipeline — phases and gates
- Create Game Assets
- export_glb.py
- Art bible — {name}
- Kair.ts
- Behavior trees and Utility AI
- Prototype Fast
- Design — Ashborn
- asset_report.py
- Platformer
- Design — {name}
- Ashborn: бриф игры
- Playtests
- art_queue.py
- Правила для Claude в проекте Ashborn
- Game AI architecture
- BotInput
- Game docs
- {name} — project rules (studioigor)
- .claude/agents/tech-artist.md
- math
- templates/agents/tech-artist.md
- Assets — {name}
- Concept — {name}
- Story — {name}
- Ashborn — как играть в демо
- Assets — Ashborn
- Concept — Ashborn
- Environment — Ashborn
- Story — Ashborn
- .claude/agents/game-designer.md
- .claude/agents/gameplay-programmer.md
- .claude/agents/level-designer.md
- .claude/agents/narrative-designer.md
- .claude/agents/qa-tester.md
- .claude/agents/sound-designer.md
- Art direction brief
- templates/agents/game-designer.md
- templates/agents/gameplay-programmer.md
- templates/agents/level-designer.md
- templates/agents/narrative-designer.md
- templates/agents/qa-tester.md
- templates/agents/sound-designer.md
- Environment — {name}
- Ashborn: запуск всей игры одним заданием
- interface
- interface
- interface
- Backlog
- studioigor — {name}
- Technology — {name}
- Backlog
- studioigor — Ashborn
- Technology — Ashborn
- .claude/agents/art-director.md
- templates/agents/art-director.md
- Scope — the contract in numbers
- Scope — the contract in numbers
- key_out.py
- Playtests
- smoke.test.ts
- Ashborn: с чего начать
- .claude/CLAUDE.md
- studioigor/DECISIONS.md
- INDEX.md
- preferences.md
- user-choices/README.md
- .studioigor/DECISIONS.md
- PREFERENCES.md
- environment.md
- mech-M01.md
- stack.md
- REVIEW_LIST.md
- gen.sh
- shoot_hall.sh

## God Nodes (most connected - your core abstractions)
1. `GameScene` - 51 edges
2. `run_tick()` - 31 edges
3. `cmd_start()` - 27 edges
4. `RefSet` - 26 edges
5. `read()` - 26 edges
6. `KairView` - 25 edges
7. `Checker` - 22 edges
8. `cmd_status()` - 22 edges
9. `run()` - 21 edges
10. `main()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Gotchas` --references--> `parse()`  [INFERRED]
  .claude/skills/save-systems/SKILL.md → .claude/skills/studioigor/scripts/scope.py
- `1. Engine-neutral dialogue graph (data, not code)` --references--> `gate_open()`  [INFERRED]
  .claude/skills/dialogue-systems/SKILL.md → .claude/skills/studioigor/scripts/studio.py
- `canEscape()` --calls--> `newMover()`  [EXTRACTED]
  tests/gate.test.ts → src/systems/mover.ts
- `canEscape()` --calls--> `stepMover()`  [EXTRACTED]
  tests/gate.test.ts → src/systems/mover.ts
- `log_rows()` --calls--> `read()`  [EXTRACTED]
  .claude/skills/studioigor/scripts/autopilot.py → .claude/skills/studioigor/scripts/studio.py

## Import Cycles
- None detected.

## Communities (119 total, 21 thin omitted)

### Community 0 - "refs.py"
Cohesion: 0.08
Nodes (48): arena_contents(), cc_license(), clean_title(), cmd_add(), cmd_arena(), cmd_artstation(), cmd_drop(), cmd_lospec() (+40 more)

### Community 1 - "autopilot.py"
Cohesion: 0.10
Nodes (46): alive(), ap_dir(), auto_report(), build_prompt(), cell(), changed_files(), claude_cmd(), cmd_prompt() (+38 more)

### Community 2 - "GameScene.ts"
Cohesion: 0.06
Nodes (35): Act, botLog, botTimes, Box, has(), HAVE, Mech, overlap() (+27 more)

### Community 3 - "check_docs.py"
Cohesion: 0.09
Nodes (19): anchors_of(), add(), build_parser(), Checker, github_slug(), heading_text(), is_regular_file(), Issue (+11 more)

### Community 4 - "re"
Cohesion: 0.13
Nodes (41): main(), parse(), run_count(), add_ignore(), autopilot_line(), balance(), cell(), cmd_commit() (+33 more)

### Community 5 - "MetaScenes.ts"
Cohesion: 0.08
Nodes (14): audio, AudioSys, Bus, clearRun(), cur, loadRun(), newRun(), Run (+6 more)

### Community 6 - "envcheck.py"
Cohesion: 0.17
Nodes (30): app_version(), check_bevy(), check_common(), check_defold(), check_godot(), check_mcp(), check_mobile(), check_unity() (+22 more)

### Community 7 - "mover.ts"
Cohesion: 0.11
Nodes (28): vitest, BotView, KEYS, PAD, buildPanel(), update(), Def, DEFS (+20 more)

### Community 8 - "GameScene"
Cohesion: 0.14
Nodes (7): run(), saveRun(), GameScene, damageMul(), onHit(), stageOf(), stunEnemy()

### Community 9 - "json"
Cohesion: 0.11
Nodes (11): main(), cutout(), main(), spans(), cutout(), main(), stats(), main() (+3 more)

### Community 10 - "learn.py"
Cohesion: 0.17
Nodes (27): all_items(), cmd_accept(), cmd_for_phase(), cmd_list(), cmd_prefer(), cmd_propose(), cmd_radar(), cmd_reject() (+19 more)

### Community 11 - "package.json"
Cohesion: 0.08
Nodes (30): dependencies, phaser@^4.2.1, devDependencies, eslint@^10.15.0, @eslint/js@^10.0.1, playwright@^1.65.1, prettier@^3.10.1, typescript@^6.0.3 (+22 more)

### Community 12 - "tools/capture.mjs"
Cohesion: 0.07
Nodes (25): argv, COLS, done(), due, DURATION, errors, events, EVERY (+17 more)

### Community 13 - "KairView"
Cohesion: 0.10
Nodes (3): MoveGym, Chain, KairView

### Community 15 - "web/capture.mjs"
Cohesion: 0.07
Nodes (25): argv, COLS, done(), due, DURATION, errors, events, EVERY (+17 more)

### Community 16 - "example_prop.py"
Cohesion: 0.11
Nodes (11): build(), Builder, collision_box(), finish(), hex_rgba(), main(), origin_to_base(), palette_material() (+3 more)

### Community 17 - "studioigor — agent game-development pipeline"
Cohesion: 0.08
Nodes (25): Common failures, Core rules, Gauntlet — targeted, only for what matters most, How to ask the user, Independent development — autopilot, Phase 10 — Release, Phase 1 — Idea, Phase 2 — Style (+17 more)

### Community 18 - "hall.py"
Cohesion: 0.17
Nodes (17): art_dir(), cmd_coolfar(), cmd_far(), cmd_fit(), cmd_grade(), cmd_markup(), cmd_moss(), cmd_nudge() (+9 more)

### Community 19 - "preview.py"
Cohesion: 0.18
Nodes (16): bounds(), fail(), fit_camera(), hex_linear(), import_model(), main(), orbit_dir(), parse_args() (+8 more)

### Community 20 - "Master Router — Game-Development Skill Dispatcher"
Cohesion: 0.10
Nodes (19): 1. Engine detection (project fingerprint), 2. Task classification (phrasing → category), 3. Routing table (task → category → skill), 3a. Engine skills — read the one matching the detected engine + sub-task, 3b. Disciplines — load **with** the engine skill (concept ↔ engine API), 3c. Ownership on shared requests, 3d. Genres — load **with** the engine skill (bind `*` to the detected engine), 3e. Workflows — engine-independent process & shipping (+11 more)

### Community 21 - "studioigor/README.md"
Cohesion: 0.10
Nodes (18): Autopilot: "make the game yourself", How it feels, Install in one prompt, License, Links, Requirements, Автопилот: «сделай игру сам», Как это выглядит (+10 more)

### Community 23 - "argparse"
Cohesion: 0.20
Nodes (11): analyse(), check_log(), grace_ticks(), main(), non_negative(), parse_args(), positive(), print_text() (+3 more)

### Community 24 - "board.py"
Cohesion: 0.20
Nodes (11): build(), find_root(), free_port(), from_refs(), load_spec(), main(), serve(), do_POST() (+3 more)

### Community 25 - "subprocess"
Cohesion: 0.22
Nodes (8): dims(), main(), to_png(), tool(), notify(), img_size(), probe_duration(), run()

### Community 26 - "main.ts"
Cohesion: 0.14
Nodes (10): HALLS, mods, ORDER, prevOf(), q, room, scenes, Window (+2 more)

### Community 27 - "Ashborn: карта 13 шагов гайда автора (studioigor) для нашей игры"
Cohesion: 0.12
Nodes (16): Ashborn: карта 13 шагов гайда автора (studioigor) для нашей игры, Режим автопилота (все этапы подряд), Этап 0. Запуск: сильнейшая модель и скилл, Этап 10. История и голоса, Этап 11. Ролики (у нас без видео), Этап 12. Босс, Этап 13. Заставка, звук и финальная проверка, Этап 1. Скилл и идея (+8 more)

### Community 28 - "Phaser 4 core"
Cohesion: 0.12
Nodes (15): 1. Game config and boot, 2. A scene with the full lifecycle, 3. Cross-scene data and events, 4. Scene transitions, 5. HTML over the canvas, 6. Camera follow, Gotchas, Patterns (+7 more)

### Community 29 - "Input systems"
Cohesion: 0.13
Nodes (14): 1. Actions over raw keys; edge vs held, 2. Analog deadzone and sensitivity, 3. Action buffer for discrete presses, 4. Rebinding with conflict detection, 5. Binding audit (headless, exits 1 on problems), Check it, Core workflow, Gotchas (+6 more)

### Community 30 - "Performance optimization"
Cohesion: 0.13
Nodes (14): 1. Frame budget split, 2. Where each engine reports the split, 3. Headless CPU frame-time check (Godot), 4. Object pooling (stop allocating and freeing in hot loops), 5. Cut draw calls and state changes, 6. Kill per-frame allocations (GC spikes are periodic hitches), Core workflow, Gotchas (+6 more)

### Community 31 - "Phaser 4 Arcade Physics"
Cohesion: 0.13
Nodes (14): 1. Enable Arcade Physics, 2. Top-down movement, 3. Platformer with a ground check, 4. Collider vs overlap, 5. Pooled projectiles, Gotchas, Patterns, Phaser 4 Arcade Physics (+6 more)

### Community 32 - "Save systems"
Cohesion: 0.13
Nodes (14): 1. State as plain data, 2. Atomic, crash-safe write (temp + rename), 3. Versioned load with migration, 4. Slots and throttled autosave, 5. Round-trip and corruption test (headless), Check it, Core workflow, Gotchas (+6 more)

### Community 33 - "compilerOptions"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, lib, module, moduleResolution, noEmit, noUnusedLocals, noUnusedParameters (+6 more)

### Community 34 - "Camera systems"
Cohesion: 0.14
Nodes (13): 1. Godot 2D built-in follow: smoothing + bounds (don't hand-roll first), 2. Frame-rate-independent smooth follow (when you hand-roll it), 3. Deadzone + look-ahead (lead the player, ignore jitter), 4. 3D third-person orbit with collision push-in, 5. Screen shake hook (owned trigger lives in `game-feel`), Camera systems, Core workflow, Gotchas (+5 more)

### Community 35 - "Game UI/UX"
Cohesion: 0.14
Nodes (13): 1. Anchors and containers, 2. Scaling settings, 3. Safe-area inset, 4. Focus on open, 5. Event-driven HUD, Game UI/UX, Gotchas, Patterns (+5 more)

### Community 36 - "Shader programming (cross-engine)"
Cohesion: 0.14
Nodes (13): 1. Sample, tint, combine, 2. Scrolling UVs, frame-rate independent, 3. Dissolve with a glowing edge, 4. Fresnel rim light, Check it, Core workflow, Gotchas, Patterns (+5 more)

### Community 37 - "Audio design"
Cohesion: 0.15
Nodes (12): 1. Bus routing and slider-to-gain mapping, 2. Ducking via sidechain (music dips under voice), 3. SFX variation (kill the "machine gun" repeat), 4. Beat-synced events (quantize to the music grid), Audio design, Gotchas, Patterns, References (+4 more)

### Community 38 - "Dialogue systems"
Cohesion: 0.15
Nodes (12): 1. Engine-neutral dialogue graph (data, not code), 2. Runner step (a state machine over the graph), 3. Ink — branching with knots, choices, and variables (inkle), 4. Yarn Spinner — nodes, options, and commands (Yarn Spinner 3.x), Core workflow, Dialogue systems, Gotchas, Patterns (+4 more)

### Community 39 - "Game feel (juice)"
Cohesion: 0.15
Nodes (12): 1. Screen shake from decaying trauma, 2. Hit-stop that survives overlapping hits, 3. Squash, stretch and overshoot, Game feel (juice), Gotchas, Patterns, References, Related skills (+4 more)

### Community 40 - "Level design"
Cohesion: 0.15
Nodes (12): 1. Measure the real jump (headless), 2. Pacing as data, with a check, 3. Gating and the critical path (a small graph), Check it, Core workflow, Gotchas, Level design, Patterns (+4 more)

### Community 41 - "Pipeline — phases and gates"
Cohesion: 0.15
Nodes (12): Phase 0 — Start, Phase 10 — Release, Phase 1 — Idea, Phase 2 — Style, Phase 3 — Platform and engine, Phase 4 — Environment, Phase 5 — Assets and look-dev, Phase 6 — Mechanics (+4 more)

### Community 42 - "Art bible — Ashborn"
Cohesion: 0.15
Nodes (12): Art bible — Ashborn, Camera and composition, Depth rules (урок d04, для всех залов), Direction, Forbidden, Form and materials, Lighting, Palette (+4 more)

### Community 43 - "Pipeline — phases and gates"
Cohesion: 0.15
Nodes (12): Phase 0 — Start, Phase 10 — Release, Phase 1 — Idea, Phase 2 — Style, Phase 3 — Platform and engine, Phase 4 — Environment, Phase 5 — Assets and look-dev, Phase 6 — Mechanics (+4 more)

### Community 44 - "Create Game Assets"
Cohesion: 0.17
Nodes (11): Choose the production path, Core workflow, Create Game Assets, Gotchas, Image-generation handoff, Quality gates, Raster QA recipes, References (+3 more)

### Community 45 - "export_glb.py"
Cohesion: 0.29
Nodes (8): apply_transforms_safely(), collect_objects(), fail(), is_hint(), is_identity_rs(), main(), parse_args(), stats()

### Community 46 - "Art bible — {name}"
Cohesion: 0.17
Nodes (11): Art bible — {name}, Camera and composition, Direction, Forbidden, Form and materials, Lighting, Palette, References (+3 more)

### Community 47 - "Kair.ts"
Cohesion: 0.18
Nodes (9): phaser, P, ANIMS, BACK, HAND, HEAD, KAIR_SCALE, KairAnim (+1 more)

### Community 48 - "Behavior trees and Utility AI"
Cohesion: 0.18
Nodes (10): Behavior trees and Utility AI, Gotchas, Headless tick test, References, Related skills, The lifecycle contract, Utility scoring in one snippet, Version notes (+2 more)

### Community 49 - "Prototype Fast"
Cohesion: 0.18
Nodes (10): 1. `BRIEF.md`, 2. Only the verb is real (engine-neutral pseudocode), 3. Keep, kill or retune, Gotchas, Patterns, Prototype Fast, Related skills, Verify (+2 more)

### Community 50 - "Design — Ashborn"
Cohesion: 0.18
Nodes (10): Changelog, Content, Design — Ashborn, Difficulty, Economy, Game designer ideas, M01 — Движение Кайра, Mechanic specs (+2 more)

### Community 51 - "asset_report.py"
Cohesion: 0.29
Nodes (4): alpha_stats(), inspect(), main(), parse_size()

### Community 52 - "Platformer"
Cohesion: 0.20
Nodes (9): Engine pointers, Feel targets, Gotchas, Pattern 1: the feel core, Platformer, References, Version notes, When to use (+1 more)

### Community 53 - "Design — {name}"
Cohesion: 0.20
Nodes (9): Changelog, Content, Design — {name}, Difficulty, Economy, Game designer ideas, Mechanic specs, Mechanics (+1 more)

### Community 54 - "Ashborn: бриф игры"
Cohesion: 0.20
Nodes (9): Ashborn: бриф игры, Герой и оружие, Главный «вау-момент», Демо (цель), Идея в одном предложении, Механики, Мир, Платформа и инструменты (+1 more)

### Community 55 - "Playtests"
Cohesion: 0.20
Nodes (9): 2026-11-26 · Шаг 3 · зал r1 «Пробуждение» (доска step3_board.jpg), 2026-11-26 · Шаг 5 · анимации v1 (hero_anims.jpg), 2026-11-26 · Шаг 5 · анимации v2 (kair_v2_all.mp4), 2026-11-26 · Шаги 4–5, 2026-11-27 · Unity · босс, меню, темнота, 2026-11-27 · Unity · огонь и атаки, 2026-11-27 · Отзыв автора, Playtests (+1 more)

### Community 56 - "art_queue.py"
Cohesion: 0.53
Nodes (8): far_job(), gen(), hall_job(), hp(), image_job(), log(), main(), prompt()

### Community 57 - "Правила для Claude в проекте Ashborn"
Cohesion: 0.22
Nodes (8): graphify, Главный процесс, Инструменты на этом Mac, Наша игра вместо «Уголька» (замены), Наши правила поверх гайда, Правила для Claude в проекте Ashborn, Студия (studioigor): начало каждой сессии, Утверждённый стиль (решено автором, не переспрашивать)

### Community 58 - "Game AI architecture"
Cohesion: 0.22
Nodes (8): Game AI architecture, Gotchas, Pick the decision model, References, Related skills, Version notes, When to use, Workflow

### Community 60 - "Game docs"
Cohesion: 0.25
Nodes (7): Game docs, Gotchas, Related skills, Resources, What to write, and when, When to use, Workflow

### Community 61 - "{name} — project rules (studioigor)"
Cohesion: 0.25
Nodes (7): Commands and code, Do not touch, Game first, Git, {name} — project rules (studioigor), Questions to the user, Start of every session

### Community 62 - ".claude/agents/tech-artist.md"
Cohesion: 0.29
Nodes (6): Blender — headless only, First, Materials, shaders, VFX, Return (and nothing else), Studio rules, What you may touch

### Community 63 - "math"
Cohesion: 0.52
Nodes (3): checkerboard(), fit_nearest(), main()

### Community 64 - "templates/agents/tech-artist.md"
Cohesion: 0.29
Nodes (6): Blender — headless only, First, Materials, shaders, VFX, Return (and nothing else), Studio rules, What you may touch

### Community 65 - "Assets — {name}"
Cohesion: 0.29
Nodes (6): Assets — {name}, Conventions, Inventory, License registry, Requests to the user, Strategy by category

### Community 66 - "Concept — {name}"
Cohesion: 0.29
Nodes (6): Anti-pillars, Concept — {name}, Pillars, Pitch, Slots, What the agent decided

### Community 67 - "Story — {name}"
Cohesion: 0.29
Nodes (6): Arc (key beats), Characters, Cutscenes, Logline, Story — {name}, World

### Community 68 - "Ashborn — как играть в демо"
Cohesion: 0.29
Nodes (6): Ashborn — как играть в демо, Для проверки (отладка), Запуск, Управление, Что в демо, Что временное (можно заменить)

### Community 69 - "Assets — Ashborn"
Cohesion: 0.29
Nodes (6): Assets — Ashborn, Conventions, Inventory, License registry, Requests to the user, Strategy by category

### Community 70 - "Concept — Ashborn"
Cohesion: 0.29
Nodes (6): Anti-pillars, Concept — Ashborn, Pillars, Pitch, Slots, What the agent decided

### Community 71 - "Environment — Ashborn"
Cohesion: 0.29
Nodes (6): Agent integrations, Bot and checks, Commands, Environment — Ashborn, Installed, Pitfalls

### Community 72 - "Story — Ashborn"
Cohesion: 0.29
Nodes (6): Arc (key beats), Characters, Cutscenes, Logline, Story — Ashborn, World

### Community 73 - ".claude/agents/game-designer.md"
Cohesion: 0.33
Nodes (5): First, How you write a spec (5–10 lines), Modes (the lead names one), Return (and nothing else), Studio rules

### Community 74 - ".claude/agents/gameplay-programmer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 75 - ".claude/agents/level-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 76 - ".claude/agents/narrative-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 77 - ".claude/agents/qa-tester.md"
Cohesion: 0.33
Nodes (5): First, How you check, Not allowed, Return (and nothing else), Studio rules

### Community 78 - ".claude/agents/sound-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 79 - "Art direction brief"
Cohesion: 0.33
Nodes (5): Art direction brief, Game frame, Technical contract, Visual system, Visual target

### Community 80 - "templates/agents/game-designer.md"
Cohesion: 0.33
Nodes (5): First, How you write a spec (5–10 lines), Modes (the lead names one), Return (and nothing else), Studio rules

### Community 81 - "templates/agents/gameplay-programmer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 82 - "templates/agents/level-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 83 - "templates/agents/narrative-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 84 - "templates/agents/qa-tester.md"
Cohesion: 0.33
Nodes (5): First, How you check, Not allowed, Return (and nothing else), Studio rules

### Community 85 - "templates/agents/sound-designer.md"
Cohesion: 0.33
Nodes (5): First, How you work, Return (and nothing else), Studio rules, What you may touch

### Community 86 - "Environment — {name}"
Cohesion: 0.33
Nodes (5): Agent integrations, Commands, Environment — {name}, Installed, Pitfalls

### Community 87 - "Ashborn: запуск всей игры одним заданием"
Cohesion: 0.33
Nodes (5): Ashborn: запуск всей игры одним заданием, Когда останавливаться и звать автора, Правила работы, Что делать, Что уже решено (не переспрашивать)

### Community 88 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 89 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 90 - "interface"
Cohesion: 0.40
Nodes (4): interface, default_prompt, display_name, short_description

### Community 91 - "Backlog"
Cohesion: 0.40
Nodes (4): Backlog, Later, Now, Out-of-scope ideas

### Community 92 - "studioigor — {name}"
Cohesion: 0.40
Nodes (4): Now, Open questions, Session log, studioigor — {name}

### Community 93 - "Technology — {name}"
Cohesion: 0.40
Nodes (4): Budgets, Decision, Project structure, Technology — {name}

### Community 94 - "Backlog"
Cohesion: 0.40
Nodes (4): Backlog, Later, Now, Out-of-scope ideas

### Community 95 - "studioigor — Ashborn"
Cohesion: 0.40
Nodes (4): Now, Open questions, Session log, studioigor — Ashborn

### Community 96 - "Technology — Ashborn"
Cohesion: 0.40
Nodes (4): Budgets, Decision, Project structure, Technology — Ashborn

### Community 97 - ".claude/agents/art-director.md"
Cohesion: 0.50
Nodes (3): "References" mode, "Review" mode, Studio rules

### Community 98 - "templates/agents/art-director.md"
Cohesion: 0.50
Nodes (3): "References" mode, "Review" mode, Studio rules

### Community 99 - "Scope — the contract in numbers"
Cohesion: 0.50
Nodes (3): Contract, Reference inventory, Scope — the contract in numbers

### Community 100 - "Scope — the contract in numbers"
Cohesion: 0.50
Nodes (3): Contract, Reference inventory, Scope — the contract in numbers

## Knowledge Gaps
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `phaser` connect `Kair.ts` to `GameScene.ts`, `MetaScenes.ts`, `mover.ts`, `package.json`, `main.ts`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Should `refs.py` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Why does `vite` connect `package.json` to `ref_node_fs`?**
  _High betweenness centrality (0.011) - this node is a cross-community bridge._
- **Should `autopilot.py` be split into smaller, more focused modules?**
  _Cohesion score 0.10144230769230769 - nodes in this community are weakly interconnected._
- **Why does `KairView` connect `KairView` to `GameScene.ts`, `mover.ts`, `GameScene`, `Kair.ts`, `HallScene`?**
  _High betweenness centrality (0.010) - this node is a cross-community bridge._
- **Should `GameScene.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05925925925925926 - nodes in this community are weakly interconnected._
- **Should `check_docs.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09224318658280922 - nodes in this community are weakly interconnected._