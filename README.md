# dingodigital.app

The front page of Dingo Digital: a pixel dingo, and the apps.

- Change the words, apps or links in `tool/build.py`, the page around them in
  `tool/page.html`, the look in `public/style.css`.
- Tapping the dingo makes him howl: day turns to night or back, and that is
  remembered (`public/dingo.js`). The first visit follows the device. Letters,
  dunes and dingo share one pixel size, `--px` in the style sheet.
- `python3 tool/build.py` draws the dingo, the icons and `public/index.html`
  (needs Pillow). Don't edit `public/index.html` by hand.
- `node tool/shots.cjs` takes pictures on five screen sizes, day and night, into `shots/`,
  and redraws the share picture (needs Playwright).
- Tapping through to Duel, Darkroom, Tonight or Sisyphus plays that app's own way in (`public/go.js`)
  and ends on the exact picture its page opens with. `tool/arrivals.json` holds the
  colours and a mark of each opening. `node tool/arrivals.mjs` (also run by
  `status.mjs`) compares them with the live apps: it updates colours by itself and
  says when an opening changed. Then film it (`node tool/way.cjs duel`), redraw the
  way if it no longer fits, `--seen`, build, deploy. Duel's yellow is also read live
  by the page. Sisyphus: `node tool/stone.cjs` bakes his boulder again if its shader changes; `SISYPHUS=` or `CHESS=` a local address tries a version that isn't live yet. A new way: a drawing in `WAYS`, and its app in `arrivals.mjs`.
- Chrome drops a half-finished download when the page changes, so the way in waits
  for what the app needs. That only helps apps on `*.dingodigital.app` (shared cache).
- Installed as an app, leaving this address brings Chrome's bar back (Android has no
  way to say two sites belong together; `scope_extensions` is desktop only). So
  there `go.js` opens the app inside this window, and Back closes it. Only for an
  app whose own site allows it: `frame-ancestors` in its headers names
  `https://dingodigital.app` (read by `arrivals.mjs`, then build and deploy). The app is full
  screen (`display` in the manifest): Android paints the bottom bar in the installed
  app's saved colour, whatever the page does (Luca, 2026-12-23). The strips
  behind the phone's own bars take the app's colour; the app can send a new one:
  `parent.postMessage({ type: 'page-colour', colour: '#rrggbb' }, 'https://dingodigital.app')`.
- Sisyphus and Roadie aren't in a store: their buttons go through
  `server/index.js`, which finds the newest build on GitHub (test:
  `node --test server/index.test.mjs`). Once one is in a store, link that.
- Ark's buttons use GitHub's own newest-release links; its file names never change.
- `node tool/deploy.mjs` puts `public/` live as the Cloudflare Worker
  `dingodigital-site`. `www` goes to the main address. No secrets in here: the
  Cloudflare key comes from the machine that runs it.

This repo is also the hub for all Dingo Digital software:

- `docs/method/`: the official Development Method. Other projects carry copies.
- `docs/projects.json`: every project, its address and its planner.
- `node tool/status.mjs`: where they all stand right now, read live.
- `hub/`: the hub page, one tab per app with its live planner.

Fonts: Handjet and Figtree (SIL Open Font License).
