# THE PAINTED SURFACES. Every material of the game's world as one tileable picture: painted detail (rgb, times the colour of the thing), slopes (nx, ny), relief (h),
# gloss (r) and a mask (m: where another colour shows through: bare wood under chipped paint, tarnish on copper...).
#   python make.py <out dir> [size] [layer ...]        writes <layer>.webp, a sheet of 2 x 3 panels:  rgb | nx / ny | h / m | r
import sys, os, time, numpy as np, cv2
from lib import *
import lib
from PIL import Image

def pits(seed, n, rmax, where=None, pw=3):
    i, _, _, _, d = cells(seed, n, relax=0); r = per(i, n, seed + 1) ** pw * rmax; r = r * (where if where is not None else 1); return sst(r, r * 0.35, d + (fbm(seed + 2, 60, o=2) - 0.5) * rmax * 0.3) * (r > 0.0018)
def cracks(seed, n, w, amount=0.5):
    _, e, *_ = cells(seed, n, dx=(fbm(seed + 1, 7) - 0.5) * 0.15 + (fbm(seed + 2, 34) - 0.5) * 0.016, dy=(fbm(seed + 3, 7) - 0.5) * 0.15 + (fbm(seed + 4, 34) - 0.5) * 0.016); return sst(w * (0.3 + fbm(seed + 5, 9)), w * 0.1, e) * sst(amount, amount + 0.1, fbm(seed + 6, 4))
def scratches(seed, L=40, p=14, turn=4): return norm(smear(lib.rs(seed).random((lib.N, lib.N)).astype(np.float32) ** p, (fbm(seed + 1, 3) - 0.5) * turn, L), 72, 99.9)
def strokes(seed, ang, L=30): return norm(smear(lib.rs(seed).random((lib.N, lib.N)).astype(np.float32), ang, L)) - 0.5

def stone():
    wx, wy = (fbm(1, 5) - 0.5) * 0.05, (fbm(2, 5) - 0.5) * 0.05; A, k, q = facets(3, 40, dx=wx, dy=wy, amp=0.075); B, k2, q2 = facets(4, 260, dx=wx, dy=wy, amp=0.022)          # the planes the chisel left: big ones, and small ones across them
    pit = pits(13, 380, 0.012, fbm(15, 5) > 0.5); cr = cracks(16, 9, 0.0032, 0.56); h = blur(A, 2.5) + blur(B, 1.4) + (fbm(12, 34, o=4) - 0.5) * 0.007 - pit * 0.006 - cr * 0.005; c = np.clip(cavity(h, 9), -1.2, 1.2)
    v = 1 + (k - 0.5) * 0.26 + (k2 - 0.5) * 0.3 + (fbm(24, 3) - 0.5) * 0.5; v = v * (1 + c * 0.24) * (1 - 0.5 * pit) * (1 - 0.5 * cr); w = (fbm(25, 3) - 0.5) * 1.9 + (q2 - 0.5) * 1.1; rgb = paint(tint(v, w), 5.5, 8, 0.2) * (1 + (fbm(27, 160, o=2) - 0.5)[..., None] * 0.12)
    return dict(rgb=rgb, h=h, k=0.95, r=0.5 - 0.12 * c + 0.2 * (fbm(28, 6) - 0.5), m=fbm(29, 4) * 0.7 + 0.3 * fbm(30, 24))

def plaster():
    wx, wy = (fbm(31, 5) - 0.5) * 0.1, (fbm(32, 5) - 0.5) * 0.1; A, k, q = facets(33, 34, ax=1.7, dx=wx, dy=wy, amp=0.05); st = strokes(39, (fbm(38, 3) - 0.5) * 2.4, 34); st = blur(st, 1.6)
    f = fbm(41, 5, o=6); fall = sst(0.755, 0.772, f); cr = cracks(42, 8, 0.0026, 0.5); h = blur(A, 5) + (fbm(40, 6) - 0.5) * 0.028 + st * 0.0022 - blur(fall, 1.3) * 0.010 - cr * 0.0035; c = np.clip(cavity(h, 9), -1.2, 1.2)
    v = 1 + (k - 0.5) * 0.16 + (fbm(47, 3) - 0.5) * 0.55 + st * 0.1; v = v * (1 + c * 0.16) * (1 - 0.45 * cr); return dict(rgb=paint(tint(v, (fbm(48, 3) - 0.5) * 2.0), 6, 7, 0.25), h=h, k=0.85, r=0.5 + 0.15 * (fbm(49, 8) - 0.5), m=np.clip(0.5 + (f - 0.764) * 6, 0, 1))

