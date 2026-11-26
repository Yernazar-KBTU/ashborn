#!/bin/zsh
cd /Users/user/Desktop/ashborn
while IFS=$'\t' read -r name n desc; do
  [[ -s art/hero/anim/${name}_raw.png ]] && { echo "skip $name"; continue; }
  python3 tools/anim_prompt.py $n "$desc" > art/hero/anim/$name.prompt.txt
  tools/gen.sh art/hero/anim/${name}_raw.png art/hero/anim/$name.prompt.txt art/hero/kair_ref.png art/hero/anim/run_raw.png > art/hero/anim/$name.log 2>&1
  echo "$name: $(tail -1 art/hero/anim/$name.log)"
done < art/hero/anim/list.tsv
echo BATCH_DONE
