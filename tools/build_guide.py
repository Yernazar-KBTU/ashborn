#!/usr/bin/env python3
"""Builds docs/GUIDE.md (for Claude) and GUIDE.html (for the author, with pictures)
from one list of stages, so both always say the same thing."""
import html
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from guide_stages import STAGES, AUTOPILOT


def build_md():
    out = ["# Ashborn: карта 13 шагов гайда автора (studioigor) для нашей игры", "",
           "Этот файл читает Claude. Для автора есть красивая версия с картинками: `GUIDE.html` в корне папки.", "", "Процессом управляет скилл studioigor (`/studioigor`). Шаги ниже это 13 шагов гайда автора https://academy.studioigor.com/guides/metroidvania-ori-style/ . Claude: перед каждым шагом открой и прочитай урок автора по ссылке, а этот файл говорит, что у нас вместо «Уголька» и чем заменить инструменты, которых у нас нет.", "",
           "Как пользоваться: вставляй промпты по порядку. После каждого этапа смотри результат и пиши правки или «продолжай».", ""]
    for s in STAGES:
        out += [f"## Этап {s['n']}. {s['title']}", "",
                (f"**Урок автора:** {s['lesson']}" if s['lesson'] else "**Урок автора:** нет (подготовка)"), "",
                f"**Как делал ютубер:** {s['yt']}", "",
                f"**Что у нас иначе:** {s['ours']}", "",
                f"**Готово, когда:** {s['done']}", ""]
        if s["imgs"]:
            out.append("**Примеры:** " + ", ".join(f"`{p}`" for p in s["imgs"]))
            out.append("")
        out += ["**Промпт:**", "", "```", s["prompt"], "```", ""]
    out += ["## Режим автопилота (все этапы подряд)", "", "```", AUTOPILOT, "```", ""]
    with open(os.path.join(ROOT, "docs", "GUIDE.md"), "w") as f:
        f.write("\n".join(out))


CSS = """
:root{--bg:#120d0b;--panel:#1d1512;--ink:#f3e6d8;--muted:#b9a48f;--ember:#ff7a1a;--gold:#ffc35a;--line:#3a2a22}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 'Inter',system-ui,sans-serif}
.wrap{max-width:1100px;margin:0 auto;padding:40px 20px 80px}
h1{font:700 44px/1.1 'Cinzel',Georgia,serif;margin:0 0 8px;color:var(--gold)}
.lead{color:var(--muted);max-width:70ch}
.stage{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:24px;margin:28px 0}
.num{font:700 13px/1 'Inter';letter-spacing:.15em;text-transform:uppercase;color:var(--ember)}
h2{font:700 26px/1.2 'Cinzel',Georgia,serif;margin:6px 0 14px}
.row{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.box{border-left:3px solid var(--line);padding-left:12px}.box b{color:var(--gold)}
.imgs{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin:16px 0}
.imgs figure{margin:0}.imgs img{width:100%;border-radius:6px;display:block}
.imgs figcaption{font-size:12px;color:var(--muted)}
pre{white-space:pre-wrap;background:#0b0807;border:1px solid var(--line);border-radius:8px;padding:14px;font:13px/1.55 ui-monospace,Menlo,monospace;color:#ffe9d0;margin:0}
.copy{float:right;background:var(--ember);color:#1a0d05;border:0;border-radius:6px;padding:6px 12px;font-weight:700;cursor:pointer}
.copy:active{transform:translateY(1px)}
.lesson{color:var(--gold);font-weight:700;text-decoration:none}.done{margin-top:14px}
.note{background:#26160f;border:1px solid #5a3418;border-radius:8px;padding:14px 16px;margin:20px 0}
@media(max-width:760px){.row{grid-template-columns:1fr}h1{font-size:32px}}
"""


def build_html():
    e = html.escape
    parts = ["<!doctype html><html lang='ru'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>",
             "<title>Ashborn: пошаговый гайд</title>",
             "<link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=Cinzel:wght@700&family=Inter:wght@400;700&display=swap'>",
             f"<style>{CSS}</style></head><body><div class='wrap'>",
             "<h1>Ashborn: пошаговый гайд</h1>",
             "<p class='lead'>Процессом управляет скилл ютубера <b>studioigor</b> (уже лежит в папке). Этап 0 его запускает, дальше он сам ведёт по шагам и задаёт вопросы. Шаги 1–13 это 13 шагов бесплатного гайда автора, переложенные на нашу игру. Вставляй промпт шага, когда студия дошла до этой фазы. Claude сам откроет урок автора и сделает, как там написано, с нашими заменами.</p><p class='lead'>Все этапы, которые прошёл ютубер в видео про «Уголёк», переложенные на нашу игру: огненный человек-феникс Кайр с цепным серпом. Под каждым этапом: как делал он, что должно получиться, примеры картинок и готовый промпт для твоего Claude. Нажми «Копировать», вставь в Терминал, жди результат.</p>",
             "<div class='note'><b>Запуск:</b> Терминал → <code>cd ~/Desktop/ashborn && CLAUDE_CONFIG_DIR=~/.claude-realmstake ~/.npm-global/bin/claude</code> → набери <code>/model</code> и выбери самую сильную модель (Fable 5.2, если есть, иначе Opus 5.5) → вставляй промпты по порядку. Если кончится лимит: потом напиши «продолжай».</div>"]
    for s in STAGES:
        parts.append(f"<section class='stage'><div class='num'>Этап {s['n']}</div><h2>{e(s['title'])}</h2>")
        if s['lesson']:
            parts.append(f"<p><a class='lesson' href='{e(s['lesson'])}' target='_blank'>Открыть урок автора →</a></p>")
        parts.append(f"<div class='row'><div class='box'><b>Как делал ютубер</b><br>{e(s['yt'])}</div><div class='box'><b>Что у нас иначе</b><br>{e(s['ours'])}</div></div>")
        parts.append(f"<div class='box done'><b>Готово, когда</b><br>{e(s['done'])}</div>")
        if s["imgs"]:
            parts.append("<div class='imgs'>")
            for p in s["imgs"]:
                cap = "референс качества из видео (только ориентир)" if "youtuber" in p else "пример нашей генерации через Codex"
                parts.append(f"<figure><img src='{e(p)}' alt='{e(cap)}' loading='lazy'><figcaption>{e(cap)}</figcaption></figure>")
            parts.append("</div>")
        parts.append(f"<button class='copy' onclick='cp(this)'>Копировать</button><b>Промпт</b><pre>{e(s['prompt'])}</pre></section>")
    parts.append(f"<section class='stage'><div class='num'>Бонус</div><h2>Режим автопилота</h2><p>Когда шаги 1–2 пройдены и стиль утверждён, можно отпустить Claude дальше самого, с остановками на ключевых моментах. На Claude Pro лимит кончается быстрее, чем в видео: тогда просто напиши «продолжай», когда лимит обновится.</p><button class='copy' onclick='cp(this)'>Копировать</button><b>Промпт</b><pre>{e(AUTOPILOT)}</pre></section>")
    parts.append("""<script>function cp(b){const t=b.nextElementSibling.nextElementSibling.innerText;navigator.clipboard.writeText(t).then(()=>{b.textContent='Скопировано';setTimeout(()=>b.textContent='Копировать',1500)})}</script></div></body></html>""")
    with open(os.path.join(ROOT, "GUIDE.html"), "w") as f:
        f.write("".join(parts))


if __name__ == "__main__":
    build_md()
    build_html()
    print("ok")