def _wood(seed, knots=4):
    x, y = grid(); v = y + (fbm(seed, 2, 5, o=3) - 0.5) * 0.10 + (fbm(seed + 1, 3, 14, o=3) - 0.5) * 0.018; r = lib.rs(seed + 2); kn = np.zeros_like(x)
    for q in range(knots):
        kx, ky, s = r.random(), r.random(), 0.6 + 0.7 * r.random(); dx = (x - kx + 0.5) % 1 - 0.5; dy = (y - ky + 0.5) % 1 - 0.5; g = np.exp(-((dx / (0.075 * s)) ** 2 + (dy / (0.026 * s)) ** 2)); v = v + np.sign(dy + 1e-6) * np.sqrt(np.maximum(g, 0)) * 0.020 * s; kn = np.maximum(kn, np.exp(-((dx / (0.019 * s)) ** 2 + (dy / (0.012 * s)) ** 2) * 1.2))
    F = 26; ph = v * F + (fbm(seed + 3, 2, 6, o=3) - 0.5) * 2.4; ring = np.abs(((ph % 1) + 1) % 1 - 0.5) * 2; ring = ring ** 1.6; id = np.floor(ph)
    fib = noise(seed + 4, 7, 300) * 0.5 + noise(seed + 5, 14, 480) * 0.5; fib = warp(fib, 0 * x, (v - y)); fib2 = warp(noise(seed + 6, 5, 110), 0 * x, (v - y))
    split = sst(0.80, 0.92, warp(noise(seed + 7, 5, 64), 0 * x, (v - y))) * sst(0.45, 0.6, fbm(seed + 8, 4, 8)); return v, ring, fib, fib2, split, kn, id
def wood():
    v, ring, fib, fib2, split, kn, id = _wood(51); i, e, *_ = cells(59, 300, ax=7.5, dy=(v - grid()[1]) * 0.6)
    h = (ring - 0.5) * 0.0035 + (fib - 0.5) * 0.0036 + (fib2 - 0.5) * 0.004 - split * 0.009 - kn * 0.004 + (fbm(60, 3, 9) - 0.5) * 0.016; c = cavity(h, 6)
    t = 1 + (ring - 0.55) * 0.42 + (fib - 0.5) * 0.5 + (fib2 - 0.5) * 0.36 + (per(i, 300, 61) - 0.5) * 0.26 + (fbm(62, 3, 5) - 0.5) * 0.4; t = t * (1 - 0.62 * split) * (1 - 0.6 * kn) * (1 + np.clip(c, -1, 1) * 0.14)
    rgb = tint(t, (fbm(63, 2, 7) - 0.5) * 1.6 + (1 - ring) * 0.35 - 0.1); rgb = paint(rgb, 3.2, 7, 0.35, ax=3)
    return dict(rgb=rgb, h=h, k=1.15, r=0.5 + 0.22 * (0.5 - ring) + 0.25 * (fib - 0.5) + 0.3 * split, m=sst(0.6, 0.86, fbm(64, 3, 6)) * 0.8)
