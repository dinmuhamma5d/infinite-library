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
| `ANTHROPIC_API_KEY` | optional, turns on the AI librarian |
| `ANTHROPIC_MODEL` | optional, defaults to `claude-sonnet-5-5` |

All book texts are public domain in the United States and come from [Project Gutenberg](https://www.gutenberg.org).

## Asset credits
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

## Audiobook
- **Device voice:** the browser's own speech synthesis (Web Speech API) reads the open page sentence by sentence, highlights the sentence and turns pages.
- **Human reader:** free public-domain recordings by [LibriVox](https://librivox.org) volunteers, found through the LibriVox API (`/api/audio/:id`, `lib/audio.js`) and streamed from the Internet Archive. Listening position is saved per book.
