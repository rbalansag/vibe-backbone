# VibeBackbone Stacks

Quick options for what you can build. Use MVP for the fastest demo, then upgrade to Production.

## Web

### nextjs
- MVP (fastest): Next.js app, one feature/page, Tailwind + shadcn, mock data.
- Production: auth, database, tests, CI, error tracking, Docker/deploy.
- Inclusions: auth, database, payments, uploads, email, analytics, Sentry, ffmpeg/media.

### nuxt
- MVP: Nuxt app, one feature, mock data.
- Production: server API, auth, database, tests, CI, deploy.
- Inclusions: auth, database, uploads, analytics, Sentry.

### static-site
- MVP: one-page HTML/CSS/JS, no build.
- Production: optimized assets, form/backend hook, analytics, deploy.
- Inclusions: contact form, analytics, CMS/content files, image optimization.

## Mobile

### expo
- MVP: 1-2 screens, local state/mock API.
- Production: navigation, auth/API, secure storage, OTA updates, crash reporting, EAS build.
- Inclusions: auth, push notifications, camera/uploads, maps, offline storage, analytics.

### flutter
- MVP: one flow, local state, Material 3.
- Production: routing, auth/API, state management, CI, store release.
- Inclusions: auth, push notifications, maps, camera, offline DB, analytics.

## Native

### swiftui
- MVP: one screen, local data.
- Production: navigation, API, persistence, tests, TestFlight/App Store setup.
- Inclusions: auth, push, camera, CoreData/SQLite, analytics.

### compose
- MVP: one screen, local data.
- Production: navigation, API, persistence, tests, Play Store setup.
- Inclusions: auth, push, camera, Room DB, analytics.

## Backend

### node-api
- MVP: one endpoint + proof route, no DB.
- Production: DB, auth, validation, logging, tests, Docker, rate limits.
- Inclusions: Postgres, JWT auth, Redis/queue, uploads, email, OpenAPI.

### fastapi
- MVP: one endpoint + proof route, no DB.
- Production: DB/migrations, auth, workers, tests, Docker, observability.
- Inclusions: Postgres, JWT auth, Redis/Celery, uploads, ffmpeg/media, numpy/scipy/numba.

### python-script
- MVP: one script with clear output.
- Production: config/env, tests, packaging/scheduler, logs.
- Inclusions: ffmpeg, numpy, scipy, numba, pandas, requests/scraping.

### node-script
- MVP: one script/worker with clear output.
- Production: queue/cron, retries, logs, tests.
- Inclusions: Redis queue, HTTP client, ffmpeg, file processing.

### go
- MVP: one service/endpoint + proof route.
- Production: DB, auth, metrics/logs, Docker, CI.
- Inclusions: Postgres, Redis, migrations, OpenAPI.

### rust-axum
- MVP: one endpoint + proof route.
- Production: DB, auth, tracing, Docker, CI.
- Inclusions: Postgres, Redis, migrations, OpenAPI.

## Game

### pygame (Python pixel RPG)
- MVP: window + movement + one map/screen.
- Production: Tiled maps (`pytmx`), save/load (`sqlite3`), packaging (`PyInstaller`), tests.
- Inclusions: numpy, scipy, numba, ffmpeg, Pillow, pytmx, audio, save system.

### webgpu
- MVP: one scene, one interaction.
- Production: asset pipeline, controls, perf checks, deploy.
- Inclusions: physics, model loaders, audio, ffmpeg capture.

### godot
- MVP: one scene, one mechanic.
- Production: scenes/input/save/UI pipeline, export presets.
- Inclusions: dialogue, save system, audio, tilemaps.

### unity
- MVP: one scene, one mechanic.
- Production: input/save/UI pipeline, build targets, tests.
- Inclusions: dialogue, save system, audio, tilemaps.

## Default rule

Pick MVP first when you need the quickest demo. Pick Production when you need to ship safely. Add inclusions only when the project needs them.