def paintw():
    v, ring, fib, fib2, split, kn, id = _wood(71, 2); x, y = grid(); q = (y * 4) % 1; e = np.minimum(q, 1 - q) / 4; gap = sst(0.0045, 0.001, e); near = sst(0.05, 0.0, e)          # four boards to the tile
    bd = np.floor(y * 4); n = fbm(75, 5, 16, o=6) * 0.62 + fib * 0.22 + fbm(76, 22, 44, o=3) * 0.16; fld = n + near * 0.09 + (per(bd.astype(int) % 4, 4, 77) - 0.5) * 0.035 + 0.05 * (fbm(78, 3) - 0.5); chip = sst(0.648, 0.672, fld); br = smear(lib.rs(79).random((lib.N, lib.N)).astype(np.float32), 0 * x, 46); br = norm(blur(br, 0.7)) - 0.5
    hw = (ring - 0.5) * 0.003 + (fib - 0.5) * 0.004 - split * 0.008; hp = 0.0042 + br * 0.0016 + hw * 0.35; h = hw * chip + hp * (1 - chip) - gap * 0.014 + (fbm(80, 3, 8) - 0.5) * 0.012; c = cavity(h, 4)
    tw = 1 + (ring - 0.55) * 0.4 + (fib - 0.5) * 0.6 - split * 0.4; lip = np.clip(blur(chip, 2.2) - chip, 0, 1) * (1 - chip) * 2.2; tp = 1 + br * 0.32 + (fbm(81, 3, 8) - 0.5) * 0.55 + (per(cells(82, 220, ax=6)[0], 220, 83) - 0.5) * 0.2 + lip * 0.6 - near * 0.16
    t = tw * chip + tp * (1 - chip); t = t * (1 - 0.75 * gap) * (1 + np.clip(c, -1, 1) * 0.16); rgb = tint(t, (fbm(84, 3, 6) - 0.5) * 1.6)
    return dict(rgb=paint(rgb, 3, 7, 0.35, ax=2.4), h=h, k=1.1, r=0.5 + chip * 0.28 - br * 0.2 + (fbm(85, 6) - 0.5) * 0.2, m=np.clip(0.5 + (fld - 0.66) * 3.2 + gap, 0, 1))

def copper():
    # hammered: small flat blows, each one mirrors another piece of the room; tarnish where nobody rubs it
    A, k, q = facets(91, 150, relax=3, amp=0.034); i, e, vx, vy, d = cells(92, 150, relax=3); h = blur(A, 1.5) + d * d * 0.30 + (fbm(94, 4) - 0.5) * 0.012; f = fbm(95, 5, o=6); m = sst(0.58, 0.82, f) * 0.6; scr = scratches(96, 30, 12); ed = np.clip(cavity(h, 5), -1.2, 1.2)
    v = 1 + (k - 0.5) * 0.6 + (fbm(99, 3) - 0.5) * 0.34 + ed * 0.16 + scr * 0.16; w = (q - 0.5) * 1.3 + (fbm(101, 4) - 0.5) * 0.9; return dict(rgb=paint(tint(v, w), 3, 7, 0.4), h=h, k=1.0, r=0.4 + 0.3 * m + 0.2 * (q - 0.5) - scr * 0.08 + 0.12 * (fbm(103, 20) - 0.5), m=m)
def iron():
    A, k, q = facets(111, 70, relax=2, amp=0.03); h = blur(A, 3) + (fbm(114, 7) - 0.5) * 0.012 + (fbm(115, 70, o=3) - 0.5) * 0.0024; scr = scratches(116, 40, 11, 3); m = sst(0.64, 0.86, fbm(118, 6, o=6)); v = 1 + (k - 0.5) * 0.34 + (fbm(120, 5) - 0.5) * 0.5 + scr * 0.4 + np.clip(cavity(h, 5), -1, 1) * 0.14
    return dict(rgb=paint(tint(v, (fbm(121, 4) - 0.5) * 1.4), 3, 7, 0.4), h=h, k=0.9, r=0.46 + m * 0.3 - scr * 0.14 + (fbm(122, 14) - 0.5) * 0.24, m=m * 0.55)

