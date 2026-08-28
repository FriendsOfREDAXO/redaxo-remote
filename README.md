# REDAXO Remote

A standalone web app that remote-controls one or more [REDAXO](https://redaxo.org) CMS
instances through the [API AddOn](https://github.com/FriendsOfREDAXO/api) — no backend login
required, just a Bearer token. Built as a practical demonstration of what the API AddOn's
endpoints can do, and as an actually-usable multi-instance admin tool.

**Status: active development.** Core CRUD across all API AddOn resources works and has been
exercised against a real REDAXO instance; some areas (see *What it can't do yet*) are
intentionally out of scope for now.

> **This is a technical demonstration, for admins/maintainers only.** It holds real Bearer
> tokens for whatever REDAXO instances you add and puts full CRUD access to them behind a
> single shared app password with no per-user permissions of its own. Don't hand it to
> editors or anyone who shouldn't have unrestricted API access to those instances.

## What it is

- A **PHP backend** (`app/`) that manages multiple REDAXO instance profiles (name, URL,
  Bearer token) encrypted at rest, and proxies every API call server-to-server — this avoids
  CORS/mixed-content entirely and the instance tokens never reach the browser.
- A **vanilla JS frontend**, no build step, no framework. Each resource area is one page
  module (`app/assets/js/pages/*.js`) registered in `app/assets/js/pages/registry.js` — the
  whole point of the rewrite was making that registration the *only* thing a new page needs.
- The whole app sits behind a single shared app password (separate from any REDAXO login),
  since it holds real API tokens for real sites.

[`app/assets/js/pages/registry.js`](app/assets/js/pages/registry.js) is the single source of
truth for which pages exist — start there to see the current page list at a glance.

## Getting started

Point a webserver (PHP 8.2+, `curl` extension, ideally `sodium`) at `app/`, or for local
testing:

```bash
cd app && php -S 127.0.0.1:8791
```

Open it in a browser — with no `data/config.local.php` yet, `index.php` shows a setup
notice pointing at `install.php`. Open that instead: it asks for the app password once,
writes the hash to `data/config.local.php`, and **deletes itself** on success (it refuses to
run a second time once a config exists, so a stray leftover copy can't be used to reset the
password later).

Prefer doing it by hand instead? Skip `install.php` entirely:

```bash
cp app/config.local.php.example app/data/config.local.php
php -r "echo password_hash('your-password-here', PASSWORD_DEFAULT), PHP_EOL;"
# paste the hash into app/data/config.local.php
```

Either way, once configured: log in with your app password, add a REDAXO instance (URL + a
Bearer token created in that instance's backend under **API → Token**, scoped to whatever
you plan to use — e.g. `structure/*`, `media/*`), activate it, and go.

`data/secret.key` (the encryption key for stored instance tokens) is generated automatically
on first request — nothing to create by hand.

`.htaccess`-based protection for `app/data/` (which holds that key and the encrypted instance
store) only applies under real Apache — PHP's built-in server ignores `.htaccess`, so don't
rely on `php -S` for anything beyond local testing.

## What it can do

Every page maps directly to a group of API AddOn endpoints:

| Page | Covers |
|---|---|
| **Dashboard** | Quick counts + recent articles/media for the active instance |
| **Instances** | Add/edit/delete/activate REDAXO connections, test reachability (`GET /me`) |
| **Struktur** | Articles & categories: full CRUD, collapsible category tree navigation, a category's own start-article content is directly editable, slice CRUD with a form built from the target module's `input` template |
| **Medien** | File & category CRUD, metadata editing, simple upload and resumable **chunked upload** for large files (`media/upload/*`) |
| **Templates** | Full CRUD |
| **Module** | Full CRUD |
| **Benutzer** | Users + roles: CRUD, role assignment, role duplication |
| **Sprachen** | Language (clang) CRUD |
| **Metainfo-Felder** | Field-definition CRUD (`art_`/`cat_`/`med_`/`clang_` prefixes); values are edited inline from the owning resource (article, category, media, clang), not as a separate page |
| **API-Log** | Client-side log of every proxied call made this session (method, path, status, timing) |
| **Suche** | Fan-out search across articles, media, templates, modules, users |
| **API-Fähigkeiten** | Live self-report via `GET /api/me` — shows exactly what the active token's scopes allow, no hardcoded feature list |

Also: German/English UI (`app/assets/js/i18n.js`), all icons via vendored
[Lucide](https://lucide.dev) SVGs (no emoji, no CDN).

## What it can't do (yet)

- **No visual page builder.** Slice content is edited via plain structured forms only.
- **No REDAXO token management.** This app *consumes* a Bearer token; creating/scoping
  tokens still happens in the REDAXO backend under API → Token.
- **No system/addon/cache/error-log pages.** Nothing in the API AddOn backs these, so they
  were deliberately dropped from the old prototype rather than faked.
- **No per-user accounts inside the tool.** One shared app password, no roles/permissions
  layer of its own — REDAXO-side token scopes are the only permission boundary.
- **No automated tests.** Verified manually (PHP lint, JS syntax checks, and live exercising
  against a real instance) — there's no test suite to run.
- **Single browser tab at a time, effectively.** No live sync between multiple open tabs/
  sessions editing the same content; REDAXO's own conflict handling (or lack thereof) applies.
- Media picker/browse UI is functional but basic — no drag-drop reordering, no advanced
  filter UI beyond what the API's `filter[...]` params expose directly.

## Project layout

```
app/           # the actual app (see above)
README.md      # this file
LICENSE.md
```

## License

MIT — see [LICENSE.md](LICENSE.md).
