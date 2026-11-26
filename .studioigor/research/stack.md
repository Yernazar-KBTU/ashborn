# Стек — исследование (2026-11-26)

Источники: `npm view phaser dist-tags` (latest 4.2.1, 2026-07-09), документация в пакете `node_modules/phaser/skills/*` и `docs/`, урок автора d02-style, скилл phaser-core (проверен 2026-11-11).

- Игра: 2D-метроидвания, браузер на ПК, клавиатура + геймпад; живопись картинами залов + свет и частицы кодом.
- Phaser 4.2.1 (WebGL): новый рендер на RenderNode, фильтры вместо preFX/postFX (`enableFilters()`, `filters.internal/external`: Glow, Blur, Bokeh, Vignette, GradientMap, ImageLight, Mask), свет `this.lights.enable()` + `setLighting(true)` с картами нормалей и self-shadow, Gradient/Noise-объекты для огня и тумана, CaptureFrame для эффектов по кадру. Всё нужное для волны возрождения (маска двух картин) и мягкого свечения есть.
- Альтернативы: Godot 4.7 (установлен; веб-экспорт Compatibility без части эффектов, автор и гайд на Phaser), PixiJS 8 (только рендер, всё остальное писать самим). Автор выбрал Phaser 4 по гайду.
- Подводные камни: модели путают с Phaser 3 (pipeline, preFX, setTintFill, Math.TAU = 2π) — сверять с `node_modules/phaser/types`, `tsc --noEmit` ловит выдуманные методы. Клавиши по `event.code`. Физику Arcade не берём: своя кинематика с фиксированным шагом (урок d06).
- Что это меняет: TypeScript strict, Vite 8, Vitest, Playwright headless для кадров.