def clay():
    A, k, q = facets(131, 110, dx=(fbm(132, 6) - 0.5) * 0.05, amp=0.018); sp = norm(blur(lib.rs(133).random((lib.N, lib.N)).astype(np.float32), 1.3)); pit = pits(138, 240, 0.011, None, 4); h = blur(A, 2) + (fbm(134, 4) - 0.5) * 0.02 + (fbm(135, 3, 40, o=3) - 0.5) * 0.004 + (sp - 0.5) * 0.0016 - pit * 0.005; c = np.clip(cavity(h, 8), -1.2, 1.2)
    v = 1 + (k - 0.5) * 0.24 + (fbm(141, 3) - 0.5) * 0.55 + (sp - 0.5) * 0.12; v = v * (1 + c * 0.15) * (1 - pit * 0.42); f = fbm(144, 6, o=6); return dict(rgb=paint(tint(v, (fbm(142, 4) - 0.5) * 1.5 + (q - 0.5) * 0.5), 4, 7, 0.3), h=h, k=1.0, r=0.5 + 0.25 * (fbm(143, 7) - 0.5), m=sst(0.62, 0.9, f) * 0.42)
def cotto():
    # a floor slab: hand-made and uneven (that is what breaks the reflections), polished by feet, scratched, chipped
    wx, wy = (fbm(151, 5) - 0.5) * 0.06, (fbm(152, 5) - 0.5) * 0.06; A, k, q = facets(153, 52, dx=wx, dy=wy, amp=0.036); B, k2, q2 = facets(154, 330, dx=wx, dy=wy, amp=0.010); pit = pits(161, 280, 0.010, fbm(163, 4) > 0.5); scr = scratches(164, 44, 14, 5)
    h = blur(A, 5) + blur(B, 1.6) + (fbm(159, 6, o=3) - 0.5) * 0.022 + (fbm(160, 60, o=3) - 0.5) * 0.0016 - pit * 0.004; c = np.clip(cavity(h, 9), -1.2, 1.2); v = 1 + (k - 0.5) * 0.24 + (k2 - 0.5) * 0.26 + (fbm(168, 3) - 0.5) * 0.6; v = v * (1 + c * 0.14) * (1 - 0.5 * pit) * (1 + 0.14 * scr)
    return dict(rgb=paint(tint(v, (fbm(169, 3) - 0.5) * 1.8 + (q2 - 0.5) * 0.9), 5, 8, 0.22), h=h, k=0.9, r=0.5 + 0.35 * (fbm(171, 5) - 0.5) + pit * 0.3 + (q2 - 0.5) * 0.24, m=sst(0.62, 0.88, fbm(173, 5, o=6)) * 0.7)

def _weave(nx, seed, slub):
    x, y = grid(); w = (fbm(seed, 6) - 0.5) * 0.012; a = (x + w) * nx; b = (y + (fbm(seed + 1, 6) - 0.5) * 0.012) * nx; ia, ib = np.floor(a).astype(int) % nx, np.floor(b).astype(int) % nx; ck = (ia + ib) % 2; ta = np.sin((a % 1) * np.pi) ** 0.7; tb = np.sin((b % 1) * np.pi) ** 0.7
    la, lb = 1 + (per(ia, nx, seed + 2) - 0.5) * slub, 1 + (per(ib, nx, seed + 3) - 0.5) * slub; up = np.sin((b % 1) * np.pi); vp = np.sin((a % 1) * np.pi); h = np.where(ck == 0, ta * la * (0.6 + 0.4 * up), tb * lb * (0.6 + 0.4 * vp)); return h, np.where(ck == 0, per(ia, nx, seed + 4), per(ib, nx, seed + 5))
def cloth():
    h, t = _weave(108, 181, 0.7); fold = fbm(187, 3, o=3) - 0.5; i, *_ = cells(188, 130, dx=(fbm(189, 5) - 0.5) * 0.05); v = 1 + (h - 0.62) * 0.3 + (t - 0.5) * 0.12 + (per(i, 130, 190) - 0.5) * 0.12 + fold * 0.24
    return dict(rgb=tint(v, (fbm(191, 4) - 0.5) * 0.7), h=h * 0.0021 + fold * 0.03, k=0.75, r=0.55 + 0.1 * (h - 0.5), m=sst(0.66, 0.86, fbm(192, 4, o=6)) * 0.5)
