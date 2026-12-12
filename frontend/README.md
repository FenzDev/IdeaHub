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
| `/ideas/new` | Submit a proposal for review |
| `/ideas/:id/edit` | Edit and resubmit an own proposal |
| `/my-ideas` | Track proposal statuses and reviewer feedback |
| `/profile` | Manage member profile |
| `/login` | Log in |
| `/signup` | Create a member account |
| `/admin` | Review ideas and moderate published content |

The shared API client sends cookies with requests and unwraps the API response envelope. TanStack Query handles server state and invalidation. The backend remains responsible for authorization and validation; route-level frontend checks are only for user experience.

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
