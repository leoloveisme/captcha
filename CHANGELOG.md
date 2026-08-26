# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/), versioning follows [SemVer](https://semver.org/).

## [0.1.2] - 2026-08-13

### Added
- README section on deploying to a shared VPS: DNS setup across registrars, reverse proxy (Caddy + nginx examples), and a multi-project production `.env` example.
- `app.set('trust proxy', 1)` in production so per-IP rate limiting reads the real client IP when running behind a reverse proxy, instead of the proxy's own IP.

## [0.1.1] - 2026-08-13

### Changed
- Default `PORT` changed from `3000` to `3030` to avoid clashing with other local services.

### Added
- `demo/` — a live demo page (served at `/demo` outside production) to generate and verify challenges from the browser.

## [0.1.0] - 2026-08-13

### Added
- Initial release: Express microservice generating numeric / alpha / alphanumeric text CAPTCHAs via `svg-captcha`.
- `POST /api/v1/captcha` to create a challenge, `POST /api/v1/captcha/:id/verify` to check an answer (single-use, TTL-based).
- Per-project API key authentication, per-IP rate limiting, CORS allowlist, security headers via helmet.
- In-memory session store behind a swappable interface (`sessionStore.js`).
- `GET /health` endpoint, structured JSON logging.
- Docker + docker-compose setup.
