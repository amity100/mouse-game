# python3 tools/play/tutblockout.py <route.json from tools/play/tutroute.mjs> <out.png> : top-down blockout of the PROPOSED tutorial route (round 1; nothing is built). Units: layout.js (1 unit = 7 cm)
import json, math, sys
from PIL import Image, ImageDraw, ImageFont
d = json.load(open(sys.argv[1])); OUT = sys.argv[2]
X0, X1, Z0, Z1 = -114, 2, -82, 26          # the west half of the kitchen (where it all happens)
S = 9.0; PADL, PADT = 30, 70; LEG = 500
W = int((X1 - X0) * S) + PADL * 2 + LEG; H = int((Z1 - Z0) * S) + PADT + 40
im = Image.new('RGB', (W, H), (250, 247, 240)); dr = ImageDraw.Draw(im)
FT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
f10, f12, f14, f18 = ImageFont.truetype(FT, 12), ImageFont.truetype(FT, 14), ImageFont.truetype(FB, 15), ImageFont.truetype(FB, 20)
P = lambda x, z: (PADL + (x - X0) * S, PADT + (z - Z0) * S)
def rect(x0, x1, z0, z1, fill, out=(90, 80, 70), label=None, lc=(60, 50, 40)):
    a, b = P(x0, z0), P(x1, z1); dr.rectangle([a, b], fill=fill, outline=out, width=2)
    if label: cx, cz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; dr.text((cx, cz), label, fill=lc, font=f12, anchor='mm')
def circ(x, z, r, fill, out=(90, 80, 70), label=None, lab_dx=0, lab_dz=0):
    a = P(x - r, z - r); b = P(x + r, z + r); dr.ellipse([a, b], fill=fill, outline=out, width=2)
    if label: p = P(x + lab_dx, z + lab_dz); dr.text(p, label, fill=(60, 50, 40), font=f10, anchor='mm')
dr.text((PADL, 14), 'TOPO! - TUTORIAL PROPOSAL (round 1): the sneak loop before the kitchen run - top view, north up', fill=(30, 25, 20), font=f18)
dr.text((PADL, 40), 'route 114 units at a sneak of 9 u/s (~12.4 s with the speed-up), into today\'s run (16 u/s) at the north aisle; nothing thrown; one lesson at a time; no fail', fill=(70, 60, 50), font=f12)
# the room and its furniture (layout.js)
rect(-112, 2, -80, 24, (238, 228, 210), out=(120, 100, 80))
rect(-62, 2, -80, -68, (200, 160, 130), label='stove line (range)')
rect(-52, 2, -51, -34, (190, 196, 205), label='long prep table (the chef\'s run goes east from here)')
rect(-55, 2, -16, -3, (222, 210, 196), label='pasta counter')
rect(-100, 2, 14, 24, (210, 190, 170), label='the pass (arches to the dining room)')
rect(-104.7, -97.7, -66.9, -59.9, (215, 175, 120), label='crate')
dr.text(P(-101.2, -69.5), 'opening: the rat with the cheese', fill=(120, 60, 20), font=f10, anchor='mm')
circ(-99, 1.5, 6, (205, 120, 90), label='cauldron', lab_dz=0)
for (x, z) in [(-107, -34), (-107.2, -50.5)]: circ(x, z, 2.4, (170, 130, 90))
rect(-111, -104, -28.5, -21.5, (200, 160, 110)); dr.text(P(-111.5, -19), 'barrels, sacks, crates along the west wall', fill=(90, 70, 50), font=f10)
# the crowd that shares this floor
circ(-92, -19, 2.2, (120, 150, 190), label='mop worker', lab_dz=4)
mx, mz = -92 + 10.5 * math.sin(1.9), -19 + 10.5 * math.cos(1.9); circ(mx, mz, 1.6, (160, 185, 215)); dr.line([P(-92, -19), P(mx, mz)], fill=(120, 150, 190), width=2)
circ(-85.5, -11, 1.2, (240, 200, 40), label='wet floor sign', lab_dz=3)
dr.line([P(-106, -41.5), P(-99.5, -3)], fill=(150, 120, 190), width=3); circ(-106, -41.5, 1.6, (180, 160, 210)); dr.text(P(-111, -8), 'porter\'s round (cooler door <-> shelves):\nheld at the door during the tutorial', fill=(110, 80, 150), font=f10)
# today's kitchen run (PA) and its beats
pa = d['pa']; dr.line([P(x, z) for x, z in pa], fill=(60, 60, 60), width=3)
for k, lab in [('broom', 'broom (JUMP) - today'), ('cart', 'serving cart (SLIDE) - today'), ('crate', 'crate'), ('stool', 'stool'), ('table', 'onto the table')]:
    x, z = d['paMarks'][k]; circ(x, z, 1.3, (60, 60, 60)); dr.text(P(x + 1, z - 3.2 if k in ('broom', 'cart') else z + 3), lab, fill=(40, 40, 40), font=f10, anchor='lm' if k not in ('broom', 'cart') else 'mm')
