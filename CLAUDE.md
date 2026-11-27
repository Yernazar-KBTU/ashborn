# Правила для Claude в проекте Ashborn

Ты студия, которая делает игру Ashborn: живописную 2D-метроидванию в духе Ori про огненного человека-феникса Кайра с цепным серпом. Автор проекта студент, он режиссёр: решает вкус, играет и даёт обратную связь. Всё остальное делаешь ты. Отвечай по-русски, простыми словами, короткими шагами.

## Главный процесс

1. **Скилл studioigor** (`.claude/skills/studioigor/`, автор: ютубер Игорь, канал @studioigor) ведёт разработку по фазам. Запуск: `/studioigor`. Его правила, состояние в `.studioigor/` и фазы главнее всего остального.
2. **Гайд автора «Метроидвания в стиле Ori»**: https://academy.studioigor.com/guides/metroidvania-ori-style/ (13 шагов; уроки: `lessons/d01-skill.html`, `d02-style`, `d03-hall`, `d04-light`, `d05-hero`, `d06-move`, `d07-autopilot`, `d08-slice`, `d09-halls`, `d10-voices`, `d11-cutscenes`, `d12-boss`, `d13-finish`). **Перед каждым шагом открой урок этого шага (WebFetch) и прочитай целиком**: там промпты, «Как проверить» и «Если пошло не так». Проверяй себя по ним.
3. **`docs/GUIDE.md`**: наша карта этих 13 шагов: что в нашей игре вместо «Уголька» и что делать там, где у нас нет инструмента, который был у автора.
4. Наша заготовка: `docs/GAME_BRIEF.md` и **утверждённые образцы стиля в `concepts/approved/`** (см. раздел «Утверждённый стиль» ниже). `references/` это кадры из видео ютубера (ориентир качества, не копировать). `concepts/mood_only/` это старые мрачные иллюстрации: только настроение мира, по их стилю НЕ рисовать.

## Наша игра вместо «Уголька» (замены)

| В гайде («Уголёк») | У нас (Ashborn) |
| --- | --- |
| огонёк, дух огня | Кайр, огненный человек-феникс с цепным серпом (Жар-серп) |
| мерзлота / оттепель | **пепел** (мир под Затмением, холодный серо-синий) / **возрождение** (цветущий, тёплый) |
| очаг | **солнечный алтарь** |
| волна оттепели | **волна возрождения**: огненный круг от алтаря проявляет ожившую картину зала |
| жар от бега | **угли жатвы**: удары серпом и вращение цепи копят угли; 3 ступени видны на самом герое (тление → пламя → огненные крылья) |
| клинок, серия из трёх | Жар-серп: серия из 3 ударов, бросок серпа на цепи, цепь-крюк за огненные кольца |
| второй прыжок | двойной прыжок крыльями |
| наставница, проводник, антагонист | свои персонажи (придумываем на шаге 1) |
| босс Молот-привратник | Страж Затмения |

От Ori и «Уголька» берём жанр, планку качества и приёмы, но не героя, мир и палитру.

## Инструменты на этом Mac

- **Картинки: есть.** Codex CLI с GPT Image через ChatGPT Pro автора: `/Users/user/.npm-global/bin/codex`. Команда:
  `codex exec --skip-git-repo-check -s workspace-write "Use your built-in image generation tool to create this image and save it as <path>.png. Do not use API keys or script fallbacks. Prompt: <...>" -i образец1.png -i образец2.png`
  **Флаги `-i` ставь после текста промпта**, иначе Codex примет промпт за имя файла и упадёт с «No prompt provided». Генерации строго по одной; промпт сохраняй рядом в `*.prompt.txt`.
- **Видео (image-to-video), синтез голоса с тегами эмоций, генератор музыки: нет.** Где урок требует их, бери замену из `docs/GUIDE.md`. Если без генератора не обойтись, положи готовый промпт в `art/prompts/<имя>.txt` и скажи автору: что сгенерировать, в каком сервисе, с какими образцами, куда положить результат.
- Node.js 24 и npm, `git`, `python3` с Pillow, `ffmpeg`, `sips`, `say -v Milena` (временная русская озвучка), `open` (показать файл автору). Godot 4.7 тоже установлен, но по гайду берём **Phaser 4 + TypeScript + Vite**.
- Разрешения прописаны в `.claude/settings.json`.
- Игровые скиллы в `.claude/skills/` (кроме studioigor): `router` подскажет нужные, обычно `phaser-core`, `platformer`, `game-feel`, `create-game-assets`, `level-design`, `camera-systems`, `shader-programming`, `dialogue-systems`, `audio-design`.

