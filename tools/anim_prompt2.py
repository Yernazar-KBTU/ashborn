import sys
from pathlib import Path
base = Path('art/hero/v2/_base.txt').read_text()
n, rows, cols, anim = sys.argv[1:5]
print(base.replace('{N}', n).replace('{ROWS}', rows).replace('{COLS}', cols).replace('{ANIM}', anim))
