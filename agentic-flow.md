# Palu — Agentic Workflow Guide

This document is the **manager playbook** for agents working on Palu. It captures how the repo is organized, how to run it, which tools to use, and the mandatory workflow (including what to do when things fail).

---

## 1. Product overview

**Palu** is a group savings and lending app:

- **Users** register and sign in (email/password or phone + SMS OTP).
- **Groups** are savings circles with payout schedules, contribution rules, and invite codes.
- **Future domain** (schema exists; API/mobile may be partial): loans, repayments, ledger entries.

| Layer | Path | Stack |
|-------|------|--------|
| API | `palu-api/` | Node 20, Express, TypeScript, PostgreSQL, JWT, Twilio (optional) |
| Mobile | `palu-mobile/` | Expo 54, React Native, React Navigation, Axios |
| Schema | `schema.sql` (repo root) | PostgreSQL enums + tables (source of truth for domain model) |
| Migrations | `palu-api/migrations/` | Incremental SQL for existing DBs (e.g. Supabase) |

---

## 2. Repository layout

```
palu/
├── .nvmrc                 # Node 20 (root)
├── schema.sql             # Full DB schema (greenfield / reference)
├── agentic-flow.md        # This file
├── CLAUDE.md              # Minimal project context (Node via nvm)
├── palu-api/
│   ├── .env.example
│   ├── migrations/        # 000–002 SQL patches
│   ├── package.json
│   └── src/
│       ├── app.ts         # Express app, CORS, helmet, Swagger
│       ├── server.ts      # Listens 0.0.0.0:PORT
│       ├── config/        # env, db pool
│       ├── routes/        # auth, groups
│       ├── controllers/
│       ├── services/
│       ├── middleware/    # requireAuth, errorHandler
│       ├── validation/    # Zod schemas
│       ├── types/
│       └── openapi.json   # API contract + Swagger UI
└── palu-mobile/
    ├── .env.example
    ├── app.json           # Expo config, scheme: palu
    ├── App.tsx
    └── src/
        ├── api/           # axios client, auth/groups APIs
        ├── auth/          # AuthContext
        ├── navigation/    # stacks, deep links (join)
        ├── screens/
        ├── components/ui/
        ├── theme/
        └── utils/
```

---

## 3. Runtime requirements

| Requirement | Version / notes |
|-------------|-----------------|
| Node.js | **20.x** (`engines`: `>=20 <21`); use `nvm use` at repo root (`.nvmrc` → `20`) |
| PostgreSQL | Local or **Supabase**; `DATABASE_URL` in `palu-api/.env` |
| Package manager | **npm** (`palu-api/.npmrc`: `engine-strict=true`) |

---

## 4. How to run (local dev)

### 4.1 Database

1. Create a Postgres database (local or Supabase project).
2. Apply schema:
   - **Greenfield:** run `schema.sql` in SQL editor or `psql`.
   - **Existing Supabase DB:** run migrations in order under `palu-api/migrations/` if columns are missing (see OpenAPI notes for `password_hash`, `invite_code`).
3. Set `DATABASE_URL` in `palu-api/.env` (copy from `.env.example`).
   - On IPv4-only networks with Supabase, prefer **Session pooler** URI, not direct IPv6 URL.

### 4.2 API (`palu-api`)

```bash
cd palu-api
cp .env.example .env   # edit DATABASE_URL, JWT_SECRET, etc.
npm install
npm run dev            # tsx watch → http://0.0.0.0:3000
```

| Script | Purpose |
|--------|---------|
| `npm run dev` | Hot reload API |
| `npm run build` | `tsc` + copy `openapi.json` to `dist/` |
| `npm start` | Production: `node dist/server.js` |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run ngrok` | Expose API for physical devices (`PORT` default 3000) |

**Useful URLs (API running):**

- Health: `GET /api/v1/health`
- Swagger UI: `/api/docs`
- Base path for routes: `/api/v1`

**Auth in dev:**

- `SMS_DRY_RUN=true` → OTP printed in **API terminal**, not sent via SMS.
- Register flow: `POST /auth/sms/send` → read code from logs → `POST /auth/register`.

### 4.3 Mobile (`palu-mobile`)

```bash
cd palu-mobile
cp .env.example .env   # set EXPO_PUBLIC_API_URL
npm install
npm start              # Expo dev server
# npm run android | ios | web
```

**Critical:** `EXPO_PUBLIC_API_URL` must reach the machine running the API.

| Target | Typical `EXPO_PUBLIC_API_URL` |
|--------|-------------------------------|
| iOS simulator / web (same machine) | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| Physical device (same Wi‑Fi) | `http://<LAN-IP>:3000` |
| Phone not on same LAN | ngrok HTTPS URL → API (`npm run ngrok` in `palu-api`) |

