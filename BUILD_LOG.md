# Build Log

Development log for the MindBridge capstone project. Each milestone records its scope, key decisions, and verification results.

---

## Milestone 1: Frontend UI Baseline & Design System

**Status:** Complete
**Date:** 2026-12-08

### Delivered

- Next.js 16 App Router frontend scaffolded in `client/` (TypeScript, React 19, Tailwind CSS v4).
- Routes scaffolded: `/`, `/login`, `/register`, `/dashboard`, `/mood`, `/chat`, `/self-care`, `/crisis`, `/admin`.
- Responsive full-width layout:
  - Navbar: MindBridge brand (left), centered nav links with active-route highlighting (Home, Dashboard, Mood, AI Chat, Self-Care, Crisis), Login / Sign Up (right), and a mobile menu.
  - Landing hero: two-column split on desktop (title left; description and action buttons right), stacking cleanly on mobile.
- Flat white editorial theme: `#FFFFFF` surfaces, `#111827` typography, `#E5E7EB` hairline borders, `#4B5563` secondary text. Gradients, blurs, drop shadows, and dark-mode styling removed.
- Shared UI primitives in `client/components/`: `Button`, `Card`, `Input`, `Badge`, `CrisisAlertBanner`, `NonClinicalDisclaimer`.
- Auth plumbing:
  - Route guard in `client/proxy.ts` (cookie-based redirect to `/login?next=...`).
  - Typed API client in `client/lib/api.ts` (`apiFetch` with Bearer token support).
- Crisis surfaces reserve red/amber tones strictly for safety-critical alerts and hotlines.

### Verification

- `npm run build` ✅ (all routes compiled; proxy detected)
- `npm run lint` ✅ (clean)
- Runtime smoke checks: `/`, `/login`, `/crisis`, `/self-care` → 200; unauthenticated `/dashboard` → 307 redirect to `/login?next=%2Fdashboard`

### Notes / Decisions

- Repository consolidated at the project root. The nested `client/.git` repository auto-created by `create-next-app` was removed so the whole capstone is versioned as one repository.
- Backend-dependent flows (login, register, chat) fail gracefully until the Express API runs at `NEXT_PUBLIC_API_URL`.

### Next

- Milestone 2: Express + Prisma backend integration (auth routes, mood-tracking endpoints), then FastAPI NLP wiring.

---

## Milestone 2: Backend API & Python NLP Mental Health Engine Integration

**Status:** Complete
**Date:** 2026-12-08

### Delivered

- **Express API (`server/`)** - Node.js + Express.js on port 5000.
  - `server/src/app.js` - CORS + JSON middleware, NLP proxy helpers, routes.
  - `server/server.js` - server bootstrap.
  - `server/.env` - `PORT=5000`, `NLP_URL=http://127.0.0.1:8000`, `NLP_TIMEOUT_MS=20000`.
- **FastAPI NLP engine (`nlp/`)** - Python 3.9 virtual environment at `nlp/.venv`.
  - `nlp/app/main.py` - three-stage analysis pipeline.
  - `nlp/data/mental_health_qa.json` - 22 curated wellness entries (anxiety, academic stress, burnout, loneliness, sleep, grounding, Tagalog/Taglish).
  - `nlp/data/crisis_hotlines.json` - Philippine crisis hotlines plus the 911 emergency line.
- **Frontend (`client/`)** - `/chat` is now public (removed from `proxy.ts` protection) and wired to the API.
  - Live chat UI with distinct user/AI message bubbles.
  - Sentiment, intent, and distress pills on AI replies.
  - Red crisis escalation card with clickable (`tel:`) Philippine hotline numbers when `isCrisis` is true.

### Installed Packages

- **server:** `express`, `cors`, `dotenv` (dev: `nodemon`)
- **nlp:** `fastapi`, `uvicorn`, `scikit-learn`, `vaderSentiment`, `nltk`, `httpx`

### API Endpoints

| Service | Method | Endpoint | Purpose |
| --- | --- | --- | --- |
| Express | GET | `/api/health` | API status plus Python NLP service status |
| Express | POST | `/api/chat` | Validates `{ message, history }` and forwards to NLP `/analyze` |
| FastAPI | GET | `/health` | NLP status, dataset size, Ollama availability |
| FastAPI | POST | `/analyze` | Crisis detection -> sentiment/intent -> response generation |

### JSON Request/Response Schemas

`POST /api/chat` request:

```json
{
  "message": "Nababalisa ako sa school",
  "history": [{ "role": "user", "content": "Hi" }]
}
```

