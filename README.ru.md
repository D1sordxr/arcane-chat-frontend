# Arcane Chat — Frontend

[English](README.md) · Русский

> SPA веб-клиент для **Arcane Chat** в стиле Telegram Web на React 19, строгом TypeScript, Vite 7 и Tailwind CSS v4 по архитектуре Feature-Sliced Design (FSD), упакованный в непривилегированный контейнер nginx для same-origin деплоя за Gateway API.

![React](https://img.shields.io/badge/React%2019-087EA4?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript%205.9-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite%207-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS%20v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest%203-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![nginx](https://img.shields.io/badge/nginx%201.28-009639?style=flat-square&logo=nginx&logoColor=white)

Часть экосистемы **Arcane Chat**: [Cluster](https://github.com/D1sordxr/arcane-cluster) · [Contracts](https://github.com/D1sordxr/arcane-chat-contracts) · [Backend](https://github.com/D1sordxr/arcane-chat-backend) · **Frontend** · [Deploy](https://github.com/D1sordxr/arcane-chat-deploy)

## Стек

- **React 19.2** + **TypeScript 5.9** (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Vite 7.1** (dev-сервер на порту `3000`) + **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7** — маршруты `/login`, `/register`, `/`, `/chat/:chatId`
- **TanStack Query v5** — кэширование сессии, списка пользователей, чатов и курсорной истории сообщений
- **Zustand v5** — клиентское и realtime-состояние (активный чат, unread-счётчики, pending-сообщения, статус WS, тема)
- **Lucide React** — иконки
- **Vitest 3** — юнит-тесты (6 тестовых файлов, 23 теста в `src/`)
- **ESLint 9** (flat config) — проверка TypeScript, React Hooks, React Refresh и границ слоёв / Public API в FSD

## Архитектура (FSD)

Импорты идут строго сверху вниз (`app` → `pages` → `widgets` → `features` → `entities` → `shared`), взаимодействие между слайсами разрешено только через их `index.ts` (Public API) и контролируется в [eslint.config.js](eslint.config.js). Настроен алиас `@/*` → `src/*`.

```text
src/
├── app/         # App, провайдеры (Query, Theme, Realtime/WS), AuthGuard, роутинг, дизайн-токены
├── pages/       # login, register, messenger
├── widgets/     # chat-sidebar, chat-window (лента + композер), chat-info-drawer
├── features/    # auth, create-chat, add-member, send-message, record-voice, search-chats, toggle-theme
├── entities/    # session, user, chat, message (модели, REST/WS мапперы, merge, UI)
└── shared/      # config, lib, api (REST-клиент и парсер ошибок), ws (WS-клиент), ui
```

Типы API в [src/shared/api/types.ts](src/shared/api/types.ts) сейчас описаны вручную в соответствии с [arcane-chat-contracts](https://github.com/D1sordxr/arcane-chat-contracts).

## Переменные окружения

| Переменная | По умолчанию | Описание |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080` | Базовый URL HTTP `grpc-gateway` (`api`). Задайте `""` для same-origin запросов `/v1/...` за Gateway API / Ingress. |
| `VITE_WS_URL` | `ws://localhost:8081/ws` | URL WebSocket-сервера (`ws-server`). Если задать `""`, вычисляется автоматически из `window.location` как `ws(s)://<host>/ws`. |
| `VITE_MEDIA_BASE_URL` | `""` | Базовый URL для воспроизведения голосовых сообщений по `object_key` (свежеотправленные в текущей сессии воспроизводятся из локального `blob:`-кэша). Принимает абсолютный URL или относительный `:port/path` (например `":8443/voices"`), который `resolveMediaBaseUrl` в [src/shared/config/env.ts](src/shared/config/env.ts) разворачивает в рантайме в `${window.location.protocol}//${window.location.hostname}:8443/voices`. |

Аутентификация работает через `HttpOnly` cookie `jwt` (`credentials: 'include'`), токен в `localStorage` не сохраняется.

## Состояние

- Текстовые сообщения, авторизация, создание чатов, добавление участников, поиск чатов, переключение темы и голосовые сообщения (запись, прямая CORS-загрузка `PUT` и воспроизведение через MinIO `:8443`) развёрнуты и проверены за Gateway API через [arcane-chat-deploy](https://github.com/D1sordxr/arcane-chat-deploy).

## Команды

```bash
npm install
npm run dev         # запуск dev-сервера на http://localhost:3000
npm run lint        # ESLint (включая проверку FSD-границ и Public API)
npm test            # разовый запуск юнит-тестов (vitest run)
npm run test:watch  # юнит-тесты в watch-режиме
npm run build       # проверка типов (tsc -b) и production-сборка
npm run preview     # предпросмотр production-сборки
```

## Контейнер и CI

- **[Dockerfile](Dockerfile):** multi-stage сборка (`node:22-alpine` → `nginxinc/nginx-unprivileged:1.28-alpine`, `USER 101:101`). Впекает `VITE_API_URL=""`, `VITE_WS_URL=""` и `VITE_MEDIA_BASE_URL=":8443/voices"`, чтобы образ не зависел от окружения (без имени tailnet внутри), а голосовые в рантайме резолвились на `:8443/voices` текущего хоста.
- **[nginx.conf](nginx.conf):** слушает два порта:
  - **`:8080`** — статика (`immutable`-кэш на `/assets/`, `no-cache` на `/index.html`), SPA fallback на `/index.html` и явный `404` на `= /healthz`.
  - **`:8081`** — внутренний порт пода, отдаёт `200 ok` на `= /healthz` для проб Kubernetes (не публикуется через `Service/frontend`).
- **[images.yml](.github/workflows/images.yml):** запускается на push в `main` (игнорируя коммиты только с `*.md`), теги `v*` и вручную (`workflow_dispatch`). Собирает (`npm ci && npm run build`) и пушит `ghcr.io/d1sordxr/arcane-chat-frontend` (`linux/amd64`) в приватный `ghcr.io` с тегами `sha-<7>`, `<semver>` и `latest` (для `main`).
- **[ci.yml](.github/workflows/ci.yml):** запускается на push в `main` и pull request (Node `22`): `npm ci`, `npm run lint`, `npm test` и `npm run build`.

## Лицензия

MIT, см. [LICENSE](LICENSE).
