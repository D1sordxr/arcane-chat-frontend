# Arcane Chat Frontend

Веб-клиент для **Arcane Chat** на React 19, TypeScript (strict), Vite 7 и Tailwind CSS v4, построенный по архитектуре **Feature-Sliced Design (FSD)** с интерфейсом в стиле Telegram Web.

## Стек

- **React 19** + **TypeScript** (`strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly`)
- **Vite 7** (dev-сервер на порту `3000`) + **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router v7** — маршруты `/login`, `/register`, `/`, `/chat/:chatId`
- **TanStack Query v5** — кэширование сессии, списка пользователей, чатов и курсорной истории сообщений
- **Zustand v5** — клиентское и realtime-состояние (активный чат, unread-счётчики, pending-сообщения, статус WS, тема)
- **Lucide React** — иконки
- **Vitest** — юнит-тесты
- **ESLint 9** (flat config) — проверка TypeScript, React Hooks, React Refresh и границ слоёв / Public API в FSD

## Архитектура (FSD)

Импорты идут строго сверху вниз (`app` → `pages` → `widgets` → `features` → `entities` → `shared`), взаимодействие между слайсами — только через их `index.ts` (Public API). Настроен алиас `@/*` → `src/*`.

```text
src/
├── app/         # App, провайдеры (Query, Theme, Realtime/WS), AuthGuard, роутинг, дизайн-токены
├── pages/       # login, register, messenger
├── widgets/     # chat-sidebar, chat-window (лента + композер), chat-info-drawer
├── features/    # auth, create-chat, add-member, send-message, record-voice, search-chats, toggle-theme
├── entities/    # session, user, chat, message (модели, REST/WS мапперы, merge, UI)
└── shared/      # config, lib, api (REST-клиент и парсер ошибок), ws (WS-клиент), ui
```

## Переменные окружения

| Переменная | По умолчанию | Описание |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8080` | Базовый URL HTTP `grpc-gateway` (`api`). Можно задать `""` для same-origin запросов `/v1/...` за Ingress. |
| `VITE_WS_URL` | `ws://localhost:8081/ws` | URL WebSocket-сервера (`ws-server`). Если задать `""`, вычисляется автоматически из `window.location` как `ws(s)://<host>/ws`. |
| `VITE_MEDIA_BASE_URL` | `""` | Опциональный базовый URL для воспроизведения голосовых сообщений по `object_key` (свежеотправленные в текущей сессии воспроизводятся из локального `blob:` кэша). |

Аутентификация работает через `HttpOnly` cookie `jwt` (`credentials: 'include'`), токен в `localStorage` не сохраняется.

## Команды

```bash
npm install
npm run dev       # запуск на http://localhost:3000
npm run lint      # ESLint (включая проверку FSD-границ)
npm test          # запуск юнит-тестов (Vitest)
npm run build     # проверка типов (tsc -b) и production-сборка
npm run preview   # предпросмотр production-сборки
```

## Проверка

Перед коммитом убедитесь, что `npm run lint`, `npm test` и `npm run build` завершаются без ошибок и предупреждений.
