#!/bin/zsh
# Съёмка одних и тех же мест зала в пепле и после возрождения (урок d04).
# usage: tools/shoot_hall.sh <hallId> "x1 x2 x3 ..." [nohero]
# → .studioigor/captures/shoot_<id>/{ash,reborn}/frame_00N.png, затем доска и цифры.
id=$1; spots=($=2); nh=${3:+&nohero=1}
out=.studioigor/captures/shoot_$id
sched="["; t=0.4; for x in $spots; do sched+="{\"t\": $t, \"eval\": \"window.__GAME__.snap($x)\"},"; t=$((t+1)); done; sched="${sched%,}]"
echo $sched > /tmp/shoot_$id.json
n=${#spots}
for st in ash reborn; do
  q="/?hall=$id$nh"; [[ $st == reborn ]] && q="$q&state=reborn"
  node tools/capture.mjs --dir dist --url "$q" --out $out/$st --duration $n --start 0.9 --every 1 --inputs /tmp/shoot_$id.json --wait-for "window.__GAME__?.ready" | tail -1
done
python3 tools/lightcheck.py $out
