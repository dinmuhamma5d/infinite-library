# Infinite Library — “Every book opens a universe.”

An immersive 3D gothic library (Three.js) joined to a working reading app.

- **3D library**: a glass-domed rotunda with three galleries and nine wings (Science, Computing, History, Philosophy, Literature, Mathematics, Art, Personal, Forbidden Archives). WASD + mouse, touch joystick, bloom, MSAA, shadows, Low/Medium/High/Ultra presets.
- **Catalog**: 125 curated public-domain books, plus search across the full Project Gutenberg catalog (~78,000 texts). Any plain-text book is fetched, split into chapters and cached on demand.
- **Reader**: contents, progress, bookmarks, notes, in-book search, collections, recently opened.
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