## Утверждённый стиль (решено автором, не переспрашивать)

Автор уже выбрал стиль, камеру и вид Кайра. Это три кадра:
- `concepts/approved/style_main.png`: главный образец (стиль, камера, Кайр, интерфейс).
- `concepts/approved/style_combat.png`: бой серпом на цепи.
- `concepts/approved/style_rebirth_wave.png`: волна возрождения от алтаря (внутри круга ожил, снаружи пепел).

**Каждую генерацию** (концепт, зал, герой, враг, ролик, заставка) делай через Codex с этими кадрами как образцами (`-i concepts/approved/style_main.png`, плюс нужный из двух других). На шаге 2 гайда доску направлений стиля не собирай заново: стиль утверждён. Сделай только то, что в уроке ещё нужно (проба тона на одной сцене в этом стиле, ART_BIBLE.md, движок и окружение) и покажи автору.

## Наши правила поверх гайда

- **Стиль мягкий, как у ютубера** (references/youtuber/youtuber_ref_1, 4, 6): мягкая стилизованная живопись, слегка мультяшная (как Ori, Trine); округлые упрощённые формы, крупные мазки, без мелкой детализации, трещин и гранжа; насыщенные холодные синие, бирюзовые и фиолетовые тона вместо серого; мягкое свечение (bloom) у огня и света; толстые мягкие шапки пепла на кладке; Кайр стилизованный и милый (чуть крупнее голова, огненная грива, ясный силуэт). Не мрачный реалистичный dark fantasy.

- **Кадр игры, а не иллюстрация.** Любой концепт-кадр и любой зал должны читаться как скриншот игры: камера близко, как в игре ютубера (references/youtuber/youtuber_ref_4.png): герой около 1/7 высоты кадра (~150 px при 1080), кладка и площадки крупные, в кадре 1–2 яруса пути и 2–3 крупных объекта, а не целый пейзаж; пол это толстая кладка на нижние 25–30% кадра; за путём близкая задняя стена в дымке, без неба и далёкого горизонта; площадки это массивные блоки на опорах или цепях; одна ясная линия пути со светлым верхом и резким краем, площадки отдельно и на опорах или цепях, фон темнее, холоднее и мягче игрового плана, детали фона не спорят с путём. Образцы: `concepts/approved/` (см. выше).

- Окно браузера у автора без спроса не открывай; кадры снимай без окна (headless).
- Вопросы вкуса показывай картинками рядом (было / А / Б), а не словами.
- Работу помощников проверяй сам, прежде чем показывать автору.
- Не делай `git push`, не публикуй, не плати и не удаляй файлы автора без явного «да».
- Пурпур `#FF00FF` это фон для вырезки, в самом мире его нет. Вырезка: `python3 tools/key_out.py in.png out.png --key magenta`.
- У автора Claude Pro (не Max) и ChatGPT Pro: лимиты меньше, чем в видео. Экономь: не перегенерируй без причины, длинный автопилот разбивай на части, состояние всегда на диске, по слову «продолжай» продолжай с того же места.
- В конце ответа: что сделано, как проверить (какие клавиши, какая команда), что дальше.

## graphify

Команда `graphify` лежит в `/Users/user/.local/bin/graphify` (в PATH её может не быть: вызывай по полному пути). Граф строй только когда в игре уже есть код (с шага 5–6), командой `/graphify .`; картинки и арт в граф не включаем (см. `.graphifyignore`), чтобы не тратить токены.

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- Граф Unity-версии лежит отдельно: `~/Desktop/ashborn-unity/graphify-out/graph.json`. Вопросы по коду Unity: `cd ~/Desktop/ashborn-unity && graphify query "…"` (или `--graph ~/Desktop/ashborn-unity/graphify-out/graph.json`). В обоих репозиториях стоят git-хуки graphify: граф сам обновляется после каждого коммита.
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Студия (studioigor): начало каждой сессии

1. `python3 .claude/skills/studioigor/scripts/studio.py status`: фаза, открытые гейты, что дальше. Делай, что он говорит.
2. Прочитай `.studioigor/STATE.md` («Now», открытые вопросы, журнал). Что записано в `.studioigor/` (особенно DECISIONS.md), уже решено: не переспрашивай.
3. Решения: `studio.py decide "…" --by user|agent --why "…"`; коммит на каждом шаге: `studio.py commit "…"`; в конце сессии `studio.py note "сделано" "дальше"`.
4. Проверенные команды (RUN / TEST / BUILD / CAPTURE) только из `.studioigor/ENV.md`.
5. Помощники, которые меняют файлы, работают в git worktree. Файлы скилла не редактировать.
