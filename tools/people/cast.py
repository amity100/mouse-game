"""The recipes: who is who. Every person = a head (MakeHuman's features pushed to a character, eyes, hair, beard, brows) + a frame (rig, look) + what they wear."""
import numpy as np
import mh, hair as H, styles as ST, garments as G
from head import grow, level, squash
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


# ------------------------------------------------------------------------------------------------------------------------- clothes, by trade
def laced(T, O, W=1.18, L=1.14, **k): O.add('shoes', both(lambda S: T.shoe(S, W=W, L=L, **k)), None, 420, 110)
def hands(T, O, at0=1.6, cut=1.98, n=1000):
    at = T.armt(); O.add('hands', T.skin([np.where(at > at0, at - cut, -1)]), n, int(n * .3), 120)


# ------------------------------------------------------------------------------------------------------------------------- the waiter
def wear_waiter(T, O, p):
    sh = T.shirt(blouse=.12); shV = T.last; ve = T.waistcoat(over=shV, points=False); veV = T.lastV; sh = T.under(sh, T.vestF); tr = T.trousers(prof=((0, 0), (.12, 1.1), (.3, 1.48), (.6, 1.46), (1, 1.36), (1.5, 1.30), (2.0, 1.30), (2.3, 1.3)))
    O.add('shirt', sh, 1100); O.add('vest', ve, 380); O.add('trousers', tr, 1000, 330, 90); O.add('collar', T.collar(), None, 40, 0); O.small('bow', T.bowtie(), 16); O.small('cuffs', both(T.cuff), 60); laced(T, O); O.add('turnups', [T.turnup(S, tr) for S in 'LR'], None, 60, 0); O.small('buttons', T.buttons(veV, [T.belt + .45 + .68 * i for i in range(5)]))
    ap = T.hang([tr], 'apron', T.belt + .1, T.HIP - 7.2, -118, 118, folds=((-84, .8), (-52, .9), (-20, 1), (14, .8), (46, 1), (80, .9)), depth=.5, flare=.45); O.add('apron', ap, 460, 200, 70); O.add('sash', T.sash([ve, tr], 'string', T.belt - .05, .85), None, 60, 24); O.add('bow at the back', T.bow('string', [0, T.belt - .05, -.1 - T.sashR(np.pi)], 1.2), None, 40, 0); hands(T, O)

