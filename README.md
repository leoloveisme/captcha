# captcha-service

Self-hosted, open-source CAPTCHA microservice. Generates classic text challenges
(numeric, letters, or mixed alphanumeric) as SVG images and verifies answers.
Runs as one small Node service that several projects can share, each identified
by its own API key.

Built on [`svg-captcha`](https://github.com/lingsamuel/svg-captcha) (MIT) — no
external dependencies beyond npm packages, no vendor lock-in.

## Why this instead of Cap / ALTCHA

Cap and ALTCHA are proof-of-work CAPTCHAs — the browser silently solves a
computational puzzle, there's no "type this code" step. This service does the
opposite: it renders a distorted text image and expects the user to type what
they see. Use it when you specifically need that classic interaction, not
invisible bot-detection.

## Quick start

```bash
npm install
cp .env.example .env
# edit .env: set at least one API_KEYS entry and CORS_ALLOWED_ORIGINS
npm start
```

Or with Docker:

```bash
cp .env.example .env
docker compose up --build
```

The service listens on `PORT` (default `3030`).

## Live demo

With the service running, open `demo/index.html` in a browser (or visit
`http://localhost:3030/demo` — the service serves it directly outside
production). Paste in an API key from your `.env` and try generating/verifying
numeric, alpha, and alphanumeric challenges.

## API

All `/api/v1/*` routes require an `X-API-Key` header. `GET /health` does not.

### `POST /api/v1/captcha`

Create a new challenge.

Request body:

```json
{ "type": "alphanumeric", "size": 6 }
```

- `type`: `"numeric"` | `"alpha"` | `"alphanumeric"` (default `"alphanumeric"`)
- `size`: number of characters, 4–8 (default `6`)

Response `201`:

```json
{
  "id": "5b1c...uuid",
  "type": "alphanumeric",
  "svg": "<svg ...>...</svg>",
  "expiresIn": 300
}
```

### `POST /api/v1/captcha/:id/verify`

Check an answer. Single-use — the session is consumed whether the answer is
right or wrong, so it cannot be brute-forced.

Request body:

```json
{ "answer": "aB3f9k" }
```

Response `200`:

```json
{ "valid": true }
```

### `GET /health`

```json
{ "status": "ok", "version": "0.1.0", "uptimeSeconds": 42, "timestamp": "..." }
```

## Integrating from a Node project

See `examples/browser-widget.html` for the client-side widget (plain JS, no
build step) and `examples/server-verify.js` for verifying from your own
backend before accepting a form submission — always re-check `valid` on your
server; never trust the browser alone.

**On the API key**: it identifies which project is calling (for rate limiting
and log attribution), not a secret that gates access to sensitive data. It's
safe to ship it to the browser, same as a Turnstile/hCaptcha site key. If you'd
rather keep it off the client entirely, proxy the `generate`/`verify` calls
through your own backend instead of calling this service directly from the browser.

## Configuration

See `.env.example` for the full list. Key ones:

| Variable | Purpose |
|---|---|
| `API_KEYS` | `name:key,name2:key2` — one entry per project |
| `CORS_ALLOWED_ORIGINS` | Browser origins allowed to call the API |
| `CAPTCHA_TTL_SECONDS` | How long a challenge stays valid (default 300) |
| `RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS` | Per-IP rate limit on `/api/v1/captcha/*` |

## Deploying to a shared VPS (e.g. Hostinger)

One running instance, one domain, many projects. You don't need a separate
deployment, container, or subdomain per project — just one more entry in
`API_KEYS` and `CORS_ALLOWED_ORIGINS` per project.

**Reachability.** Since browsers on the public internet need to fetch the
captcha image directly, `localhost` and `*.local` addresses will not work in
production — `localhost` always resolves to the visitor's own machine, and
`.local` only resolves on networks configured for mDNS. You need one real,
publicly resolvable (sub)domain pointed at the VPS's public IP, e.g.
`captcha.your-existing-project.com`.

**DNS.** Add an `A` record for that subdomain wherever DNS for its parent
domain is actually managed — not necessarily where the domain was
*registered*:

| Host `A` record | Value | Add it in |
|---|---|---|
| `captcha` | VPS public IP | Namecheap → Advanced DNS, if Namecheap's nameservers are still in use |
| `captcha` | VPS public IP | Hostinger hPanel → DNS / Zone Editor, if the domain uses Hostinger's nameservers |

Check which applies per domain by looking at its nameservers — registrar and
DNS host are often different. Only one subdomain is needed in total; every
other project just gets added to `CORS_ALLOWED_ORIGINS` below, they don't need
their own `captcha.*` subdomain unless you specifically want a branded URL per
project.

**Run it behind a reverse proxy with TLS.** Sites served over HTTPS can't call
a plain HTTP endpoint (mixed content is blocked), so bind the container to
localhost only and put a TLS-terminating proxy in front:

```yaml
# docker-compose.yml
ports:
  - '127.0.0.1:3030:3030'
```

```
# Caddyfile — simplest option, handles Let's Encrypt automatically
captcha.your-existing-project.com {
    reverse_proxy 127.0.0.1:3030
}
```

Or, if you're already running nginx for other projects on the VPS, add a
server block instead (cert obtained separately via certbot):

```nginx
server {
    server_name captcha.your-existing-project.com;

    location / {
        proxy_pass http://127.0.0.1:3030;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    listen 443 ssl;
    # ssl_certificate / ssl_certificate_key from certbot
}

server {
    # redirect plain HTTP to HTTPS
    if ($host = captcha.your-existing-project.com) {
        return 301 https://$host$request_uri;
    }
    listen 80;
    server_name captcha.your-existing-project.com;
}
```

The `X-Forwarded-For` header matters here: the service trusts the first proxy
hop in production (`app.set('trust proxy', 1)`) so per-IP rate limiting sees
each visitor's real IP instead of nginx's own — without that header it would
lump every visitor into one bucket. Caddy sends this by default; the nginx
block above sets it explicitly.

**Production `.env` for several projects sharing one instance:**

```
NODE_ENV=production
PORT=3030
API_KEYS=cardtalk:key-a,noshamedating:key-b,project-c:key-c
CORS_ALLOWED_ORIGINS=https://cardtalk.site,https://noshamedating.com,https://project-c.com
```

Give each project its own key — even though the key isn't a secret that gates
sensitive data, reusing one key across projects means you can't revoke or
rotate access for a single project without breaking the others, and log
attribution collapses into one bucket. `NODE_ENV=production` also disables the
`/demo` page automatically.

## Scaling beyond one instance

Sessions are stored in memory by default (`src/store/sessionStore.js`), which
is fine for a single process. If you run multiple replicas behind a load
balancer, a request to verify might land on an instance that didn't generate
the challenge. Swap in a Redis-backed store implementing the same interface
(`create` / `verify` / `size` / `stop`) — nothing else in the app needs to change.

## Development

```bash
npm run dev     # auto-restart on change
npm test        # jest + supertest
npm run lint
```

## License

MIT
