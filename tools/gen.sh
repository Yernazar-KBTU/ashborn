#!/bin/zsh
# usage: tools/gen.sh <out.png> <prompt-file> [ref1.png ref2.png ...]
# Генерация одной картинки через Codex (GPT Image). Строго по одной.
out="$1"; pf="$2"; shift 2
refs=(); for r in "$@"; do refs+=(-i "$r"); done
prompt="$(cat "$pf")"
/Users/user/.npm-global/bin/codex exec --skip-git-repo-check -s workspace-write \
  "Use your built-in image generation tool to create this image and save it as $out. Do not use API keys or script fallbacks. Prompt: $prompt" "${refs[@]}" < /dev/null
test -s "$out" && echo "OK $out" || echo "FAIL $out"
