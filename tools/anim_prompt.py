import sys
from pathlib import Path
base = Path('art/hero/anim/_base.txt').read_text()
n, anim = sys.argv[1], sys.argv[2]
print(base.replace('{N}', n).replace('{ANIM}', anim))
