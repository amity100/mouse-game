import sys
from PIL import Image
out,w,h=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); L=sys.argv[4:]; c=2 if len(L)>1 else 1; r=(len(L)+c-1)//c
im=Image.new('RGB',(w*c+6*(c-1),h*r+6*(r-1)))
for i,f in enumerate(L): im.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),((i%c)*(w+6),(i//c)*(h+6)))
im.save(out)
