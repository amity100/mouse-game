#!/bin/bash
# run.sh <script.py> args...: python with Blender's module loaded first
S=/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad; export PEOPLE_DATA=$S/people/mh; $S/bl/v/bin/python -c "import bpy,sys,runpy; sys.argv=sys.argv[1:]; runpy.run_path(sys.argv[0], run_name='__main__')" "$@"
