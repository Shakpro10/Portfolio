# Shakiru Sikiru — AI Engineering Portfolio

**A fast, framework-free portfolio for an AI engineer working across computer vision, agentic AI and MLOps, with a streaming chat widget connected to a retrieval-grounded "Digital Twin" agent.** Plain HTML, CSS and vanilla JavaScript: no frontend build step, no runtime dependencies, and no secrets in the browser.

[![CI](https://github.com/Shakpro10/shakiru-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/Shakpro10/shakiru-portfolio/actions/workflows/ci.yml)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=black)
![Build step](https://img.shields.io/badge/build%20step-none-2ea44f)
![Hosting](https://img.shields.io/badge/hosted%20on-Vercel-000000?logo=vercel&logoColor=white)

**Live site:** [https://shakirusikiru-space.vercel.app](https://shakirusikiru-space.vercel.app)  ·  **Backend:** [Digital Twin](https://github.com/Shakpro10/Digital_Twin)  ·  **Résumé:** `website/assets/Shakiru-Sikiru-CV.pdf`

<!--
  Add a hero screenshot once the site is live, for example:
  ![Portfolio preview](docs/images/hero-dark.png)
-->

---

## Table of contents

- [Shakiru Sikiru — AI Engineering Portfolio](#shakiru-sikiru--ai-engineering-portfolio)
  - [Table of contents](#table-of-contents)
  - [Overview](#overview)
  - [Highlights](#highlights)
  - [Site sections](#site-sections)
  - [Architecture](#architecture)
  - [Digital Twin chat integration](#digital-twin-chat-integration)
  - [Technology](#technology)
  - [Project structure](#project-structure)
  - [Getting started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [1. Clone](#1-clone)
    - [2. Serve `website/` from the root of an origin](#2-serve-website-from-the-root-of-an-origin)
    - [3. Connect a local backend (optional)](#3-connect-a-local-backend-optional)
  - [Configuration and customization](#configuration-and-customization)
    - [What to edit](#what-to-edit)
    - [Production API URL](#production-api-url)
    - [Browser storage used](#browser-storage-used)
    - [Adding real media and credentials](#adding-real-media-and-credentials)
  - [Quality checks and CI](#quality-checks-and-ci)
  - [Deployment](#deployment)
  - [Post-deployment verification](#post-deployment-verification)
  - [Security and privacy](#security-and-privacy)
  - [Performance and accessibility](#performance-and-accessibility)
  - [Troubleshooting](#troubleshooting)
  - [Roadmap](#roadmap)
  - [Content accuracy](#content-accuracy)
  - [License](#license)
  - [Contact](#contact)

---

## Overview

This repository contains the source of my personal portfolio: a single-page, responsive site that presents my work in computer vision, agentic AI and production ML, together with an **"Ask my digital twin"** chat widget. The widget streams answers from a separately hosted FastAPI agent that retrieves from my CV, project notes and public GitHub activity, so visitors can ask questions instead of only reading.

The site is deliberately simple to operate:

- **Static by design.** `website/` is plain files served by a CDN. There is nothing to build, compile or bundle.
- **Secrets stay on the server.** The browser only knows the public URL of the chat API. Model, vector-database and GitHub credentials live in the backend's environment.
- **Progressive and resilient.** Content stays visible without JavaScript-driven animation, the preloader can never trap a visitor, and the chat degrades gracefully when the backend is asleep or unconfigured.
- **Honest content.** Proprietary work is labelled as proprietary, and credentials link to their issuer's verification page where one exists.

> **Project status:** Production-ready front end. The chat experience depends on the separately deployed Digital Twin API, its vector store and the configured model provider. See [Deployment](#deployment) for the free-tier trade-offs.

## Highlights

**Design and interaction**
- Light and dark themes with a persisted preference (defaults to the visitor's system setting).
- Branded preloader with real loading progress, a minimum display time and a hard time limit.
- Scroll-reveal animations, hover lighting, animated card borders and a typed "stack in code" illustration, all disabled or made static under `prefers-reduced-motion`.
- Interactive skills map with tabs on desktop and a slide-in detail view on mobile (≤ 680 px).
- Section-aware navigation that highlights the section in view, with a slide-in drawer below 900 px.
- Skeleton shimmer for lazily loaded images and video.

**Media**
- Looping, muted demo preview that plays only while on screen; a modal plays the full video with sound and supports fullscreen.
- "System snapshots" carousel with 12 slides that auto-advances and pauses on hover, on keyboard focus and while the tab is hidden.
- Résumé download from the header, About section and Contact section.

**Digital Twin chat widget**
- Real-time token streaming over Server-Sent Events using `fetch` and a stream reader (no `EventSource`, so `POST` bodies work).
- Stop button that aborts the in-flight request, and a restart control that clears local state and asks the server to delete the session.
- Copy, edit and resend on user messages, with the superseded answer and later turns replaced in place.
- Multi-turn context through a session ID kept in `sessionStorage` for the tab's lifetime.
- Lightweight built-in Markdown renderer that builds DOM nodes and never injects raw HTML.
- Three-dot typing indicator, starter questions and a data-handling notice.

**Engineering quality**
- Zero runtime dependencies; CSS and JavaScript are hand-written and framework-free.
- GitHub Actions quality gate that validates syntax, HTML, asset references, anchors, the production API URL and accidental secrets before anything reaches `main`.
- Security headers configured in `vercel.json`.

## Site sections

| # | Section | Anchor | What it contains |
|---|---|---|---|
| — | Hero | `#home` | Positioning statement, primary calls to action, animated "perception → reasoning → deployment" visual |
| — | Intro strip | n/a | Strip listing the focus areas: computer vision, agentic AI, machine learning, MLOps and software development |
| 01 | About | `#about` | Background, current role, portrait and quick links |
| 02 | Expertise | `#expertise` | Four capability cards, the "stack in code" illustration and the interactive skills map across 13 disciplines |
| 03 | Selected work | `#work` | ProSight (proprietary), DeepResearcher, Digital Twin, MedScan and Weapons Detection |
| 04 | Experience | `#experience` | Roles at Proforce Intelligence Systems, Justrite Super Store and SONIK360, plus education |
| 05 | Credentials | `#credentials` | Six certificates and badges with verification or certificate links |
| 06 | Media and field notes | `#media` | Demo video, portrait and the system-snapshots carousel |
| 07 | How I work | n/a | Problem → build and evaluate → deploy → iterate |
| — | Digital Twin call to action | n/a | Entry point to the chat widget |
| 08 | Contact | `#contact` | Email, LinkedIn, GitHub and résumé |

## Architecture

```text
┌────────────────────────────┐   GET (HTML, CSS, JS, assets)  ┌────────────────────────────────┐
│ Visitor's browser          │◄───────────────────────────────│ Vercel                         │
│ static site + chat widget  │                                │ static hosting · CDN · HTTPS   │
└─────────────┬──────────────┘                                │ security headers (vercel.json) │
              │                                               └────────────────────────────────┘
              │ POST   /v1/chat            → Server-Sent Events stream
              │ DELETE /v1/sessions/{id}   → on "restart chat"
              ▼
┌────────────────────────────┐        ┌────────────────────────────┐
│ Digital Twin API           │───────►│ Qdrant Cloud               │
│ FastAPI · LangChain agent  │        │ hybrid RAG knowledge base  │
│ separate repo and host     │        └────────────────────────────┘
│                            │───────►  NVIDIA-hosted language models
└────────────────────────────┘───────►  GitHub (read-only public tools)
```

The website and the agent are **independently deployed**. The site is a pure static client: it can be redeployed without touching the backend, and the backend can change without rebuilding the site as long as the chat contract below is preserved.

## Digital Twin chat integration

The widget talks to the existing [Digital Twin](https://github.com/Shakpro10/Digital_Twin) API. Only the API's public origin is configured in the browser (`website/config.js`).

**Requests made by the browser**

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/v1/chat` | Sends `{ "message": "...", "session_id": "..." }` and reads a Server-Sent Events stream |
| `DELETE` | `/v1/sessions/{session_id}` | Best-effort cleanup when the visitor restarts the chat |

**Server-Sent Events handled**

| Event | Payload | Client behaviour |
|---|---|---|
| `session` | `{"session_id": "..."}` | Stores the ID in `sessionStorage` so follow-ups share context |
| `tool` | Tool name and status | Keeps the typing indicator visible instead of exposing internal tool labels |
| `reset` | `{}` | Clears streamed text for the turn if the model emitted a preamble before calling a tool |
| `token` | `{"text": "..."}` | Appends text and re-renders Markdown safely |
| `done` | Metadata | Marks the answer complete and re-enables input |
| `error` | `{"message": "..."}` | Displays the error |

**Backend requirements for production**

- `CORS_ORIGINS` must list every exact frontend origin: custom domain, `www` variant and, while testing, the `*.vercel.app` URL. Wildcards are not appropriate for a public API.
- CORS must allow the `POST` and `DELETE` methods and the `Content-Type` request header. The JSON `Content-Type` triggers a preflight request, and a `DELETE` blocked by CORS fails silently (restart still works locally but the server session is not removed).
- `/readyz` should return `{"status":"ready"}` before the site goes live.
- `TRUST_PROXY=true` only when the API sits behind a proxy you control, such as the host's managed proxy.

The backend variable checklist is in [`deployment/backend-env.example`](deployment/backend-env.example). It contains placeholders only.

## Technology

| Area | Choice | Notes |
|---|---|---|
| Markup | HTML5 | Single `index.html` with semantic sections, ARIA labels and Open Graph basics |
| Styling | CSS3 | Custom properties for light and dark themes, grid and flexbox layout, responsive breakpoints, `prefers-reduced-motion` support |
| Behaviour | Vanilla JavaScript | Independent modules in `app.js`, `preloader.js` and `skeletons.js`; no framework, no bundler |
| Typography | Google Fonts | DM Sans, DM Mono and Manrope, loaded with `preconnect` and `display=swap` |
| Hosting | Vercel | Git-based deployments, preview URLs, custom domains and HTTPS |
| Headers and routing | `vercel.json` | Clean URLs, no trailing slash, security headers, asset caching |
| CI | GitHub Actions | Syntax, HTML lint, asset integrity and secret checks; Dependabot keeps actions current |
| Tooling | Node.js ≥ 20 | Used only by CI and the local check script, never by the site itself |

## Project structure

```text
shakiru-portfolio/
├── .github/
│   ├── workflows/
│   │   └── ci.yml                   # "Validate site" quality gate
│   ├── scripts/
│   │   └── check-site.mjs           # Dependency-free integrity and secret checks
│   ├── linters/
│   │   └── .htmlhintrc              # HTML lint rules
│   └── dependabot.yml               # Monthly GitHub Actions updates
├── deployment/
│   ├── DEPLOYMENT.md                # Full hosting guide: Vercel, domain, Qdrant, backend
│   └── backend-env.example          # Environment checklist for the Digital Twin API (placeholders)
├── website/                         # ← everything Vercel serves
│   ├── index.html                   # All content and markup
│   ├── styles.css                   # Design system, themes, layout, animation
│   ├── loading.css                  # Preloader and skeleton styles
│   ├── app.js                       # Theme, navigation, skills map, chat widget, media, carousel
│   ├── preloader.js                 # Splash screen with progress and a hard timeout
│   ├── skeletons.js                 # Shimmer placeholders for lazy media
│   ├── config.js                    # Chat API base URL (dev auto-detect + production)
│   ├── vercel.json                  # Headers, clean URLs, caching
│   ├── robots.txt
│   └── assets/
│       ├── favicon.svg
│       ├── Shakiru-Sikiru-CV.pdf
│       ├── shakiru-portrait-*.{jpg,webp}
│       ├── dark-background-fade.webp
│       ├── light-background-fade.webp
│       ├── video_demo.mp4
│       ├── credentials/             # Certificate and badge images (.webp)
│       └── snapshots/               # snapshot-01.png … snapshot-12.png
├── CHANGELOG-IMPLEMENTATION.md      # Running log of UI and behaviour changes
├── .gitignore
└── README.md
```

## Getting started

### Prerequisites

- Any static file server (Python 3 or Node.js is enough).
- Optional: a running instance of the [Digital Twin](https://github.com/Shakpro10/Digital_Twin) API on port `8000` to test the chat widget locally.

### 1. Clone

```bash
git clone https://github.com/Shakpro10/Portfolio.git
cd Portfolio
```

### 2. Serve `website/` from the root of an origin

The site uses root-absolute URLs such as `/styles.css` and `/assets/...`, so it must be served **from the root of its origin**, not from a sub-path, and never opened as a `file://` URL (browsers block the chat request from that origin).

```bash
cd website

# Option A: Python
python -m http.server 3000 --bind 0.0.0.0

# Option B: Node.js
npx serve -l tcp://0.0.0.0:3000
```

Open `http://localhost:3000`.

### 3. Connect a local backend (optional)

`config.js` detects local development automatically. On `localhost`, `127.0.0.1` and private LAN addresses (`192.168.x.x`, `10.x.x.x`, `172.16–31.x.x`) it targets `http://<current-host>:8000`, so the same code works on your laptop and on a phone on the same network.

In the backend's `.env`, allow the origins you test from, then restart it:

```dotenv
CORS_ORIGINS=http://localhost:3000,http://<your-lan-ip>:3000
```

Confirm the backend is ready before testing the widget:

```bash
curl http://127.0.0.1:8000/readyz   # {"status":"ready"}
```

If no backend is running, the rest of the site works normally; only the chat will report a connection problem.

## Configuration and customization

### What to edit

| To change… | Edit |
|---|---|
| Production chat API URL | `website/config.js` → the non-development `TWIN_API_BASE` value |
| Copy, projects, experience, credentials, links | `website/index.html` |
| Colours, spacing, typography, animation | `website/styles.css` (theme tokens are CSS custom properties) |
| Preloader or skeleton behaviour | `website/preloader.js`, `website/skeletons.js`, `website/loading.css` |
| Security headers and caching | `website/vercel.json` |
| Résumé | Replace `website/assets/Shakiru-Sikiru-CV.pdf` (keep the filename, or update the links) |
| Backend knowledge | `knowledge/` in the Digital Twin repository, then re-index it |

### Production API URL

```js
// website/config.js (production branch)
window.TWIN_API_BASE = "https://YOUR-API-HOST";
```

Use the **origin only**: `https`, no path and no trailing slash. The CI check enforces this. Never place API keys here; anything in this folder is public.

> The widget shows a "not configured" notice only when the value is **empty**. A leftover placeholder URL is non-empty, so the widget would try to reach it and fail. CI rejects the placeholder to prevent exactly that.

### Browser storage used

| Key | Storage | Purpose |
|---|---|---|
| `shakiru_portfolio_theme` | `localStorage` | Remembers light or dark mode |
| `shakiru_twin_session` | `sessionStorage` | Keeps the chat session for the current tab |
| `pl_seen` | `sessionStorage` | Shortens the preloader on repeat loads in a tab |

No cookies are set, and there is no analytics or tracking script.

### Adding real media and credentials

- Keep public media in `website/assets/` and reference it with root-absolute paths.
- Publish only material cleared for release: no internal footage, customer information, credentials or proprietary product details.
- Give every meaningful image alt text (CI fails on `<img>` without `alt`).
- Add a credential only if you can link to a verification page or a public certificate. Remove cards you cannot verify.
- Prefer compressed WebP or AVIF images and a compressed MP4. GitHub warns above 50 MB per file and rejects files above 100 MB.
- **Paths are case-sensitive in production** (Linux). `Shakiru-Sikiru-CV.pdf` and `shakiru-sikiru-cv.pdf` are different files on Vercel even if Windows treats them as the same.

## Quality checks and CI

There is no build to run, so CI is a fast **validation gate**. It does not deploy: Vercel's Git integration already deploys `main` to production and creates a preview URL for every pull request.

| Check | What it catches |
|---|---|
| `node --check` on every `website/*.js` | Syntax errors that would break the page at runtime |
| HTMLHint (`.github/linters/.htmlhintrc`) | Unclosed or mismatched tags, duplicate attributes, missing `alt` or `<title>` |
| Asset and reference integrity | Any `src`, `href`, `poster`, `srcset`, CSS `url()` or `"/assets/..."` string in JS that points to a missing file |
| Anchors, ids and alt text | Dead `#section` links, duplicate ids, `<img>` without `alt` |
| Head metadata | Missing `<title>`, description, viewport or `lang` (warns on missing `og:image` and canonical link) |
| `config.js` production URL | Empty value, placeholder, `http://`, path or trailing slash in `TWIN_API_BASE` |
| Secret scan | NVIDIA, GitHub, AWS, Google and OpenAI-style keys, private keys, tracked `.env` files |
| File size | Files GitHub warns about (> 50 MB) or rejects (> 100 MB) |
| `vercel.json` | Valid JSON and well-formed header rules |

Run the same checks locally from the repository root (Node.js ≥ 20):

```bash
for f in website/*.js; do node --check "$f"; done
npx --yes htmlhint@1.9.2 --config .github/linters/.htmlhintrc website/index.html
node .github/scripts/check-site.mjs website
```

**Make it a real gate:** in GitHub → *Settings → Branches → Add branch protection rule* for `main`, enable *Require status checks to pass before merging* and select **Validate site**. Because Vercel deploys production from `main`, a failing check then blocks the change before it ships.

> The workflow intentionally has no `paths:` filter. A required check that is skipped by a path filter stays pending and blocks merging.

If you push only the contents of `website/` to a repository root, set `SITE_DIR: "."` in `.github/workflows/ci.yml`.

## Deployment

The full walkthrough, including domain purchase, Qdrant Cloud and the backend, is in [`deployment/DEPLOYMENT.md`](deployment/DEPLOYMENT.md). The short version:

1. **Deploy the Digital Twin API** (Docker on Render or any host with enough RAM) with a persistent [Qdrant Cloud](https://cloud.qdrant.io/) collection. Check that `/healthz` and `/readyz` respond.
2. **Set the production API URL** in `website/config.js`, commit and push.
3. **Import the repository in Vercel** with these settings:

   | Setting | Value |
   |---|---|
   | Framework Preset | Other |
   | Root Directory | `website` |
   | Build Command | empty |
   | Output Directory | empty |
   | Install Command | empty |

   No environment variables are required for the site.
4. **Test on the `*.vercel.app` URL.** Add that origin to the backend's `CORS_ORIGINS` while testing.
5. **Attach the custom domain** in *Project → Settings → Domains*, choose one canonical host and redirect the other, then update the backend's `CORS_ORIGINS` and `WEBSITE_URL`.
6. **Protect `main`** with the CI check described above.

Every later push to `main` deploys automatically; every pull request gets its own preview URL.

> **Free-tier notes:** Vercel's Hobby plan is for personal, non-commercial use, which suits a personal portfolio; check the current fair-use terms if the site starts to promote paid services. Free backend instances can sleep when idle and may take around a minute to wake, so the first chat message after inactivity can be slow. That is acceptable for a demonstration but not an availability guarantee.

## Post-deployment verification

Replace the placeholders and run:

```bash
# 1. Static site responds over HTTPS with the expected security headers
curl -sI https://YOUR-DOMAIN | grep -iE "^(HTTP|strict-transport|x-content-type|x-frame|referrer-policy|permissions-policy)"

# 2. Backend is up and its knowledge base is populated
curl -s https://YOUR-API-HOST/healthz
curl -s https://YOUR-API-HOST/readyz

# 3. CORS preflight from the production origin succeeds for POST
curl -si -X OPTIONS https://YOUR-API-HOST/v1/chat \
  -H "Origin: https://YOUR-DOMAIN" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type" | grep -i "^access-control"

# 4. Same check for DELETE (used by "restart chat")
curl -si -X OPTIONS https://YOUR-API-HOST/v1/sessions/test \
  -H "Origin: https://YOUR-DOMAIN" \
  -H "Access-Control-Request-Method: DELETE" | grep -i "^access-control"
```

Then, in a browser:

- [ ] Theme toggle works and persists after a reload.
- [ ] Résumé downloads and every credential link resolves.
- [ ] The demo video and the snapshots carousel load.
- [ ] The chat streams an answer, and a second question reuses the same session.
- [ ] Stop, restart, copy and edit-and-resend behave correctly.
- [ ] Navigation works by keyboard and on a mobile viewport.
- [ ] The first chat after the backend has been idle shows a loading state rather than failing.

## Security and privacy

- **No secrets in the client.** NVIDIA, Qdrant and GitHub credentials exist only in the backend environment. CI blocks commits that match known key formats or include `.env` files.
- **Security headers** (via `vercel.json`): `Strict-Transport-Security` (including subdomains and preload), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` and a restrictive `Permissions-Policy` for camera, microphone and geolocation.
- **Safe rendering.** Streamed model output is rendered by a small Markdown renderer that creates DOM nodes and never injects raw HTML.
- **Backend hardening** (documented in the backend repository): input validation, prompt-injection filtering, per-client rate limits, a daily cap and bounded tool calls. Treat these as defence in depth.
- **Privacy.** There are no cookies and no analytics. The only third-party request from the page is Google Fonts. Chat messages are processed by hosted AI services, and the widget tells visitors not to share sensitive personal information.
- **HSTS preload.** The header includes `preload` and `includeSubDomains`. Only submit the domain to the browser preload list once every subdomain you operate serves HTTPS.

If a credential is ever committed, treat it as exposed: revoke and rotate it, then remove it from history. Deleting it in a later commit is not enough.

## Performance and accessibility

**Performance**
- No framework, bundler or runtime dependency; the page scripts are small, and `app.js` and `skeletons.js` load with `defer`.
- Below-the-fold images use `loading="lazy"`; the full demo video uses `preload="none"` and loads on demand.
- The video preview plays only while visible and is paused while the modal is open.
- Assets are cached for a day with `stale-while-revalidate`.
- The preloader enforces a minimum display time and a 7-second ceiling so it cannot block content.

**Accessibility**
- Semantic landmarks, labelled navigation, `aria-expanded` and `aria-controls` on the menu, `aria-live` regions for loading and chat status, and an `aria-modal` dialog for video.
- Descriptive `alt` text on images, enforced in CI.
- Keyboard support: `Esc` closes the mobile menu, the chat panel and the video modal; `Enter` sends a message and `Shift+Enter` adds a new line.
- `prefers-reduced-motion` disables scroll reveals and shows animated code illustrations statically.
- Text sizes of 11 px or larger for the smallest labels, with theme-specific contrast tuning for light mode.

Known gaps are listed in the [roadmap](#roadmap).

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Styles or scripts return 404 locally | The site is served from a sub-path or the wrong directory. Serve `website/` so that `/styles.css` resolves. |
| Page looks unstyled or empty on Vercel | *Root Directory* is not `website`, or the deployment is built from the repository root. Fix the project setting and redeploy. |
| Images, video or résumé 404 in production only | Case mismatch in a filename, or the asset was never committed (check `.gitignore` and `git status`). CI reports missing files. |
| Chat says the API is not configured | `TWIN_API_BASE` is empty. Set the production URL in `config.js`. |
| Chat fails immediately after deploy | `TWIN_API_BASE` still has the placeholder, the backend is down, or the URL has a path or trailing slash. |
| Browser console shows a CORS error | The page's exact origin is missing from the backend's `CORS_ORIGINS`, or `POST`/`DELETE`/`Content-Type` are not allowed. Include `https://`, the correct host and any `www` variant. |
| First chat message is very slow | A free backend instance is waking from sleep, or local embedding models are loading. Retry after a minute. |
| Restart works but the server session lingers | The `DELETE /v1/sessions/{id}` request is blocked by CORS or not implemented on the backend. |
| Chat works on `localhost` but not on a phone | Add `http://<your-lan-ip>:3000` to the backend's `CORS_ORIGINS`. |
| CI fails on `TWIN_API_BASE` | Replace the placeholder with the deployed `https://` API origin. |
| CI fails with a "Possible … key committed" error | Remove the secret, rotate it and purge it from history. |
| `git push` rejects a media file | The file exceeds GitHub's 100 MB limit. Compress it or host it externally. |

## Roadmap

Ideas for future improvement, not claims about current behaviour:

- Add an `og:image`, canonical URL, `twitter:card` metadata and a `sitemap.xml` for better link previews and search indexing (CI already warns about the first two).
- Add a "Skip to content" link and run a full keyboard and screen-reader pass.
- Define a Content-Security-Policy. Its `connect-src` must include the chat API origin and `font-src`/`style-src` must allow Google Fonts, or the fonts should be self-hosted first.
- Self-host the fonts to remove the only third-party request.
- Convert the PNG snapshots to WebP or AVIF with responsive sizes, and add a poster frame for the demo video.
- Add Lighthouse CI against preview deployments with performance and accessibility budgets.
- Add a privacy-friendly analytics option with a visible notice, if analytics are ever introduced.
- Add a post-deploy smoke test that checks the live site and the backend's CORS and readiness.

## Content accuracy

The portfolio content is based on my résumé and the Digital Twin knowledge base. **ProSight** is proprietary to Proforce Intelligence Systems and is presented as a confidential project: it has no public repository or demo link. Certificates and badges link to their issuer's verification page or a public certificate where available, and no credential is invented. If you spot an error, please open an issue or [contact me](#contact).

## License

© 2026 Shakiru Sikiru. All rights reserved.

The source is published so that recruiters and engineers can review how the site is built. The personal content, including text, résumé, photographs, certificates and project descriptions, may not be copied or reused without permission. If you would like to reuse part of the code, please get in touch.

## Contact

- **Email:** [shakpro69@gmail.com](mailto:shakpro69@gmail.com)
- **LinkedIn:** [linkedin.com/in/shankirushikiru](https://www.linkedin.com/in/shankirushikiru)
- **GitHub:** [github.com/Shakpro10](https://github.com/Shakpro10)
- **Website:** [https://shakirusikiru-space.vercel.app](https://shakirusikiru-space.vercel.app)

Built with plain HTML, CSS and JavaScript, hosted on Vercel, and powered at the edge of the page by the [Digital Twin](https://github.com/Shakpro10/Digital_Twin) agent: FastAPI, LangChain, Qdrant and NVIDIA-hosted models.