def sack():
    h, t = _weave(46, 201, 1.1); fold = fbm(207, 3, o=3) - 0.5; fz = norm(smear(lib.rs(208).random((lib.N, lib.N)).astype(np.float32) ** 8, fbm(209, 9) * 12, 14)); v = 1 + (h - 0.6) * 0.62 + (t - 0.5) * 0.3 + fold * 0.3 + (fz - 0.4) * 0.2
    return dict(rgb=tint(v, (fbm(211, 4) - 0.5) * 1.0), h=h * 0.0052 + fold * 0.03, k=0.75, r=0.6 + 0.1 * (h - 0.5), m=sst(0.6, 0.85, fbm(212, 5)) * 0.4)

def leaf():
    # one leaf: x across (0..1, midrib in the middle), y from the stalk (0) to the tip (1)
    x, y = grid(); a = np.abs(x - 0.5) * 2; w = (fbm(221, 6) - 0.5) * 0.05; mid = sst(0.055 * (1.15 - y), 0.006, a); s = (y + w - a * 0.34 - a * a * 0.1) * 9 + (x > 0.5) * 0.42; f = np.abs((s % 1) - 0.5) * 2; side = sst(0.86, 0.985, f) * sst(1.02, 0.75, a); fine = 1 - np.abs(noise(222, 42) - 0.5) * 2; fine = sst(0.86, 0.98, fine) * 0.4
    dome = 1 - (1 - np.abs(f - 0.0) ** 2.2); h = (1 - f ** 2.4) * 0.011 * (1 - 0.6 * a) - mid * 0.010 - side * 0.0035 + (fbm(223, 9) - 0.5) * 0.008; v = 1 + (0.5 - f) * 0.22 + (fbm(224, 5) - 0.5) * 0.4 + mid * 0.7 + side * 0.42 + fine * 0.16 - 0.1 * a + sst(0.86, 1, a) * 0.35
    rgb = np.stack([v * (1 + 0.55 * mid + 0.3 * side + 0.35 * sst(0.8, 1, a) + (fbm(225, 3) - 0.5) * 0.5), v * (1 + 0.12 * mid + 0.06 * side), v * (1 - 0.1 * mid)], -1)
    return dict(rgb=paint(rgb, 3, 7, 0.45), h=h, k=0.8, r=0.42 + 0.25 * (fbm(226, 8) - 0.5) + mid * 0.1, m=np.clip(mid + side * 0.8 + fine * 0.5, 0, 1))
def skin():
    A, k, q = facets(231, 70, dx=(fbm(232, 4) - 0.5) * 0.05, amp=0.020); sp = pits(233, 900, 0.0045, None, 1.5); st = strokes(234, 1.57 + (fbm(235, 3) - 0.5) * 0.7, 40); v = 1 + (k - 0.5) * 0.3 + (fbm(237, 3) - 0.5) * 0.4 + st * 0.14 + sp * 0.12; h = blur(A, 2.5) + (fbm(240, 5) - 0.5) * 0.010 + st * 0.0006
    return dict(rgb=paint(tint(v, (fbm(241, 4) - 0.5) * 1.2 + (q - 0.5) * 0.6), 5, 8, 0.25), h=h, k=0.9, r=0.48 + 0.25 * (fbm(242, 6) - 0.5), m=sp * 0.25)
def glaze():
    A, k, q = facets(251, 50, dx=(fbm(252, 5) - 0.5) * 0.05, amp=0.012); cr = cracks(253, 220, 0.0011, 0.55); br = strokes(257, (fbm(258, 3) - 0.5) * 1.2, 60); v = 1 + (k - 0.5) * 0.12 + (fbm(260, 3) - 0.5) * 0.26 + br * 0.08 - cr * 0.2
    return dict(rgb=paint(tint(v, (fbm(264, 3) - 0.5) * 1.1), 5, 8, 0.4), h=blur(A, 4) + (fbm(261, 5, o=3) - 0.5) * 0.012, k=0.8, r=0.46 + 0.2 * (fbm(265, 6) - 0.5) + cr * 0.2, m=sst(0.68, 0.95, fbm(266, 5, o=6)) * 0.4)
