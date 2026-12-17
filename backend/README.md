# IdeaHub API

The API is an Express 5 application written in TypeScript. It uses MongoDB through Mongoose, Zod request validation, password hashing with bcryptjs, and HTTP-only JWT cookies.

## Setup

1. Copy `.env.example` to `.env` and set a MongoDB URI, a random JWT secret of at least 32 characters, and the owner email and password.
2. Install dependencies with `npm install`.
3. Run `npm run dev`. The API listens on port `3000` by default.

The API refuses to start when required configuration is missing or invalid. Set `ADMIN_PASSWORD` to at least 8 characters. Public account registration always creates a member. The administrator signs in with `ADMIN_EMAIL` and `ADMIN_PASSWORD`; these credentials are never included in public registration.

AI writing assistance is optional and does not prevent the API from starting when it is unconfigured. Set `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL` in the backend environment to enable it. The authenticated `POST /api/ideas/expand` route sends the member's prompt and current title, category, and description draft to that OpenAI-compatible provider and returns a suggested title, category, and description. OpenRouter requests disable model reasoning so the output-token budget is available for the completed draft. Members explicitly review and apply the suggestion; the route allows 10 successful generations per member per UTC day. Failed provider requests do not consume quota.

## Scripts

```powershell
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm run seed:mock
```

`npm run seed:mock` adds four mock member accounts, eight approved ideas, and sample comments to the configured MongoDB database. The seed uses stable IDs, so rerunning it does not create duplicates. All mock accounts use the password `MockPass123!`.

## Routes

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Liveness check |
| POST | `/api/auth/register` | Public | Create a member account |
| POST | `/api/auth/login` | Public | Log in and set the auth cookie |
| POST | `/api/auth/logout` | Public | Clear the auth cookie |
| GET | `/api/auth/me` | Authenticated | Get the current profile |
| PUT | `/api/auth/me` | Member | Update the current profile |
| GET | `/api/ideas` | Public | Search, filter, sort, and page published ideas |
| GET | `/api/ideas/:id` | Public | Read a published idea and discussion |
| GET | `/api/ideas/mine` | Member | List own proposals and statuses |
| GET | `/api/ideas/mine/:id` | Member | Read an own proposal, including private statuses |
| POST | `/api/ideas` | Member | Submit a pending proposal |
| POST | `/api/ideas/expand` | Member | Generate a suggested title, category, and description |
| PUT | `/api/ideas/:id` | Owner | Edit and resubmit an idea as pending |
| DELETE | `/api/ideas/:id` | Owner | Withdraw an own non-archived idea |
| PUT | `/api/ideas/:id/vote` | Member | Add or withdraw a vote |
| POST | `/api/ideas/:id/comments` | Member | Comment on a published idea |
| PUT | `/api/ideas/:id/comments/:commentId` | Comment author | Edit an own comment |
| DELETE | `/api/ideas/:id/comments/:commentId` | Author/Admin | Remove a comment |
| GET | `/api/ideas/admin/pending` | Admin | List ideas awaiting review |
| GET | `/api/ideas/admin/published` | Admin | List published ideas for management |
| GET | `/api/ideas/admin/comments` | Admin | List recent comments for moderation |
| PUT | `/api/ideas/:id/review` | Admin | Approve or reject with a reason |
| PUT | `/api/ideas/:id/featured` | Admin | Feature or unfeature a published idea |
| PUT | `/api/ideas/:id/unpublish` | Admin | Return a published idea to pending review |
| PUT | `/api/ideas/:id/archive` | Admin | Archive an idea |

JSON responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": ..., "message": ... } }`. Authenticated requests use the HTTP-only `token` cookie. Vote uniqueness is enforced by a compound database index as well as application handling.

## Project layout

```text
src/
├─ app.ts, server.ts
├─ config/       Environment, logger, MongoDB
├─ middleware/   Authentication and role checks
├─ modules/
│  ├─ auth/      Registration, login, and profile
│  ├─ ideas/     Proposals, review, votes, and comments
│  └─ users/     User schema
├─ types/
└─ utils/        JWT helper
```