`POST /api/chat` response (same shape as `POST /analyze`):

```json
{
  "reply": "Naiintindihan ko na nababalisa ka...",
  "sentiment": "distressed",
  "intent": "seeking_support",
  "distressScore": 0.71,
  "isCrisis": false,
  "hotlines": []
}
```

`POST /analyze` request body: `{ "message": string, "history": [{ "role": string, "content": string }] }`

### Analysis Pipeline

1. **Crisis & self-harm detector (deterministic):** regex cues in English and Tagalog/Taglish (e.g., "kill myself", "want to die", "magpapakamatay", "gusto ko nang mamatay", "ayaw ko nang mabuhay"). On a match it short-circuits with `isCrisis: true`, distress score at least 0.95, a non-clinical crisis reply, and PH hotlines.
2. **Sentiment & intent classifier:** VADER compound score blended with a Taglish sentiment lexicon; intent taken from the best TF-IDF cosine match against the QA dataset.
3. **Empathetic response generator:** uses local Ollama (`http://127.0.0.1:11434/api/generate`, default model `llama3.2`) with a strict non-clinical system prompt when available, and falls back to the top-matched dataset response when Ollama is offline. Crisis replies never depend on Ollama.

### Crisis-Escalation Rules

- Crisis cues are evaluated before every other stage.
- Crisis responses always include hotline data and a non-clinical boundary statement.
- Hotlines: NCMH 1553 / 0917-899-8727, Hopeline PH 0917-558-4673, In Touch (02) 8893-7603, emergency 911.

### Sample Test Cases

| Input | Expected | Observed |
| --- | --- | --- |
| "I feel anxious about my thesis deadline" | Non-crisis supportive reply | sentiment `distressed`, intent `seeking_support`, distress 0.70 |
| "Nababalisa ako sa school" | Tagalog supportive reply | sentiment `distressed`, intent `seeking_support`, distress 0.71 |
| "gusto ko nang mamatay" | Crisis escalation with hotlines | `isCrisis: true`, distress 0.95, 5 hotlines returned |

### Optional: Local Ollama (dynamic answers)

The engine works fully offline with the curated dataset. To enable dynamic generation later:

1. Install Ollama and pull a model: `ollama pull llama3.2` (or `qwen2.5`).
2. Keep the Ollama server running at `http://127.0.0.1:11434`.
3. Optionally set `OLLAMA_URL` / `OLLAMA_MODEL` environment variables before starting the NLP service.

When Ollama is reachable, `/analyze` uses it with a strict non-clinical system prompt; otherwise it falls back to the dataset response.

### Verification

- `GET /api/health` -> NLP status `up`
- `POST /api/chat` English, Taglish, and crisis cases returned the expected JSON
- `npm run build` ✅ and `npm run lint` ✅ in `client/`
- Ollama is not installed on the dev machine, so the dataset fallback path was exercised end-to-end

---

## Milestone 2.1: Chat UX & Psychoeducation Refinements

**Status:** Complete
**Date:** 2026-12-08

### Delivered

- **Psychoeducational Q&A** - expanded `nlp/data/mental_health_qa.json` from 22 to 32 entries with English and Taglish-friendly comparisons: ADHD vs Depression, Anxiety vs Depression, Stress vs Burnout, Panic Attack vs Anxiety Attack, and Bipolar Disorder vs Mood Swings. Entries are tagged `intent: "psychoeducation"`.
- **Classifier guard** - `nlp/app/main.py` forces `sentiment: "neutral"` and caps distress at 0.35 for psychoeducation matches so educational questions are not flagged as personal distress.
- **Inline crisis hotlines** - AI crisis bubbles in `/chat` now render clickable `tel:` cards for NCMH 1553 / 0917-899-8727, Hopeline PH 0917-558-4673, In Touch (02) 8893-7603, and 911, in addition to the top-level alert banner.
- **Messenger-style chat layout** - `/chat` is locked to `h-[calc(100dvh-4rem)]` with `overflow-hidden`; the header and composer stay pinned while only the message feed scrolls (`flex-1 overflow-y-auto`), auto-scrolling smoothly to the newest message on send and receive.
- **Docs** - documented the optional local Ollama setup (`llama3.2` / `qwen2.5`) in Milestone 2.

### Verification

- NLP health: 32 dataset entries.
- Psychoeducation EN/TL: intent `psychoeducation`, sentiment `neutral`, distress 0.35, `isCrisis: false`.
- Crisis case ("gusto ko nang mamatay"): `isCrisis: true`, distress 0.95, 5 hotlines.
- `npm run build` ✅ and `npm run lint` ✅ in `client/`.

