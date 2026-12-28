"""The recipes: who is who. Every person = a head (MakeHuman's features pushed to a character, eyes, hair, beard, brows) + a frame (rig, look) + what they wear."""
import numpy as np
import mh, hair as H, styles as ST, garments as G, trade as W, hall as S, chef as CH
from head import grow, level, squash, seal
from mesh import join

CAST = {}
def person(name, **k): CAST[name] = dict(name=name, **k)
def man(**k): return lambda: mh.macro('male', **k)
def woman(**k): return lambda: mh.macro('female', **{'cup': None, **k})
def both(f): return [f('L'), f('R')]
T0, T1 = 6, 180
LASH_W, LASH_M = dict(size=1.0, wing=1.0), dict(size=.4, wing=.0, thick=.6)
def eye(k, dx=.045, dy=0.0, dz=.02, up=28, lo=18, inn=46, out=52, tilt=0, bag=.5, **o): return dict(k=k, dx=dx, dy=dy, dz=dz, up=up, lo=lo, inn=inn, out=out, tilt=tilt, bag=bag, **o)
def brow(pts, w, t): return dict(pts=pts, w=w, t=t)
LEATHER = dict(shoe=(0x34262a, .30, 0, 'hard'), sole=(0x2a2020, .55, 0, 'hard'), welt=(0x5e3e2e, .5, 0, 'hard'), lace=(0x5e4c46, .8, 0, 'cloth'))          # polished black shoes


# ------------------------------------------------------------------------------------------------------------------------- clothes, by trade
def laced(T, O, W=1.18, L=1.14, **k): O.add('shoes', both(lambda S: T.shoe(S, W=W, L=L, **k)), None, 420, 110)
def hands(T, O, at0=1.6, cut=1.98, n=1000):
    at = T.armt(); O.add('hands', T.skin([np.where(at > at0, at - cut, -1)]), n, int(n * .3), 120)


LEGS = {'slim': ((0, 0), (.12, 1.05), (.3, 1.42), (.6, 1.36), (1, 1.20), (1.5, 1.10), (2.0, 1.06), (2.3, 1.06)), 'straight': ((0, 0), (.12, 1.1), (.3, 1.52), (.6, 1.48), (1, 1.36), (1.5, 1.28), (2.0, 1.24), (2.3, 1.24)), 'wide': ((0, 0), (.12, 1.2), (.3, 1.75), (.6, 1.68), (1, 1.52), (1.5, 1.42), (2.0, 1.36), (2.3, 1.36))}
def kitchen(jacket='jacket', sleeves='rolled', neck='stand', r=1.0, blouse=.3, legs='straight', apron='half', w=(2.2, 1.3), top=2.0, long=6.6, wide=104, strings='halter', kerch=None, cloth=None, feet='clogs', double=True, vest=False, bowk=1.0, hem=2.0, seed=1, roll=1.12, fat=1.0, flour=False, apron_hi=440, tail=0, kerch_y=0, collar_h=.62):
    """what a cook wears. neck: 'stand' (chef's collar) or 'open' (a shirt); apron: 'half', 'bib' or None; strings: 'halter' or 'braces'; kerch: where its knot sits (degrees); cloth: where the towel hangs; feet: 'clogs' or 'shoes'; tail: the shirt hangs out behind, that far below the belt"""
    def wear(T, O, p):
        at = T.armt(); nk = T.W0['neck'][1, 3]; y = T.P[:, 1]; sh = T.shirt(sleeves, name=jacket, blouse=blouse, r=r, open_=1.35 if neck == 'open' else 0, seed=seed, end=roll + .04 if sleeves == 'rolled' else None); V = T.last; tr = T.trousers(prof=LEGS[legs], crease=0, hem=hem, seed=seed + 1); worn = [sh, tr]; base = ('trousers', 'shirt', 'vest')
        if vest: ve = T.waistcoat(over=V, points=False); worn.append(ve); one = T.onecloth(sh, T.vestF, 'vest'); sh = T.under(sh, T.vestF)
        col = W.stand(T, 'collar' if jacket != 'jacket' else 'jacket', h=collar_h) if neck == 'stand' else T.collar('collar' if jacket != 'jacket' else 'jacket', spread=.8, points=.85); ap = []; b = None
        if tail: tl = T.hang(worn, jacket, T.belt + .05, T.belt - tail, 116, 244, cols=16, rows=9, folds=((146, .8), (182, .6), (214, .9)), depth=.30, flare=.30, width=.5, corner=-.5, seed=seed + 9); O.add('tail', tl, 110, 40, 12); worn.append(tl)
        if apron == 'bib': b = W.wrapbib(T, worn, a0=70, w1=w[1], top=top, tie=.6, high=1.0, press=(sh,))
        if apron: ap.append(T.hang(worn, 'apron', T.belt + .1, T.HIP - long, -wide, wide, folds=((-.72 * wide, .8), (-.36 * wide, 1), (.02 * wide, .8), (.4 * wide, 1), (.76 * wide, .8)), depth=.44, flare=.42, seed=seed + 4))
        if apron == 'bib': st = (W.halter if strings == 'halter' else W.braces)(T, worn + [b]); whole = sh.copy(); sh = T.hide(sh, [b], .6)
        O.add('trousers', tr, 900, 310, 90); O.add('shirt', sh, 1100, 420, 150 if vest else 110, uncut=whole if apron == 'bib' else None, **(dict(far=one) if vest else {}))          # (far away shirt and waistcoat are one cloth in two colours)
        if vest: O.add('vest', ve, 420, None, 0, on=('shirt', 'trousers'))
        if b is not None: O.add('bib', b, 220, 84, 28, on=base, gap=.04); O.add('straps', st, None, 70, 0, on=('shirt', 'vest', 'bib'), gap=.035)
        O.add('collar', col, None, 40, 0, on=('shirt', 'vest', 'straps'), gap=.015)
        if double and neck == 'stand' and apron != 'bib' and not vest: O.small('buttons', W.double(T, V), on=('shirt',), gap=.02)
        elif not vest and apron != 'bib': O.small('buttons', T.buttons(V, [T.belt + .9 + 1.0 * i for i in range(4)]), on=('shirt',), gap=.0, whole=True)
        elif vest: O.small('buttons', T.buttons(T.lastV, [T.belt + .75 + .8 * i for i in range(4)]), on=('vest',), gap=.0, whole=True)
        if apron: O.add('apron', ap, apron_hi, 190, 60, on=('trousers',)); sa = T.sash(worn + ap + ([b] if b is not None else []), 'string', T.belt - .05, .46, gap=.02, thick=.09); O.add('sash', sa, None, 60, 20, on=(*base, 'tail', 'apron', 'bib')); O.add('bow at the back', T.bow('string', [0, T.belt - .05, -.1 - T.sashR(np.pi)], bowk), None, 40, 0)
        if kerch is not None: O.add('kerchief', W.kerchief(T, [sh], az=kerch, up=kerch_y), None, 80, 24, on=('shirt', 'collar', 'straps'), gap=.03)
        if cloth is not None: O.add('towel', W.towel(T, worn + ap + ([sa] if apron else []), a=cloth), None, 36, 0, on=('apron', 'sash', *base), gap=.04)
        if feet == 'clogs': O.add('clogs', both(lambda S: T.shoe(S, upper='shoe', sole='clog', lace=None, W=1.24, L=1.08, heel=.44, h=.98, toe=1.35)), None, 300, 90); O.add('socks', both(lambda S: W.sock(T, S)), None, 40, 0)
        else: laced(T, O, W=1.24)
        if sleeves == 'rolled': O.add('rolls', [T.rolled(S, t=roll, name=jacket, r=1.06 * r, fat=fat) for S in 'LR'], None, 90, 30); arms = T.skin([np.where(at > roll - .22, at - roll, -1)]); O.add('arms', W.dust(T, arms) if flour else arms, 1300, 420, 130)
        else: O.small('cuffs', both(T.cuff), 60); hands(T, O)
        if neck == 'open': O.add('chest', T.hide(T.skin([1.7 - np.abs(T.P[:, 0]), y - (nk - 2.0), nk + .45 - y, T.P[:, 2] - .2]), [sh], .9, .14, rings=2), 150, 46, 0)
        else: O.add('chest', T.skin([np.where(at > .05, -1, 1.0), 1.05 - np.abs(T.P[:, 0]), T.P[:, 2] - .05, y - (nk - .55), nk + .45 - y]), 40, 16, 0)          # (between the ends of a stand-up collar one sees his neck go down, not a hole)
    return wear