def cheese():
    A, k, q = facets(271, 420, dx=(fbm(272, 12) - 0.5) * 0.02, dy=(fbm(273, 12) - 0.5) * 0.02, amp=0.024); hole = pits(274, 60, 0.034, None, 2); gr = pits(281, 700, 0.005, None, 1); h = blur(A, 1.3) + (fbm(280, 5) - 0.5) * 0.026 + (fbm(287, 60, o=3) - 0.5) * 0.003 - hole * 0.012; c = np.clip(cavity(h, 6), -1.2, 1.2)
    v = 1 + (k - 0.5) * 0.3 + (fbm(284, 3) - 0.5) * 0.26 + gr * 0.12; v = v * (1 + c * 0.16) * (1 - hole * 0.3); return dict(rgb=paint(tint(v, (fbm(285, 4) - 0.5) * 0.8 + (q - 0.5) * 0.6 + hole * 1.2), 3, 7, 0.4), h=h, k=0.9, r=0.55 + 0.15 * (fbm(286, 9) - 0.5), m=hole)
def brush():
    ang = (fbm(291, 3) - 0.5) * 3.2; A, k, q = facets(292, 130, ax=1.5, dx=(fbm(293, 5) - 0.5) * 0.07, dy=(fbm(294, 5) - 0.5) * 0.07, amp=0.022); st = strokes(295, ang, 30); v = 1 + (k - 0.5) * 0.28 + st * 0.16 + (fbm(297, 3) - 0.5) * 0.42; h = blur(A, 2) + st * 0.0010 + (fbm(300, 5) - 0.5) * 0.012
    return dict(rgb=paint(tint(v, (fbm(301, 3) - 0.5) * 1.7 + (q - 0.5) * 0.5), 5, 8, 0.25), h=h, k=0.9, r=0.5 + 0.3 * (fbm(302, 6) - 0.5), m=sst(0.66, 0.92, fbm(303, 5, o=6)) * 0.5)

LAYERS = dict(stone=stone, plaster=plaster, wood=wood, paint=paintw, copper=copper, iron=iron, clay=clay, cotto=cotto, cloth=cloth, sack=sack, leaf=leaf, skin=skin, glaze=glaze, cheese=cheese, brush=brush)

def one(a):
    name, out, sz = a; t = time.time(); L = LAYERS[name](); nx, ny = normal(L['h'], L['k'] * 1.0); h = norm(L['h'], 0.5, 99.5); rgb = L['rgb'] / np.maximum(1e-6, L['rgb'].mean((0, 1)))          # every layer averages exactly 1: the colour of the thing stays what it was
    enc = 0.5 * np.sqrt(np.clip(rgb, 0, 4)); q = lambda v: np.clip(np.nan_to_num(v) * 255 + 0.5, 0, 255).astype(np.uint8); n = lib.N; S = np.zeros((n * 2, n * 3, 3), np.uint8)
    S[:n, :n] = q(enc); g = lambda v: q(v)[..., None]; S[:n, n:2 * n] = g(nx * 0.5 + 0.5); S[:n, 2 * n:] = g(ny * 0.5 + 0.5); S[n:, :n] = g(h); S[n:, n:2 * n] = g(np.clip(L['m'], 0, 1)); S[n:, 2 * n:] = g(np.clip(L['r'], 0, 1)); im = Image.fromarray(S); os.makedirs(out, exist_ok=True); im.save(f'{out}/{name}.png')
    return f'{name} {time.time() - t:.1f}s slope {float(np.sqrt(nx * nx + ny * ny).mean()):.2f}'
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    out, names = sys.argv[1], sys.argv[2:] or list(LAYERS)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(one, [(n, out, 1024) for n in names]): print(r, flush=True)
