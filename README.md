# big1-nuvio

Nuvio provider repository — stream scrapers for the [Nuvio](https://github.com/yoruix/nuvio-providers) streaming app. Providers run on-device in the app's Hermes JS engine and return playable stream URLs for any TMDB/IMDb id.

## Providers

| ID | Source | Coverage | Notes |
| --- | --- | --- | --- |
| `discovery` | `*.discoveryftp.net` CDNs | Movies + TV, all languages | Year-folder movies, category-prioritized TV, scored folder matching |
| `dhakaflix` | `172.16.50.x` LAN h5ai servers | Movies + TV | **LAN only** — DhakaFlix network required; recursive folder walker, 4 layouts |
| `ctghall` | `ctghall.com` JSON API | Movies + TV | tmdb_id-exact matching, HEAD-resolved stream URLs, multi-rip movies |
| `fsplus` | `fs.plus.net.bd` h5ai | Movies + TV | South-Asian heavy catalog; `[tmdb-]` tagged show folders = exact matching |

All providers support `movie` and `tv`, accept TMDB numeric ids **and** IMDb `tt…` ids, and emit multi-quality streams with rich metadata (see below).

## Install

Add this repository in Nuvio (Settings → Plugins) with the manifest URL:

```
https://raw.githubusercontent.com/big1mosha/big1-nuvio/main/manifest.json
```

If the app shows a stale version after an update, remove the repo and re-add it — the manifest is cached in-app.

## Stream object

Every stream carries:

```js
{
  name: "FSPlus",                    // provider label
  title: "🎬 FSPlus • 1080p\nDune\n📅 2021 • 1080p • 🎵 Hindi, English • 💾 4.0 GB\n🎞 MKV • BluRay • x264",
  description: "2h 35m • Dune 2021 BluRay 1080p ...",  // runtime + filename detail
  url: "https://...",                // direct playable file URL
  quality: "1080p",                   // 480p / 720p / 1080p / 2160p
  size: "4.0 GB",                     // when the source exposes it
  language: "Hindi, English",         // audio languages from filename
  codecs: ["H.264"],                  // H.264 / H.265 / AV1 / AAC / AC3 / DD / DTS
  provider: "FSPlus",
  headers: { "User-Agent": "..." }
}
```

`title` is a multi-line block: provider+quality, filename-derived title (show name auto-prepended for bare episode files), a `📅 year • quality • 🎵 audio • 💾 size` meta line, and a `🎞 container • source • codec` tech line.

## Architecture

```
src/<provider>/          index.js (getStreams entry) + extractor.js + http.js
src/_shared/             cache.js, listing.js, match.js, tmdb.js, http.js
providers/*.js           built bundles — committed, this is what ships
manifest.json            repo + scraper metadata (bump version on changes)
tests/                   live-network tests (node --test)
```

- `npm run build` — esbuild bundles each `src/<provider>` to `providers/<id>.js` (CJS). `_`-prefixed dirs are shared code, not providers.
- `npm test` — runs the suite; tests hit real networks (TMDB + live servers), no mocks.
- **`providers/*.js` must be rebuilt and committed** — it is the deploy artifact.

### Shared modules (`src/_shared/`)

| Module | Provides |
| --- | --- |
| `cache.js` | In-memory TTL cache: TMDB 24h, listings 10min, streams 5min |
| `listing.js` | h5ai `<tr>` listing parser (label/url/isVideo/isDir/size) |
| `match.js` | Scored folder matching, episode tiers, stream-object + title formatter |
| `tmdb.js` | TMDB/IMDb id → title/year/language/runtime/alt-titles |
| `http.js` | `fetchJson` + shared headers |

## Constraints (Hermes runtime)

- No Node built-ins, no `process.env`, no `.env`, no filesystem — everything must be bundled into `providers/*.js`.
- Only standard `fetch` + `JSON` are guaranteed.
- The TMDB API key is hardcoded in source (ships in the bundle — unavoidable, low-risk v3 key).

## Adding a provider

1. `src/<id>/` with `index.js` exporting `getStreams(tmdbId, mediaType, season, episode)` → `module.exports = { getStreams }`.
2. Reuse `src/_shared/` where possible (cache, listing parser, match/tmdb helpers).
3. Add a scraper entry to `manifest.json` and bump `version` (repo + scrapers).
4. `npm run build && npm test`, commit `providers/*.js` + `manifest.json`.
