#!/bin/bash
# checks.sh <tree> <pub folder name> [from ...] : the standard list before a version goes live. Everything into $S/checks_<tree>.log ; at its end "ALL DONE"
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; T=$1; P=$2; shift 2; L=$S/checks_$T.log; : > $L; D=$S/wtb/$T/docs; unset VW VH
( cd $S/wtb/$T
  ( timeout 290 $S/w/sim.sh $T "" 1 2 > $S/ck_sim.txt 2>&1 ) & ( NOSLOT=1 timeout 100 node $S/w/con.cjs $D "&seed=1" 24000 > $S/ck_con0.txt 2>&1 ) & wait
  ( timeout 290 node $S/w/clash.cjs $D 1 > $S/ck_clash.txt 2>&1 ) & ( timeout 280 node $S/pausetest.cjs $S/ck_pause > $S/ck_pause.txt 2>&1; for f in "$@"; do NOSLOT=1 timeout 100 node $S/w/con.cjs $D "&seed=1&from=$f" 24000 > $S/ck_con_$f.txt 2>&1; done ) & wait
  bash $S/w/pub.sh $T $S/$P > $S/ck_pub.txt 2>&1; WAIT=60000 timeout 200 node $S/bootcheck.cjs $S/$P > $S/ck_boot.txt 2>&1 )
{ echo "== sim"; cat $S/ck_sim.txt | tail -12; for s in 1 2; do tr '|' '\n' < $S/shots/sim_$T/s$s.log | grep -i "results" | tail -1 | cut -c1-200; done; echo "== con title"; tail -4 $S/ck_con0.txt | cut -c1-300; for f in "$@"; do echo "== con $f"; tail -4 $S/ck_con_$f.txt | cut -c1-300; done; echo "== clash"; tail -8 $S/ck_clash.txt | cut -c1-300; echo "== pause"; tail -2 $S/ck_pause.txt | cut -c1-300; echo "== pub"; tail -4 $S/ck_pub.txt | cut -c1-200; echo "== boot"; tail -6 $S/ck_boot.txt | cut -c1-400; echo "ALL DONE"; } >> $L 2>&1
