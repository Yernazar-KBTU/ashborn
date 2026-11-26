# Design — Ashborn

A living document. Changes after playtests — with a line in "Changelog".

## Mechanics
<!-- Statuses: idea → spec → gym → playtest → locked, or cut. tier: mvp — needed
for the vertical slice; full — later. Before a mechanic — research research/mech-<id>.md. -->
| id | mechanic | tier | pillar | status | scene | notes |
|---|---|---|---|---|---|---|
| M01 | Бег, прыжок, рывок (своя кинематика, прощение) | mvp | Бой не тормозит бег | locked | ?scene=move | 30-с петля, шаг 6; числа в src/data/movement.json |
| M02 | Огненный жнец: серия 3 ударов, бросок на цепи, удар вниз, рывок сквозь врага, огненный вихрь | mvp | Бой не тормозит бег | playtest | GameScene | шаг 7 |
| M03 | Угли жатвы: 3 ступени на Кайре (тление → пламя → крылья), лечение | mvp | Сила видна на герое | playtest | GameScene | фишка демо №2 |
| M04 | Солнечный алтарь и волна возрождения (оглушает, не убивает) | mvp | Пепел оживает от тебя | playtest | GameScene | фишка демо №1 |
| M05 | Перерождение из пепла у последнего алтаря за ~1 с | mvp | Смерть — это возрождение | playtest | GameScene | |
| M06 | Цепь-крюк за огненные кольца: подтягивание, раскачка | mvp | Свой путь к алтарю | playtest | GameScene | черновик в сцене движения |
| M07 | Враги: пепельная тварь, летающая тень, бронированный страж (замах → удар → окно) | mvp | Бой не тормозит бег | playtest | GameScene | семья спрайт-листов |
| M08 | Двойной прыжок крыльями — способность-ключ | mvp | Свой путь к алтарю | playtest | GameScene | ключ ко 2-й зоне |
| M09 | Мир из залов-данных, переходы, тайники «N из 6» | mvp | Свой путь к алтарю | playtest | GameScene | |
| M10 | Реплики на бегу и ролики-«книжки» | mvp | Пепел оживает от тебя | playtest | GameScene | без видео |
| M11 | Босс Страж Затмения: 2 фазы, ранить только подожжённого | mvp | Бой не тормозит бег | playtest | GameScene | шаг 12 |
| M12 | Механизмы залов: пепельные мосты, жаровни на цепях, струи пепла, плиты-лифты | mvp | Свой путь к алтарю | playtest | GameScene | шаг 9 |
| M13 | Огненный рывок как способность (сквозь стены пепла) | full | Свой путь к алтарю | idea | — | полная игра |
| M14 | Карта мира, больше зон и боссов | full | Пепел оживает от тебя | idea | — | полная игра |

## Game designer ideas
<!-- references/gamedesigner.md. Statuses: proposed → approved → M## | rejected (why) | deferred.
Do not propose rejected ideas again. Do not implement unapproved ones. -->
| id | idea | why it's fun | cost S/M/L | point (phase) | status |
|---|---|---|---|---|---|
| G01 | Волна возрождения: огненный круг от алтаря проявляет ожившую картину зала | главный «вау»: мир меняется от тебя на глазах | M | 1 | approved → M04 |
| G02 | Угли жатвы на самом Кайре: 3 ступени видно без шкалы | рост силы в бою видно и приятно, риск «потерять жар» | M | 1 | approved → M03 |
| G03 | Ожившие залы дают новые пути (лозы как опоры, цветы-трамплины) | возвращаться в ожившие залы интересно | M | 1 | deferred (полная игра) |
| G04 | Поджечь врага серпом → горящий враг поджигает соседей | цепная реакция, награда за позицию | S | 1 | deferred |

## Content
<!-- phase 8 (references/production.md): one line per unit. Statuses: sketch → blockout → art → final. -->
| id | new | signature moment | difficulty 1–10 | axes of difference from the neighbor | story beat | status |
|---|---|---|---|---|---|---|

## Progression and meta
- Залы 1–2: бег, прыжок, рывок, серп; первый алтарь учит волне возрождения.
- Залы 3–4: цепь-крюк за кольца, бронированный страж; угли до 3-й ступени.
- Зал 5: двойной прыжок крыльями (прорыв) открывает Храм Затмения; залы 6–9: тёмный Храм, босс.

## Economy
<!-- resource: sources → sinks, rate (a guess is fine) -->
- угли: удары серпом по врагам и вращение цепи (бег греет только до середины 1-й ступени) → лечение (удержание), усиленный рывок; остывают за ~6 с без боя.

## Difficulty
- philosophy: трудно, но честно; гибель стоит пару секунд.
- axes: исполнение (прыжки, цепь) + чтение замаха врага; сложность через залы, не через цифры.

## Mechanic specs
### M01 — Движение Кайра
что: бег, прыжок (держи — выше), рывок; без инерции и распрыжки · опора: «бой не тормозит бег» · управление: ←→/AD, пробел, Shift; геймпад A, RB ·
правила: шаг 1/120 с, койот-время, буфер прыжка и рывка, подсадка на уступ, сдвиг у угла при ударе головой · числа: src/data/movement.json ·
приёмка: задержка ≤ 50 мс (замер 25 мс), «что получается» = пробный прыжок тем же шагом, бегать весело (ответ автора) · research: урок d06

<!-- ### M01 — Name
what · why (pillar) · controls · rules · parameters (in data files) ·
acceptance criteria · "feel" (targets) · research: research/mech-M01.md -->

## Changelog
| date | what | why |
|---|---|---|
