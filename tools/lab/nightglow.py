# the night town, aglow: its windows light the walls round them and the air over the roofs, as in the user's pictures of the hall
import numpy as np, cv2, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255; lin = im ** 2.2; H, W, _ = im.shape
r, g, b = im[..., 0], im[..., 1], im[..., 2]
win = np.clip((r - .62) / .25, 0, 1) * np.clip((r - b - .18) / .2, 0, 1)             # the lit windows
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); sky = np.clip((b - r - .06) / .1, 0, 1); sky = cv2.GaussianBlur(sky, (0, 0), 1.2)
lum = lin @ np.array([.3, .59, .11], np.float32); land = 1 - sky; moon = np.clip((lum - .5) / .2, 0, 1) * np.clip((b - .75) / .1, 0, 1); land = land * (1 - cv2.dilate(moon, np.ones((9, 9), np.uint8)))
def bl(a, s): return cv2.GaussianBlur(a, (0, 0), s, borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT)
g1, g2, g3, g4 = bl(win, 3), bl(win, 9), bl(win, 26), bl(win, 70)
warm = np.array([1.0, .36, .055], np.float32); rose = np.array([1.0, .26, .22], np.float32); plum = np.array([.34, .13, .42], np.float32)
o = lin * (1 + .35 * land[..., None])
alb = np.clip(lum / (bl(lum, 14) + 1e-3), .35, 2.2)                                                       # keeps the drawing of the houses under the new light
o += land[..., None] * alb[..., None] * (g2[..., None] * 3.4 * warm + g3[..., None] * 3.0 * warm + g4[..., None] * 1.5 * rose + .010 * plum)
o += g1[..., None] * .55 * warm + (1 - land)[..., None] * (g3[..., None] * .16 + g4[..., None] * .24) * rose         # a halo round each window, a rosy breath over the roofs
o = o + win[..., None] * np.array([.75, .34, .02], np.float32)
# sky: a stop brighter and bluer low down, so that the roofs stand out against it
hz = np.clip(1 - yy / (H * .62), 0, 1); o += (1 - land)[..., None] * (1 - moon)[..., None] * ((1 - hz) ** 2)[..., None] * np.array([.030, .040, .115], np.float32)
o += moon[..., None] * np.array([.35, .38, .42], np.float32); o = np.clip(o, 0, 1.6); s = np.clip(o, 0, 1) ** (1 / 2.2)
Image.fromarray((s * 255 + .5).astype(np.uint8)).save(out, quality=88, method=6); print(out, s.shape)
