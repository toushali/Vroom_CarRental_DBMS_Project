# Vroom — Vehicle Rental Service Management System

A full-stack web app for a multi-branch car & bike rental company, built as a **Database Management Systems course project** (Group 6). It covers the complete rental lifecycle: customer registration with licence verification, a searchable catalogue with branch-level availability, date-range reservations with one-way drop-off, pickup/return handling, pre-/post-rental inspections with damage reports, itemized billing, maintenance tracking, and management reporting.

> **Status:** Frontend complete (all phases). The PostgreSQL/Supabase schema exists and is wired up; remaining database-hardening work (rule-enforcing triggers, indexes, views, photo table) is documented in [plan/db-plan.md](plan/db-plan.md).

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | [TanStack Start](https://tanstack.com/start) (React 19, SSR) + Vite 7 |
| Routing | TanStack Router (file-based, `src/routes/`) |
| UI | [shadcn/ui](https://ui.shadcn.com) (Radix primitives) + Tailwind CSS v4 |
| Backend / DB | [Supabase](https://supabase.com) (PostgreSQL + Auth + RLS) |
| Forms / validation | react-hook-form + zod |
| Icons | lucide-react · Toasts: sonner |

---

## Getting started

### Prerequisites
- **Node.js 20+** (developed on v24) and **npm**

### 1. Install dependencies
This project was exported from Lovable (built with bun), so install with legacy peer-dep resolution:
```bash
npm install --legacy-peer-deps
```

### 2. Environment variables
A `.env` is included with the project's Supabase credentials. If you point at your own Supabase instance, set:
```
VITE_SUPABASE_URL="https://<project>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<anon-key>"
```

### 3. Run the dev server
```bash
npm run dev
```
Open **http://localhost:8080**.

### Available scripts
| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server (HMR) |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |

---

## Features by role

**Customer** — browse & filter the catalogue (category, fuel, branch, date-range availability), manage profile + driving licences, reserve a vehicle (with licence/availability checks), view bookings and itemized bills.

**Branch Staff** — dashboard of pickups/returns/active rentals, confirm reservations, verify licences, record pre-/post-rental inspections, raise damage reports, generate itemized bills, mark bills paid.

**Fleet Manager** (staff) — vehicle & category CRUD, availability blocks, utilization & revenue reports.

**Maintenance** (staff) — schedule jobs that block availability and take a vehicle out of service, then complete to restore it.

**Administrator** — manage branches, grant staff/admin roles, and view per-branch operations reports (outstanding bills, active rentals, maintenance cost).

### First-time setup (roles)
Roles are stored in Supabase. To unlock the back-office on a fresh system:
1. Sign up / sign in, then go to **`/admin`** → **"Become the first admin"** (bootstraps the first administrator).
2. **Admin → Branches**: add at least one branch.
3. **Admin → Staff & roles**: grant yourself or others **staff/admin** and assign a branch.

The header navigation is role-aware — Staff / Fleet / Admin links appear based on your role.

---

## Project structure
```
src/
  routes/                 # file-based pages (TanStack Router)
    index.tsx             # landing (animated hero)
    auth.tsx, account.tsx
    vehicles.index.tsx, vehicles.$id.tsx
    bookings.index.tsx, bookings.$id.tsx
    staff.*.tsx           # staff dashboard, pickup, return, bills, reservations
    manage.*.tsx          # fleet: vehicles, categories, availability, reports
    maintenance.index.tsx
    admin.*.tsx           # admin: branches, staff/roles, reports
  components/
    ui/                   # shadcn/ui components
    site-header.tsx, require-role.tsx
  hooks/                  # use-auth, use-staff-profile
  integrations/supabase/  # client + generated types
  styles.css              # Tailwind + landing-hero animation
supabase/migrations/      # database schema (SQL)
plan/                     # project planning docs
```

---

## Database

The schema (14 tables in 3NF: branches, staff, customers, driving_licences, vehicle_categories, vehicles, vehicle_availability, reservations, rentals, bills, inspections, damage_reports, maintenance, user_roles) lives in [`supabase/migrations/`](supabase/migrations/). Row-Level Security is enabled on every table; access is role-based.

Business rules (no double-booking, maintenance-window blocks, licence-class match, damage-evidence) are currently checked in the application layer; moving them into database constraints/triggers — plus indexes, reporting views, and an `inspection_photos` table — is planned in [plan/db-plan.md](plan/db-plan.md).

---

## Planning documents
- [plan/frontend-plan.md](plan/frontend-plan.md) — frontend feature plan, phase breakdown, and build status (all phases ✅).
- [plan/db-plan.md](plan/db-plan.md) — database state, gaps vs. the SRS, and the rule-enforcement / indexing / views roadmap.

---

*DBMS Course Project · Group 6 · Vehicle Rental Service Management System*
