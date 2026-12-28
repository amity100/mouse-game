"""pubpage.py <docs/index.html of a build> <out/index.html>: the page of the artifact, made from the built page itself (so the loading screen is always the game's own).
What differs: its title and card, the packs as text files (data/*.b64.txt), and no crossorigin."""
import re, sys
src, out = sys.argv[1:3]; h = open(src, encoding='utf-8').read()
js = re.search(r'<script type="module"[^>]*src="\./(assets/index-[\w-]+\.js)"></script>', h).group(1); css = re.search(r'<link rel="stylesheet"[^>]*href="\./(assets/index-[\w-]+\.css)">', h).group(1)
style = re.search(r'<style>(.*?)</style>', h, re.S).group(1); body = re.search(r'<body>(.*?)</body>', h, re.S).group(1).strip()
assert 'id="boot"' in body and 'id="bootbar"' in body and '#boot' in style
urls = ' '.join(f'window.__{k}Url = "data/{k}.b64.txt";' for k in ('models', 'cast', 'motion', 'rat', 'kit')) + ' window.__lightUrl = "data/*.light.txt";'
open(out, 'w', encoding='utf-8').write(f'''<!DOCTYPE html>
<html lang="he">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>TOPO! הגרסה החדשה</title>
<link rel="artifact-thumbnail" href="thumb.jpg">
<meta name="claude:search" content="TOPO!, a cinematic 3D runner game for a phone held upright. A little rat with a red scarf escapes from an Italian trattoria: swipe left, right, up and down to dodge pots, cooks, a wave of suds and a wedding cake trolley. Warm lamp-lit kitchen, faceted low-poly look. New version, work in progress.">
<meta name="theme-color" content="#120a06">
<style>{style}</style>
<link rel="stylesheet" href="{css}">
</head>
<body>
{body}
<script>
{urls}
</script>
<script type="module" src="{js}"></script>
</body>
</html>
''')
print('page:', js, css)
