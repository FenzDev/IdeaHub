# IdeaHub frontend

The frontend is a React 19 and TypeScript single-page application powered by Vite, React Router, TanStack Query, and Tailwind CSS v4.

## Setup

```powershell
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). During development, Vite forwards `/api` requests to `http://localhost:3000`.

Optional frontend environment variables (place them in `.env`):

```env
VITE_API_URL=
VITE_PROXY_TARGET=http://localhost:3000
```

Leave `VITE_API_URL` empty for local development. Set it to the API origin when deploying the frontend separately. In production, configure the API to allow the frontend origin and credentials.

## Scripts

```powershell
npm run dev
npm run build
npm run preview
npm run typecheck
npm run lint
```

## Routes

| Route | Purpose |
|---|---|
| `/` | Public ideas feed, search, categories, and sorting |
| `/ideas/:id` | Published idea, voting, and comments |
| `/ideas/new` | Generate an optional AI suggestion for the title, category, and description, then submit a proposal for review |
| `/ideas/:id/edit` | Edit, optionally generate an AI suggestion, and resubmit an own proposal |
| `/my-ideas` | Track proposal statuses and reviewer feedback |
| `/profile` | Manage member profile |
| `/login` | Log in |
| `/signup` | Create a member account |
| `/admin` | Review ideas and moderate published content |

The shared API client sends cookies with requests and unwraps the API response envelope. TanStack Query handles server state and invalidation. The backend remains responsible for authorization and validation; route-level frontend checks are only for user experience.

AI suggestions are generated from a member-written prompt in the form dialog. The prompt and current title, category, and description are sent to the configured backend AI provider; suggestions can be reviewed and dismissed before applying. The backend enforces a limit of 10 successful generations per member per UTC day.

## Structure

```text
src/
├─ app/          Router, providers, query client
├─ components/   Layout and shared UI
├─ features/
│  ├─ auth/      Authentication API, hooks, and types
│  └─ ideas/     Idea API and domain types
├─ lib/          API client and environment
└─ pages/        Feed, idea, account, and admin pages
```