# ------------------------------------------------------------------------------------------------------------------------- the waiter
def wear_waiter(T, O, p):
    from guests import slacks, turned, feet, waistapron                                     # (the hall's tailoring: wide pressed trousers, polished shoes, a long apron)
    sh = T.shirt(blouse=.12); shV = T.last; ve = T.waistcoat(over=shV, points=False); veV = T.lastV; one = T.onecloth(sh, T.vestF, 'vest'); sh = T.under(sh, T.vestF); tr = slacks(T, seed=5)
    O.add('shirt', sh, 1100, None, 150, far=one); O.add('vest', ve, 380, None, 0); O.add('trousers', tr, 520, 360, 110); O.add('collar', T.collar(), None, 40, 0, on=('shirt', 'vest'), gap=.01); O.small('bow', T.bowtie(), 16); O.small('cuffs', both(T.cuff), 60); feet(T, O); O.add('turnups', [turned(T, S, tr) for S in 'LR'], None, 120, 34); O.small('buttons', T.buttons(veV, [T.belt + .55 + .68 * i for i in range(5)]), on=('vest',), gap=0, whole=True)
    waistapron(T, O, sh, ve, tr, seed=12); hands(T, O)

person('waiter', head=dict(base=man(), soft=4, size=4.3,
        feat={'head/head-rectangular': .4, 'head/head-scale-horiz-decr': .4, 'eyebrows/eyebrows-trans-up': .8, 'nose/nose-hump-incr': .8, 'nose/nose-scale-depth-incr': .8, 'nose/nose-scale-vert-incr': .4, 'nose/nose-point-down': .3, 'nose/nose-width1-decr': .4, 'chin/chin-prominent-incr': .5, 'chin/chin-bones-decr': .3, 'cheek/cheek-bones-incr': .6, 'cheek/cheek-volume-decr': .3, 'eyes/eye-bag-decr': .8, 'ears/ear-scale-incr': .3},
        eye=dict(bag=.5, k=1.42, dx=.04, dz=.02, up=29, lo=18, inn=46, out=52, tilt=2), ops=[level('brow', 'crown', 1.05, 1.03), squash('menton', 'sulcus', 1.15)],
        spec=dict(scalp=dict(pts=H.MEN, vol=.16, edge=12, groove=.15), brow=brow([(-38, 41, 1.05, .95), (-14, 48.5, 1.15, 1.1), (17, 54.5, 1.0, 1.0), (45, 54, .7, .7), (69, 42, .2, .25)], .17, .13), lash=LASH_M, locks=ST.slick,
                  beard=dict(mask=dict(line=((0, .52), (.2, .50), (.32, .40), (.42, .30), (.54, .27), (.585, .42), (.62, .78), (.64, 1.0), (.95, 1.08)), under=.10), thick=.12, chin=.14, k=7, rough=.3), mous=dict(w=.12, t=.11, span=.5, drop=.12, gap=.0), blushk=.6, amp=dict(smile=1.4)), mien=dict(browUpL=.3, smile=.12)),
    rig=dict(shx=2.65, hipx=1.45), look=dict(torso=((-.25, .93, 1), (0, .92, 1), (.4, .86, .95), (.8, .95, 1), (1, .95, 1))), wear=wear_waiter,
    col=dict(skin=0xdeb296, lip=0xbe7666, hair=0x322624, beard=0x322624, brow=0x2c201e, apron=0x8a1a2c, string=0x8a1a2c, shirt=0xe6e0d6, collar=0xeee9e0, cuff=0xeee9e0, vest=0x5e3c52, trousers=0x685f6e, bow=0x34283a, sock=0x7a3448, **LEATHER), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------------- the two of the storeroom
def wear_handA(T, O, p):
    y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; at = T.armt(); sh = T.shirt('rolled', name='shirt', blouse=.46, open_=1.5, r=1.14, heavy=True, end=1.02); V = T.last; tr = T.trousers(crease=0, folds=1.35, prof=((0, 0), (.12, 1.2), (.3, 1.75), (.6, 1.66), (1, 1.48), (1.5, 1.36), (2.0, 1.24), (2.3, 1.24)))
    ap = T.hang([tr, sh], 'apron', T.belt + .1, T.HIP - 6.6, -100, 100, folds=((-62, 1), (-18, .9), (30, 1), (74, .9)), depth=.52, width=.85, flare=.4); sa = T.sash([sh, tr, ap], 'string', T.belt - .05, .55)
    O.add('trousers', tr, 760, 300, 85); O.add('shirt', sh, 900, 380, 110); O.add('collar', T.collar('shirt', spread=.75, points=.7), None, 40, 0, on=('shirt',), gap=.015); laced(T, O, W=1.3); O.add('rolls', [T.rolled(S, t=.98, name='shirt', r=1.12, fat=1.7) for S in 'LR'], None, 90, 30); O.small('buttons', T.buttons(V, [T.belt + .9 + 1.0 * i for i in range(4)], r=.12), on=('shirt',), gap=0, whole=True)
    O.add('apron', ap, 380, 180, 60, on=('trousers',)); O.add('sash', sa, None, 60, 20, on=('shirt', 'trousers', 'apron')); O.add('towel', W.towel(T, [sh, tr, ap, sa], a=-60, l=2.8), None, 36, 0, on=('apron', 'sash', 'trousers'), gap=.04); O.add('bow at the back', T.bow('string', [0, T.belt - .05, -.1 - T.sashR(np.pi)], .95), None, 36, 0)
    O.add('arms', T.skin([np.where(at > .8, at - .98, -1)]), 1300, 420, 130); O.add('chest', T.hide(T.skin([1.4 - np.abs(T.P[:, 0]), y - (nk - 2.3), nk + .45 - y, T.P[:, 2] - .2]), [sh], .9, .14), 150, 40, 0)

person('handA', head=dict(base=man(muscle=.9, weight=.85), soft=4, size=4.3,
        feat={'head/head-square': .6, 'head/head-fat-incr': .5, 'head/head-scale-horiz-incr': .5, 'eyebrows/eyebrows-trans-up': .5, 'nose/nose-volume-incr': 1.0, 'nose/nose-scale-horiz-incr': 1.0, 'nose/nose-point-width-incr': 1.0, 'nose/nose-flaring-incr': .6, 'nose/nose-hump-incr': .3, 'chin/chin-width-incr': .8, 'chin/chin-bones-incr': .6, 'cheek/cheek-bones-incr': .6, 'eyes/eye-bag-decr': .5, 'ears/ear-scale-incr': .5, 'neck/neck-scale-horiz-incr': .6},
        eye=dict(bag=.6, k=1.36, dx=.045, dz=.02, up=27, lo=17, inn=46, out=52, tilt=0), ops=[level('brow', 'crown', .98, 1.0), level('nasion', 'menton', 1.08, 1.02), grow('nosetip', (.3, .22, .35), (1.25, 1.2, 1.1), (0, 0, .03))],
        spec=dict(scalp=dict(pts=((0, 47), (18, 49), (34, 46), (48, 34), (57, 20), (64, 6), (72, -2), (82, -1), (88, 14), (100, 18), (110, 4), (122, -20), (150, -30), (180, -32)), vol=.2, edge=12, groove=.2), brow=brow([(-39, 40, 1.1, .95), (-16, 47, 1.2, 1.1), (14, 53, 1.1, 1.0), (43, 52, .8, .7), (67, 40, .2, .25)], .2, .16), lash=LASH_M, locks=ST.tousled, beard=dict(mask=dict(under=.16), thick=.34, chin=.42, k=9), mous=dict(w=.22, t=.21, span=.68, drop=.22, gap=.0), blushk=.8, amp=dict(smile=1.4)), mien=dict(browDownL=.12, smileL=.15)),
    rig=dict(shx=3.35, hipx=1.65, hand=1.1), look=dict(torso=((-.25, 1.05, 1.05), (0, 1.08, 1.12), (.45, 1.12, 1.22), (.8, 1.14, 1.1), (1, 1.12, 1.05)), arm=1.12, fore=1.2, delt=1.1), wear=wear_handA,
    col=dict(skin=0xd8a88a, lip=0xb86c5c, hair=0x3e2a22, beard=0x422c24, brow=0x32221c, shirt=0xb2bcc2, apron=0xcec2a6, string=0xcec2a6, trousers=0x5c626e), iris=dict(iris=0x3a2414))


def wear_handB(T, O, p):
    y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; at = T.armt(); sh = T.shirt('short', name='shirt', blouse=.42, r=.98, heavy=True, crew=.62, seed=4, end=.60); V = T.last; tr = T.trousers(crease=0, folds=1.2, hem=1.80, brk=0, seed=8, prof=((0, 0), (.12, 1.05), (.3, 1.40), (.6, 1.34), (1, 1.18), (1.5, 1.08), (2.0, 1.05), (2.3, 1.05)))
    O.add('trousers', tr, 800, 300, 85); O.add('shirt', sh, 800, 340, 100); O.add('neck', W.neckband(T, [sh]), None, 60, 0, on=('shirt',), gap=.01); O.add('hems', [T.rolled(S, t=.60, name='shirt', r=.88, fat=1.1, turns=1) for S in 'LR'], None, 70, 24); O.add('waistband', T.sash([sh, tr], 'trousers', T.belt - .02, .62), None, 60, 20, on=('shirt', 'trousers')); O.add('suspenders', W.suspenders(T, [sh, tr], fallen=-1), None, 90, 24, on=('shirt', 'waistband'), gap=.03); O.add('turnups', [T.turnup(S, tr, h=.55) for S in 'LR'], None, 60, 20)
    O.add('shoes', both(lambda S: T.shoe(S, upper='canvas', sole='rubber', cap='rubber', W=1.14, L=1.10, heel=.22, h=.96, toe=.9)), None, 420, 110); O.add('ankles', T.skin([T.W0['ankleL'][1, 3] + 2.2 - y, y - (T.W0['ankleL'][1, 3] - .1)]), 150, 60, 20)
    O.add('arms', T.skin([np.where(at > .3, at - .46, -1)]), 1500, 480, 150); O.add('chest', T.hide(T.skin([1.7 - np.abs(T.P[:, 0]), y - (nk - 1.8), nk + .45 - y]), [sh], .9, .14), 200, 60, 0)

person('handB', head=dict(base=man(muscle=.35, weight=.25, age=(('young', .85), ('child', .15))), soft=4, size=4.4, faces=dict(locks=(1.0, .30, .12)),
        feat={'head/head-oval': .5, 'head/head-scale-horiz-decr': .4, 'head/head-fat-decr': .3, 'eyebrows/eyebrows-trans-up': .8, 'nose/nose-hump-incr': .6, 'nose/nose-scale-depth-incr': .8, 'nose/nose-scale-vert-incr': .2, 'nose/nose-point-width-incr': .7, 'nose/nose-flaring-incr': .5, 'nose/nose-point-up': .2, 'mouth/mouth-scale-horiz-incr': 1.0, 'mouth/mouth-lowerlip-volume-incr': .7, 'mouth/mouth-upperlip-volume-incr': .4, 'chin/chin-prominent-incr': .4, 'chin/chin-width-decr': .4, 'cheek/cheek-bones-incr': .8, 'cheek/cheek-volume-decr': .4, 'ears/ear-scale-incr': .6, 'ears/ear-wing-incr': .4, 'neck/neck-scale-horiz-decr': .6, 'eyes/eye-bag-decr': 1},
        eye=eye(1.48, dx=.045, up=31, lo=20, tilt=2, bag=.1), ops=[level('brow', 'crown', 1.02, 1.0)],
        spec=dict(scalp=dict(pts=((0, 44), (18, 45), (34, 42), (46, 32), (54, 18), (62, 4), (70, 0), (80, 4), (90, 14), (102, 12), (112, -2), (122, -22), (150, -32), (180, -34)), vol=.34, edge=16, groove=0), brow=brow([(-36, 42, 1.05, .95), (-13, 50, 1.2, 1.1), (16, 56, 1.1, 1.05), (45, 54, .8, .8), (69, 41, .2, .25)], .19, .15), lash=dict(size=.5, wing=.0, thick=.7), locks=ST.mop, blushk=1.0, stubble=.10, amp=dict(smile=1.5, open=1.05)), mien=dict(browDownL=.3, browUpR=.3, smileR=.2)),
    rig=dict(shx=2.4, hipx=1.32, thigh=5.75, shin=5.6, spine=1.35, chest=3.2, neck=3.4, shy=2.85, neckL=1.45, up=4.3, fore=4.1, hand=1.04), look=dict(torso=((-.25, .84, .9), (0, .84, .92), (.42, .80, .86), (.8, .88, .92), (1, .88, .92)), arm=.86, elbow=1.0, fore=.92, wrist=.92, delt=.92), wear=wear_handB,
    col=dict(skin=0xd2a081, lip=0xb0645a, hair=0x241b1c, hair2=0x3a2b2a, brow=0x1e1718, shirt=0xc89e58, trousers=0x3e3a46, strap=0x6a2f28, steel=0xc0a060, canvas=0x9c3026, rubber=0xe6dfd0, lace=0xeee8dc, stubble=0x4a3c3a), iris=dict(iris=0x3a2210))


# ------------------------------------------------------------------------------------------------------------------------- the hall

# ------------------------------------------------------------------------------------------------------------------------- the kitchen
OLD = lambda k: (('young', 1 - k), ('old', k))
UNDER = ((0, 45), (18, 47), (34, 44), (46, 33), (54, 20), (62, 4), (72, -8), (82, -6), (88, 8), (98, 12), (108, 0), (118, -20), (150, -31), (180, -33))

person('chef', head=dict(base=man(muscle=1.0, weight=.80), soft=4, size=4.5, chin=-.24, faces=dict(faces=(2800, 960, 246), total=(5160, 1850, 480)),
        feat={'head/head-square': 1.0, 'head/head-scale-horiz-incr': 1.0, 'head/head-fat-incr': .35, 'nose/nose-volume-incr': .6, 'nose/nose-scale-horiz-incr': .35, 'nose/nose-point-width-incr': .6, 'nose/nose-scale-depth-incr': .9, 'nose/nose-scale-vert-incr': .3, 'nose/nose-hump-incr': 1.0, 'nose/nose-width2-incr': .1, 'nose/nose-width3-incr': .3, 'nose/nose-flaring-incr': .5, 'chin/chin-width-incr': 1.4, 'chin/chin-bones-incr': 1.4, 'chin/chin-prominent-incr': .7, 'cheek/cheek-bones-incr': 1.2, 'cheek/cheek-volume-incr': .2, 'mouth/mouth-scale-horiz-incr': 2.0, 'ears/ear-scale-incr': 1.1, 'ears/ear-wing-incr': .6, 'neck/neck-scale-horiz-incr': 1.2, 'eyes/eye-bag-incr': .3},
        eye=eye(1.30, dx=.045, up=23, lo=16, tilt=4, bag=.8, inn=47, out=53), ops=[level('brow', 'crown', .97, .98), CH.shelf(), CH.beak(), CH.jaw(), CH.throat(), grow((0, 'menton', .7), (.9, .75, .9), (1.12, 1.0, 1.0))],
        spec=dict(scalp=dict(pts=((0, 40), (8, 43), (18, 46), (32, 41.5), (44, 34), (56, 22), (64, 6), (72, -6), (82, -5), (88, 8), (98, 12), (108, 0), (118, -20), (150, -31), (180, -33)), vol=.12, edge=8, groove=.1), brow=CH.brows, lash=LASH_M, bound=[CH.tash], cut=-.3, neck=(1.85, 1.0), sink=0, teeth=.36, teethL=.05, gum=-.10, tongue=-.12, mass=110, lines=dict(glab=1.05, fold=1.2, crow=1.0, bag=1.1, wing=1.0, chin=1.0, end=0), stubble=.8, blushk=1.6, amp=dict(smile=1.4, open=1.45, ee=1.7, upper=1.3, wide=1.45), browk=.8, locks=CH.do), mien=dict(browDown=.25, frown=.12)),
    rig=dict(shx=3.95, hipx=1.8, thigh=5.45, shin=5.25, spine=1.65, chest=3.9, neck=3.75, neckL=.85, up=4.5, fore=4.2, hand=1.26, grow=1.35, belly=(0, .5, 2.8), apron=(1.8, 1.5, 3.9), drape=4.7),
    look=dict(torso=((-.25, 1.32, 1.36), (0, 1.42, 1.56), (.4, 1.52, 1.86), (.8, 1.54, 1.76), (1, 1.44, 1.50), (1.15, 1.5, 1.45)), swell=(((0, 16.0, 3.5), (3.9, 2.8, 3.6), (0, -.25, 2.10)), ((2.0, 21.2, -.5), (2.6, 1.7, 2.2), (.1, 1.05, -.2)), ((0, 20.0, -2.6), (3.6, 3.2, 2.2), (0, .2, -.75))), arm=1.60, elbow=1.38, fore=1.90, delt=1.60, wrist=1.50, fingerW=1.24, fingerT=(1.0, 1.08, 1.22), thigh=1.2, knee=1.1, calf=1.2),
    wear=CH.wear, budget=(9980, 3860, 1096), col=dict(skin=0xe2ab94, lip=0xcd8a76, hair=0x1e1618, beard=0x1e1618, brow=0x1c1416, stubble=0x4a4248, jacket=0xeae4da, apron=0x8e1c30, string=0x741628, scarf=0xc4202a, trousers=0x5a5566, shoe=0x33241f, sole=0x241c1c), iris=dict(iris=0x5c3214, irisR=.50, pupil=.46, sclera=0xfffaf2))

person('cookA', head=dict(base=man(muscle=.6, weight=1.0, age=OLD(.3)), soft=5, size=4.35,
        feat={'head/head-round': .7, 'head/head-fat-incr': .9, 'stomach/stomach-pregnant-incr': .5, 'eyebrows/eyebrows-trans-up': .6, 'nose/nose-volume-incr': 1.0, 'nose/nose-scale-vert-decr': .5, 'nose/nose-scale-horiz-incr': .8, 'nose/nose-point-width-incr': 1.0, 'nose/nose-point-up': .4, 'cheek/cheek-volume-incr': 1.1, 'chin/chin-width-incr': .7, 'chin/chin-height-decr': .4, 'neck/neck-double-incr': .9, 'neck/neck-scale-horiz-incr': .7, 'eyes/eye-bag-incr': .3, 'ears/ear-scale-incr': .4},
        eye=eye(1.34, dx=.05, up=26, lo=17, tilt=-2, bag=.7), ops=[level('brow', 'crown', .98, 1.0), grow('nosetip', (.32, .26, .36), (1.35, 1.3, 1.15), (0, .01, .04))],
        spec=dict(scalp=dict(pts=UNDER, vol=.13, edge=12, groove=.15), brow=brow([(-38, 40, 1.05, .95), (-15, 47.5, 1.2, 1.1), (16, 53, 1.1, 1.05), (45, 51, .8, .8), (69, 38, .25, .3)], .22, .18), lash=LASH_M, mous=dict(w=.27, t=.25, span=.80, drop=.36, gap=.01, up=.10, tip=.3), blushk=1.4, stubble=.12, amp=dict(smile=1.4),
                  locks=lambda p: W.under(p, W.toque(p, 50, 20, h=.62, shape=((1.01, .02), (1.20, .16), (1.28, .42), (1.12, .72), (.55, .80)), top=.78, pleats=11, amp=.07, lean=(.18, -.25), sag=(.12, 0, .10), seed=4), W.below(p, 26, -8, n=5, w=.34))), mien=dict(smile=.35, browUpL=.2)),
    rig=dict(shx=3.1, hipx=1.7, thigh=5.2, shin=5.0, neckL=1.05, up=4.1, fore=3.85, belly=(0, .5, 2.4), apron=(1.6, .6, 1.9)), look=dict(torso=((-.25, 1.22, 1.2), (0, 1.30, 1.3), (.35, 1.32, 1.42), (.7, 1.14, 1.2), (1, 1.0, 1.0)), arm=1.06, fore=1.12), wear=kitchen(r=1.08, legs='wide', long=5.6, cloth=66, seed=3),
    col=dict(skin=0xdfa88e, lip=0xb86458, hair=0x8a4224, beard=0x964a28, brow=0x7e3a20, apron=0x4a3a44, string=0x4a3a44, trousers=0x4a4a54, shoe=0x2c2628), iris=dict(iris=0x35505e))

person('cookB', head=dict(base=man(muscle=.4, weight=.25), soft=4, size=4.45,
        feat={'head/head-rectangular': .7, 'head/head-scale-horiz-decr': .8, 'head/head-fat-decr': .4, 'eyebrows/eyebrows-trans-up': .9, 'nose/nose-hump-incr': 1.0, 'nose/nose-scale-depth-incr': 1.3, 'nose/nose-scale-vert-incr': .8, 'nose/nose-point-down': .6, 'nose/nose-width1-decr': .3, 'chin/chin-height-incr': .7, 'chin/chin-prominent-incr': .7, 'chin/chin-width-decr': .3, 'cheek/cheek-bones-incr': .8, 'cheek/cheek-volume-decr': .7, 'mouth/mouth-scale-horiz-incr': .5, 'ears/ear-scale-incr': .9, 'ears/ear-wing-incr': .5, 'neck/neck-scale-horiz-decr': .5},
        eye=eye(1.36, dx=.04, up=24, lo=17, tilt=-4, bag=.8), ops=[level('brow', 'crown', 1.03, 1.02), squash('menton', 'sulcus', 1.2)],
        spec=dict(scalp=dict(pts=UNDER, vol=.13, edge=10, groove=.12), brow=brow([(-34, 43, .9, .9), (-12, 51, 1.05, 1.0), (18, 57, .95, .95), (46, 55, .7, .7), (69, 42, .2, .25)], .17, .13), lash=LASH_M, beard=dict(mask=dict(line=((0, -1), (.44, -1), (.50, .18), (.56, .62), (.60, .95), (.64, 1.05), (.95, 1.1)), under=.05), floor=.16, thick=.10, chin=.0, k=7, rough=.3), stubble=.25, blushk=.7, amp=dict(smile=1.4),
                  locks=lambda p: W.under(p, W.toque(p, 48, 16, h=.55, shape=((1.0, .0), (1.01, .28), (.92, .50), (.5, .58)), top=.60, pleats=12, amp=.012, lean=(0, -.1), jit=.012, seed=2, flare=0), W.below(p, 24, -8, n=5, w=.30))), mien=dict(half=.35, browUpR=.35, frown=.1)),
    rig=dict(shx=2.6, hipx=1.4, thigh=6.35, shin=6.15, spine=1.55, chest=3.55, neck=3.75, neckL=1.65, up=4.75, fore=4.45, hand=1.04), look=dict(torso=((-.25, .9, .95), (0, .88, .95), (.4, .84, .9), (.8, .92, .95), (1, .94, .95)), arm=.9, fore=.95), wear=kitchen(r=.92, legs='slim', long=8.2, cloth=-64, seed=5, feet='shoes', apron_hi=460),
    col=dict(skin=0xd9ab92, lip=0xb0685c, hair=0x2a2220, beard=0x2a2220, brow=0x261e1c, cap=0x3a4640, band=0x3a4640, apron=0x3a4640, string=0x3a4640, trousers=0x2e2e36), iris=dict(iris=0x4a5a3a))

person('cookC', head=dict(base=man(muscle=.95, weight=.7), soft=4, size=4.35,
        feat={'head/head-square': .5, 'head/head-scale-horiz-incr': .3, 'eyebrows/eyebrows-trans-up': .7, 'nose/nose-scale-horiz-incr': .9, 'nose/nose-width3-incr': .9, 'nose/nose-flaring-incr': .7, 'nose/nose-hump-decr': .8, 'nose/nose-scale-depth-decr': .2, 'nose/nose-width2-incr': .4, 'chin/chin-width-incr': .7, 'chin/chin-bones-incr': .7, 'cheek/cheek-bones-incr': 1.0, 'mouth/mouth-upperlip-volume-incr': .9, 'mouth/mouth-lowerlip-volume-incr': .9, 'mouth/mouth-scale-horiz-incr': .4, 'neck/neck-scale-horiz-incr': .9, 'eyes/eye-bag-decr': .6},
        eye=eye(1.40, dx=.045, up=28, lo=18, tilt=1), ops=[level('brow', 'crown', .98, 1.02), grow('nosetip', (.34, .2, .3), (1.2, 1.1, 1.0))],
        spec=dict(brow=brow([(-38, 41, 1.0, .95), (-15, 48.5, 1.15, 1.05), (16, 54, 1.0, 1.0), (44, 53, .7, .7), (68, 41, .2, .25)], .18, .13), lash=LASH_M, beard=dict(mask=dict(line=((0, .34), (.16, .34), (.26, .26), (.33, .10), (.38, -.6), (.95, -1)), under=.10), thick=.17, chin=.22, k=6, rough=.3), mous=dict(w=.12, t=.10, span=.46, drop=.17, gap=.02), blushk=.35, amp=dict(smile=1.5), locks=lambda p: ST.tag([], 'hair') + ST.earring(p, 1, kind='hoop', k=.62)), mien=dict(smileL=.35, browDownR=.15)),
    rig=dict(shx=3.4, hipx=1.65, thigh=5.9, shin=5.7, hand=1.1), look=dict(torso=((-.25, 1.0, 1.0), (0, 1.0, 1.02), (.45, 1.05, 1.06), (.8, 1.14, 1.08), (1, 1.12, 1.05)), arm=1.15, fore=1.2, delt=1.14), wear=kitchen(r=1.06, legs='straight', long=6.8, kerch=0, roll=.70, seed=7, double=True),
    col=dict(skin=0x86604e, lip=0x7c4a46, hair=0x1e1a1a, beard=0x1e1a1a, brow=0x1c1717, nail=0xc09080, scarf=0xb07a2c, apron=0x2e3038, string=0x2e3038, trousers=0x5a5550), iris=dict(iris=0x2a160c))

def do_rosa(p):
    s = p.sc; L = ST.tag([s.lock([(26, 57, .05), (6, 50, .22), (-16, 42, .26), (-38, 30, .24), (-56, 14, .22), (-66, -4, .24), (-68, -20, .3)], .34, .20, 9, tip=.1), s.lock([(28, 57, .05), (42, 47, .22), (55, 32, .24), (66, 14, .22), (72, -6, .24), (74, -24, .3)], .30, .20, 8, tip=.1), s.lock([(18, 58, .04), (-4, 48, .14), (-22, 38, .2), (-40, 26, .16)], .16, .14, 7)], 'hair')
    L += ST.tag(s.sweep([(-60, 78), (-20, 82), (20, 82), (60, 78)], [(-150, 22), (-172, 18), (172, 18), (150, 22)], 5, .56, .30, .14, .36, seed=4, peak=.45) + s.sweep([(-100, 40), (-116, 22)], [(-156, 0), (-162, -10)], 2, .36, .24, .08, .12, seed=5) + s.sweep([(100, 40), (116, 22)], [(156, 0), (162, -10)], 2, .36, .24, .08, .12, seed=6), 'hair')
    c = s.at([180], [22], [.95])[0]; L += ST.tag(H.ball(c, .98, 7, .5, .26, 1.0, axis=(.1, .5, -1), squash=.95), 'hair', 'hairB'); L += W.headscarf(p, lift=.17)
    for sd in (1, -1): L += ST.earring(p, sd, kind='hoop', k=.8)
    p.hair_pivot = (c + [0, 0, .5]).tolist(); return L

person('rosa', head=dict(base=woman(muscle=.55), soft=8, size=4.35, faces=dict(locks=(.8, .32, .12)),
        feat={'head/head-oval': .6, 'head/head-round': .3, 'eyebrows/eyebrows-trans-up': 1.2, 'eyes/eye-bag-decr': 1, 'nose/nose-scale-vert-decr': .2, 'nose/nose-point-up': .3, 'nose/nose-hump-incr': .3, 'nose/nose-point-width-incr': .6, 'nose/nose-scale-depth-incr': .2, 'cheek/cheek-volume-incr': 1.0, 'cheek/cheek-bones-incr': .4, 'chin/chin-width-decr': .5, 'chin/chin-prominent-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .2, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-angles-up': .8, 'ears/ear-scale-incr': .1},
        eye=eye(1.52, dx=.05, dy=-.005, dz=.03, up=33, lo=21, inn=45, out=50, tilt=3, bag=0, apexU=.05), ops=[level('brow', 'crown', 1.05, 1.03), squash('subnasale', 'nasion', .92), grow('nosetip', (.2, .16, .25), (1.15, 1.1, 1.05))],
        spec=dict(scalp=dict(pts=H.WOMEN, vol=.16, edge=10, groove=.2), brow=brow([(-35, 42, 1.0, .95), (-14, 50, 1.15, 1.05), (15, 56.5, 1.1, 1.0), (43, 55, .75, .75), (69, 42, .2, .25)], .18, .12), lash=LASH_W, locks=do_rosa, blushk=1.25, amp=dict(smile=1.45, ee=1.1)), mien=dict(smile=.3)),
    rig=dict(shx=2.35, up=4.0, fore=3.75, hipx=1.5, hand=.92, thigh=5.55, shin=5.35), look=dict(torso=((-.25, 1.02, 1), (0, 1.02, 1), (.42, .90, .92), (.75, .95, .98), (1, .95, .95))), wear=kitchen(jacket='shirt', neck='open', apron='bib', strings='braces', w=(1.9, 1.15), top=2.5, long=6.6, legs='slim', kerch=None, seed=9, bowk=1.25, r=.92, blouse=.36, feet='clogs'),
    col=dict(skin=0xdfae92, lip=0xb85650, hair=0x2a1c1c, brow=0x241818, scarf=0xb8222e, apron=0x86725f, string=0xa82434, trousers=0x3a3640, shoe=0x5a2c24, gold=0xe0ac4a), iris=dict(iris=0x3a2010))

person('beppe', head=dict(base=man(muscle=.75, weight=.95), soft=4, size=4.3,
        feat={'head/head-square': .3, 'head/head-round': .3, 'head/head-fat-incr': .7, 'stomach/stomach-pregnant-incr': .4, 'eyebrows/eyebrows-trans-up': .5, 'nose/nose-hump-incr': 1.0, 'nose/nose-scale-depth-incr': 1.1, 'nose/nose-scale-vert-incr': .3, 'nose/nose-volume-incr': .8, 'nose/nose-point-width-incr': .7, 'cheek/cheek-volume-incr': .7, 'cheek/cheek-bones-incr': .5, 'chin/chin-width-incr': .5, 'ears/ear-scale-incr': .5, 'neck/neck-scale-horiz-incr': .8, 'eyes/eye-bag-incr': .2},
        eye=eye(1.34, dx=.045, up=26, lo=17, tilt=0, bag=.7), ops=[level('brow', 'crown', .98, 1.0), grow('nosetip', (.3, .24, .34), (1.2, 1.15, 1.1), (0, 0, .03))],
        spec=dict(scalp=dict(pts=UNDER, vol=.18, edge=12, groove=.2), brow=brow([(-40, 39, 1.15, 1.0), (-16, 46.5, 1.25, 1.15), (15, 52.5, 1.15, 1.1), (44, 51, .85, .8), (68, 39, .25, .3)], .22, .17), lash=LASH_M, beard=dict(mask=dict(under=.12), thick=.26, chin=.24, k=8), mous=dict(w=.2, t=.19, span=.64, drop=.22, gap=.01), blushk=1.1, amp=dict(smile=1.4),
                  locks=lambda p: W.under(p, W.toque(p, 50, 14, h=.50, shape=((1.02, .02), (1.24, .18), (1.30, .52), (1.05, .86), (.5, .92)), top=.90, pleats=9, amp=.06, lean=(-.10, -.22), sag=(-.18, 0, .18), seed=7, jit=.04), W.below(p, 26, -16, n=6, w=.40, t=.28, lift=.18, flick=.12))), mien=dict(browDown=.18, smile=.1)),
    rig=dict(shx=3.25, hipx=1.7, thigh=5.3, shin=5.1, neckL=1.05, up=4.2, fore=3.9, hand=1.06, belly=(0, .5, 2.3), apron=(1.6, .6, 1.8)), look=dict(torso=((-.25, 1.08, 1.05), (0, 1.12, 1.10), (.35, 1.16, 1.18), (.75, 1.14, 1.1), (1, 1.10, 1.02)), arm=1.1, fore=1.16), wear=kitchen(jacket='shirt', neck='open', vest=True, r=1.1, legs='wide', long=6.2, cloth=-70, seed=11, blouse=.2, bowk=1.15),
    col=dict(skin=0xd6a184, lip=0xb0645a, hair=0x201a1c, beard=0x231c1d, brow=0x1e1718, vest=0x4a3646, apron=0x5c3a4c, string=0x9c2434, trousers=0x36303a, shoe=0x3a2a24), iris=dict(iris=0x3a2010))

person('cookF', head=dict(base=man(muscle=.35, weight=.35, age=(('young', .62), ('child', .38))), soft=5, size=4.5,
        feat={'head/head-invertedtriangular': .4, 'head/head-age-decr': .5, 'eyebrows/eyebrows-trans-up': 1.0, 'nose/nose-point-up': .7, 'nose/nose-scale-vert-decr': .3, 'nose/nose-point-width-incr': .5, 'nose/nose-curve-concave': .4, 'chin/chin-width-decr': .4, 'cheek/cheek-volume-incr': .3, 'mouth/mouth-scale-horiz-incr': .7, 'ears/ear-scale-incr': 1.4, 'ears/ear-wing-incr': 1.4, 'neck/neck-scale-horiz-decr': .7, 'eyes/eye-bag-decr': 1},
        eye=eye(1.46, dx=.05, up=33, lo=21, tilt=1, bag=.1), ops=[level('brow', 'crown', 1.02, 1.0)],
        spec=dict(scalp=dict(pts=UNDER, vol=.16, edge=10, groove=.2), brow=brow([(-34, 44, .85, .85), (-12, 52, 1.0, .95), (16, 58, .95, .9), (44, 56, .65, .65), (68, 43, .2, .25)], .15, .11), lash=LASH_M, blushk=1.3, amp=dict(smile=1.5), bound=[W.freckles],
                  locks=lambda p: W.under(p, W.toque(p, 40, 4, h=.60, shape=((1.03, .0), (1.34, .12), (1.62, .46), (1.52, .86), (1.05, 1.14), (.5, 1.22)), top=1.2, pleats=10, amp=.08, lean=(.30, -.35), sag=(.62, 0, .70), gap=.12, roll=5, seed=9, jit=.05), W.fringe(p) + W.below(p, 14, -16, n=6, w=.32, t=.24, lift=.22, flick=.26, seed=9))), mien=dict(browUp=.45, browSad=.25, open=.05)),
    rig=dict(shx=2.25, hipx=1.3, thigh=5.45, shin=5.35, spine=1.3, chest=3.1, neck=3.3, shy=2.75, neckL=1.4, up=4.05, fore=3.85, hand=1.0), look=dict(torso=((-.25, .85, .9), (0, .84, .9), (.42, .82, .86), (.8, .84, .9), (1, .84, .9)), arm=.86, fore=.9, delt=.9), scale=.95, wear=kitchen(r=1.0, legs='slim', long=7.0, kerch=20, cloth=58, seed=13, feet='shoes', blouse=.42),
    col=dict(skin=0xe6b89e, lip=0xc06e60, hair=0x7a4a26, brow=0x6a3e20, scarf=0xc8963c, apron=0x9a7a4c, string=0x9a7a4c, trousers=0x4c444c, shoe=0x4a3024, freckle=0xbe7c58), iris=dict(iris=0x4a6a4a))

person('pastry', head=dict(base=man(muscle=.35, weight=1.25), soft=7, size=4.55, faces=dict(faces=(2700, 900, 290), total=(4600, 1550, 420)),
        feat={'head/head-round': 1.0, 'head/head-fat-incr': 1.3, 'stomach/stomach-pregnant-incr': .9, 'eyebrows/eyebrows-trans-up': 1.2, 'nose/nose-scale-vert-decr': .8, 'nose/nose-volume-incr': 1.2, 'nose/nose-point-up': .4, 'nose/nose-point-width-incr': 1.4, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-hump-decr': .8, 'cheek/cheek-volume-incr': 1.5, 'cheek/cheek-trans-up': .3, 'chin/chin-height-decr': .5, 'chin/chin-width-decr': .2, 'neck/neck-double-incr': 1.4, 'neck/neck-scale-horiz-incr': 1.0, 'mouth/mouth-scale-horiz-incr': .55, 'mouth/mouth-lowerlip-volume-incr': .1, 'mouth/mouth-upperlip-volume-decr': .3, 'ears/ear-scale-decr': .1, 'eyes/eye-bag-decr': .8},
        eye=eye(1.50, dx=.06, up=33, lo=22, tilt=-1, bag=.1, inn=46, out=51), ops=[level('brow', 'crown', .94, 1.0), grow('nosetip', (.34, .28, .38), (1.65, 1.6, 1.35), (0, .02, .06))],
        spec=dict(scalp=dict(pts=((0, 56), (20, 57), (40, 50), (54, 34), (62, 12), (70, -2), (82, 0), (88, 10), (98, 14), (110, 2), (122, -20), (150, -31), (180, -33)), vol=.14, edge=12, groove=.2), brow=brow([(-36, 43, 1.0, .95), (-14, 51, 1.15, 1.05), (15, 57, 1.1, 1.0), (44, 55.5, .8, .75), (68, 42, .25, .3)], .24, .18), lash=dict(size=.35, wing=.0, thick=.5), blushk=1.7, amp=dict(smile=1.35, open=1.1), locks=lambda p: W.under(p, W.paper(p, 68, 44, h=.66, roll=-9), W.below(p, 40, -10, n=6, w=.36, t=.22, seed=3) + W.fore(p, 56, 4, (-46, 40), w=.22, t=.14, l=9, seed=4))), mien=dict(smile=.45, browUp=.3)),
    rig=dict(shx=3.35, hipx=1.9, thigh=5.0, shin=4.85, spine=1.6, chest=3.6, neckL=1.15, up=4.15, fore=3.8, hand=1.08, hipd=.6, belly=(0, .4, 2.9), apron=(1.8, .6, 2.4)), look=dict(torso=((-.25, 1.34, 1.3), (0, 1.44, 1.42), (.35, 1.44, 1.5), (.7, 1.24, 1.26), (1, 1.04, 1.04)), arm=1.2, fore=1.26, elbow=1.12, wrist=1.05, thigh=1.12, fingerW=1.22), wear=kitchen(r=1.24, legs='wide', apron='bib', w=(3.3, 1.7), top=2.1, long=6.2, wide=112, kerch=-16, kerch_y=-.22, collar_h=.40, flour=True, seed=15, blouse=.12, bowk=1.2, apron_hi=480),
    col=dict(skin=0xe8b8a0, lip=0xd08c7e, hair=0xb08a52, brow=0x8e6a3c, scarf=0xc05a5a, apron=0xddd2bc, string=0xddd2bc, trousers=0x7c7f86, shoe=0xe0d8c8, cap=0xf0ece2, stubble=0xf6f2ea), iris=dict(iris=0x4a6f86))


# ------------------------------------------------------------------------------------------------------------------------- the second waiter, the porter, the cleaner
def sleek(p):
    """parted in the middle of the side, flat and shining, a curl on the forehead"""
    s = p.sc; hl = lambda a: H.hairline(p.spec['scalp']['pts'], a) - 1; L = s.sweep([(a, hl(a)) for a in (-26, -4, 16, 36, 50)], [(-168, 10), (-178, 4), (174, 4), (164, 8), (150, 12)], 6, .40, .20, .02, .16, seed=5, pts=9, peak=.25, base=.7, tip=.35) + s.sweep([(-32, hl(32) + 2), (-46, hl(46) + 4), (-56, hl(56) + 8)], [(-152, 12), (-140, 0), (-132, -12)], 3, .36, .18, .0, .14, seed=6, pts=8, peak=.4, base=.3, tip=.35) + s.sweep([(56, hl(56) + 8), (62, hl(62) + 10)], [(142, 2), (132, -12)], 2, .34, .18, .0, .14, seed=7, pts=8, peak=.4, base=.3, tip=.35)
    L.append(s.lock([(-24, hl(24) + 3, .10), (-18, 41, .30), (-8, 34, .30), (-2, 38, .22)], .16, .13, 8, tip=.1)); return ST.tag(L, 'hair')

person('waiterK', head=dict(base=man(muscle=.4, weight=.3), soft=5, size=4.4,
        feat={'head/head-invertedtriangular': .5, 'head/head-oval': .4, 'head/head-scale-horiz-decr': .5, 'eyebrows/eyebrows-trans-up': 1.2, 'nose/nose-scale-vert-incr': .5, 'nose/nose-scale-depth-incr': .6, 'nose/nose-point-up': .5, 'nose/nose-width1-decr': .5, 'nose/nose-width2-decr': .4, 'chin/chin-prominent-incr': .4, 'chin/chin-width-decr': .5, 'chin/chin-height-incr': .3, 'cheek/cheek-bones-incr': .7, 'cheek/cheek-volume-decr': .3, 'mouth/mouth-scale-horiz-decr': .1, 'ears/ear-scale-incr': .6, 'ears/ear-wing-incr': .5, 'neck/neck-scale-horiz-decr': .5, 'eyes/eye-bag-decr': .9},
        eye=eye(1.44, dx=.045, up=30, lo=19, tilt=3, bag=.2), ops=[level('brow', 'crown', 1.05, 1.03), squash('menton', 'sulcus', 1.1)],
        spec=dict(scalp=dict(pts=H.MEN, vol=.14, edge=11, groove=.1), brow=brow([(-32, 45, .8, .85), (-12, 53, .95, .95), (17, 59.5, .85, .85), (45, 57.5, .6, .6), (68, 43, .18, .2)], .14, .11), lash=dict(size=.5, wing=.0, thick=.7), locks=sleek, blushk=.9, amp=dict(smile=1.4)), mien=dict(browUpL=.4, smile=.12, half=.12)),
    rig=dict(shx=2.45, hipx=1.35, thigh=6.1, shin=5.95, neckL=1.6, up=4.55, fore=4.25), look=dict(torso=((-.25, .88, .95), (0, .86, .95), (.4, .80, .9), (.8, .88, .94), (1, .88, .95)), arm=.9, fore=.92), wear=wear_waiter,
    col=dict(skin=0xe4bca4, lip=0xc27468, hair=0x1e1a1e, brow=0x1e181a, apron=0x8a1a2c, string=0x8a1a2c, shirt=0xe6e0d6, vest=0x5e3c52, trousers=0x625b6a, bow=0x34283a, sock=0x2c2a36, **LEATHER), iris=dict(iris=0x30506a))

person('porter', head=dict(base=man(muscle=1.0, weight=.7), soft=4, size=4.25,
        feat={'head/head-square': .8, 'head/head-scale-horiz-incr': .3, 'eyebrows/eyebrows-trans-up': .4, 'nose/nose-hump-incr': .8, 'nose/nose-volume-incr': .7, 'nose/nose-scale-horiz-incr': .6, 'nose/nose-scale-vert-incr': .3, 'chin/chin-width-incr': 1.0, 'chin/chin-bones-incr': .9, 'chin/chin-cleft-incr': .8, 'chin/chin-prominent-incr': .5, 'cheek/cheek-bones-incr': .7, 'ears/ear-scale-incr': .4, 'neck/neck-scale-horiz-incr': 1.0, 'eyes/eye-bag-incr': .2},
        eye=eye(1.32, dx=.04, up=25, lo=16, tilt=-1, bag=.8), ops=[level('brow', 'crown', .97, 1.0), level('nasion', 'menton', 1.05, 1.02)],
        spec=dict(scalp=dict(pts=UNDER, vol=.12, edge=12, groove=.1), brow=brow([(-40, 38, 1.1, 1.0), (-16, 45.5, 1.25, 1.15), (15, 51, 1.1, 1.05), (44, 49, .8, .8), (67, 37, .25, .3)], .21, .16), lash=LASH_M, stubble=.85, blushk=.9, amp=dict(smile=1.4), locks=lambda p: W.under(p, W.flatcap(p, 45, 14), W.below(p, 26, -8, n=5, w=.32, t=.2))), mien=dict(browDown=.2, frown=.1)),
    rig=dict(shx=3.45, hipx=1.6, thigh=5.6, shin=5.4, neckL=1.15, hand=1.1), look=dict(torso=((-.25, 1.0, 1.0), (0, 1.02, 1.05), (.45, 1.08, 1.12), (.8, 1.16, 1.12), (1, 1.14, 1.05)), arm=1.15, fore=1.22, delt=1.12), wear=kitchen(jacket='shirt', neck='open', vest=True, apron=None, legs='wide', kerch=8, r=1.08, seed=17, feet='shoes', hem=1.98),
    col=dict(skin=0xc99478, lip=0xa86054, hair=0x3a2a22, beard=0x3a2a22, brow=0x32241e, hat=0x5c5042, scarf=0xa84430, shirt=0xa6a89c, collar=0xa6a89c, vest=0x5a4434, trousers=0x6a5a46, shoe=0x4a3224, lace=0x2a1c14, stubble=0x5a4a44), iris=dict(iris=0x4a5a50))

def wear_cleaner(T, O, p):
    at = T.armt(); y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; sh = T.shirt('rolled', name='shirt', blouse=.1, r=1.0, open_=1.0, seed=5); V = T.last; tr = T.trousers(prof=LEGS['wide'], crease=0, hem=1.36, brk=0, seed=6); col = T.collar('collar', spread=.6, points=.7); b = W.bib(T, [sh, tr], name='trousers', w0=2.5, w1=1.35, top=2.2); st = W.braces(T, [sh, tr, col, b], name='trousers', w=.2, low=.2); sa = T.sash([sh, tr], 'trousers', T.belt - .02, .7)
    O.add('shirt', T.hide(sh, [b], .6), 1050, 400, 110); O.add('trousers', tr, 760, 280, 80); O.add('collar', col, None, 40, 0); O.add('bib', b, 210, 80, 26, on=('shirt', 'trousers'), gap=.03); O.add('straps', st, None, 80, 0, on=('shirt', 'bib', 'collar'), gap=.05); O.add('sash', sa, None, 60, 20); O.add('boots', both(lambda S: W.boot(T, S)), None, 300, 100); O.add('rolls', [T.rolled(S, name='shirt', r=.92) for S in 'LR'], None, 90, 30)
    O.add('arms', T.skin([np.where((at > .9) & (at < 1.8), np.minimum(at - 1.12, 1.62 - at), -1)]), 260, 110, 40); O.add('gloves', [T.skin([np.where(at > 1.3, at - 1.52, -1)], 'glove')] + both(lambda S: W.glove(T, S)), 1150, 380, 120); O.add('chest', T.hide(T.skin([1.2 - np.abs(T.P[:, 0]), y - (nk - 1.7), nk + .45 - y, T.P[:, 2] - .2]), [sh], .9, .14), 120, 36, 0); O.add('towel', W.towel(T, [sh, tr, sa], a=118, l=2.6), None, 36, 0)

person('cleaner', budget=(10000, 3760, 1090), head=dict(base=man(muscle=.4, weight=.4, age=OLD(.75)), soft=4, size=4.35,
        feat={'head/head-oval': .5, 'head/head-fat-decr': .3, 'eyebrows/eyebrows-trans-up': .8, 'nose/nose-scale-depth-incr': .8, 'nose/nose-volume-incr': .8, 'nose/nose-point-down': .3, 'nose/nose-scale-vert-incr': .4, 'nose/nose-point-width-incr': .8, 'chin/chin-prominent-incr': .3, 'chin/chin-height-decr': .2, 'cheek/cheek-bones-incr': .8, 'cheek/cheek-volume-decr': .4, 'ears/ear-scale-incr': 1.0, 'ears/ear-wing-incr': .4, 'eyes/eye-bag-incr': .3},
        eye=eye(1.36, dx=.045, up=25, lo=18, tilt=-5, bag=.7), ops=[level('brow', 'crown', 1.0, 1.0), grow('nosetip', (.3, .24, .34), (1.25, 1.2, 1.1), (0, -.01, .04))],
        spec=dict(scalp=dict(pts=UNDER, vol=.14, edge=12, groove=.2), brow=brow([(-34, 42, 1.0, 1.0), (-14, 50, 1.2, 1.15), (15, 55, 1.15, 1.1), (44, 52, .9, .9), (70, 38, .35, .4)], .20, .18), lash=LASH_M, mous=dict(w=.23, t=.22, span=.60, drop=.30, gap=.0, tip=.35), stubble=.3, blushk=1.2, amp=dict(smile=1.4), locks=lambda p: W.under(p, W.beanie(p, 50, 6), W.below(p, 18, -14, n=5, w=.34, t=.22, seed=7))), mien=dict(smile=.2, browSad=.2)),
    rig=dict(shx=2.65, hipx=1.45, neckL=1.3), look=dict(torso=((-.25, .96, 1), (0, .98, 1), (.42, .95, 1.0), (.8, .95, 1), (1, .92, 1)), arm=.92, fore=.98), wear=wear_cleaner,
    col=dict(skin=0xd8a68c, lip=0xb06a5e, hair=0xb4aca4, beard=0xbcb4aa, brow=0xa8a098, hat=0x8a3e30, band=0x5c2822, shirt=0xc8bca8, collar=0xc8bca8, trousers=0x54505c, button=0xd0a850, stubble=0x9a948e), iris=dict(iris=0x50707a))


# ------------------------------------------------------------------------------------------------------------------------- the baby
def wear_baby(T, O, p):
    S.chubby(T); y = T.P[:, 1]; at = T.armt(); rp = S.romper(T); V = T.last; hy = T.W0['hipL'][1, 3]; nk = T.W0['neck'][1, 3]
    O.add('romper', rp, 1500, 560, 170); O.add('frills', [S.frill(T, [rp], k, l, t, name='romper', out=o, h=h) for k in 'LR' for l, t, o, h in (('arm', .43, .24, .34), ('leg', .41, .28, .40))], None, 150, 50); O.add('collar', S.peter(T, [rp]), None, 70, 24, on=('romper',), gap=.03)
    O.small('buttons', T.buttons(V, [nk - 2.2, nk - 3.7, nk - 5.2], r=.24, h=.12), 12, on=('romper',), gap=0, whole=True); sk = T.skin([np.maximum(np.where(at > .2, at - .34, -1), (hy - y) / T.rig.p['thigh'] - .32)]); k = np.zeros(len(sk.V))
    for q in 'LR': k = np.maximum(k, .5 * np.exp(-(np.linalg.norm(sk.V - T.W0['knee' + q][:3, 3] - [0, 0, 1.1], axis=1) / .8) ** 2))
    sk.A['blush'] = np.maximum(sk.A['blush'], k[:, None]); O.add('skin', sk, 3800, 1150, 330)

person('baby', head=dict(base=lambda: mh.macro('female', age=(('baby', .85), ('child', .15)), weight=.9), zoom=1.56, soft=26, size=3.9, chin=-.62,
        feat={'eyes/eye-bag-decr': 1.0, 'cheek/cheek-volume-incr': 1.0, 'nose/nose-point-up': .2, 'nose/nose-scale-vert-decr': .8, 'nose/nose-scale-depth-decr': .8, 'nose/nose-hump-decr': .6, 'nose/nose-flaring-decr': .6, 'nose/nose-scale-horiz-decr': 1.0, 'nose/nose-point-width-incr': .2, 'mouth/mouth-scale-horiz-decr': 1.0, 'mouth/mouth-upperlip-volume-decr': .25, 'mouth/mouth-lowerlip-volume-decr': .2, 'mouth/mouth-angles-up': .6, 'neck/neck-double-incr': .6, 'ears/ear-scale-decr': .8},
        eye=eye(1.60, dx=.09, dy=-.05, dz=-.10, up=36, lo=28, tilt=-2, bag=0, inn=45, out=47, plain=60, broad=.07, fold=.12, lid=.022, soft=30),
        ops=[level('brow', 'crown', 1.05, 1.04), squash('menton', 'sulcus', 1.3), squash('subnasale', 'nosetip', .8), level('nasion', 'stomU', 1.22, 1.03), grow((.52, 'subnasale', .60), (.55, .50, .62), (1.24, 1.15, 1.2), (.08, -.05, .10), both=True), grow((.66, 'lolip', .40), (.50, .46, .65), (1.25, 1.15, 1.2), (.12, -.04, .05), both=True), grow((.85, 'stomU', .35), (.55, .5, .75), (1.2, 1.1, 1.1), (.10, .02, .04), both=True),
             grow('nosetip', (.24, .20, .30), (1.0, 1.35, 1.0), (0, .0, .02)), grow((0, 'stomU', 'stomU'), (.75, .44, .8), (.94, 1, 1), (0, .045, -.045)), grow((0, 'sulcus', 'sulcus'), (.5, .22, .6), (1, 1, 1), (0, 0, .03)),
             # (a one-year-old in profile: a round forehead, a button of a nose standing free of the face, the mouth under it set back, a small chin that is there)
             grow((0, -2.52, 1.1), (.8, .5, .7), (1, 1, 1), (0, 0, .07)), grow((0, -3.60, 1.20), (.66, .26, .7), (1, 1, 1), (0, -.005, -.040), inner=.15), grow((0, -3.87, 1.10), (.5, .24, .6), (1, 1, 1), (0, .01, .055)),
             grow((.22, -3.36, 1.20), (.24, .27, .45), (1, 1, 1), (0, .0, -.20), both=True, inner=.1), grow((0, -3.425, 1.28), (.20, .10, .30), (1, 1, 1), (0, .02, -.06), inner=.1), grow((0, -3.29, 1.28), (.20, .15, .26), (1.18, 1.15, 1.0), (0, -.005, .03), inner=.3), grow((.13, -3.475, 1.18), (.17, .10, .4), (1, 1, 1), (0, 0, .062), both=True, inner=.2), seal()],
        spec=dict(cut=-.45, neck=1.0, milk=dict(), lipk=1.45, blush=(((1.12, .50, 1.5), (.55, .46, .9), .85), ((0, .74, 2.5), (.26, .20, .4), .55), ((0, -.42, 2.1), (.4, .2, .5), .25)), blushk=1.0,
                  scalp=dict(pts=((0, 46), (30, 44), (46, 37), (58, 25), (68, 13), (80, 13), (90, 20), (104, 16), (116, 0), (130, -14), (150, -22), (180, -24)), vol=.10, edge=18, groove=.3), brow=brow([(-20, 45, .8, .8), (-4, 50, 1.0, .95), (15, 52.5, .9, .85), (33, 50, .4, .45)], .085, .055), lash=dict(size=.42, wing=.0, thick=.45), locks=ST.sprout), mien=dict(smile=.25, browUp=.2)),
    rig=dict(thigh=2.15, shin=1.8, ankle=.45, hipx=.8, hipd=.3, spine=.85, chest=1.35, neck=1.62, neckL=.62, neckz=.1, headz=.1, clavx=.35, off=.02, shx=1.30, shy=1.22, up=1.75, fore=1.45, hand=.58, toez=1.0, toey=.26, apron=(.8, .3, .9), belly=(0, .25, .95)),
    look=dict(torso=((-.25, .85, .87), (0, .90, .94), (.45, .90, .98), (.8, .88, .88), (1, .84, .82)), arm=.86, elbow=.86, fore=.92, delt=.86, wrist=.86, thigh=.88, knee=.86, calf=.90, ank=.90, foot=.80, handK=1.58, handW=1.14, fingerW=1.42, fingerL=.86, thumbL=.9), grown=2.0, wear=wear_baby, budget=(8600, 3300, 1096),
    col=dict(skin=0xeec2aa, lip=0xdf9d8e, hair=0x5e3c2c, hair2=0x7a5038, brow=0x6e4a34, lash=0x3c2822, ribbon=0xc22c34, romper=0x8fc4b8, collar=0xf2ece0, button=0xc8323a), iris=dict(iris=0x5a341c, irisR=.68, pupil=.46))

import guests  # noqa: E402,F401  (the hall's people: they use the helpers above)

# ------------------------------------------------------------------------------------------------------------------------- hands (hands.py): thick for the men, finer for the women, a baby's
for _n, _p in dict(rosa=dict(fat=.86, wide=.92, long=1.03), waitress=dict(fat=.80, wide=.88, long=1.07), lady=dict(fat=.78, wide=.88, long=1.08), nonna=dict(fat=.95, wide=.95, long=.98), handB=dict(fat=.90, wide=.94, long=1.06), waiterT=dict(fat=.92, wide=.95, long=1.04),
                   cookC=dict(fat=.92, wide=.95, long=1.04), baby=dict(fat=1.10, wide=1.06, long=.84, plump=True)).items():
    if _n in CAST: CAST[_n]['paws'] = _p

# ------------------------------------------------------------------------------------------------------------------------- the few dark lines of a face that has lived (face.wrinkles): by age; the young have none
for _n, _p in dict(elder=dict(glab=.7, fold=1.0, crow=1.0, bag=1.0, wing=.8, front=.9, end=0), nonna=dict(glab=.45, fold=.95, crow=1.0, bag=.9, wing=.6, front=.7, chin=.7), gent=dict(glab=.6, fold=.8, crow=.7, bag=.7, wing=.6, front=.5, end=0),
                   uncle=dict(glab=.7, fold=1.0, crow=.9, bag=1.0, wing=.8, front=.7, end=0), beppe=dict(glab=.8, fold=1.0, crow=1.0, bag=1.0, wing=.9, front=.9, end=0), cleaner=dict(glab=.7, fold=.9, crow=.9, bag=.9, wing=.7, front=.7, end=0),
                   manHat=dict(glab=.6, fold=.9, crow=.7, bag=.7, wing=.7), cookA=dict(fold=.8, crow=.7, bag=.6, wing=.6, end=0), cookC=dict(glab=.7, wing=.6), porter=dict(glab=.7, fold=.8, crow=.7, wing=.6, end=0),
                   rosa=dict(crow=.45), pastry=dict(crow=.7, bag=.5), handA=dict(glab=.7, fold=.7, wing=.6, end=0), cookB=dict(glab=.6, wing=.6)).items():
    if _n in CAST and isinstance(CAST[_n].get('head'), dict): CAST[_n]['head']['spec']['lines'] = _p

# ------------------------------------------------------------------------------------------------------------------------- brows (face.brushed) and lips: a man's lips are hardly redder than his skin, a woman's are painted
def mixed(a, b, k): return sum(int(round((a >> s & 255) * (1 - k) + (b >> s & 255) * k)) << s for s in (16, 8, 0))
# the middle model's hair as one closed surface with strands, in so many triangles (planks standing apart look broken): (triangles, how deep the furrows are)
for _n, _p in dict(handB=(640, 1.9), handA=(500, 1.5), ladyHat=(500, 1.5), lady=(500, 1.5), waitress=(500, 1.5), nonna=(480, 1.5), youth=(500, 1.6), waiter=(500, 1.6), waiterK=(480, 1.6), cookA=(460, 1.6), cookF=(480, 1.6), rosa=(460, 1.5), beppe=(440, 1.6), porter=(420, 1.6), cleaner=(420, 1.6), chef=(440, 1.5)).items():
    if _n in CAST and isinstance(CAST[_n].get('head'), dict): CAST[_n]['head']['spec'].update(cap=_p[0], deep=_p[1])
_BROW = dict(rosa=.50, waitress=.70, lady=.56, ladyHat=.70, nonna=.86, handB=.62, baby=.85, elder=.80, uncle=.80, cleaner=.82, beppe=.78, cookA=.76, porter=.74, handA=.74, pastry=.62, waiterK=.80, cookF=.78)
for _n, _q in CAST.items():
    _h, _c = _q.get('head'), _q.get('col', {})
    if isinstance(_h, dict) and isinstance(_h.get('spec', {}).get('brow'), dict): _h['spec']['brow'].update(k=_BROW.get(_n, .70), bushy=1.0 if _n in ('elder', 'uncle', 'cleaner', 'beppe') else 0.0)
    if 'lip' in _c and 'skin' in _c: _c['lip'] = mixed(_c['lip'], _c['skin'], .15 if _n in ('rosa', 'waitress', 'lady', 'ladyHat') else .35 if _n in ('nonna', 'baby') else .58)
