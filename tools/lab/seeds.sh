#!/bin/bash
# seeds.sh "<seeds>" <blow 1 pin|2 swing|3 dive>: where the striker is (root, yaw, speed) at each moment, seed by seed
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; cd $S/wtb/main
for sd in $1; do (timeout 110 node $S/w/blowtrace.cjs $S/wtb/main/docs $sd $2 0 none 0 ${3:-1.9} -0.35 ${4:-.15} > $S/ts_$sd.log 2>&1) & done; wait 2>/dev/null
for sd in $1; do echo "seed $sd"; if [ $2 = 3 ]; then grep -v "^        " $S/ts_$sd.log | awk '{y=""; for(i=1;i<=NF;i++) if($i=="yaw") y=$(i+1)" v "$(i+3); print $1, $2, "| shL", $0}' | sed -E 's/\| shL .{8}(.{75})(.{15})(.{15}).*(yaw.*)$/| shL \2 head \3 \4/'; else paste -d' ' <(grep -v "^        " $S/ts_$sd.log | cut -c1-8) <(grep "^        " $S/ts_$sd.log | cut -c9-24) <(grep "^        " $S/ts_$sd.log | cut -c114-160) <(grep "^        " $S/ts_$sd.log | grep -o "yaw.*$") | tail -n +2; fi; done