# the tutorial route: three lanes, coloured by pace; one tick per second
pts = d['pts']; L = 3.0
def lane(o): return [P(x + rx * o, z + rz * o) for s, x, z, rx, rz in pts]
for o, w in [(-L * 1.5, 1), (L * 1.5, 1)]: dr.line(lane(o), fill=(200, 140, 60), width=w)
spd = lambda s: 9.0 if s < d['len'] - 9 else 9.0 + 7.0 * min(1, (s - (d['len'] - 9)) / 9)
dr.line(lane(0), fill=(225, 110, 20), width=5)
t = 0.0; last = 0.0; tick = 1.0; prev = pts[0]
for i in range(1, len(pts)):
    s0, s1 = pts[i - 1][0], pts[i][0]; t += (s1 - s0) / spd(s1)
    if t >= tick:
        s, x, z, rx, rz = pts[i]; a, b = P(x - rx * 2.2, z - rz * 2.2), P(x + rx * 2.2, z + rz * 2.2); dr.line([a, b], fill=(120, 50, 0), width=2)
        q = P(x + rx * 6.2, z + rz * 6.2); dr.text(q, f'{tick:.0f}s', fill=(120, 50, 0), font=f10, anchor='mm'); tick += 1
total = t
for frac in (0.12, 0.38, 0.62, 0.86):      # direction arrows
    s, x, z, rx, rz = pts[int(len(pts) * frac)]; fx, fz = rz, -rx; tip = P(x + fx * 3, z + fz * 3); l = P(x - fx * 1 + rx * 1.6, z - fz * 1 + rz * 1.6); r = P(x - fx * 1 - rx * 1.6, z - fz * 1 - rz * 1.6)
    dr.polygon([tip, l, r], fill=(225, 110, 20))
# the lessons (obstacle slots) and the finger-swipe demos
def at(s): p = min(pts, key=lambda q: abs(q[0] - s)); return p
lessons = [(40, 'STEP ASIDE', 'a mop bucket standing in his lane', (40, 120, 200)), (62, 'JUMP', 'a hose lying right across', (40, 150, 60)), (90, 'SLIDE', 'a drying rack: cloths hanging low across', (170, 60, 170)), (104, 'spare', 'the one missed lesson again, once (else clear)', (150, 150, 150))]
for i, (s, verb, what, col) in enumerate(lessons):
    _, x, z, rx, rz = at(s); a, b = P(x - rx * 4.6, z - rz * 4.6), P(x + rx * 4.6, z + rz * 4.6); dr.line([a, b], fill=col, width=7)
    c = P(x, z); dr.ellipse([c[0] - 13, c[1] - 13, c[0] + 13, c[1] + 13], fill=col, outline=(255, 255, 255), width=2); dr.text(c, str(i + 1) if verb != 'spare' else '+', fill=(255, 255, 255), font=f14, anchor='mm')
    _, hx, hz, _, _ = at(s - 16); h = P(hx, hz); dr.rectangle([h[0] - 6, h[1] - 6, h[0] + 6, h[1] + 6], outline=col, width=2)
dr.text(P(-60, -27), 'route\n(3 lanes)', fill=(160, 80, 10), font=f10)
# legend / script
lx = W - LEG + 10; y = PADT
def line(txt, font=f12, col=(40, 35, 30), dy=18): 
    global y; dr.text((lx, y), txt, fill=col, font=font); y += dy
line('THE SNEAK (nobody has noticed him yet)', f14, dy=24)
line(f'route: 114 units; sneak 9 u/s, then 16 u/s from the last corner')
line(f'tutorial length: ~{total:.1f} s (after the 2.6 s opening)')
line('lanes centred in the four corners (as on the climb)', dy=26)
for i, (s, verb, what, col) in enumerate(lessons):
    tt = 0; 
    for j in range(1, len(pts)):
        if pts[j][0] > s: break
        tt += (pts[j][0] - pts[j - 1][0]) / spd(pts[j][0])
    dr.ellipse([lx, y + 2, lx + 14, y + 16], fill=col); line(f'     {("lesson " + str(i + 1)) if verb != "spare" else "spare slot"} at ~{tt:.1f} s: {verb}', f12, dy=17)
    line(f'     {what}', f10, (90, 80, 70), dy=21)
y += 6
line('finger demo (small square): the swipe drawn by a finger,', f10, dy=15)
line('~1.8 s before each lesson, only until he has done that move', f10, dy=15)
line('once, never on a retry; no text, no arrows in the world', f10, dy=22)
line('a miss: a soft stumble (no fail), that lesson comes again', f10, dy=15)
line('once in the next free slot; a second miss is let go', f10, dy=24)
line('THEN, as today (16 u/s):', f14, dy=22)
line('  broom slips (JUMP) -> serving cart (SLIDE) -> crate,', f10, dy=15)
line('  stool, table -> the chef screams (the alarm) -> the run', f10, dy=24)
line('retry point stays the kitchen run\'s start (RETRY):', f12, dy=17)
line('  a hit never replays the tutorial', f10, dy=24)
line('NEEDS (not mine): crowd.js - the porter held at the', f10, (150, 60, 40), dy=15)
line('  cooler door while the rat sneaks the west leg', f10, (150, 60, 40), dy=15)
im.save(OUT); print(OUT, W, H, f'total {total:.2f}s')
