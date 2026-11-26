#!/bin/zsh
cd /Users/user/Desktop/ashborn
while IFS=$'\t' read -r name n rows cols desc; do
  [[ -s art/hero/v3/${name}_raw.png ]] && { echo "skip $name"; continue; }
  python3 tools/anim_prompt2.py $n $rows $cols "$desc" > art/hero/v3/$name.prompt.txt
  ref2=art/hero/v2/combo_raw.png; [[ -s art/hero/v3/idle_raw.png ]] && ref2=art/hero/v3/idle_raw.png
  tools/gen.sh art/hero/v3/${name}_raw.png art/hero/v3/$name.prompt.txt art/hero/kair_ref_v2.png $ref2 > art/hero/v3/$name.log 2>&1
  echo "$name: $(tail -1 art/hero/v3/$name.log)"
done < art/hero/v3/list.tsv
echo BATCH_DONE
