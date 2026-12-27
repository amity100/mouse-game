#!/bin/bash
# vf.sh <name> "<extra query>": a dozen wide stills of the whole game with that extra
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; N=$1; X=$2; export VW=800 VH=450 NOSLOT=1; for k in 1 2 3; do rm -rf $S/shots/$N$k; done
(timeout 560 $S/w/kw.sh main ${N}1 "&seed=1&see=all$X&from=sled|1.4,2.3,5.3" "&seed=1&see=all$X&from=feet|0.8,2.5,4.0" > $S/$N.log 2>&1) &
(timeout 560 $S/w/kw.sh main ${N}2 "&seed=1&see=all$X&from=chairs|1.0,2.6" "&seed=1&see=all$X&from=baby|2.0,5.0" "&seed=1&see=all$X&from=uproar|2.0,5.0" > $S/$N.log 2>&1) &
(timeout 560 $S/w/kw.sh main ${N}3 "&seed=1&see=all$X&from=storeroom|2.0,4.0" "&seed=1&see=all$X|9.5,16.5" > $S/$N.log 2>&1) & wait
