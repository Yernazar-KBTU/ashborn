# Technology — Ashborn

<!-- Phase 3 (references/stack.md). ENGINE — one of: godot, godot-mono, unity,
unreal, web, defold, bevy (read by studio.py and envcheck.py). DIMENSION — 2D or 3D
(2.5D with 3D models is 3D); envcheck.py recommends Blender for 3D. -->
ENGINE: web
ENGINE VERSION: Phaser 4.2.1 + Vite 8.4 + TypeScript 6.0
DIMENSION: 2D
LANGUAGE: TypeScript
PLATFORMS: браузер на ПК (клавиатура, геймпад)

## Decision
- context: живописная 2D-метроидвания в браузере; важны мягкий свет, свечение, маска волны возрождения, отзывчивое управление
- options: Phaser 4 — WebGL-рендер с фильтрами и 2D-светом, браузер из коробки / API путают с v3; Godot 4.7 — установлен, редактор / веб-экспорт урезан, гайд не на нём; PixiJS 8 — быстрый рендер / нет сцен, ввода, звука
- choice and why: Phaser 4 + TypeScript + Vite: выбор автора по гайду (GAME_BRIEF.md), сильнейший 2D-веб-стек со светом по картам нормалей
- consequences: залы — большие картины (2 состояния) + свет/частицы кодом; сборка `npm run build` в dist/; следить за размером текстур (WebP) и 60 FPS

## Budgets
60 FPS в бою с боссом и во время волны; ≤ 300 draw calls; сборка ≤ 150 МБ; первый зал грузится ≤ 5 с

## Project structure
src/main.ts · src/core/ (цикл, rng, ввод, сохранение) · src/systems/ (логика без Phaser) · src/scenes/ (экраны и тестовые сцены) · src/data/*.json (числа) · public/assets/ (картины, спрайты, звук) · art/ (исходники генераций и промпты) · tools/ · tests/
