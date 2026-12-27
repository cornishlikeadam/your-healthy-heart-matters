# The domain: yourhealthyheartmatters.com

Goal: the public preview (GitHub Pages) answers at **https://yourhealthyheartmatters.com**.

GoDaddy is the registrar. KJ signs in; nothing here needs Veola's password shared with anyone.

## Records to enter at GoDaddy (DNS for yourhealthyheartmatters.com)

GitHub Pages' current addresses. Keep the four apex A records and the www CNAME:

| Type | Name (host) | Value | TTL |
|---|---|---|---|
| A | @ | 185.199.108.153 | 1 hour (3600) |
| A | @ | 185.199.109.153 | 1 hour (3600) |
| A | @ | 185.199.110.153 | 1 hour (3600) |
| A | @ | 185.199.111.153 | 1 hour (3600) |
| CNAME | www | cornishlikeadam.github.io | 1 hour (3600) |

Rules:

- **Delete** any other `@` A record (old hosting, parking, or a GoDaddy default) — two different apex targets will fight.
- **Keep** any existing MX/TXT records for email. Only the `@` A records and the `www` CNAME change.
- If a `www` record of another type exists, delete it first (a name can only have one type).
- Save. Propagation is usually minutes, sometimes a few hours.

## Repo side (done by the build)

- `tools/static.mjs` writes `dist/CNAME` containing `yourhealthyheartmatters.com`.
- The `gh-pages` branch is the published copy. GitHub Pages picks the domain up from the CNAME file.
- Links in the preview are relative, so the site works at the root of the domain and under github.io alike.

## After DNS saves

1. Wait for the Pages build to finish (`built`), then open https://yourhealthyheartmatters.com/ .
2. If it shows a certificate warning, wait: GitHub issues the HTTPS certificate once DNS resolves, then turn on **Enforce HTTPS** in the repo's Pages settings.
3. Check: home page, `/emergency/`, and that `www.yourhealthyheartmatters.com` redirects to the main domain.

## What this does not do

- The real site (Veola's desk, messages, meetings, watch rooms) still runs locally on `node server.js`. The domain serves the preview.
- If the domain later points at a real Node host instead, remove the CNAME file from `gh-pages` so GitHub stops claiming the domain.
