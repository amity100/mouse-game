from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
R='/home/user/mouse-game/art/targets/'
o=Image.new('RGB',(2210,4*290+430)); 
for i in range(4):
    im=Image.open(S+f'ti_c_{i}.png').convert('RGB'); W,H=im.size; o.paste(im.crop((0,H-240,W,H)).resize((1400,280),Image.LANCZOS),(0,i*290))
    im=Image.open(S+f'ti_b_{i}.png').convert('RGB'); o.paste(im.crop((600,H-215,W,H)).resize((800,286),Image.LANCZOS),(1406,i*290))
b=Image.open(R+'p2.jpg').convert('RGB').crop((0,440,1201,677)).resize((2200,434),Image.LANCZOS); o.paste(b,(0,4*290))
o.save(S+'c5.png'); print(o.size)
