#!/bin/bash
# slot.sh <command ...> : waits for one of the machine's three filming slots, then runs the command (the machine has 4 cores and several of us)
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/w
while :; do for i in 1 2 3; do exec 9>"$S/slot$i.lock"; if flock -n 9; then "$@"; exit $?; fi; exec 9>&-; done; sleep 0.4; done
