# Approach & Scope

## Problem
Lightweight collaborative document editor (Google Docs–inspired): create/edit/rename/save, rich text,
file upload, sharing, persistence. 4-hour timebox, solo, AI-assisted.

## Scope Decisions

### Building
- **Auth (mocked)**: seeded-user picker → httpOnly cookie session. Explicitly allowed by the brief; saves time for editor + sharing quality.
- **Documents**: create, rename, edit, delete, reopen. TipTap editor: bold / italic / underline / H1 / H2 / bullet + numbered lists.
- **File upload**: `.md`, `.txt`, `.docx` → converted to HTML (mammoth for docx) → new editable document owned by current user. Other types rejected with a clear error.
- **Sharing**: owner shares a doc with another seeded user (`edit` permission for this scope). `/documents` shows "My Documents" and "Shared with me" tabs; shared docs show owner badge.
- **Persistence**: Neon Postgres (free, no card) via Drizzle ORM. Tables: `users`, `documents`, `document_shares`.
- **Deployment**: Vercel; skeleton deployed early so the live URL is always verifiable.
- **Test**: one Vitest unit test for the access resolver (can user X read/edit doc Y).

### Deliberately cutting (documented)
- Real auth (OAuth/passwords) — mock cookie session
- Real-time collaboration — read/edit sharing without live cursors
- Version history, comments, suggestion mode
- PDF export
- Permissions beyond `edit` — column exists, only `edit` enforced
- Images, tables, code blocks — TipTap starter-kit defaults only

## Architecture
Browser (Next.js App Router, server components + client editor)
├─ /login user picker → POST /api/auth/login (httpOnly cookie)
├─ /documents owned + shared tabs, new doc, upload, rename, delete
└─ /documents/[id] TipTap editor, title, save, share modal
│
├─ API routes
│ ├─ /api/auth/login, /api/auth/me, /api/auth/logout
│ ├─ /api/documents (GET ?scope=owned|shared, POST)
│ ├─ /api/documents/[id] (GET, PATCH, DELETE)
│ ├─ /api/documents/[id]/share (POST), .../share/[userId] (DELETE)
│ └─ /api/upload (multipart; .md/.txt/.docx)
│
└─ Neon Postgres via Drizzle (neon-http)
users(id, name, email, created_at)
documents(id, title, content jsonb, owner_id, created_at, updated_at)
document_shares(id, document_id, user_id, permission, created_at)

**Why these choices**
- **TipTap** — headless, gives required formatting quickly; content is JSON, stored in `jsonb` so formatting round-trips structurally.
- **Neon + Drizzle** — zero-config serverless Postgres, free, no card; `drizzle-kit push` for schema.
- **Mock cookie auth** — saves ~45–60 min redirected into editor + sharing.
- **Upload → new document** — exercises the full pipeline (file → HTML → editable doc) and is demoable in one flow.

## Timebox (240 min)
| Min | Block |
|---|---|
| 0–10 | Scope + APPROACH.md |
| 10–25 | Scaffold + Vercel skeleton live |
| 25–85 | Auth, doc CRUD, TipTap editor, save |
| 85–125 | Sharing: table, share modal, owned/shared tabs |
| 125–155 | Upload (.md/.txt/.docx → new doc) |
| 155–175 | Validation, error states, Vitest test |
| 175–205 | Redeploy, verify live in incognito, screenshots |
| 205–225 | Loom + README / ARCHITECTURE / AI_WORKFLOW / SUBMISSION |
| 225–238 | Drive folder + paste links |
| 238–240 | Hard stop |

## Risks / What I'd do with 2–4 more hours
- Real auth (NextAuth) with email/password
- View-only share permission + share-link tokens
- Realtime collab via Yjs + TipTap collaboration extension
- Version history (append-only table)
- Playwright E2E over the full share flow