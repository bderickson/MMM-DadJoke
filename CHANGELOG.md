# Changelog

Notable changes to this module are listed here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Added

- ESLint, run with `npm run lint` and in CI.
- This changelog.

### Changed

- Renamed the README's "Configure" section to "Configuration".
- Declared the package as CommonJS in `package.json`.

## 1.0.0 - 2026-12-20

First release.

- Shows a dad joke from GroanDeck, refreshed on an interval.
- Shows the same joke on every screen.
- Optional category, length limit and tags.
- Keeps the last joke when GroanDeck is down, and retries after a failed first fetch.
- Pauses while the module is hidden.
