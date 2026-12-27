"""The town of the golden hour as the kitchen's windows show it: warm houses in peach and rose, the distance in lavender haze, a light sky.
   python haze.py <town.png or webp> <out.webp>"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as nd
im = Image.open(sys.argv[1]).convert('RGB'); a = (np.asarray(im, float) / 255) ** 2.2; h, w = a.shape[:2]; y = np.linspace(0, 1, h)[:, None, None]
b = nd.gaussian_filter(a, (1, 1, 0)); g = nd.gaussian_gradient_magnitude(a.mean(-1), 1.0); lab, n = nd.label((g < .035) & ((b[..., 2] > .46) | (b.mean(-1) > .5)) & (np.arange(h)[:, None] < h * .62)); sky = np.isin(lab, np.unique(lab[0])) & (lab > 0)
sky = nd.binary_closing(sky, iterations=3) | (nd.binary_dilation(sky, iterations=2)); m = nd.gaussian_filter(1 - sky.astype(float), 1.0)[..., None]                  # 1 = land
lum = (a @ [.2126, .7152, .0722])[..., None]; land = lum + (a - lum) * .80; land = land * [1.05, .96, 1.12] + np.array([.022, .010, .035]) * (1 - np.clip(lum * 3, 0, 1))     # less lemon, more peach; the shadows lean to violet
haze = np.clip(1.05 - y * 1.2, .06, .55); land = land + (np.array([.70, .50, .58]) - land) * haze * .5                                                                  # the higher up the hill, the deeper in the haze
s2 = a * .70 + np.array([.40, .50, .84]) * .30 + np.array([.16, .07, .03]) * np.exp(-((y - .44) / .16) ** 2)                                                             # lighter, rosy over the hills
Image.fromarray((np.clip(s2 + (land - s2) * m, 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(sys.argv[2], quality=88, method=6)
