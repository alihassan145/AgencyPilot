# AgencyPilot

A full-stack management system for agencies: clients, leads, tasks, attendance, leave and payroll in one place, with a separate view for each role.

**Stack:** React 19, Vite, Redux Toolkit, Tailwind CSS · Node.js, Express 5, MongoDB (Mongoose), optional Redis cache

## What it does

- **Role-based access:** admin, manager, employee and client roles, with permissions checked in API middleware and an audit log.
- **Work management:** tasks, departments, leads and client records, plus a client portal.
- **People operations:** attendance, leave requests and payroll.
- **Reporting:** dashboards, reports and a recent activity feed.
- **Notifications:** in-app notifications and WhatsApp integration.
- **API docs:** Swagger UI at `/api/docs`.

## Run it locally

You need Node.js 20.19 or newer and a MongoDB database.

**Backend**

```bash
cd backend
npm install
```

Create `backend/.env`:

```bash
MONGO_URI=mongodb://127.0.0.1:27017/agencypilot
JWT_SECRET=replace-with-a-long-random-string
PORT=5001
# Set these before seeding. Never use the built-in defaults on a public server.
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
SEED_MANAGER_EMAIL=
SEED_MANAGER_PASSWORD=
SEED_EMPLOYEE_EMAIL=
SEED_EMPLOYEE_PASSWORD=
SEED_CLIENT_USER_EMAIL=
SEED_CLIENT_USER_PASSWORD=
# REDIS_URL=redis://127.0.0.1:6379   # optional
```

```bash
npm run seed   # creates departments, roles and first users
npm run dev    # http://localhost:5001
```

**Frontend**

```bash
cd frontend
npm install
npm run dev    # http://localhost:5173
```

Set `VITE_API_BASE_URL` if the API is not at `http://localhost:5001`.

## Project layout

| Path | Contents |
|---|---|
| `backend/src/routes`, `controllers`, `services` | REST API and business logic |
| `backend/src/middleware` | Auth, permissions, validation, monitoring |
| `backend/src/models` | Mongoose models |
| `frontend/src/pages` | Pages grouped by role |
| `docs/DEPLOYMENT.md` | Production deployment |
| `monitoring` | Prometheus, Alertmanager and Grafana config |

## Status

The frontend test suite needs repair: its tests currently fail.
