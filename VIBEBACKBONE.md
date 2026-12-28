# VibeBackbone Guardrails

This file is managed by VibeBackbone. It is plain documentation for any coding agent (Claude, Codex, Copilot, Cursor, etc.).
If you want to change project behavior, update `vibe-backbone.config.json` and run `vibe-backbone sync`.

## 01-scaffolding

# Scaffolding & Layer Boundaries

Dependencies point inward: `presentation -> application -> domain <- infrastructure`.

## Hard rules
- UI / presentation code MUST NOT import database clients, ORMs, queue clients, or raw HTTP clients. It calls application services or use cases.
- Domain code (entities, value objects, domain services) MUST NOT import frameworks, I/O, or infrastructure. It is pure and unit-testable.
- Infrastructure (repositories, API clients, adapters) implements interfaces defined by the application/domain layer; it is never imported by presentation.
- Route handlers, controllers, and screens stay thin: parse input, call one service, map the result. No business logic.
- No circular imports. If two modules need each other, extract the shared piece into `shared/` or invert the dependency behind an interface.
- Features / modules do not reach into each other's internals; they use the public entry point (index file, package API, or interface).

## Placement
- Follow the folder architecture documented in `AGENTS.md`. Do not invent new top-level folders; ask first.
- One responsibility per file. Prefer small, named modules over `utils` or `helpers` dumping grounds.
- Shared code goes in `shared/` only after a second real use.

## Before finishing a change
- Check each new import against the direction above.
- Add or update tests next to the layer you changed (domain: unit; infrastructure: integration).

## 02-security-env

# Security & Environment

## Secrets & environment
- Never hardcode secrets, tokens, keys, or connection strings. Never commit `.env` files; keep `.env.example` current.
- All configuration is read in ONE env module and validated at boot (Zod via `@rbalansag/vibe-backbone-sdk` `createEnvValidator`, pydantic-settings, or the stack equivalent). The process must fail fast with a human-readable list of missing or invalid variables.
- Do not read `process.env` / `os.Getenv` / `Platform.environment` anywhere except the env module. Import the typed config instead.
- Only variables with the framework's public prefix (`NEXT_PUBLIC_`, `EXPO_PUBLIC_`, `VITE_`) may reach client bundles. Anything else is server-only.
- Never log secrets, tokens, passwords, or full request bodies. Redact by key name.

## Input & data access
- Validate every external input at the boundary (request bodies, query params, deep links, webhooks, file uploads) with a schema.
- Use parameterized queries only. No string-built SQL.
- Authorization is enforced server-side on every request; never trust client-supplied roles or IDs.

## CORS
- Use an explicit origin allowlist from config. Never use `*` together with credentials.

## OWASP security headers (web/API responses)
- `Content-Security-Policy` (no `unsafe-inline` without a nonce/hash)
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` limited to what the app uses
- Clickjacking: `frame-ancestors` in CSP (or `X-Frame-Options: DENY`)
- Cookies: `HttpOnly`, `Secure`, `SameSite=Lax` or stricter

## Dependencies
- Prefer maintained, widely used packages. Pin versions via lockfile. Do not add a dependency for a few lines of code.

## 03-design-system

# Design System & Accessibility

## Tokens
- Use only design tokens (color, spacing, radius, typography, elevation, motion) from the project's token source. No raw hex values, magic pixel numbers, or ad-hoc font sizes in components.
- If a needed token does not exist, add it to the token source first, then use it.
- Prefer semantic tokens (`color.text.primary`, `space.4`) over raw palette values.
- Support light and dark themes through tokens, not per-component overrides.

## WCAG 2.2 AA (minimums)
- Text contrast >= 4.5:1 (>= 3:1 for large text and for UI component boundaries/icons).
- Every interactive element is keyboard reachable, has a visible focus indicator, and a logical focus order.
- Touch/click targets >= 44x44 pt (iOS/web) or 48x48 dp (Android).
- Inputs have programmatic labels; errors are announced and not conveyed by color alone.
- Images have alt text (or are marked decorative); icons-only buttons have accessible names.
- Respect reduced-motion and text-scaling settings. No layout that breaks at 200% zoom.
- Use semantic elements/roles (`button`, `nav`, `main`, headings in order) before reaching for ARIA.

## Components
- Small, composable, single-purpose. Variants and sizes are props mapped to tokens, not copy-pasted styles.
- Every component handles loading, empty, error, and disabled states.
- Presentational components do not fetch data or know about the backend.
- Reuse existing components from the design system before creating new ones.

## 04-domain

# Domain Modeling

- Use the ubiquitous language of the business in names (types, functions, events). Avoid generic names like `Manager`, `Data`, `Handler`.
- Model entities with identity and value objects without identity; make illegal states unrepresentable (union types, enums, constructors that validate).
- Business invariants live in the domain layer, not in controllers, UI, or SQL triggers.
- Money is integer minor units plus an ISO 4217 currency code. Never use floating point for money.
- Store and exchange timestamps in UTC (ISO 8601). Convert to local time only at the presentation edge.
- IDs are opaque strings (UUIDv7/ULID) generated by the system, never derived from user input.
- State transitions (orders, subscriptions, jobs) are explicit state machines with a single function per transition.
- Side effects (email, payments, webhooks) are triggered from the application layer via ports/interfaces, and must be idempotent.
- If a domain overlay file (`domain-*.mdc`) exists, follow it in addition to this rule.

## 05-telemetry

# Telemetry

## Event schema
Every event is the tuple `(actorId, eventName, properties, userTraits)`:
- `actorId`: stable pseudonymous ID of the user/device/service (never an email or phone number).
- `eventName`: `snake_case`, optionally dot-namespaced, in `object.past_tense_action` form, e.g. `checkout.completed`.
- `properties`: flat-ish JSON describing this event only. Versioned by `schemaVersion`.
- `userTraits`: slow-changing attributes of the actor (plan, locale, platform, app version).

Build events with `trackTelemetryEvent` from `@rbalansag/vibe-backbone-sdk` so they are validated and stamped with `eventId`, `timestamp`, and `schemaVersion`.

## Rules
- No PII or secrets in `properties` or `userTraits`. Hash or omit.
- Do not add a new event name without documenting it next to the existing event catalog.
- Tracking calls must never throw or block UI/game loops; swallow and log failures.
- Prefer events at the application layer (use case completed), not scattered through UI components.

## Offline & batching (mobile / game clients)
- Enqueue events locally first, then flush in batches (e.g. every 30 s, at 20 events, and on app background).
- Persist the queue (bounded size, drop-oldest) so events survive restarts and offline periods.
- Retry with exponential backoff and jitter. Use `eventId` for server-side de-duplication.
- Respect user consent and platform privacy settings before enqueuing.
