# Окружение — исследование (2026-11-26)

Источники: references/environment.md §8 (Web), урок d02 (оговорки), npm registry.

- Node 24.21, npm; phaser 4.2.1; vite 8.4; typescript 6.0 (7.x не поддержан typescript-eslint); vitest 5.1; playwright 1.65 + chromium 1255 (поставлен в проекте); eslint 10 + typescript-eslint 8.
- Кадры: `tools/capture.mjs` (шаблон скилла), headless Chromium; на macOS WebGL идёт через GPU. `render.preserveDrawingBuffer: true` в конфиге игры.
- Оговорки урока: перед кодом читать доки в пакете Phaser 4; кадры только headless; FPS мерить только в настоящем Chrome с окном и только с разрешения автора; не запускать `npm audit fix --force`.
- MCP для движка не нужен (Phaser — код в репозитории). Playwright MCP не ставим: capture.mjs покрывает съёмку, экономим лимит.
- Картинки: Codex CLI (`tools/gen.sh`), по одной; вырезка пурпура `tools/key_out.py`.
