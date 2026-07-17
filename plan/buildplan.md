# Vroom — Build Plan

**Vehicle Rental Service Management System (VRSMS)** · DBMS Course Project, Group 6

This is the plan for the **from-scratch rebuild** on the exact stack the FSD (SRS) specifies. The previous Lovable/Supabase code was removed; only `plan/` and `resources/` were kept. The FSD (`resources/Group 6_ Vehicle Rental Project.pdf`) and the ERD (`resources/Car Rental System ERD (1).png`) are the authoritative sources.

## 1. Technology stack (per FSD §1.3)

| Layer | Technology |
|---|---|
| Database | **PostgreSQL** — plain SQL DDL with constraints, indexes, views, triggers |
| Backend / API | **Node.js via Next.js API routes** (`pages/api/*`, REST-style) |
| Front End | **Next.js (React) + TypeScript**, Pages Router, **Tailwind CSS** |
| Auth & Access | **Custom JWT + bcrypt**, role-based access control for the **5 roles** |
| DB access | `pg` (node-postgres) connection pool |
| Tooling | Versioned `db/schema.sql` + `db/seed.sql` + a Node user-seeder, all in source control |

No ORM, no Supabase, no cloud services — everything runs locally against a standard PostgreSQL instance, which is the most direct thing to explain in a viva.

## 2. Project layout

```
db/
  schema.sql        # all DDL: tables, constraints, BR triggers, indexes, views
  seed.sql          # demo branches, categories, vehicles
lib/
  db.ts             # pg Pool singleton
  auth.ts           # bcrypt hash/verify, JWT sign/verify, cookie + session helpers
  api.ts            # method routing, requireAuth / requireRole guards
  format.ts         # ₹ money + date helpers, role constants
scripts/
  seed-users.mjs    # inserts demo accounts (bcrypt-hashed) for all 5 roles
pages/
  index.tsx, login.tsx, register.tsx
  vehicles/index.tsx, vehicles/[id].tsx        # customer catalogue + reserve
  account.tsx, bookings/index.tsx, bookings/[id].tsx
  staff/index.tsx, staff/reservations.tsx, staff/pickup/[id].tsx,
  staff/return/[id].tsx, staff/bills.tsx
  manage/vehicles.tsx, manage/categories.tsx, manage/availability.tsx, manage/reports.tsx
  maintenance/index.tsx
  admin/index.tsx, admin/branches.tsx, admin/staff.tsx, admin/reports.tsx
  api/**                                        # one handler per resource
components/
  Layout.tsx, ui bits
styles/globals.css
```

## 3. Data model (matches ERD/FSD §8, targeting 3NF)

14 entities, integer surrogate PKs (SERIAL) for readability. Auth is folded into the two person entities — **`customers`** and **`staff`** each get `email` + `password_hash`; the 5 roles come from: a customer row ⇒ role `customer`, and `staff.role` ∈ {`branch_staff`, `fleet_manager`, `maintenance_technician`, `administrator`}. This keeps the schema equal to the ERD (no extra users table) while satisfying "passwords hashed, RBAC for 5 roles."

Entities: `branches`, `staff`, `customers`, `driving_licences`, `vehicle_categories`, `vehicles`, `vehicle_availability`, `reservations`, `rentals`, `bills`, `inspections`, `inspection_photos`, `damage_reports`, `maintenance`. Every ERD relationship line is a FOREIGN KEY (`ON DELETE CASCADE` for dependent photos/licences, `RESTRICT`/default for financial rows).

## 4. Business rules — enforced in the database (FSD §7)

| Rule | Enforcement |
|---|---|
| **BR-1** no overlapping reservations | `EXCLUDE USING gist (vehicle_id WITH =, tstzrange(start_date,end_date) WITH &&) WHERE status<>'cancelled'` (needs `btree_gist`) |
| **BR-2** no reservation during a maintenance/availability block | `BEFORE INSERT/UPDATE` trigger on `reservations` checking `vehicle_availability` overlap |
| **BR-3** verified, class-matching licence before confirm | `BEFORE INSERT/UPDATE` trigger on `reservations`: when `status='confirmed'`, require a verified `driving_licences` row with `category = vehicle_categories.licence_class_required` |
| **BR-4** damage charges need post-inspection + damage report | `BEFORE INSERT/UPDATE` trigger on `bills`: if `damage_charges>0`, require a `post` inspection with a linked `damage_reports` row for that rental |

Additional integrity (CHECK/UNIQUE): `end_date > start_date`; `odometer_in ≥ odometer_out`; fuel levels 0–100; `bill.total = Σ components + tax`; unique `reg_no` and unique customer/staff `email`; `rentals.reservation_id` UNIQUE (1:0..1); `bills.rental_id` UNIQUE (1:1). The app layer adds friendly pre-checks but the DB is authoritative (NFR-2).

## 5. Indexes & views (FSD §8.4, §10)

- **Indexes:** `reservations(vehicle_id,start_date,end_date)`, `vehicles(category_id,branch_id,status)`, `bills(rental_id)`, plus `reservations(customer_id)`, `rentals(reservation_id)`, `vehicle_availability(vehicle_id,blocked_from,blocked_to)`.
- **Views:** `v_fleet_utilization`, `v_revenue_per_category`, `v_outstanding_bills`, `v_active_rentals`, `v_maintenance_cost` — reports `SELECT` straight from these.

## 6. Roles & access (FSD §6)

`customer` · `branch_staff` · `fleet_manager` · `maintenance_technician` · `administrator`. A JWT (httpOnly cookie) carries `{ id, kind, role, branch_id }`. `requireRole()` guards each API route; the nav shows only the sections a role may use. Branch staff are scoped to their own branch (FR-10.2).

## 7. Feature coverage (FR map)

- **Customer & Licence (FR-1):** register (name/email/phone/address/DOB), add licences, staff verification, account/status.
- **Catalogue (FR-2):** categories & vehicles with rates/status; browse + filter by category/model/fuel/branch and **date-range availability**.
- **Reservation (FR-3):** reserve with date range + pickup/one-way dropoff, price estimate, states + cancel; BR-1/2/3 enforced.
- **Pickup/Return (FR-4/5/6):** create rental from confirmed reservation + pre-inspection; return with post-inspection, damage reports, and an itemized bill (duration + extra-km + fuel + damage + tax); mark paid.
- **Maintenance (FR-7):** schedule jobs → availability block + out-of-service; complete → restore.
- **Branch/Staff admin (FR-8):** branch CRUD; staff account + role management, activate/deactivate.
- **Reporting (FR-9):** utilization, revenue/category, outstanding bills, active rentals, maintenance cost.

## 8. Setup (full steps land in README.md when the build is done)

1. Install PostgreSQL + Node.js.
2. `createdb vroom`
3. `psql -d vroom -f db/schema.sql`
4. `psql -d vroom -f db/seed.sql`
5. `npm install`
6. copy `.env.example` → `.env.local`, set `DATABASE_URL` + `JWT_SECRET`
7. `npm run seed:users` (creates the 5 demo logins)
8. `npm run dev` → http://localhost:3000

## 9. Build order

DB schema → seed → libs (db/auth/api) → auth pages+api → customer flow → staff flow → manager → maintenance → admin → README. Each layer is independently testable.
