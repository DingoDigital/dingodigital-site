"""Draws the dingo, the horizon, the icons and the page. python3 tool/build.py"""
import pathlib, base64, re, sys
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).parent.parent; PUB = ROOT / 'public'
C = {'g': '#E08A32', 'd': '#B9621F', 'w': '#FFF4DF', 'k': '#2A1838', 'p': '#8F3F35', 'n': '#2A1839'}  # n: the nose while howling, lighter at night (style.css)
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
# The howl: breath in, then nose to the sky.
BREATH = '''
............
..g.........
..gg........
.dgpg.......
.dgppg......
.dgpppg.gggg
.dggppgggggg
.dggggggggdd
.dgggggggggd
.ggggggggggw
.ggwwwwggggw
.ggkkkkgggww
.ggggggggwkk
wwggggggwwkk
wwwwgggwwwwk
.wwwwwwwwkkk
..wwwwwwwwkk
...wwwwwwwww
....wwwwwwww
.....wwwwwww
......wwwwww
...gggwwwwww
..ggggwwwwww
..ggggwwwwww
'''.split()
HOWL = '''
............
............
............
..........nn
.........wnn
.........www
.g......wwww
.gg....gwwkk
.dgpg.ggwkkk
.dgppgggwkpp
.dggpgggwkpp
.dgggggggwkk
.dgkggkggwww
.ggkkkkgwwww
.gggggggwwww
wwggggggwwww
wwwwggwwwwww
.wwwwwwwwwww
..wwwwwwwwww
...wwwwwwwww
....wwwwwwww
...gggwwwwww
..ggggwwwwww
..ggggwwwwww
'''.split()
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

# On the page the whites move too (up and down), so the face under them is plain.
EYES = '<g id="eyes"><path fill="#FFF4DF" d="M3 9H7V11H3ZM17 9H21V11H17Z"/><path id="pupils" fill="#2A1838" d="M4 9H6V11H4ZM18 9H20V11H18Z"/></g>'
PLAIN = [r[:3] + 'gggg' + r[7:17] + 'gggg' + r[21:] if y in (9, 10) else r for y, r in enumerate(FACE)]
LIDS = '<g id="lids" fill="#E08A32"><rect x="3" y="8" width="4" height="4"/><rect x="17" y="8" width="4" height="4"/></g>'
mirror = lambda rows: rects([r + r[::-1] for r in rows])
DINGO = f'''<svg viewBox="0 0 {W} {H}" shape-rendering="crispEdges" aria-hidden="true"><g class="face">{rects(PLAIN)}{EYES}{LIDS}</g><g class="breath">{mirror(BREATH)}</g><g class="howl">{mirror(HOWL)}</g></svg>'''

# The horizon: dunes in steps, drawn from the middle out, the same pixels as the letters and the dingo.
def strip(steps, cls):
    steps = steps * 2; x, d = 0, 'M0 12'
    for w, y in steps: d += f'V{y}H{x+w}'; x += w
    return f'<svg class="{cls}" viewBox="0 0 {x} 12" style="--w:{x}" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="{d}V12Z"/></svg>'
