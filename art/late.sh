#!/bin/zsh
cd /Users/user/Desktop/ashborn
until [[ $(date +%H) == "00" && $(date +%M) -ge 20 ]] || [[ $(date +%H) == "01" ]]; do sleep 30; done
python3 tools/art_queue.py art/queue2.json > /dev/null 2>&1
python3 tools/postqueue.py > art/post3.log 2>&1
echo LATE_DONE
