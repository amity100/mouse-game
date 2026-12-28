"""Builds the people into public/cast.pack.

    python build.py                 # everybody whose recipe or tools changed since the last build
    python build.py waiter lady     # these, the others as they were
    python build.py --all           # everybody anew
    python build.py --pack          # only write the pack from what is there

python = one with numpy and bpy (Blender as a module). Needs PEOPLE_DATA (fetch.py fills it). Finished people are kept in $PEOPLE_DATA/parts."""
import os, pickle, subprocess, sys, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); ROOT = os.path.dirname(os.path.dirname(HERE))
DATA = os.environ.get('PEOPLE_DATA') or os.path.join(HERE, '.data'); PARTS = os.path.join(DATA, 'parts'); JOBS = int(os.environ.get('PEOPLE_JOBS', 3))
TOOLS = ('wardrobe', 'hands', 'far', 'trade', 'portrait', 'garments', 'shell', 'rig', 'head', 'face', 'hair', 'styles', 'chef', 'hall', 'mesh', 'mh')


def one(name):
    import bpy, cast, wardrobe
    r = wardrobe.make({**cast.CAST[name], 'name': name}); os.makedirs(PARTS, exist_ok=True); pickle.dump(r, open(os.path.join(PARTS, name + '.tmp'), 'wb')); os.replace(os.path.join(PARTS, name + '.tmp'), os.path.join(PARTS, name + '.pkl'))


def pal(r):
    """the colours of the clothes somebody wears on a shared body, where they differ from the owner's"""
    o = pickle.load(open(os.path.join(PARTS, r['share'] + '.pkl'), 'rb')); used = {o['mats'][int(m)] for l in o['body']['lods'] for m in l.M}; return {m: '%06x' % r['col'][m][0] for m in sorted(used) if m in r['col'] and r['col'][m][0] != o['col'][m][0]}


def warm(stub, skin):
    """what a shaven beard looks like: the skin itself, darker and a little redder (a grey beard hardly so). Whatever colour the recipe names only says how dark: a blue or grey shadow turns green in lamp light"""
    if stub is None or stub > 0xd00000: return stub                                            # (flour on a face stays white)
    c = lambda x: np.array([(x >> i) & 255 for i in (16, 8, 0)], float); L = float(np.clip((c(stub) @ [.3, .59, .11]) / (c(skin) @ [.3, .59, .11]), .45, .85)); t = (L - .45) / .4; v = c(skin) * L * (np.array([1.16, .90, .88]) * (1 - t) + np.array([1.0, .98, 1.0]) * t)
    return sum(int(np.clip(x, 0, 255)) << i for x, i in zip(v, (16, 8, 0)))


def write(names, out):
    from pack import Pack, four
    from mesh import weld
    import portrait as PT
    P = Pack(); tot = {}
    for n in names:
        f = os.path.join(PARTS, n + '.pkl')
        if not os.path.exists(f): print('missing:', n); continue
        r = pickle.load(open(f, 'rb')); I = {b: i for i, b in enumerate(r['names'])}; tri = []
        r['stub'] = warm(r.get('stub'), r['col']['skin'][0])
        if r.get('share'):                                                                     # his neck joins the other one's shoulders
            o = pickle.load(open(os.path.join(PARTS, r['share'] + '.pkl'), 'rb')); assert o['names'] == r['names']
            for k, l in enumerate(r['head']['lods']):
                two = weld(o['body']['lods'][k], l, o['head']['hb'], o['seam'], (o['mats'].index('skin'), r['mats'].index('skin')), fixed=True); a = r['head']['ao'][k]; a = np.concatenate([a, np.zeros(len(l.V) - len(a))])
                for i, j in two: a[j] = o['body']['ao'][k][i]
                r['head']['ao'][k] = a
        for kind in ('body', 'head') if not r.get('share') else ('head',):                    # (share: this head sits on somebody else's body)
            a = r[kind]; L = a['lods']; used = sorted({int(m) for l in L for m in np.unique(l.M)}); new = {m: i for i, m in enumerate(used)}; bones = r['bones'] if kind == 'body' else [(b, None, [0, 0, 0], [0, 0, 0]) for b in ('chest', 'neck', 'head', 'hairB')]
            for l in L:
                l.M = np.array([new[int(m)] for m in l.M]); 
                if kind == 'head': l.A['W'] = l.A['W'][:, [I[b[0]] for b in bones]]
            kinds = dict(skin=1, hair=2, cloth=0, hard=3); mats = [[r['mats'][m], '%06x' % r['col'][r['mats'][m]][0], r['col'][r['mats'][m]][1], r['col'][r['mats'][m]][2], kinds[r['col'][r['mats'][m]][3]]] for m in used]
            ao = [np.clip(x, 0, 1) for x in a['ao']]; extra = dict(eyes=a['eyes'], iris=r['eye'], **({'mien': r['mien']} if r.get('mien') else {}), **({'stub': r['stub']} if r.get('stub') else {}), hb=[round(x, 4) for x in a['hb']], **({'on': r['share'], 'pal': pal(r), **({'off': r['off']} if r.get('off') else {})} if r.get('share') else {}), **({'hair': [round(float(x), 3) for x in a['hair']]} if a.get('hair') is not None else {})) if kind == 'head' else dict(scale=r['scale'], **({'stub': r['stub']} if r.get('stub') else {})); lods = L
            if kind == 'head': L[2].A['S'] = np.zeros_like(L[2].A['S'])
            s0 = P.off; P.part(kind + '.' + n, bones, mats, lods, PT.NAMES if kind == 'head' else (), ao, **extra); tri.append([len(l.F) for l in L]); tot[kind + '.' + n] = P.off - s0
        if r.get('share'): tri.insert(0, [len(l.F) for l in pickle.load(open(os.path.join(PARTS, r['share'] + '.pkl'), 'rb'))['body']['lods']])
        print(f'{n:12s} hi {tri[0][0] + tri[1][0]:5d}  mid {tri[0][1] + tri[1][1]:5d}  lo {tri[0][2] + tri[1][2]:5d}   raw {(tot.get("body." + n, 0) + tot["head." + n]) / 1000:.0f} kB' + (f"   (body: {r['share']})" if r.get('share') else ''))
    a, b = P.save(out); print(f'{out}: {a / 1e6:.2f} MB, gzip {b / 1e6:.3f} MB, {len(P.parts)} parts')


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--one': one(a[1]); sys.exit()
    out = next((x[6:] for x in a if x.startswith('--out=')), os.path.join(ROOT, 'public', 'cast.pack')); names = [x for x in a if not x.startswith('--')]
    import bpy, cast
    todo = [] if '--pack' in a else names or ([n for n in cast.CAST] if '--all' in a else [n for n in cast.CAST if not os.path.exists(os.path.join(PARTS, n + '.pkl')) or os.path.getmtime(os.path.join(PARTS, n + '.pkl')) < max(os.path.getmtime(os.path.join(HERE, t + '.py')) for t in (*TOOLS, 'cast'))]); run = []; bad = []; q = list(todo)
    import tool; tool._exe()
    while q or run:
        while q and len(run) < JOBS: n = q.pop(0); run.append((n, subprocess.Popen([sys.executable, os.path.abspath(__file__), '--one', n])))
        time.sleep(.2)
        for r in list(run):
            if r[1].poll() is not None: run.remove(r); bad += [r[0]] * (r[1].returncode != 0)
    if bad: print('FAILED:', bad)
    write(list(cast.CAST), out)
