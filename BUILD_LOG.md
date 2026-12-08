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
