#!/bin/bash
# tryw.sh <out.png> <level> ...: hs/try.py with Blender's own modules loaded first
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; export S
$S/bl/v/bin/python -c "import bpy,sys,runpy; sys.argv=sys.argv[1:]; runpy.run_path(sys.argv[0], run_name='__main__')" $S/hs/try.py "$@"
