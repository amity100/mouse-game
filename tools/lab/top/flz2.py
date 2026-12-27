from PIL import Image
S='/tmp/claude-0/-home-user-mouse-game/aa56aa12-10ec-5bd1-b1f5-d595f947d741/scratchpad/'
o=Image.new('RGB',(2400,4*300))
for i in range(4):
    c=Image.open(S+f'ti_c_{i}.png').convert('RGB'); o.paste(c.crop((0,477,900,677)).resize((1350,300),Image.LANCZOS),(0,i*300))
    b=Image.open(S+f'ti_b_{i}.png').convert('RGB'); o.paste(b.crop((700,477,1201,677)).resize((750,300),Image.LANCZOS),(1355,i*300))
    a=Image.open(S+f'ti_a_{i}.png').convert('RGB'); o.paste(a.crop((0,463,412,883)).resize((290,296),Image.LANCZOS),(2108,i*300))
o.save(S+'c6.png')