Expo **tunnel** forwards Metro only; it does **not** tunnel the API.

### 4.4 Verification checklist

After changes, agents should run what applies:

```bash
# API
cd palu-api && npm run typecheck

# Mobile
cd palu-mobile && npm run typecheck
```

Manual smoke: Swagger register/login, mobile sign-in, list/create/join group.

---

## 5. Tools and dependencies

### 5.1 API stack

| Tool / library | Role |
|----------------|------|
| Express | HTTP server |
| `pg` | PostgreSQL |
| Zod | Request validation |
| `jsonwebtoken` | Bearer auth (`sub` = user id) |
| `bcryptjs` | Password hashing |
| Twilio | SMS OTP (optional if `SMS_DRY_RUN`) |
| `express-rate-limit` | OTP endpoint throttling |
| `helmet`, `cors` | Security / CORS |
| `swagger-ui-express` | Docs from `openapi.json` |
| `tsx` | Dev runner |
| TypeScript | Build + typecheck |

### 5.2 Mobile stack

| Tool / library | Role |
|----------------|------|
| Expo ~54 | Tooling, dev client |
| React Native 0.81 | UI |
| React Navigation 7 | Auth vs app stacks |
| Axios | HTTP + `Authorization: Bearer` |
| `expo-secure-store` | Persist session token |
| `expo-linking` | Deep links (`palu://`, join URLs) |
| `expo-clipboard` | Copy invite codes |

### 5.3 Agent tooling (Cursor / IDE)

Use when relevant:

| Tool | When |
|------|------|
| Read / Grep / Glob | Explore code before editing |
| Shell | `npm install`, `npm run dev`, `typecheck`, migrations |
| Terminal files | Check if API/Expo already running |
| Browser MCP | Test web target or Swagger if needed |
| `ReadLints` | After edits to TS/TSX files |

**Do not** commit `.env` files or secrets. Follow user rules: no git commit unless explicitly requested.

---

## 6. API surface (current)

Prefix: `/api/v1`

| Area | Endpoints | Auth |
|------|-----------|------|
| Health | `GET /health` | No |
| Auth | `POST /auth/sms/send`, `/register`, `/login`, `/login/phone` | No (rate limit on SMS) |
| Groups | `POST /`, `GET /`, `POST /join`, `GET /:groupId`, `GET /:groupId/members`, `POST /:groupId/invite/rotate` | Bearer JWT |

OpenAPI in `palu-api/src/openapi.json` is the contract; update it when adding/changing endpoints, then rebuild if using `dist/`.

---

## 7. Domain model (schema highlights)

Defined in `schema.sql`:

- **users** — username, email, phone (unique), password_hash
- **sms_otp_challenges** — register/login OTP
- **groups** — payout schedule, contribution mode (fixed/flex), invite_code
- **group_members** — organizer/member roles
- **loan_requests**, **loans**, **loan_repayments**, **ledger_entries** — lending & accounting (may not all be wired in API yet)

When implementing features, align API types (`palu-api/src/types/`) and mobile types (`palu-mobile/src/types/`) with schema enums.

---

## 8. Conventions for agents

- **Node 20 only** — respect `engines` in both `package.json` files.
- **ESM on API** — imports use `.js` extensions in TypeScript source.
- **Errors** — API uses `HttpError` + centralized `errorHandler`; mobile uses `getApiErrorMessage`.
- **Phone numbers** — normalized to E.164 in API (`utils/phone.ts`); mirror rules on mobile if validating locally.
- **Auth header** — `Authorization: Bearer <token>`; mobile sets token via `setAuthToken` after login.
- **Scope** — change only what the task needs; match existing patterns (controllers → services → db).
- **Migrations** — for production/Supabase drift, add numbered SQL under `palu-api/migrations/` and document in OpenAPI description if operators must run them.

---

## 9. Rules — Agent workflow

Every non-trivial task follows three phases. **Do not skip Plan** for multi-file or ambiguous work.

```
┌─────────┐     ┌──────────────┐     ┌─────────┐
│  PLAN   │ ──► │ EXECUTE CODE │ ──► │ REVIEW  │
└─────────┘     └──────────────┘     └─────────┘
     │                  │                  │
     │                  │                  └──► pass → done
     │                  │                  └──► fail → ADAPT (§10)
     └── clarify questions if needed
```

