# Changelog

## [0.0.17-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.16-alpha.0...v0.0.17-alpha.0) (2027-01-01)


### Added

* **plugin:** define the geojson resource type ([#82](https://github.com/mark-brannan/coastlines/issues/82)) ([0787fc7](https://github.com/mark-brannan/coastlines/commit/0787fc7eb20129ec5d203ab3f75fc5dfcbcd1dae))

## [0.0.16-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.15-alpha.0...v0.0.16-alpha.0) (2026-12-26)


### Added

* **provider:** rename rings() to lines() ([#79](https://github.com/mark-brannan/coastlines/issues/79)) ([3ca305e](https://github.com/mark-brannan/coastlines/commit/3ca305e3c32d863dd7065a6f8c8f1f4537ff27e7))

## [0.0.15-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.14-alpha.0...v0.0.15-alpha.0) (2026-12-25)


### Added

* **plugin:** serve the catalogue as geojson resources ([#70](https://github.com/mark-brannan/coastlines/issues/70)) ([d1c4c75](https://github.com/mark-brannan/coastlines/commit/d1c4c750cd65bd029e4b9e04cee6de478e511c24))


### Fixed

* **demo:** load a hidden chart's files on its first tick ([#76](https://github.com/mark-brannan/coastlines/issues/76)) ([c650003](https://github.com/mark-brannan/coastlines/commit/c650003764a1b6367f52a33e51b826106e165f5c))
* **plugin:** let read-only users stream the large files ([#75](https://github.com/mark-brannan/coastlines/issues/75)) ([80e30a8](https://github.com/mark-brannan/coastlines/commit/80e30a8f6be3f30d8185cccc2d92e16adda80f0f))

## [0.0.14-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.13-alpha.0...v0.0.14-alpha.0) (2026-11-04)


### Added

* **catalogue:** ship Natural Earth's 10m region polygons ([#61](https://github.com/mark-brannan/coastlines/issues/61)) ([0a8940e](https://github.com/mark-brannan/coastlines/commit/0a8940e8a4bf26929b7d6ea25ddb660fb0e7ef32))

## [0.0.13-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.12-alpha.0...v0.0.13-alpha.0) (2026-11-04)


### Fixed

* **sync:** fetch the GSHHG zip from a data release, and check upstream weekly ([#64](https://github.com/mark-brannan/coastlines/issues/64)) ([1e22aac](https://github.com/mark-brannan/coastlines/commit/1e22aac3e486117cf3849b0b3a7ff95aa3e9f8ce))

## [0.0.12-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.11-alpha.0...v0.0.12-alpha.0) (2026-10-21)


### Added

* **catalogue:** ship Natural Earth's 10m peak points ([#60](https://github.com/mark-brannan/coastlines/issues/60)) ([510417a](https://github.com/mark-brannan/coastlines/commit/510417a66bbec9730b9e01072e56f33037f1c644))

## [0.0.11-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.10-alpha.0...v0.0.11-alpha.0) (2026-10-20)


### Added

* **provider:** Features carry the cutter's per-piece facts; lakeshore layer; sync bandFor ([#56](https://github.com/mark-brannan/coastlines/issues/56)) ([62832d1](https://github.com/mark-brannan/coastlines/commit/62832d1d6af92463f8859cd032edf5b258bca1b8))

## [0.0.10-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.9-alpha.0...v0.0.10-alpha.0) (2026-10-16)


### Added

* **provider:** features(view, layer) with holes kept; kind deprecated ([#54](https://github.com/mark-brannan/coastlines/issues/54)) ([416a73c](https://github.com/mark-brannan/coastlines/commit/416a73c76c834e13c02e35503549c10960437203))
* **provider:** water and lakes apply the portolani lake rule, and yield a cut feature once ([#55](https://github.com/mark-brannan/coastlines/issues/55)) ([01136c6](https://github.com/mark-brannan/coastlines/commit/01136c6200a87dc0bf82c802d0c1fef677c1010f))


### Fixed

* **sync:** fetch a data/ file again when its bytes disagree with the pin ([#52](https://github.com/mark-brannan/coastlines/issues/52)) ([78a2a41](https://github.com/mark-brannan/coastlines/commit/78a2a415a8cc9919829d70ff5454b7de6b19624e))

## [0.0.9-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.8-alpha.0...v0.0.9-alpha.0) (2026-10-15)


### Added

* acquire(), pinned-source bytes from a cache, with retry and verify ([#47](https://github.com/mark-brannan/coastlines/issues/47)) ([f44271a](https://github.com/mark-brannan/coastlines/commit/f44271a0a4febb83770c01a9eb736f0941903c61))
* measured sizes for the cut bands and a generated README table ([#44](https://github.com/mark-brannan/coastlines/issues/44)) ([5425450](https://github.com/mark-brannan/coastlines/commit/54254508e030db4070819f57385fd33238785117))


### Fixed

* **publish:** sync in its own cached step; prepack only verifies ([#43](https://github.com/mark-brannan/coastlines/issues/43)) ([23f2eb0](https://github.com/mark-brannan/coastlines/commit/23f2eb05fcdded6419446821b6fc35be5a5d40c7))

## [0.0.8-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.7-alpha.0...v0.0.8-alpha.0) (2026-10-15)


### Added

* build the catalogue's cells here, with the cutter and build date in each record ([#39](https://github.com/mark-brannan/coastlines/issues/39)) ([cb372d1](https://github.com/mark-brannan/coastlines/commit/cb372d1344520251842d20696f893bc4c2fb8600))

## [0.0.7-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.6-alpha.0...v0.0.7-alpha.0) (2026-10-15)


### Added

* **provider:** rings for a view, the band and its cells chosen here ([#38](https://github.com/mark-brannan/coastlines/issues/38)) ([77c983e](https://github.com/mark-brannan/coastlines/commit/77c983e7a7db9f8b823a318354a7033cae956226))


### Fixed

* **sync:** retry the GSHHG download on network errors and 5xx ([#35](https://github.com/mark-brannan/coastlines/issues/35)) ([94f5026](https://github.com/mark-brannan/coastlines/commit/94f502694cda57eaabd2b5bb15769a91bd60dd09))

## [0.0.6-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.5-alpha.0...v0.0.6-alpha.0) (2026-10-15)


### Added

* catalogue.json, the geometry bands as data ([#33](https://github.com/mark-brannan/coastlines/issues/33)) ([d48baf4](https://github.com/mark-brannan/coastlines/commit/d48baf4234a3300a7e6323de497fd0bb03cb2e3b))

## [0.0.5-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.4-alpha.0...v0.0.5-alpha.0) (2026-10-14)


### Added

* urban-area polygons at 50m ([#28](https://github.com/mark-brannan/coastlines/issues/28)) ([949b276](https://github.com/mark-brannan/coastlines/commit/949b276229c409c884237124954365643cf20cd7))

## [0.0.4-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.3-alpha.0...v0.0.4-alpha.0) (2026-10-14)


### ⚠ BREAKING CHANGES

* vend GSHHG 2.3.7 "h" land, byte for byte, with zip and shapefile readers ([#25](https://github.com/mark-brannan/coastlines/issues/25))

### Added

* vend GSHHG 2.3.7 "h" land, byte for byte, with zip and shapefile readers ([#25](https://github.com/mark-brannan/coastlines/issues/25)) ([efb0801](https://github.com/mark-brannan/coastlines/commit/efb080127faef5a4fa9bcdc796709fc8dae378fc))

## [0.0.3-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.2-alpha.0...v0.0.3-alpha.0) (2026-10-11)


### Fixed

* **ci:** publish prereleases under their own dist-tag ([#22](https://github.com/mark-brannan/coastlines/issues/22)) ([c91e0ac](https://github.com/mark-brannan/coastlines/commit/c91e0acb81d7ce07f4b9a4bd227063a513890eaa))

## [0.0.2-alpha.0](https://github.com/mark-brannan/coastlines/compare/v0.0.1-alpha.0...v0.0.2-alpha.0) (2026-10-11)


### ⚠ BREAKING CHANGES

* reset to Natural Earth GeoJSON, pinned and synced, with charts, styles and a Pages demo ([#21](https://github.com/mark-brannan/coastlines/issues/21))

### Added

* reset to Natural Earth GeoJSON, pinned and synced, with charts, styles and a Pages demo ([#21](https://github.com/mark-brannan/coastlines/issues/21)) ([531631d](https://github.com/mark-brannan/coastlines/commit/531631d2ee183b6271f337890804aceee4001b51))


### Fixed

* **ci:** hold publish on npm 11, not latest ([#19](https://github.com/mark-brannan/coastlines/issues/19)) ([d87f26e](https://github.com/mark-brannan/coastlines/commit/d87f26e81f80ee6de06517e484cbd9d3d7a991f2))
