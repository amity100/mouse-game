# sidebyside.py <out> <width of one> <left label> <right label> <ref> <ours> [<ref> <ours> ...]
import sys
from PIL import Image, ImageDraw, ImageFont
out, w, la, lb, *im = sys.argv[1:]; w=int(w); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 30)
rows=[]
for i in range(0,len(im),2):
    a,b=[Image.open(x).convert('RGB') for x in im[i:i+2]]; h=int(w*677/1201); rows.append((a.resize((w,h),Image.LANCZOS), b.resize((w,h),Image.LANCZOS)))
g=14; top=64; H=top+sum(r[0].height+g for r in rows); S=Image.new('RGB',(w*2+g*3,H),(18,11,8)); d=ImageDraw.Draw(S)
for x,t in ((g,la),(g*2+w,lb)):
    tw=d.textlength(t,font=f); d.text((x+(w-tw)/2,14),t,font=f,fill=(255,210,122))
y=top
for a,b in rows: S.paste(a,(g,y)); S.paste(b,(g*2+w,y)); y+=a.height+g
S.save(out, quality=90); print(S.size)