### 9.1 Plan

**Goal:** Shared understanding before writing code.

1. **Read context** — `agentic-flow.md`, `schema.sql`, relevant routes/services/screens, `.env.example` files.
2. **Clarify if needed** — Ask the user when:
   - Requirements are ambiguous or conflicting
   - Multiple valid designs (e.g. new table vs JSON column)
   - Scope is unclear (API only vs mobile vs both)
   - Breaking API/mobile contract
3. **Produce a short plan** (in chat or as bullet list):
   - What will change (files/areas)
   - How to run/test it
   - Risks (migrations, env vars, device networking)
4. **Wait for approval** on large or destructive changes unless the user said to proceed.

**Exit criteria:** Clear success definition and test steps.

### 9.2 Execute code

**Goal:** Minimal, correct implementation.

1. Implement the plan in small steps (API first if both sides depend on it, unless task says otherwise).
2. Update **OpenAPI** when API shapes change.
3. Run **typecheck** (and any tests if present) for touched packages.
4. Keep secrets out of git; use `.env.example` for new variables.

**Exit criteria:** Code compiles; manual test path documented.

### 9.3 Review

**Goal:** Catch regressions and gaps before calling the task done.

1. **Self-review diff** — naming, error handling, auth on protected routes, mobile API URL usage.
2. **Check against plan** — everything promised is done; nothing unrelated.
3. **Run verification** — typecheck + smoke steps from §4.4.
4. **Summarize for user** — what changed, how to test, any follow-up (migrations, env).

**Exit criteria:** Review passes OR failure triggers **Adapt** (§10).

---

## 10. Adapt when things fail

Failures are expected. **Do not repeat the same failing action without new evidence.**

### 10.1 Failure loop

```
Attempt → Observe failure → Diagnose → Adjust hypothesis → Retry (different action)
                │
                └── after 3–4 stalls: stop, report blocker + options to user
```

### 10.2 Common failure modes and responses

| Failure | Likely cause | Adapt |
|---------|----------------|-------|
| `Missing required environment variable` | `.env` not set | Copy `.env.example`, set vars, restart API |
| DB column does not exist | Schema drift | Run matching file in `palu-api/migrations/` or `schema.sql` |
| Mobile cannot reach API | Wrong `EXPO_PUBLIC_API_URL` | Use LAN IP, `10.0.2.2`, or ngrok; API must listen `0.0.0.0` |
| 401 on groups | Missing/expired JWT | Re-login; check `setAuthToken` / SecureStore session |
| Invalid SMS code | Wrong code or expired OTP | Resend OTP; read API log if `SMS_DRY_RUN` |
| Twilio errors | Missing/invalid Twilio env | Enable `SMS_DRY_RUN=true` for local dev |
| Typecheck errors | Types out of sync | Fix types in API + mobile; align with Zod/OpenAPI |
| Rate limit on SMS | Too many OTP requests | Wait window or test with dry-run |
| IPv6 / Supabase connection | Direct URL on IPv4 network | Switch to pooler connection string |

### 10.3 Adaptation rules for agents

1. **Capture evidence** — exact error message, command, HTTP status, log snippet.
2. **Change one variable per retry** — env, URL, migration, code path; not all at once.
3. **Re-read Plan** if the failure implies wrong assumptions (e.g. feature already exists elsewhere).
4. **Escalate** when blocked by credentials, external services, or user-only actions (Supabase dashboard, Twilio console, physical device).
5. **Document** in the final summary what failed and what fixed it (helps the next agent).

### 10.4 When to return to Plan

Return to **Plan** (not blind Execute) when:

- Root cause is requirement misunderstanding
- Fix needs architectural change (new table, breaking API)
- Review finds the approach is wrong, not just a typo

---

## 11. Task sizing guide

| Size | Workflow |
|------|----------|
| Trivial (typo, one-liner) | Execute → quick Review |
| Medium (single endpoint or screen) | Short Plan → Execute → Review |
| Large (auth, loans, cross-cutting) | Full Plan + clarifications → Execute in slices → Review per slice |

---

## 12. Quick reference commands

```bash
# Root
nvm use

# API
cd palu-api && npm install && npm run dev
cd palu-api && npm run typecheck

# Mobile
cd palu-mobile && npm install && npm start
cd palu-mobile && npm run typecheck

# Expose API to phone
cd palu-api && npm run ngrok
```

---

*Last updated from repo state: monorepo with `palu-api`, `palu-mobile`, root `schema.sql`, no root README yet.*
