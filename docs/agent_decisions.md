# Agent decisions

Append-only. Each entry is a call an agent made in pencil: a default it took
under the one-way-door test, with its undo. Written by `agent-decision`; the
heading is the UTC stamp, so `agent_decisions.md#<stamp>` links one entry.

### 20261011t034643z
- Styles: countries a faint outline, places dots, no text labels (no glyph server on a boat) Undo: add glyphs and symbol layers ([#21](https://github.com/mark-brannan/coastlines/pull/21))

### 20261011t034658z
- Demo: ne-50m on by default; MapLibre 5.6.0 from unpkg Undo: edit demo/ ([#21](https://github.com/mark-brannan/coastlines/pull/21))

### 20261011t034713z
- sync job in ci-gate needs: a GitHub raw outage reds the gate Undo: drop it from needs ([#21](https://github.com/mark-brannan/coastlines/pull/21))

### 20261011t034727z
- GitHub Pages enabled on the repo via API, build_type workflow Undo: disable in settings ([#21](https://github.com/mark-brannan/coastlines/pull/21))

### 20261011t034742z
- README images committed under docs/ Undo: host on Pages ([#21](https://github.com/mark-brannan/coastlines/pull/21))

### 20261014t074611z
- The package root exports shapefilePolygons only; the zip reader and signedArea are internal, imported by path. Undo: re-export zipMembers, zipMember, crc32 and signedArea from lib/index.js ([#25](https://github.com/mark-brannan/coastlines/pull/25))

### 20261014t074613z
- The design's 30 MB packed line (§2e, R4) is a CI guard: the sync job fails past it. Measured 28.1 MB packed on this branch. Undo: delete the npm pack step from the sync job in test.yml ([#25](https://github.com/mark-brannan/coastlines/pull/25))

### 20261014t074616z
- package.json license stays MIT while the tarball ships unmodified LGPL-3.0-or-later GSHHG data with its notices; the declaration is left for the owner, thread open. Undo: set package.json license to MIT AND LGPL-3.0-or-later and point LICENSE at data/gshhg-*.txt ([#25](https://github.com/mark-brannan/coastlines/pull/25))

### 20261015t054107z
- provider verbs named rings, held, cost (agent-notes proposal) Undo: rename the three methods in lib/provider.js ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t054110z
- view scale field is metresPerPixel at the centre, converted to web-mercator zoom at view.lat Undo: swap zoomOf for a zoom field in lib/provider.js ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t054114z
- view frame is the caller's lon/lat box (lonMin, lonMax, latMin, latMax); the projection stays with the caller Undo: change the view's frame fields in lib/provider.js ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t054117z
- factory provider({ read, kind }) at coastlines/provider, kind coast or land Undo: rename the export and the package.json subpath ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t054120z
- any cell read failure degrades the view, not only a 404 Undo: rethrow non-missing errors in draw() in lib/provider.js ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t054123z
- the whole view falls to the band below, never cell by cell Undo: per-cell fallback in draw() in lib/provider.js ([#38](https://github.com/mark-brannan/coastlines/pull/38))

### 20261015t060922z
- prepack fetches and verifies the data only (--no-cells); cells are built by npm run sync and the CI sync job Undo: put the cells build back in prepack ([#39](https://github.com/mark-brannan/coastlines/pull/39))

### 20261015t060929z
- the CI data/ cache key hashes catalogue.json as well as manifest.json; geo/ is not cached Undo: key on manifest.json alone, or add a geo/ cache ([#39](https://github.com/mark-brannan/coastlines/pull/39))

### 20261015t061550z
- pinned inputs that are never shipped (the GSHHG zip, the Natural Earth water files) live in cache/, not data/; data/ stays the manifest's files, which the package ships Undo: move them back under data/ and exclude them from the tarball another way ([#39](https://github.com/mark-brannan/coastlines/pull/39))

### 20261016t024243z
- water layer falls back to ne-50m-rivers-lake-centerlines below its cells; default layer with no kind is coastline Undo: revert in lib/provider.js LAYERS (mark-brannan/coastlines) (no PR, branch feat/provider-features)

### 20261016t025330z
- coastlines provider: the lakes layer serves the reconciled lakes too (kept Natural Earth lakes plus GSHHG), not GSHHG alone, past zoom 10 Undo: revert the lib/provider.js branch in features() for layer 'lakes' (https://github.com/mark-brannan/coastlines) (no PR, branch feat/provider-lake-reconcile)

### 20261016t025335z
- coastlines provider: loaded/pending for water and lakes count the cells of both sources once the lake rule applies Undo: revert wants() in lib/provider.js (https://github.com/mark-brannan/coastlines) (no PR, branch feat/provider-lake-reconcile)

### 20261020t213100z
- A GSHHG lake Feature's GeoJSON id is '<source>-<scale>:<id>' (gshhg-h:145417): the band's id space from the catalogue grammar, then GSHHG's own polygon number, because GSHHG numbers polygons afresh per resolution (Caspian: 145417 in h, 180506 in f) and the shapefiles carry no ancestor id, so the PR's bare 'gshhg:<id>' named a different lake in each lake band Undo: change lakeId in lib/provider.js; nothing stores the id yet (portolani#200 not started) ([#56](https://github.com/mark-brannan/coastlines/pull/56))

### 20261104t024756z
- Data release tag data-gshhg-2.3.7, a prerelease, not latest Undo: move to a tag the release-please config ignores (no PR, branch mirror-gshhg-release)

### 20261104t024803z
- catalogue.json upstream fields point at the mirror too, since sync checks they match the manifest url Undo: edit catalogue.json back (no PR, branch mirror-gshhg-release)

### 20261104t024806z
- Upstream URL derived from sources.gshhg.site plus the newest gshhg-shp zip linked there; no new manifest field Undo: add an upstream field to manifest.json (no PR, branch mirror-gshhg-release)

### 20261104t024808z
- Changed opens an issue, not a PR: the zip cannot ride in a PR and adopting it needs a re-upload first Undo: switch the step to gh pr create (no PR, branch mirror-gshhg-release)

### 20261104t024811z
- The check also runs on a PR that edits it, without filing issues, so its runner cost is measured before merge Undo: drop the pull_request trigger (no PR, branch mirror-gshhg-release)

### 20261104t024814z
- Weekly Mondays 06:17 UTC; job timeout 4 min; fetches bounded at 20+30+150 s so a hung host reads as unreachable first Undo: edit timeout-minutes, the curl bounds and the cron line (no PR, branch mirror-gshhg-release)

### 20261104t024817z
- Unreachable passes with a warning annotation and files no issue Undo: make the unreachable path exit 1 (no PR, branch mirror-gshhg-release)

### 20261104t024820z
- Ran prettier on catalogue.json after the URL change, which rewrapped the longer lines Undo: revert the prettier pass (no PR, branch mirror-gshhg-release)

### 20261104t042324z
- GSHHG check step summary is one bullet per output Undo: revert the out() summary line ([#67](https://github.com/mark-brannan/coastlines/pull/67))

### 20261201t084049z
- geojson streamed route: Cache-Control public, no-cache with the sha256 as a strong ETag; list entries carry no bbox; only GeoJSON files are served under geojson. Undo: add a max-age; compute bbox at start; widen served() ([#70](https://github.com/mark-brannan/coastlines/pull/70))

### 20261212t133820z
- coastlines stream route registered with router.access('readonly'), plain get fallback below signalk-server 2.38.0 Undo: revert ([#75](https://github.com/mark-brannan/coastlines/pull/75))

### 20261224t031021z
- rings() warns when called, not on first iteration, as held and cost do tracePath in lib/draw.js keeps its rings parameter: private, outside this change Undo: revert ([#79](https://github.com/mark-brannan/coastlines/pull/79))

### 20261230t071328z
- geojson type: plugins start an id with their own plugin id; coastlines keeps ne- (a proposal, no id changed) geojson type: each plugin sets its own size line; a reader tests the body's type geojson provider: ENOENT only for an id it does not serve, not for a missing file geojson provider: limit, zoom and distance stay unapplied and the page says so Undo: edit docs/geojson-resource-type.md, or one line in lib/plugin.js ([#82](https://github.com/mark-brannan/coastlines/pull/82))

### 20261231t080557z
- AGENTS.md: an agent merges main into a PR branch, overriding CONTRIBUTING.md's rebase line Undo: revert the AGENTS.md commit ([#84](https://github.com/mark-brannan/coastlines/pull/84))

### 20261231t080606z
- cut the minor-version sentence from AGENTS.md; release-please is always-bump-patch Undo: restore the sentence ([#84](https://github.com/mark-brannan/coastlines/pull/84))

### 20270101t134247z
- chart id coastlines-ne-50m, one chart only, nothing drawn past Freeboard zoom 8, 'not for navigation' in its name Undo: one constant in lib/plugin.js, free until released ([#87](https://github.com/mark-brannan/coastlines/pull/87))