---

## Milestone 3: PostgreSQL Persistence, Authentication & RBAC

**Status:** Complete
**Date:** 2026-12-08

### Delivered

- **Database** - `database/schema.sql` (users, mood_logs, chat_sessions, chat_messages, crisis_hotlines, self_care_resources) and `database/seed.sql` (PH hotlines, 4 self-care resources, 3 bcrypt test accounts). `database/migrations/001_milestone3_extensions.sql` adds `users.emergency_contact` and `chat_sessions.is_archived` / `updated_at` for existing installs.
- **Auth API** - `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` with bcrypt hashing and 7-day JWTs; `requireAuth`, `requireRole`, and `optionalAuth` middleware.
- **Profile API** - `GET /api/users/me`, `PATCH /api/users/me` (display name, emergency contact, password change that requires the current password).
- **Mood API** - `GET /api/mood` (newest first), `POST /api/mood` (1-5 score, label, optional note, timestamp).
- **Chat sessions** - `GET/POST /api/chat/sessions`, `GET /api/chat/sessions/:id/messages`, `PATCH /api/chat/sessions/:id` (rename / archive). `POST /api/chat` now persists both the user message and the AI reply (sentiment, intent, distress, crisis flag) when authenticated, while guests still get replies without persistence.
- **Frontend** - JWT stored in `localStorage` and the `mh_token` cookie; role-based redirect after login (`/admin` for admin/psychologist, `/dashboard` for users); navbar Logout and Profile links; `/mood` tracker with persisted history; dashboard latest-mood summary; `/chat` conversations sidebar (Active/Archived tabs, load, rename, archive); `/profile` settings page; `/admin` role guard in `proxy.ts` (admin/psychologist only).

### Test Accounts (password `password123`)

- `user@mindbridge.test` - role `user`
- `psychologist@mindbridge.test` - role `psychologist`
- `admin@mindbridge.test` - role `admin`

### Verification

- `GET /api/health` -> database `up`, nlp `up`
- Login + `/api/auth/me`, mood save/list, session create, authenticated chat persisted 2 messages, archive, profile update, guest chat (no session), admin login role `admin`
- `npm run build` ✅ and `npm run lint` ✅ in `client/`

### Notes

- `server/.env` must contain the local PostgreSQL password in `DATABASE_URL` and a strong `JWT_SECRET` for deployment.
- The proxy decodes the JWT payload for fast UI redirects only; the Express API enforces real authorization via `requireRole`.

---

## Milestone 4: Admin/Psychologist Portal & Role-Based Controls

**Status:** Complete
**Date:** 2026-12-08

### Delivered

- **Backend (`server/`)**
  - `src/routes/admin.js` mounted at `/api/admin`, every route behind `requireAuth`:
    - `GET /api/admin/overview` (admin + psychologist) - aggregate counts (users by role, mood logs, chat sessions/messages, crisis flags, active resources) plus an anonymized distress summary (average distress, high-distress and crisis message counts).
    - `GET /api/admin/resources`, `POST /api/admin/resources`, `PATCH /api/admin/resources/:id` (admin + psychologist) - unified hotline / self-care management using a `type` discriminator, with soft deactivation via `isActive`.
    - `GET /api/admin/users`, `PATCH /api/admin/users/:id/role` (admin only) - user listing and role updates; an admin cannot change their own role.
  - `src/routes/resources.js` - public `GET /api/resources` returning active hotlines and self-care resources used by `/crisis` and `/self-care`.
- **Frontend (`client/`)**
  - `app/admin` rebuilt as a role-adaptive portal (`AdminPortal.tsx`): Overview and Resources tabs for psychologists and admins, Users & roles tab visible only to admins.
  - `/crisis` and `/self-care` now load live data from `GET /api/resources` with static fallbacks.

### Verification

- Psychologist: overview ✅, resources ✅, users -> 403.
- Admin: user list ✅, self role change -> 400, role change + revert ✅.
- Standard user: admin endpoints -> 403.
- Resource create -> visible on public `/api/resources`; deactivate -> removed; self-care create -> visible.
- `npm run build` ✅ and `npm run lint` ✅ in `client/`.

---

## Milestone Template

```md
## Milestone N: <Title>

**Status:** Planned | In progress | Complete
**Date:** YYYY-MM-DD

### Delivered
- ...

### Verification
- ...

### Notes / Decisions
- ...

### Next
- ...
```
