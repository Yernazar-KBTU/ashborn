# Environment — Ashborn

<!-- Phase 4 (references/environment.md). Commands verified by a real run.
VERIFIED is switched only by `studio.py verify`. CAPTURE writes images to
.studioigor/captures/. -->
VERIFIED: yes

## Installed
| tool | version | why |
|---|---|---|
| node / npm | 24.21 | сборка и dev-сервер |
| phaser | 4.2.1 | движок |
| vite | 8.4 | dev-сервер, сборка |
| typescript | 6.0 | strict-проверка типов (ловит API Phaser 3) |
| vitest | 5.1 | тесты чистой логики |
| playwright + chromium | 1.65 / 1255 | headless-кадры (tools/capture.mjs) |
| eslint + typescript-eslint | 10 / 8 | линтер |
| codex CLI | — | картинки (tools/gen.sh) |
| ffmpeg / ffprobe | ~/.local/bin (не в PATH: звать полным путём) | звук, видео-кадры |
| Pillow, say, sips | — | вырезка, временная озвучка |
| prettier | 3 | формат |

## Agent integrations
Скиллы в .claude/skills/ (phaser-core, platformer, game-feel …) и документация в node_modules/phaser/skills/. MCP движка не нужен (код в репозитории); Playwright MCP не ставим — съёмка через capture.mjs.

## Commands
RUN: npm run dev -- --open
TEST: npx tsc --noEmit && npx vitest run
BUILD: npm run build
CAPTURE: npm run build && node tools/capture.mjs --dir dist --out .studioigor/captures/hello --duration 4 --every 1 --inputs tools/inputs/hello.json --wait-for "window.__GAME__?.ready"
EDITOR: none — the code is in the repository

## Pitfalls
- Phaser 4, не 3: фильтры вместо preFX/postFX, setLighting(true) вместо Light2D, setTintFill нет, Math.TAU = 2π. Сверять с node_modules/phaser/types и docs/skills в пакете.
- Кадры только headless (capture.mjs). Окно браузера автора без спроса не открывать; RUN (--open) — только когда автор просит поиграть.
- FPS мерить только в настоящем Chrome с окном и только с разрешения автора.
- Не запускать `npm audit fix --force`.
- Homebrew и git-lfs не стоят: репозиторий локальный, push не делаем; картинки хранятся в git как есть (references/ и mood_only/ в .gitignore).
- typescript 7 не ставить, пока typescript-eslint его не поддерживает.
- Генерации Codex строго по одной; флаги -i после текста промпта (tools/gen.sh так и делает).
