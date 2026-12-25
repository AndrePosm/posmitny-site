# posmitny.com

The personal site of André Posmitny, product engineer.
Live at [posmitny.com](https://posmitny.com).

## What is inside

- **Work** (`/`): introduction, projects, experience and contact, over a drawn landscape that follows the time of day.
- **Me** (`/me`): one day on Fuerteventura in photographs.
- **Photo editor** (`/fun/photo-editor`): styles, crop, tone and skin smoothing. Photos are edited in the browser and never uploaded. Skin smoothing downloads its face model from jsDelivr and Google the first time it is used.

## Stack

Next.js (App Router), React and TypeScript, with plain CSS. No UI library and no backend.
Hosted on Vercel, with Vercel Analytics.

## Architecture

| Path | What lives there |
|---|---|
| `src/app/` | Routes, metadata, sitemap and robots. `(site)` holds the pages with the common header and footer, `(darkroom)` the full-screen editor. |
| `src/content/` | Shared copy, photo captions and links. Some page text still lives in the components. |
| `src/lib/modes.ts` | Time-of-day modes: dawn, midday, golden hour, storm and night. One source for the landscape and the colours of the page. |
| `src/components/scene/` | The landscape, drawn on a canvas. |
| `src/components/fun/` | The photo editor. The heavy part of skin smoothing and the JPEG export run in web workers where the browser supports it. |

Exported JPEGs carry no EXIF data, so a photo does not reveal where it was taken.

## Run it

Needs Node 24.

```bash
npm install
npm run dev
```

The same checks as in CI:

```bash
npm run typecheck
npm run build
```

## From an idea to production

```mermaid
flowchart LR
  F["feat/… or fix/…<br>preview for every branch"] -->|pull request| D["develop<br>staging.posmitny.com"]
  D -->|pull request| M["main<br>posmitny.com"]
```

1. Branch from `develop`. Vercel builds a preview for every push.
2. Open a pull request into `develop`. GitHub Actions installs from the lockfile, checks the types and makes a production build. The check must pass before merging.
3. After the merge the change is on staging, together with everything else that is waiting for release.
4. A pull request from `develop` into `main` releases it. Use a merge commit here, so the two branches keep a common history.

`main` and `develop` take changes only through pull requests. Staging and previews need a Vercel login and are closed to search engines.
