# strip.py <out> <height> <img>...: pictures side by side
import sys
from PIL import Image
out,h=sys.argv[1],int(sys.argv[2]); I=[Image.open(f).convert('RGB') for f in sys.argv[3:]]; I=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in I]
W=sum(i.width for i in I)+6*(len(I)-1); o=Image.new('RGB',(W,h)); x=0
for i in I: o.paste(i,(x,0)); x+=i.width+6
o.save(out); print(o.size)
