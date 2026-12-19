# Arcane Chat — Frontend

English · [Русский](README.ru.md)

> Telegram Web–inspired SPA client for Arcane Chat built with React 19, strict TypeScript, Vite 7, and Tailwind CSS v4 under Feature-Sliced Design (FSD), packaged into an unprivileged nginx container for same-origin deployment behind Gateway API.

![React](https://img.shields.io/badge/React%2019-087EA4?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript%205.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite%207-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%20v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest%203-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![nginx](https://img.shields.io/badge/nginx%201.28-009639?style=flat-square&logo=nginx&logoColor=white)

Part of the **Arcane Chat** ecosystem: [Cluster](https://github.com/D1sordxr/arcane-cluster) · [Contracts](https://github.com/D1sordxr/arcane-chat-contracts) · [Backend](https://github.com/D1sordxr/arcane-chat-backend) · **Frontend** · [Deploy](https://github.com/D1sordxr/arcane-chat-deploy)

## Stack

- **React 19.2** + **TypeScript 5.9** (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Vite 7.1** (dev server on port `3000`) + **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7** — routes `/login`, `/register`, `/`, `/chat/:chatId`
- **TanStack Query v5** — caching for session, user list, chats, and cursor-paginated message history
- **Zustand v5** — client and realtime state (active chat, unread counters, pending messages, WebSocket status, theme)
- **Lucide React** — icons
- **Vitest 3** — unit tests (6 test suites, 23 tests under `src/`)
- **ESLint 9** (flat config) — checks TypeScript, React Hooks, React Refresh, and FSD layer / Public API boundaries

## Architecture (FSD)

Imports flow strictly top-down (`app` → `pages` → `widgets` → `features` → `entities` → `shared`). Cross-slice imports are allowed only through each slice's `index.ts` (Public API), enforced by [eslint.config.js](eslint.config.js). Path alias `@/*` resolves to `src/*`.

```text
src/
├── app/         # App, providers (Query, Theme, Realtime/WS), AuthGuard, routing, design tokens
├── pages/       # login, register, messenger
├── widgets/     # chat-sidebar, chat-window (feed + composer), chat-info-drawer
├── features/    # auth, create-chat, add-member, send-message, record-voice, search-chats, toggle-theme
├── entities/    # session, user, chat, message (models, REST/WS mappers, merge, UI)
└── shared/      # config, lib, api (REST client and error parser), ws (WS client), ui
```

API types in [src/shared/api/types.ts](src/shared/api/types.ts) are currently hand-written to match [arcane-chat-contracts](https://github.com/D1sordxr/arcane-chat-contracts).

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080` | Base URL for the `grpc-gateway` HTTP server (`api`). Set to `""` for same-origin `/v1/...` requests behind Gateway API / Ingress. |
| `VITE_WS_URL` | `ws://localhost:8081/ws` | WebSocket server URL (`ws-server`). When set to `""`, derived automatically from `window.location` as `ws(s)://<host>/ws`. |
| `VITE_MEDIA_BASE_URL` | `""` | Base URL for playing voice messages by `object_key` (freshly sent messages in the current session play from a local `blob:` cache). Accepts an absolute URL or a leading `:port/path` (e.g. `":8443/voices"`), which `resolveMediaBaseUrl` in [src/shared/config/env.ts](src/shared/config/env.ts) resolves at runtime to `${window.location.protocol}//${window.location.hostname}:8443/voices`. |

Authentication uses an `HttpOnly` `jwt` cookie (`credentials: 'include'`); no token is stored in `localStorage`.

## Status

- Text messaging, auth, chat creation, member management, chat search, theme switching, and voice messages (recording, direct CORS `PUT` upload, and playback via MinIO `:8443`) are deployed and verified behind Gateway API via [arcane-chat-deploy](https://github.com/D1sordxr/arcane-chat-deploy).

## Commands

```bash
npm install
npm run dev         # start dev server at http://localhost:3000
npm run lint        # ESLint (including FSD layer and Public API rules)
npm test            # run unit tests once (vitest run)
npm run test:watch  # run unit tests in watch mode
npm run build       # type-check (tsc -b) and production build
npm run preview     # preview production build
```

## Container & CI

- **[Dockerfile](Dockerfile):** multi-stage build (`node:22-alpine` → `nginxinc/nginx-unprivileged:1.28-alpine`, `USER 101:101`). Bakes `VITE_API_URL=""`, `VITE_WS_URL=""`, and `VITE_MEDIA_BASE_URL=":8443/voices"` so the image stays environment-agnostic (no tailnet hostname baked in) while resolving voice media on `:8443/voices` at runtime.
- **[nginx.conf](nginx.conf):** exposes two ports:
  - **`:8080`** — serves static assets (`immutable` cache on `/assets/`, `no-cache` on `/index.html`), SPA fallback to `/index.html`, and returns `404` for `= /healthz`.
  - **`:8081`** — pod-internal listener returning `200 ok` on `= /healthz` for Kubernetes probes (not exposed through `Service/frontend`).
- **[images.yml](.github/workflows/images.yml):** runs on pushes to `main` (ignoring `*.md`-only changes), `v*` tags, and manual dispatch. Builds (`npm ci && npm run build`) and pushes `ghcr.io/d1sordxr/arcane-chat-frontend` (`linux/amd64`) to private `ghcr.io` with tags `sha-<7>`, `<semver>`, and `latest` (on `main`).
- **[ci.yml](.github/workflows/ci.yml):** runs on pushes to `main` and pull requests (Node `22`): `npm ci`, `npm run lint`, `npm test`, and `npm run build`.

## License

MIT, see [LICENSE](LICENSE).
