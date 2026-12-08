# MindBridge

**An Intelligent Conversational Agent for Mental Health Support Using Natural Language Processing**

A BSIT Capstone Project for PLMun CITCS. MindBridge is a full-stack web platform that provides accessible, non-clinical emotional wellness support through an NLP-driven conversational agent, daily mood tracking, automated crisis-cue escalation, and an administrative/psychologist portal.

> This is an academic project. MindBridge is a supportive wellness tool and is not a replacement for licensed clinical care or emergency services.

## Architecture

MindBridge is organized as a four-tier full-stack system:

| Layer | Directory | Technology | Responsibility |
| --- | --- | --- | --- |
| Presentation | `client/` | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 | User and administrative/psychologist web interfaces |
| Application/API | `server/` | Node.js, Express.js, Prisma (planned) | RESTful API routing, auth/session verification, input validation, crisis-escalation rules |
| Intelligence/NLP | `nlp/` | Python, FastAPI (planned) | Text preprocessing, intent recognition, sentiment analysis, crisis-cue detection, empathetic response generation |
| Data persistence | `database/` | PostgreSQL (planned) | Users/roles, mood logs, chat sessions/messages, crisis resources, audit logs |

## Current Status

**Milestone 1: Frontend UI baseline complete.**

- Routes scaffolded: `/`, `/login`, `/register`, `/dashboard`, `/mood`, `/chat`, `/self-care`, `/crisis`, `/admin`
- Full-width, responsive white-and-black editorial design system
- Shared UI primitives: `Button`, `Card`, `Input`, `Badge`, `CrisisAlertBanner`, `NonClinicalDisclaimer`
- Navbar: brand left, centered active-highlighted links, Login / Sign Up right, mobile menu
- Auth-aware proxy guard (`client/proxy.ts`) and typed API client (`client/lib/api.ts`)
- Verified with `npm run build` and `npm run lint`

See [BUILD_LOG.md](./BUILD_LOG.md) for the detailed development log.

## Getting Started (frontend)

### Prerequisites

- Node.js 20+
- npm

### Run locally

```bash
cd client
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

`client/.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:5000
```

The Express API is not yet available; auth and chat requests will fail gracefully until it is running.

## Roadmap

- [x] Milestone 1 - Frontend UI baseline and design system
- [ ] Milestone 2 - Express + Prisma backend (auth, roles, mood tracking, chat relay)
- [ ] Milestone 3 - Python FastAPI NLP engine (sentiment, intent, crisis detection)
- [ ] Milestone 4 - Integration, crisis workflow, admin/psychologist portal
- [ ] Milestone 5 - Testing (alpha/beta) and evaluation (ISO/IEC 25010, TAM)

## Repository Structure

```
bsit-capstone/
├── client/        # Next.js frontend (App Router, React, Tailwind)
├── server/        # Express REST API (planned)
├── nlp/           # Python NLP engine (planned)
├── database/      # PostgreSQL schema and seed (planned)
├── README.md
└── BUILD_LOG.md
```
