# The hub page

https://claude.ai/artifact/JKhnGZT4nt6VEHCwmj4bLj: where every app stands, what waits for
Luca, and every planner, embedded live. `index.html` and `icons/` are the
page; the facts are in its store, never in this repo.

## Refresh the facts (start of a session, "refresh the hub", after news)
1. `node tool/status.mjs`: versions, waiting work, sites.
2. For each app with a planner: `db_list` its `items` and `asks` with
   `as_file`, then `node tool/planner-counts.mjs items.txt asks.txt`.
   Duel's roadmap has `items` only.
3. Write what changed to `apps/<id>` (read first, pass `ifVersion`), and set
   `checkedAt` on every app that was checked.

## `apps/<id>` (the id is also the tab's address and the icon's file name)
- `order`, `name`, `tab` (short name, optional), `what`, `short` (one line for
  the first screen), `version`, `released` (who has it), `next` (made, not out).
- `links`: `[{label, url, ok, note}]`; `ok: true` only if checked just now.
- `session`, `planner` (link) or `noPlanner` (why not).
- `counts`: `{try, questions, bugs, go}`.
- `waits`: `[{t, note, url}]`: only what nobody but Luca can do and that isn't
  already a question or a phone check on that app's planner.
- `icon`: a new project's own, as a small PNG in the text (`planner/make.mjs` makes it).
- `checkedAt`: UTC time.

Counts are only as true as `checkedAt`. Only checked facts. "Not known" is left out, not guessed.
