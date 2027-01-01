# AGENTS.md

coastlines ships Natural Earth geography, plus GSHHG high-resolution land, as
an npm package: the published files, sha256-pinned, with a Signal K resource
provider plugin.

- `manifest.json`: the pins (source file, bytes, sha256) for every file.
- `catalogue.json`, `charts.json`, `styles/`: bands, charts and their styles.
- `lib/`: the catalogue, provider, plugin and cell cutter.
- `scripts/`: sync, the Pages demo build and the README generators.
- `demo/`: the GitHub Pages map. `test/`: the tests.
- `data/`, `cache/`, `geo/`: fetched or built by sync, never committed.

```shell
npm test                # passes offline; per-file tests skip without data/
npm run sync            # fetch, verify and cut the cells (~2 min, 6 GB heap)
npm run format:check    # needs npm install
npm run build:pages     # the demo, into _site/ (needs sync)
npm run build:readme    # after a manifest change: the README table
npm run build:sheet     # after a manifest change: docs/layers.png (needs npm install, sync)
```

Node `^20.19.0 || >=22.12.0`. Published files ship unchanged; a wrong shape in
one is its upstream's issue (Natural Earth or GSHHG). The cells sync cuts into
`geo/` are modified here, by `lib/cut.js`; a wrong cell is a bug here. See
[CONTRIBUTING.md](CONTRIBUTING.md); its "rebase onto
`main`" is for human contributors, and an agent merges `main` into a PR branch
instead.

CI also calls shared workflows from
[mark-brannan/.github](https://github.com/mark-brannan/.github). A pull request
is titled `type(area): summary`, which release-please reads from the squash
commit.
