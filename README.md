# Perplexity

A Perplexity-style AI search assistant. Ask a question → we search the web for sources → stream a synthesized, source-backed LLM answer with follow-up questions.

![stack](https://img.shields.io/badge/stack-Bun%20%2B%20React%20%2B%20Express%20%2B%20Prisma%20%2B%20Supabase-000)

## Features

- **Web search + LLM synthesis** — Tavily crawls the web for fresh results, then an LLM (NVIDIA NIM / OpenAI-compatible) streams a structured answer grounded only in those sources.
- **Streaming responses** — answers, source links, and follow-up questions arrive incrementally as they're generated.
- **Conversation history** — every chat is persisted and listed in a sidebar; follow-ups continue the same conversation with full context.
- **Supabase Auth (OAuth)** — Google & GitHub sign-in, with a **two-way sync** that keeps the Supabase `auth.users` table and our own Prisma `User` table in sync.
- **Responsive UI** — mobile-first chat layout with a collapsible sidebar, markdown rendering, and syntax-highlighted code blocks.

## Architecture

```
┌─────────────────┐        ┌──────────────────────┐        ┌─────────────────┐
│    Frontend     │  HTTP  │       Backend        │        │   Data layer    │
│  Bun + React    │ ─────► │   Express (Bun)      │ ─────► │  PostgreSQL     │
│  Tailwind/shadcn│ ◄───── │  Tavily + OpenAI NIM │        │  (Prisma ORM)   │
└─────────────────┘  stream└──────────────────────┘        └─────────────────┘
        │                                                          │
        │  Supabase Auth (Google / GitHub OAuth)                   │
        └─────────────────── auth.users ──────────────────────────┘
```

### How a query flows

1. Frontend sends the query to `POST /deepquery_ask` (with the Supabase JWT).
2. Middleware verifies the token and **two-way syncs** the auth user into our `User` table.
3. Tavily performs an advanced web search and returns relevant sources.
4. The backend builds a grounded prompt (search results + query) and streams the LLM's reply.
5. Sources are streamed back and shown as clickable links; follow-up questions become tappable chips.
6. The conversation and messages are persisted so they show up in the sidebar.

## Getting started

### Prerequisites

- [Bun](https://bun.sh) (v1.3+)
- A Supabase project (for Auth + PostgreSQL)
- API keys for [Tavily](https://tavily.com) and [NVIDIA AI Gateway](https://integrate.api.nvidia.com) (OpenAI-compatible endpoint)

### 1. Backend

```bash
cd Backend
bun install
cp .env.example .env   # fill in your keys
bunx prisma migrate dev
bun run dev
```

Backend runs on **`http://localhost:3001`**.

### 2. Frontend

```bash
cd Frontend
bun install
bun run dev
```

Frontend runs on **`http://localhost:3000`**.

Open http://localhost:3000 and sign in with Google or GitHub.

## Environment variables

### Backend (`.env`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (Supabase) |
| `BUN_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `BUN_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `TAVILY_API_KEY` | Tavily web-search key |
| `AI_GATEWAY_API_KEY` | NVIDIA NIM / OpenAI-compatible key |
| `GITHUB_OAUTH_KEY` / `GITHUB_OAUTH_SECRET` | GitHub OAuth app credentials |
| `GOOGLE_CLIENT_ID` / `GOOGLE_SECRET` | Google OAuth credentials |

### Frontend (`.env`)

| Variable | Description |
| --- | --- |
| `BUN_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `BUN_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |

## Two-way auth sync

> **The problem.** Supabase Auth keeps its own `auth.users` table, but our app already has a `User` model defined in `Backend/prisma/schema.prisma`. Two separate user tables → identity conflict.

> **The fix — two-way sync.** We add a `supabaseId` column to our Prisma `User` table, linking each local user to its Supabase auth identity.

```
auth.users (Supabase)          User (Prisma / our DB)
┌──────────────────┐           ┌─────────────────────────┐
│ id (uuid)        │  ──sync──►│ id (uuid, local)        │
│ email            │           │ supabaseId  ← links to  │
│ user_metadata    │           │   the auth.users row    │
│ app_metadata     │           │ email                   │
└──────────────────┘           │ provider (github|google)│
                               │ name                    │
                               └─────────────────────────┘
```

**How it works (per request):**

1. Frontend signs in via Supabase OAuth and gets a JWT.
2. Every protected backend route passes through `Backend/middleware.ts`.
3. The middleware validates the JWT with `supabase.auth.getUser(token)`.
4. It **upserts** the local `User` row keyed on `supabaseId`:
   - user exists → update `email` / `name` / `provider` (reflects auth changes)
   - user is new → create the local row
5. `req.userId` is set to the **local** user id, so `Conversation.userId` foreign keys resolve against our own `User` table.

This keeps the two user tables consistent without ever storing credentials ourselves — auth stays 100% with Supabase, app data stays with Prisma.

## API endpoints

All protected routes require `Authorization: <supabase-access-token>` (JWT). Handled by `Backend/middleware.ts`.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/singup` | Validate token + ensure user is synced |
| `POST` | `/singin` | Validate token + ensure user is synced |
| `GET` | `/conversations` | List past conversations (sidebar) |
| `GET` | `/conversation/:conversationId` | Fetch one conversation with its messages |
| `POST` | `/deepquery_ask` | Ask a new question → streamed answer + sources + follow-ups |
| `POST` | `/deepquery_ask/follow_up` | Continue an existing conversation with full history |

### Stream format

`/deepquery_ask` and `/deepquery_ask/follow_up` stream plain text with this shape:

```
<ANSWER>...markdown answer...</ANSWER>

<FOLLOW_UPS>
<question>Suggested follow-up</question>
...
</FOLLOW_UPS>
<Sources>
[{"url":"https://example.com"}, ...]
</source>
<conversationId>uuid</conversationId>
```

The frontend parser (`Frontend/src/lib/llm.ts`) splits the `<Sources>` trailer, extracts the markdown answer, follow-up questions, and source URLs while streaming.

## Database schema

```
User (id, email, provider, name, supabaseId)
 └── Conversation (id, title, slug, userId)
      └── Messages (id, content, role, conversationId, createdAt)
```

## Project structure

```
Perplexity/
├── Backend/
│   ├── index.ts          # Express app + API routes
│   ├── middleware.ts     # Auth verification + two-way user sync
│   ├── client.ts         # Supabase client factory
│   ├── db.ts             # Prisma client (pg adapter)
│   ├── prompt.ts         # LLM system prompt + prompt template
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── .env
└── Frontend/
    ├── src/
    │   ├── index.ts      # Bun dev server
    │   ├── App.tsx       # Router (auth / dashboard)
    │   ├── pages/        # Auth, Dashboard
    │   ├── components/   # Sidebar, Composer, Message, Markdown, ui/*
    │   └── lib/          # llm parser, stream reader, supabase client, config
    ├── styles/globals.css
    └── package.json
```

## Roadmap

- Credit system (`User` / `Credit` / `Conversation` tables)
- Stripe payments
- Web-search caching / indexing of similar queries
- Extra search providers (e.g. CrawlBot)
- Regenerate & edit-prompt actions
