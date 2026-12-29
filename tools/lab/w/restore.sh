#!/bin/bash
# restore.sh <scratchpad> : after a new container: lays the helper scripts out again in the working folder (they all speak of the old path: it becomes a link to the new one)
O=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; N=${1:?new scratchpad}; mkdir -p "$N" "$(dirname $O)"; [ -e $O ] || ln -s "$N" $O
cd /home/user/mouse-game || exit 1; mkdir -p $O/w $O/wtb/main $O/wtb/rc $O/wtb/new $O/sightz $O/shots $O/vid
cp tools/lab/w/* $O/w/; cp tools/lab/top/* $O/; find tools/lab -maxdepth 1 -type f ! -name README.md -exec cp {} $O/ \;; chmod +x $O/w/*.sh $O/*.sh; [ -d node_modules ] || npm ci --no-audit --no-fund; echo restored
