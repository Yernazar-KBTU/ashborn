#!/bin/zsh
cd /Users/user/Desktop/ashborn
until grep -q QUEUE_DONE art/queue.log; do sleep 20; done
python3 tools/postqueue.py > art/post1.log 2>&1
python3 tools/art_queue.py art/queue2.json > /dev/null 2>&1
python3 tools/postqueue.py > art/post2.log 2>&1
echo PIPELINE_DONE
