# Task Tracker

A full-stack MERN task tracker app — create, manage, filter, search, and sort tasks with priorities, statuses, and due dates.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/task-tracker run dev` — run the React frontend (port 26123)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- **Frontend**: React 19, Vite 7, Tailwind CSS v4, shadcn/ui, TanStack Query, wouter
- **Backend**: Express 5, Mongoose + MongoDB Atlas
- **API codegen**: Orval (from OpenAPI spec in `lib/api-spec/openapi.yaml`)
- **Validation**: Zod, react-hook-form

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/api-client-react/src/generated/` — auto-generated React Query hooks (do not edit manually)
- `lib/api-zod/src/generated/` — auto-generated Zod schemas
- `artifacts/api-server/src/models/Task.ts` — Mongoose Task model
- `artifacts/api-server/src/routes/tasks.ts` — CRUD route handlers
- `artifacts/task-tracker/src/pages/Home.tsx` — main task board page
- `artifacts/task-tracker/src/components/TaskCard.tsx` — task card with edit/delete/due-date
- `artifacts/task-tracker/src/components/TaskForm.tsx` — create/edit form
- `artifacts/task-tracker/src/components/ThemeProvider.tsx` — dark/light mode context

## Architecture decisions

- Contract-first API: OpenAPI spec → codegen → typed hooks. Never write fetch calls manually.
- MongoDB Atlas via MONGODB_URI secret; Mongoose connects on server startup.
- Dark mode stored in localStorage, synced via ThemeProvider wrapping the app.
- Client-side search/sort on top of server-side status/priority filter for instant UX.

## Product

- **Tasks**: title, description, status (todo/in-progress/done), priority (low/medium/high), optional due date
- **Board**: stat cards (total/todo/in-progress/done), filter by status+priority, search by title/description, sort by newest/oldest/due-date/priority
- **Due dates**: overdue tasks get red border + "Overdue by X days" label; due-today tasks get amber border
- **Dark mode**: toggle in header, persists across sessions via localStorage

## Gotchas

- Run codegen after any change to `lib/api-spec/openapi.yaml` before touching frontend hooks.
- The `@workspace/api-client-react` barrel re-exports everything — always import from the package root, never from `/src/generated/` deep paths (Vite can't resolve them).
- MongoDB `_id` is used as the task identifier throughout (not `id`).

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._
