<p align="center">
  <img src="./media/logo.png" alt="IdeaHub logo" width="360" />
</p>

# IdeaHub

IdeaHub is a community idea-management application for sharing proposals, voting, discussing ideas, and reviewing submissions. New proposals stay private until an administrator approves them.
<table>
  <tr>
    <td>
      <img src="./media/screenshot1.png" alt="IdeaHub logo" width="100%" />
      <img src="./media/screenshot2.png" alt="IdeaHub logo" width="100%" />
    </td>
    <td>
      <img src="./media/screenshot3.png" alt="IdeaHub logo" height="100%" width="800" />
    </td>
  </tr>
</table>


## Stack

- **Frontend:** React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS v4
- **Backend:** Express 5, TypeScript, MongoDB, Mongoose, Zod
- **Authentication:** Password hashing with bcryptjs and an HTTP-only JWT cookie

## Requirements

- Node.js 20 or newer and npm
- MongoDB (local or hosted)

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and configure the MongoDB URI, JWT secret, and owner credentials.
2. Install and start the backend:

   ```powershell
   cd backend
   npm install
   npm run dev
   ```

3. In another terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

4. Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to `http://localhost:3000`.

The configured owner login is supplied by `ADMIN_EMAIL` and `ADMIN_PASSWORD`; public sign-up always creates a regular member. Never commit `.env` files or share secrets.

## Features

- Public feed of approved ideas, with search, category filters, popularity/recent sorting, and featured ideas
- Member sign-up, login, profile editing, proposal submission, and personal idea management
- Admin review, approval/rejection with a reason, featuring, archiving, and discussion moderation
- One vote per member per idea, removable by the voter
- Flat comments on published ideas
- Backend-enforced ownership, role, publication, and input-validation rules
- AI-powered idea generation assistant that helps members turn their initial thoughts or rough concepts into clear and well-presented proposals

## Checks

```powershell
cd backend
npm run build
npm run lint

cd ../frontend
npm run build
npm run lint
```

See [backend/README.md](./backend/README.md) and [frontend/README.md](./frontend/README.md) for API and implementation details.
