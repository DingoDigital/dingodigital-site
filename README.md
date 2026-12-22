# dingodigital.app

The front page of Dingo Digital: a pixel dingo, and the apps.

- Change the words, apps or links in `tool/build.py`, the page around them in
  `tool/page.html`, the look in `public/style.css`.
- `python3 tool/build.py` draws the dingo, the icons and `public/index.html`
  (needs Pillow). Don't edit `public/index.html` by hand.
- `node tool/shots.cjs` takes pictures on five screen sizes into `shots/`,
  and redraws the share picture (needs Playwright).
- `node tool/deploy.mjs` puts `public/` live as the Cloudflare Worker
  `dingodigital-site`. `www` goes to the main address. No secrets in here: the
  Cloudflare key comes from the machine that runs it.

Fonts: Handjet and Figtree (SIL Open Font License).
