# crop.py <out> <scale> <img> x0 y0 x1 y1 (fractions) [<img> x0 y0 x1 y1 ...]: enlarged pieces side by side
import sys
from PIL import Image
out,k=sys.argv[1],float(sys.argv[2]); a=sys.argv[3:]; P=[]
for i in range(0,len(a),5):
    im=Image.open(a[i]).convert('RGB'); W,H=im.size; b=[float(v) for v in a[i+1:i+5]]; c=im.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H))); P.append(c.resize((int(c.width*k),int(c.height*k)),Image.LANCZOS))
h=max(p.height for p in P); o=Image.new('RGB',(sum(p.width for p in P)+6*(len(P)-1),h)); x=0
for p in P: o.paste(p,(x,0)); x+=p.width+6
o.save(out); print(o.size)
