# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-15

### Added

- First version of the Ridwell integration (Ridwell cloud, United States): one device per account with the days until, date, categories and status of the next pickup.
- Scene triggers `new_pickup` and `pickup_tomorrow`, scene actions to opt in to / skip the next pickup and to refresh, and the `next_pickup` dashboard widget.
- Configuration with the Ridwell email and password, a connection test button and a refresh interval.
- Manifest and documentation in English, French, German and Spanish, and a Ridwell cover image.

### Removed

- The template's demo devices, Open-Meteo weather example, and their scene trigger, action and widget.

[Unreleased]: https://github.com/gboulvin/gladys-ridwell/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ridwell/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ridwell/releases/tag/v1.1.0
