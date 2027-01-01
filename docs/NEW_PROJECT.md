# When Luca asks the hub for a new project

1. **Repo:** private, in DingoDigital, then `add_repo`. If Claude can't make or reach it,
   `offer_new_repository` shows Luca a form.
2. **Session:** `create_session` with that repo, in the environment "Github Full Access" (it
   has the Cloudflare key). The prompt: Luca's own words, quoted, and "follow
   `docs/method/starter/START.md` from DingoDigital/dingodigital-site".
   That session builds, makes the planner, goes live, and fills in its own tab on the hub page.
3. **When it reports back:** check the address, then `docs/projects.json` and
   `docs/method/PEERS`.
4. **Front page:** ask Luca each time (Luca, 2026-12-25); "take it live" means the project's
   own address only. After a yes: `"front": {"id": "night-garden", "line": "One line.",
   "button": "Open Night Garden"}` on its line in `docs/projects.json`, then
   `node tool/arrivals.mjs`, `python3 tool/build.py`, look (`node tool/way.cjs night-garden`),
   `node tool/arrivals.mjs --seen`, and go live.
   It gets the common way in (`bloom` in `public/go.js`).

A private repo in the organization doesn't get the app-building keys Darkroom and Duel have:
once it becomes an app, ask Luca for those in the one sitting `docs/PIPELINE.md` describes.

Not yet done from start to end with a real project (2026-12-25): fix here what turns out different.
