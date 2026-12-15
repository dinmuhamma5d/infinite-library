# Infinite Library — “Every book opens a universe.”

An immersive 3D gothic library (Three.js) joined to a working reading app.

- **3D library**: a glass-domed rotunda with three galleries and nine wings (Science, Computing, History, Philosophy, Literature, Mathematics, Art, Personal, Forbidden Archives). WASD + mouse, touch joystick, bloom, MSAA, shadows, Low/Medium/High/Ultra presets.
- **Catalog**: 150 curated public-domain books, plus search across the full Project Gutenberg catalog (~78,000 texts). Any plain-text book is fetched, split into chapters and cached on demand.
- **Immersive Reading Room** (default reader): sit at a desk or stand at a lectern; the open book is real HTML text laid onto a 3D book with exact perspective, with animated and draggable page turns, page numbers, bookmarks (ribbon), adjustable typeface, size, line spacing, paper and cover. The window stays in view while you read: 10 sceneries (mountains, ocean, Japanese garden, forest cabin, city, European town, snowy peaks, lake, space, fantasy) × 10 weathers (sunny, rainy, snowy, thunderstorm, foggy, sunset, starry night, spring, autumn, ocean breeze), with time of day, intensity, smooth transitions, rain on the glass, lightning, and synthesised ambient sound (rain, wind, waves, fire, snowstorm, forest, insects, thunder) with per-channel volume. Settings and position are saved per account.
- **Text view**: contents, progress, bookmarks, notes, in-book search, collections, recently opened.
- **Accounts**: email + password (scrypt), sessions, per-user data in PostgreSQL.
- **AI Librarian**: Claude via the Anthropic API when `ANTHROPIC_API_KEY` is set; otherwise a clearly labelled demo librarian.
- **Knowledge Universe**: subjects, books, authors and ideas as a zoomable graph.

## Run locally
```
npm install
DATABASE_URL=postgres://user:pass@localhost/il npm start   # without DATABASE_URL data is kept in memory
```

## Environment
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `IL_REGISTRATION` | Set to `disabled` to pause new accounts. Existing users can still sign in. On the production hostname, leaving it unset or setting `enabled` also requires the Frankfurt checks below. |
| `ANTHROPIC_API_KEY` | optional, turns on the AI librarian |
| `ANTHROPIC_MODEL` | optional, defaults to `claude-sonnet-5-5` |

All book texts are public domain in the United States and come from [Project Gutenberg](https://www.gutenberg.org).

## Privacy and release checks
Use **My Library → Privacy & cookies** to manage optional preferences, download the account JSON or withdraw consent and delete the account. The browser keeps the choice for 180 days. Deletion removes active records including all sessions. Confirm backup and log retention separately with the provider.

New accounts require both an adult declaration with consent and a separate transfer agreement. Each accepted notice version and timestamp are recorded. Production checks the app hostname, private database connection and matching database/user names from the original Frankfurt blueprint. It compares the service’s outbound country against Germany using a single request from the server to its own Cloudflare trace endpoint. A missing country pauses signup and triggers a retry after 60 seconds. A conflicting region prevents signup. This is a technical inference, not a Render dashboard attestation. See [Render private database connections](https://render.com/docs/postgresql-creating-connecting).

Verify the actual service, PostgreSQL, backup and log regions in Render, the processing basis and recipients, the operator address, and local rights to the books when reviewing compliance. Check [Uzbekistan law on personal data](https://lex.uz/docs/4396428) and [Resolution 415](https://lex.uz/uz/docs/-8369688). Update the notice in all three languages, its policy version on the server and client, and asset versions in index.html when terms change.

For the account test, start a separate server with a disposable local PostgreSQL database, `PORT=4452`, `IL_TEST_OFFLINE=1` and `IL_REGISTRATION=enabled`. Run `node tools/check-accounts.cjs`. Never point this test at live data.

## Asset credits
Fontsource WOFF2 subsets are hosted locally. Each font license is included in `public/assets/fonts`.
Window panoramas (cropped and graded live in the browser), room textures and the plant and mantel-clock models come from [Poly Haven](https://polyhaven.com) and are CC0 (public domain):
alps_field, spiaggia_di_mondello, chinese_garden, misty_pines, canary_wharf, piazza_san_marco, snowy_hillside, lakeside;
herringbone_parquet, beige_wall_001, walnut_veneer, dark_wood, velour_velvet, brown_leather, castle_brick_07;
potted_plant_04, mantel_clock_01.

<!-- auto-deploy check 2026-12-14T14:30:00Z -->

The open reading copy, shelf books, lanterns, bookcase, writing desk and armchair were built in Blender 4.5. The editable scene is in `tools/Bindings.blend`. Run `blender -b -P tools/bindings.py` to regenerate it and the compact runtime geometry in `public/bindings.json`.

## Dictionary
Press and hold a word while reading (or right-click / double-click it) for its meaning and translation.
English → Russian comes from the Russian Wiktionary (CC BY-SA, see `data/README.md`); English definitions and
pronunciation from the Free Dictionary API (dictionaryapi.dev). With `ANTHROPIC_API_KEY` set, Claude adds a
translation that fits the sentence; other target languages use MyMemory's free API.

## Music & sounds
The ♪ button (library top bar and reading room) opens one panel for everything you hear: master volume and mute,
background music (play/pause, next/previous, shuffle, volume, piece list; lock-screen controls via Media Session),
room ambience, and page-turn / book sounds. Settings are remembered.
Music: seven Chopin pieces recorded by Musopen, public domain (CC0), from https://archive.org/details/musopen-chopin
(re-encoded to 80 kbps and loudness-matched).
