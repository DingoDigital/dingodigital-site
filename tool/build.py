"""Draws the dingo, the horizon, the icons and the page. python3 tool/build.py"""
import pathlib, base64, re, sys
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).parent.parent; PUB = ROOT / 'public'
C = {'g': '#E08A32', 'd': '#B9621F', 'w': '#FFF4DF', 'k': '#2A1838', 'p': '#8F3F35'}
# Half a face, mirrored. Eyes go on top, so they can look around.
HALF = '''
..g.........
..gg........
.dgpg.......
.dgppg......
.dgpppg.gggg
.dggppgggggg
.dggggggggdd
.dgggggggggd
.ggggggggggg
.ggwwwwggggg
.ggwwwwggggg
.ggggggggggw
wwggggggggww
wwwwgggggwww
.wwwwwwwwwkk
..wwwwwwwwkk
...wwwwwwwwk
....wwwwwkkk
.....wwwwwww
......wwwwww
....ggwwwwww
...gggwwwwww
..ggggwwwwww
..ggggwwwwww
'''.split()
FACE = [r + r[::-1] for r in HALF]
W, H = 24, len(FACE)

def rects(rows):
    out = []
    for y, r in enumerate(rows):
        x = 0
        while x < len(r):
            n = x
            while n < len(r) and r[n] == r[x]: n += 1
            if r[x] != '.': out.append(f'<rect x="{x}" y="{y}" width="{n-x}" height="1" fill="{C[r[x]]}"/>')
            x = n
    return ''.join(out)

EYES = '<g id="eyes" fill="#2A1838"><rect x="4" y="9" width="2" height="2"/><rect x="18" y="9" width="2" height="2"/></g>'
LIDS = '<g id="lids" fill="#E08A32"><rect x="3" y="9" width="4" height="2"/><rect x="17" y="9" width="4" height="2"/></g>'
DINGO = f'<svg viewBox="0 0 {W} {H}" shape-rendering="crispEdges" aria-hidden="true">{rects(FACE)}{EYES}{LIDS}</svg>'

# The horizon: dunes in steps, wide enough for any screen, drawn from the middle out.
def dunes(steps):
    x, d = 0, 'M0 12'
    for w, y in steps: d += f'V{y}H{x+w}'; x += w
    return d + 'V12Z', x
def strip(steps, fill, cls):
    d, w = dunes(steps)
    return f'<svg class="{cls}" viewBox="0 0 {w} 12" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges" aria-hidden="true"><path fill="{fill}" d="{d}"/></svg>'
FAR = strip([(14,9),(8,8),(6,6),(5,4),(4,2),(22,1),(3,3),(4,5),(7,7),(12,8),(20,9),(10,8),(8,7),(16,8),(12,9),(9,7),(5,5),(14,4),(5,6),(9,8),(7,9)], '#A24A55', 'far')
NEAR = strip([(10,7),(14,8),(18,9),(22,10),(12,9),(16,8),(16,8),(12,9),(20,10),(22,9),(18,8),(20,7)], '#C2482B', 'near')

APPS = [
  ('darkroom', 'Darkroom', 'A film camera. Pick a film, shoot, and wait for your photos to develop.',
   [('Website', 'https://darkroomcamera.app/'), ('Google Play', 'https://play.google.com/store/apps/details?id=com.dingo.darkroom'), ('App Store', 'https://apps.apple.com/us/app/darkroom-a-film-camera/id6826318702')]),
  ('duel', 'Duel', 'Card and board games with your friends. Send one link and everyone is at the table.',
   [('Play in your browser', 'https://duel.darkroomcamera.app/')]),
  ('tonight', 'Tonight', 'Less scrolling, more watching. Decide on a movie before the popcorn is cold.',
   [('Open Tonight', 'https://tonight.dingodigital.app/')]),
  ('chess', 'Pawn Takes King', 'A chess trainer. See two or three good paths on every move, then practise on your own games.',
   [('Start training', 'https://chess.darkroomcamera.app/')]),
]
apps = ''.join(f'''
      <li>
        <img src="/img/{i}.png" alt="" width="72" height="72">
        <div>
          <h2>{n}</h2>
          <p>{t}</p>
          <p class="links">{''.join(f'<a href="{u}">{l}</a>' for l, u in ls)}</p>
        </div>
      </li>''' for i, n, t, ls in APPS)
ABOUT = 'Apps for taking photos, playing cards, picking a movie and getting better at chess.'
page = (ROOT / 'tool/page.html').read_text()
for k, v in {'DINGO': DINGO, 'FAR': FAR, 'NEAR': NEAR, 'APPS': apps, 'ABOUT': ABOUT}.items(): page = page.replace('{{' + k + '}}', v)
assert '{{' not in page
(PUB / 'index.html').write_text(page)

# Icons and the share picture, from the same dingo.
def face(img, cell, ox, oy, rows=FACE):
    d = ImageDraw.Draw(img)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if (x in (4, 5, 18, 19)) and y in (9, 10): c = 'k'
            if c != '.': d.rectangle([ox + x*cell, oy + y*cell, ox + (x+1)*cell - 1, oy + (y+1)*cell - 1], fill=C[c])
SKY = '#A9C6EE'
for size, name in ((512, 'icon-512'), (180, 'icon-180'), (48, 'favicon')):
    im = Image.new('RGB', (28*20, 28*20), SKY); face(im, 20, 40, 90, FACE)
    im.resize((size, size), Image.NEAREST if size > 200 else Image.LANCZOS).save(PUB / f'img/{name}.png', optimize=True)
