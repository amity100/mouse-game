#!/bin/bash
# fl.sh "<js2>;;<js3>": the floor in three upright moments and one wide one
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; J="1${1:+;;$1}"; cd $S/wtb/main
(VW=618 VH=1372 $S/w/slot.sh timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "&seed=1&from=traffic" 1.0 $S/va "$J" > $S/va.log 2>&1 & VW=618 VH=1372 $S/w/slot.sh timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "&seed=1&from=emerge" 3.0 $S/vb "$J" > $S/vb.log 2>&1 & VW=1201 VH=677 $S/w/slot.sh timeout 280 node $S/w/vary.cjs $S/wtb/main/docs "&seed=1&from=chase" 8.4 $S/vc "$J" > $S/vc.log 2>&1 & wait)
grep -h -i "shader\|error" $S/va.log $S/vb.log $S/vc.log | head -5 | cut -c1-300
