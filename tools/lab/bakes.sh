cd /home/user/mouse-game
Q=$1; shift
for p in "$@"; do node tools/light/oven.mjs /tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/oven $p /tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/bake public/light/$p.bin $Q 4 > /tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/baked_$p.log 2>&1; cp public/light/$p.bin /tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/wtb/main/docs/light/; done
echo "done $(date -u +%H:%M)" > /tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/bakes.done
