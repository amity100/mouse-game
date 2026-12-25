#!/usr/bin/env python3
"""Fetch the CC0 raw material of the people: MakeHuman's base mesh, morph targets, skin weights and skeleton
(ASSETS only - they are CC0; its source code is AGPL and is neither downloaded nor used).

    python3 -I tools/people/fetch.py <data dir>

Everything lands in <data dir>/raw (untrusted data: nothing in there is ever run or imported); the targets are then packed into
<data dir>/targets.npz ({name}.i = vertex indices, {name}.d = offsets) and the base mesh into <data dir>/base.npz.
"""
import json, os, sys, urllib.request, concurrent.futures as cf
B = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/'
data = os.path.abspath(sys.argv[1]); raw = os.path.join(data, 'raw'); os.makedirs(raw, exist_ok=True)

def get(rel, must=False):
    f = os.path.join(raw, rel)
    if os.path.exists(f): return f
    if os.path.exists(f + '.404'): return None
    os.makedirs(os.path.dirname(f), exist_ok=True)
    for k in range(4):
        try:
            with urllib.request.urlopen(B + rel, timeout=60) as r: b = r.read()
            with open(f + '.part', 'wb') as o: o.write(b)
            os.replace(f + '.part', f); return f
        except urllib.error.HTTPError as e:
            if e.code == 404:
                if must: raise
                open(f + '.404', 'w').close(); return None
        except Exception as e:
            if k == 3: raise
    return None

for rel in ['3dobjs/base.obj', 'rigs/default_weights.mhw', 'rigs/default.mhskel', 'modifiers/modeling_modifiers.json']: get(rel, True)
names = []
for g in json.load(open(os.path.join(raw, 'modifiers/modeling_modifiers.json'))):
    if g['group'] in ('genitals', 'breast', 'macrodetails', 'macrodetails-universal', 'macrodetails-height', 'macrodetails-proportions'): continue
    for m in g['modifiers']:
        if 'target' not in m: continue
        t = g['group'] + '/' + m['target']
        names += [t + '-' + m['min'], t + '-' + m['max']] if 'min' in m else [t]
AG = ['baby', 'child', 'young', 'old']; MU = ['minmuscle', 'averagemuscle', 'maxmuscle']; WE = ['minweight', 'averageweight', 'maxweight']; SX = ['female', 'male']
for s in SX:
    for a in AG:
        names.append(f'macrodetails/caucasian-{s}-{a}')
        for m in MU:
            for w in WE:
                names.append(f'macrodetails/universal-{s}-{a}-{m}-{w}')
                names.append(f'macrodetails/proportions/{s}-{a}-{m}-{w}-idealproportions')
                names.append(f'macrodetails/proportions/{s}-{a}-{m}-{w}-uncommonproportions')
for m in ['averagemuscle']:
    for w in WE:
        for c in ['mincup', 'averagecup', 'maxcup']:
            for f in ['averagefirmness', 'maxfirmness']: names.append(f'breast/female-young-{m}-{w}-{c}-{f}')
U = ('eye-left-closure eye-left-opened-up eye-left-slit eye-right-closure eye-right-opened-up eye-right-slit eyebrows-left-down eyebrows-left-extern-up eyebrows-left-inner-up eyebrows-left-up '
     'eyebrows-right-down eyebrows-right-extern-up eyebrows-right-inner-up eyebrows-right-up mouth-compression mouth-corner-puller mouth-depression mouth-depression-retraction mouth-elevation '
     'mouth-eversion mouth-open mouth-parling mouth-part-later mouth-protusion mouth-pursing mouth-retraction mouth-upward-retraction neck-platysma nose-compression nose-depression '
     'nose-left-dilatation nose-left-elevation nose-right-dilatation nose-right-elevation').split()
names += ['expression/units/caucasian/' + u for u in U]
with cf.ThreadPoolExecutor(10) as ex: files = list(ex.map(lambda n: get('targets/' + n + '.target'), names))
import numpy as np
out = {}; miss = []
for n, f in zip(names, files):
    if not f: miss.append(n); continue
    I, D = [], []
    for ln in open(f, encoding='utf-8', errors='replace'):
        if not ln or ln[0] == '#': continue
        p = ln.split()
        if len(p) == 4: I.append(int(p[0])); D.append((float(p[1]), float(p[2]), float(p[3])))
    out[n + '.i'] = np.array(I, np.int32); out[n + '.d'] = np.array(D, np.float32).reshape(-1, 3)
np.savez_compressed(os.path.join(data, 'targets.npz'), **out)
# ---- the base mesh, by its named groups
V, UV, F, FT, G, gn, cur = [], [], [], [], [], [], -1
for ln in open(os.path.join(raw, '3dobjs/base.obj'), encoding='utf-8', errors='replace'):
    p = ln.split()
    if not p: continue
    if p[0] == 'v': V.append([float(c) for c in p[1:4]])
    elif p[0] == 'vt': UV.append([float(c) for c in p[1:3]])
    elif p[0] == 'g':
        if p[1] not in gn: gn.append(p[1])
        cur = gn.index(p[1])
    elif p[0] == 'f':
        q = [c.split('/') for c in p[1:]]; v = [int(c[0]) - 1 for c in q]; t = [int(c[1]) - 1 if len(c) > 1 and c[1] else -1 for c in q]
        if len(v) == 3: v.append(-1); t.append(-1)
        F.append(v[:4]); FT.append(t[:4]); G.append(cur)
np.savez_compressed(os.path.join(data, 'base.npz'), v=np.array(V, np.float32), uv=np.array(UV, np.float32), f=np.array(F, np.int32), ft=np.array(FT, np.int32), g=np.array(G, np.int32), names=np.array(gn))
print(f'{len(out) // 2} targets, {len(miss)} not there ({", ".join(miss[:12])} ...); base mesh: {len(V)} vertices, {len(F)} faces, {len(gn)} groups')