person('waiter', head=dict(base=man(), soft=4, size=4.3,
        feat={'head/head-rectangular': .4, 'head/head-scale-horiz-decr': .4, 'eyebrows/eyebrows-trans-up': .8, 'nose/nose-hump-incr': .8, 'nose/nose-scale-depth-incr': .8, 'nose/nose-scale-vert-incr': .4, 'nose/nose-point-down': .3, 'nose/nose-width1-decr': .4, 'chin/chin-prominent-incr': .5, 'chin/chin-bones-decr': .3, 'cheek/cheek-bones-incr': .6, 'cheek/cheek-volume-decr': .3, 'eyes/eye-bag-decr': .8, 'ears/ear-scale-incr': .3},
        eye=dict(bag=.5, k=1.42, dx=.04, dz=.02, up=29, lo=18, inn=46, out=52, tilt=2), ops=[level('brow', 'crown', 1.05, 1.03), squash('menton', 'sulcus', 1.15)],
        spec=dict(scalp=dict(pts=H.MEN, vol=.16, edge=12, groove=.15), brow=brow([(-38, 41, 1.05, .95), (-14, 48.5, 1.15, 1.1), (17, 54.5, 1.0, 1.0), (45, 54, .7, .7), (69, 42, .2, .25)], .17, .13), lash=LASH_M, locks=ST.slick,
                  beard=dict(mask=dict(line=((0, .52), (.2, .50), (.32, .40), (.42, .30), (.54, .27), (.585, .42), (.62, .78), (.64, 1.0), (.95, 1.08)), under=.10), thick=.12, chin=.14, k=7, rough=.3), mous=dict(w=.12, t=.11, span=.5, drop=.12, gap=.0), blushk=.6, amp=dict(smile=1.4))),
    rig=dict(shx=2.65, hipx=1.45), look=dict(torso=((-.25, .93, 1), (0, .92, 1), (.4, .86, .95), (.8, .95, 1), (1, .95, 1))), wear=wear_waiter,
    col=dict(skin=0xdeb296, lip=0xbe7666, hair=0x322624, beard=0x322624, brow=0x2c201e, apron=0x8a1a2c, string=0x8a1a2c, shirt=0xe6e0d6, collar=0xeee9e0, cuff=0xeee9e0, vest=0x26262e, trousers=0x33333d, bow=0x18181e), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------------- the two of the storeroom
def wear_handA(T, O, p):
    y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; at = T.armt(); sh = T.shirt('rolled', name='shirt', blouse=.4, open_=1.5, r=1.12); V = T.last; tr = T.trousers(crease=0, prof=((0, 0), (.12, 1.2), (.3, 1.75), (.6, 1.66), (1, 1.48), (1.5, 1.36), (2.0, 1.24), (2.3, 1.24)))
    O.add('shirt', sh, 1250, 440, 110); O.add('trousers', tr, 1050, 340, 90); O.add('collar', T.collar('shirt', spread=.75, points=.7), None, 40, 0); laced(T, O, W=1.3); O.add('rolls', [T.rolled(S, name='shirt', r=.98) for S in 'LR'], None, 90, 30); O.small('buttons', T.buttons(V, [T.belt + .9 + 1.0 * i for i in range(4)]))
    O.add('apron', T.hang([tr, sh], 'apron', T.belt + .1, T.HIP - 6.6, -100, 100, folds=((-70, .8), (-30, 1), (6, .8), (40, 1), (78, .8)), depth=.42, flare=.4), 420, 190, 60); O.add('sash', T.sash([sh, tr], 'string', T.belt - .05, .55), None, 60, 20); O.add('bow at the back', T.bow('string', [0, T.belt - .05, -.1 - T.sashR(np.pi)], .95), None, 36, 0)
    O.add('arms', T.skin([np.where(at > .9, at - 1.12, -1)]), 1350, 420, 130); O.add('chest', T.skin([1.4 - np.abs(T.P[:, 0]), y - (nk - 2.3), nk + .45 - y, T.P[:, 2] - .2]), 160, 40, 0)

person('handA', head=dict(base=man(muscle=.9, weight=.85), soft=4, size=4.3,
        feat={'head/head-square': .6, 'head/head-fat-incr': .5, 'head/head-scale-horiz-incr': .5, 'eyebrows/eyebrows-trans-up': .5, 'nose/nose-volume-incr': 1.0, 'nose/nose-scale-horiz-incr': 1.0, 'nose/nose-point-width-incr': 1.0, 'nose/nose-flaring-incr': .6, 'nose/nose-hump-incr': .3, 'chin/chin-width-incr': .8, 'chin/chin-bones-incr': .6, 'cheek/cheek-bones-incr': .6, 'eyes/eye-bag-decr': .5, 'ears/ear-scale-incr': .5, 'neck/neck-scale-horiz-incr': .6},
        eye=dict(bag=.6, k=1.36, dx=.045, dz=.02, up=27, lo=17, inn=46, out=52, tilt=0), ops=[level('brow', 'crown', .98, 1.0), level('nasion', 'menton', 1.08, 1.02), grow('nosetip', (.3, .22, .35), (1.25, 1.2, 1.1), (0, 0, .03))],
        spec=dict(scalp=dict(pts=((0, 47), (18, 49), (34, 46), (48, 34), (57, 20), (64, 6), (72, -2), (82, -1), (88, 14), (100, 18), (110, 4), (122, -20), (150, -30), (180, -32)), vol=.2, edge=12, groove=.2), brow=brow([(-39, 40, 1.1, .95), (-16, 47, 1.2, 1.1), (14, 53, 1.1, 1.0), (43, 52, .8, .7), (67, 40, .2, .25)], .2, .16), lash=LASH_M, locks=ST.cropped, beard=dict(mask=dict(under=.16), thick=.34, chin=.42, k=9), mous=dict(w=.21, t=.2, span=.66, drop=.2), blushk=.8, amp=dict(smile=1.4))),
    rig=dict(shx=3.35, hipx=1.65, hand=1.1), look=dict(torso=((-.25, 1.05, 1.05), (0, 1.08, 1.12), (.45, 1.12, 1.22), (.8, 1.14, 1.1), (1, 1.12, 1.05)), arm=1.12, fore=1.2, delt=1.1), wear=wear_handA,
    col=dict(skin=0xd8a88a, lip=0xb86c5c, hair=0x3e2a22, beard=0x422c24, brow=0x32221c, shirt=0xb2bcc2, apron=0xcec2a6, string=0xcec2a6, trousers=0x5c626e), iris=dict(iris=0x3a2414))


# ------------------------------------------------------------------------------------------------------------------------- the hall
def wear_lady(T, O, p):
    y = T.P[:, 1]; nk = T.W0['neck'][1, 3]; at = T.armt(); bo = T.bodice(); legs = T.skin([T.HIP - 4.4 - y]); sk = T.hang([T.skin([T.HIP + 1.2 - y, .4 - np.where(at > 0, 1, 0)])], 'dress', T.belt - .25, T.HIP - 7.6, 0, 360, cols=48, wrap=True, folds=[(a, .7 + .3 * (i % 2)) for i, a in enumerate(range(8, 360, 33))], depth=.8, width=.85, flare=1.2, cen=(0, 0))
    O.add('bodice', bo, 600, 200, 60); O.add('skirt', sk, 700, 300, 110); O.add('sash', T.sash([bo], 'ruffle', T.belt - .2, .6, gap=.08), None, 50, 0); O.add('frill', [T.flounce(S, 'ruffle') for S in 'LR'], None, 130, 40); O.small('chain', T.necklace()); shoes = join(both(lambda S: T.shoe(S, upper='shoe', lace=None, W=.86, L=.95, heel=.3))); O.add('shoes', shoes, None, 220, 60)
    O.add('skin', T.hide(T.skin([nk + .45 - y, np.where(at > .3, 1.0, y - (T.W0['shL'][1, 3] - 2.6))]), [bo]), 1700, 520, 170); O.add('legs', T.hide(legs, [shoes], .5), 380, 140, 40)

person('lady', head=dict(base=woman(), soft=8, size=4.35, faces=dict(locks=(.72, .3, .12)),
        feat={'head/head-invertedtriangular': .5, 'head/head-oval': .3, 'eyebrows/eyebrows-trans-up': 1.6, 'eyes/eye-bag-decr': 1, 'nose/nose-scale-vert-decr': .5, 'nose/nose-point-up': .4, 'nose/nose-base-up': .1, 'nose/nose-scale-horiz-decr': .1, 'nose/nose-point-width-incr': .9, 'nose/nose-scale-depth-decr': .5, 'nose/nose-curve-concave': .3, 'nose/nose-flaring-decr': .5, 'cheek/cheek-volume-incr': .8, 'cheek/cheek-trans-up': .3, 'chin/chin-width-decr': .8, 'chin/chin-height-decr': .5, 'mouth/mouth-lowerlip-volume-incr': .5, 'mouth/mouth-upperlip-volume-incr': .4, 'mouth/mouth-angles-up': 1.0, 'mouth/mouth-scale-horiz-incr': .5, 'ears/ear-scale-decr': .4},
        eye=dict(bag=0, k=1.58, dx=.055, dy=-.01, dz=.03, up=35, lo=23, inn=44, out=50, tilt=5, apexU=.1), ops=[level('brow', 'crown', 1.08, 1.05), squash('subnasale', 'nasion', .84), grow('nosetip', (.2, .16, .25), (1.2, 1.15, 1.0))],
        spec=dict(scalp=dict(pts=((0, 43), (25, 41), (42, 34), (54, 22), (62, 8), (70, 1), (80, 8), (90, 16), (102, 14), (112, 0), (125, -22), (150, -32), (180, -34)), vol=.2, edge=10, groove=.2), brow=brow([(-33, 44, .85, .85), (-13, 52, 1.0, 1.0), (15, 58.5, 1.0, .95), (43, 57, .7, .7), (69, 44, .18, .2)], .15, .11), lash=LASH_W, locks=ST.lady, blushk=1.0, amp=dict(smile=1.45, ee=1.15))),
    rig=dict(shx=2.35, up=3.95, fore=3.7, hipx=1.5, hand=.88), look=dict(torso=((-.25, .98, 1), (0, 1, 1), (.42, .84, .9), (.75, .95, 1), (1, .95, .95))), wear=wear_lady,
    col=dict(skin=0xe8bca4, lip=0xc44648, hair=0x4e2e22, hair2=0x70442e, brow=0x38221c, petal=0xc42232, dress=0xb01c30, ruffle=0xba1828, shoe=0x78101c), iris=dict(iris=0x2c1a10))