FAR = strip([(14,9),(8,8),(6,7),(5,6),(4,5),(22,4),(3,5),(4,6),(7,7),(12,8),(20,9),(10,8),(8,7),(16,8),(12,9),(9,7),(5,6),(14,5),(5,6),(9,8),(7,9)], 'far')
# (Never higher than 8: the dingo looks over a flat piece at that height, `.ledge`.)
NEAR = strip([(10,8),(14,8),(18,9),(22,10),(12,9),(16,8),(16,8),(12,9),(20,10),(22,9),(18,8),(20,9)], 'near')
FLOOR = strip([(22,8),(12,7),(9,6),(26,5),(8,6),(14,7),(30,8),(16,9),(11,8),(19,7),(13,8),(20,9)], 'floor')
# The night: a moon of squares, and stars as (across %, down %, group), kept clear of the words.
MOON = '<svg class="moon" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#FFF4DF" d="M3 0H7V1H9V3H10V7H9V9H7V10H3V9H1V7H0V3H1V1H3Z"/><path fill="#E5CFC4" d="M3 2H5V4H3ZM6 5H8V7H6ZM3 7H4V8H3Z"/></svg>'
STARS = '<div class="stars" aria-hidden="true">' + ''.join(f'<i class="s{g}{" roomy" if y > 20 and x < 90 else ""}" style="left:{x}%;top:{y}%"></i>' for x, y, g in
  [(3,5,1),(17,3,2),(33,6,3),(47,4,1),(58,12,2),(52,30,3),(62,40,1),(69,6,3),(75,24,2),(82,4,1),(88,17,3),(95,9,2),(97,34,1),(56,55,2),(93,52,3)]) + '</div>'
GAZE = '<svg class="gaze" viewBox="0 0 18 3" shape-rendering="crispEdges" aria-hidden="true"><path fill="#FFF4DF" d="M0 0H4V3H0ZM14 0H18V3H14Z"/><path class="pupils" fill="#E08A32" d="M1 0H3V3H1ZM15 0H17V3H15Z"/></svg>'

APPS = [
  ('darkroom', 'Darkroom', 'A film camera. Pick a film, shoot, and wait for your photos to develop.',
   [('See Darkroom', 'https://darkroomcamera.app/'), ('Google Play', 'https://play.google.com/store/apps/details?id=com.dingo.darkroom'), ('App Store', 'https://apps.apple.com/us/app/darkroom-a-film-camera/id6826318702')]),
  ('duel', 'Duel', 'Card and board games with your friends. Send one link and everyone is at the table.',
   [('Play in your browser', 'https://duel.dingodigital.app/')]),
  ('tonight', 'Tonight', 'Less scrolling, more watching. Decide on a movie before the popcorn is cold.',
   [('Open Tonight', 'https://tonight.dingodigital.app/')]),
  ('chess', 'Pawn Takes King', 'A chess trainer. See two or three good paths on every move, then practise on your own games.',
   [('Start training', 'https://chess.dingodigital.app/')]),
  # Neither is in a store yet: server/index.js finds the newest build on GitHub.
  ('sisyphus', 'Sisyphus', 'A focus timer. Push the boulder up the mountain while you work, then rest in the valley.',
   [('Start a climb', 'https://sisyphus.dingodigital.app/'), ('Android', '/api/get/sisyphus'), ('iPhone file', '/api/get/sisyphus?ios')]),
  ('roadie', 'Roadie', 'A music player for car screens, with big buttons. It plays the music files you already have.',
   [('Get it for Android', '/api/get/roadie')]),
]
more = lambda ls: '<span>' + ''.join(f'<a href="{u}">{l}</a>' for l, u in ls) + '</span>' if ls else ''
KING = 'Pawn Takes <span class="king">King</span>'
apps = ''.join(f'''
      <li>
        <a class="pic" href="{ls[0][1]}" tabindex="-1" aria-hidden="true"><img src="/img/{i}.png" alt="" width="72" height="72"></a>
        <h2>{KING if i == 'chess' else n}</h2>
        <p>{t}</p>
        <div class="links"><a class="go" href="{ls[0][1]}">{ls[0][0]}</a>{more(ls[1:])}</div>
      </li>''' for i, n, t, ls in APPS)
ABOUT = 'Apps for photos, card nights, movie nights, chess, focus and the road.'
page = (ROOT / 'tool/page.html').read_text()
for k, v in {'DINGO': DINGO, 'FAR': FAR, 'NEAR': NEAR, 'FLOOR': FLOOR, 'MOON': MOON, 'STARS': STARS, 'GAZE': GAZE, 'APPS': apps, 'ABOUT': ABOUT}.items(): page = page.replace('{{' + k + '}}', v)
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
