#!/bin/bash
# st4.sh <out.png> [query extra]: the storeroom in 32 upright moments
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; X="$2"; unset VW VH
rm -rf $S/shots/sr1 $S/shots/sr2 $S/shots/sr3 $S/shots/sr4
(VW=412 VH=883 NOSLOT=1 $S/w/kw.sh main sr1 "&seed=1&see=all&from=escape$X|0.4,1.4,2.4" "&seed=1&see=all&from=storeroom$X|0.4,0.9,1.3,1.5,1.7" > $S/sr1.log 2>&1) &
(VW=412 VH=883 NOSLOT=1 $S/w/kw.sh main sr2 "&seed=1&see=all&from=storeroom$X|1.9,2.1,2.4,2.7,2.95,3.1,3.25,3.4" > $S/sr2.log 2>&1) &
(VW=412 VH=883 NOSLOT=1 $S/w/kw.sh main sr3 "&seed=1&see=all&from=storeroom$X|3.7,4.0,4.3,4.6,4.8,5.0,5.4,5.9" > $S/sr3.log 2>&1) &
(VW=412 VH=883 NOSLOT=1 $S/w/kw.sh main sr4 "&seed=1&see=all&from=storeroom$X|6.4,6.8,7.1,7.4,7.7,8.1,8.4,8.6" "&seed=1&see=all&from=storeroom$X|8.8,8.95,9.1,9.3,9.6,9.9,10.3,10.7" > $S/sr4.log 2>&1) &
wait
python3 -I $S/gridn.py $1 8 285 $(ls $S/shots/sr1/*.png | grep -v sheet | sort -V) $(ls $S/shots/sr2/*.png | grep -v sheet | sort -V) $(ls $S/shots/sr3/*.png | grep -v sheet | sort -V) $(ls $S/shots/sr4/*.png | grep -v sheet | sort -V)
grep -hi "error" $S/sr?.log | head -3
