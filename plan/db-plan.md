# Vroom — Database Plan

**Project:** Vehicle Rental Service Management System (VRSMS) — DBMS Course Project, Group 6
**This document covers the DATABASE.** It records the current PostgreSQL/Supabase state, the gaps vs. the SRS, and the concrete work to make the DB the authoritative source of truth (constraints, triggers, views, indexes). It is the companion to [frontend-plan.md](frontend-plan.md).

> The frontend (Phases 0–5) is already built and does **application-layer pre-checks** for the business rules. This plan moves those rules into the database (NFR-2: "never relying on the UI alone"). Where an item makes a frontend pre-check redundant, that's noted — the UI checks stay as fast UX feedback.

---

## 1. Current database state (from `supabase/migrations/`)

**Tables (14):** `branches`, `staff`, `customers`, `driving_licences`, `vehicle_categories`, `vehicles`, `vehicle_availability`, `reservations`, `rentals`, `bills`, `inspections`, `damage_reports`, `maintenance`, `user_roles`.

**Roles:** enum `app_role = ('customer','staff','admin')` — **3 roles** (SRS specifies 5).

**Functions / RPCs:**
- `has_role(uuid, app_role)`, `is_staff_or_admin(uuid)` — SECURITY DEFINER, used by RLS.
- `handle_new_user()` — trigger on `auth.users` insert; creates a `customers` row (name/email/phone) + a `customer` role.
- `bootstrap_first_admin()`, `set_user_role(uuid, app_role, boolean)` — exist in the **live DB** (present in generated `types.ts` and granted in migration 4) but their `CREATE FUNCTION` bodies are **NOT in the migration files**. ⚠️ See M1.

**RLS:** enabled on all tables. Public read on catalogue tables (`branches`, `vehicle_categories`, `vehicles`, `vehicle_availability`); self-or-staff on customer/transaction tables; staff/admin-only on operational tables (`inspections`, `damage_reports`, `maintenance`).

**Triggers:** only `on_auth_user_created` (→ `handle_new_user`). No business-rule triggers.

**Indexes:** only the implicit PK / UNIQUE indexes (`vehicles.reg_no` UNIQUE). **No secondary indexes** despite SRS §8.4 / NFR-1.

**Seed:** `vehicles.image_url` backfilled by model (migration 3). No broader seed script.

---

## 2. Gap analysis — SRS DB requirements vs. current schema

| Area | SRS ref | Status |
|---|---|---|
| Normalized 3NF schema | §8 | ✅ present |
| FK referential integrity | §8.4 | ✅ present (all relationships are FKs) |
| **BR-1** no overlapping reservations (exclusion constraint) | BR-1, NFR-3 | ❌ app-only |
| **BR-2** no reservation during maintenance/availability block | BR-2 | ❌ app-only |
| **BR-3** verified licence matching vehicle category | BR-3 | ❌ app-only |
| **BR-4** damage charges require post-inspection + damage report | BR-4 | ❌ app-only |
| Integrity: `end_date > start_date`, `odometer_in ≥ odometer_out`, bill total = Σ parts + tax, unique reg/email, rental → confirmed reservation | §7 | ⚠️ partial (reg unique only) |
| Performance indexes | §8.4, NFR-1 | ❌ missing |
| Reporting **views** (utilization, revenue) | §8.4 | ❌ missing (computed client-side) |
| `inspection_photos` table (multiple photos/inspection) | FR-5.3, §8.1 (#12) | ❌ table absent |
| 5 user roles | §6 | ⚠️ 3-role enum |
| Photo/object storage | §11.2 | ❌ URL-field only |
| Reproducible migrations + seed | NFR-6 | ⚠️ two RPCs missing from migrations |

---

## 3. Work items (proposed, prioritized)

Each item is independent and ships as its own versioned migration (NFR-6). DDL below is indicative Postgres/Supabase.

### C0 — Additional integrity constraints (quick wins, do first)
```sql
ALTER TABLE reservations ADD CONSTRAINT res_dates_chk CHECK (end_date > start_date);
ALTER TABLE rentals     ADD CONSTRAINT rental_odo_chk CHECK (odometer_in_km IS NULL OR odometer_out_km IS NULL OR odometer_in_km >= odometer_out_km);
ALTER TABLE customers   ADD CONSTRAINT customers_email_uniq UNIQUE (email);     -- SRS §7
-- vehicles.reg_no already UNIQUE.
```
Frontend already pre-checks dates/odometer; these make it authoritative.

### C1 — BR-1: no overlapping reservations (exclusion constraint) — *highest value*
```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- standard, available on Supabase
ALTER TABLE reservations
  ADD CONSTRAINT reservations_no_overlap
  EXCLUDE USING gist (
    vehicle_id WITH =,
    tstzrange(start_date, end_date) WITH &&
  ) WHERE (status <> 'cancelled');
```
Satisfies BR-1 + NFR-3 (concurrent double-booking impossible at the DB). Replaces the UI overlap check as the guarantee (UI check stays for UX). Confirm reservations inside a transaction.

### C2 — BR-2: block reservations overlapping a maintenance/availability window
Trigger on `reservations` INSERT/UPDATE: reject if any `vehicle_availability` row for the vehicle overlaps `[start_date, end_date]`.
```sql
CREATE FUNCTION enforce_no_block_overlap() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status <> 'cancelled' AND EXISTS (
    SELECT 1 FROM vehicle_availability a
    WHERE a.vehicle_id = NEW.vehicle_id
      AND daterange(a.blocked_from, a.blocked_to, '[]') && daterange(NEW.start_date::date, NEW.end_date::date, '[]')
  ) THEN RAISE EXCEPTION 'Vehicle is blocked (maintenance/hold) for the requested dates';
  END IF; RETURN NEW;
END $$;
CREATE TRIGGER res_block_overlap BEFORE INSERT OR UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION enforce_no_block_overlap();
```

### C3 — BR-3: verified, class-matching licence before confirm
Trigger on `reservations` when `status` becomes `confirmed`: require a verified `driving_licences` row for the customer whose `category = vehicle_categories.licence_class_required`.
```sql
-- BEFORE UPDATE/INSERT; when NEW.status = 'confirmed':
--   join vehicles -> vehicle_categories to get licence_class_required;
--   require EXISTS verified licence with matching category (or NULL requirement).
```
This hardens the current **soft warning** into a real gate at confirm-time (staff still verify licences in `/staff/reservations`).

### C4 — BR-4: damage charges need post-inspection + damage report
Trigger on `bills` INSERT/UPDATE: if `damage_charges > 0`, require a `post` inspection for the rental's reservation with at least one linked `damage_reports` row.
```sql
-- BEFORE INSERT/UPDATE ON bills:
--   if NEW.damage_charges > 0 then EXISTS (inspection it='post' for rental's reservation
--   JOIN damage_reports) else RAISE.
```
The return flow already only sets damage from recorded reports, so this is a guard, not a behavior change.

### C5 — Bill total consistency (derived-value guard, §8.4)
```sql
ALTER TABLE bills ADD CONSTRAINT bill_total_chk
  CHECK (abs(total_amount - (duration_charges + extra_km_charges + fuel_charges + damage_charges + tax_amount)) < 0.01);
```

### I1 — Performance indexes (NFR-1, §8.4)
```sql
CREATE INDEX idx_res_vehicle_dates ON reservations (vehicle_id, start_date, end_date);
CREATE INDEX idx_res_customer      ON reservations (customer_id);
CREATE INDEX idx_res_pickup_branch ON reservations (pickup_branch_id);
CREATE INDEX idx_vehicles_cat_branch_status ON vehicles (category_id, branch_id, status);
CREATE INDEX idx_bills_rental      ON bills (rental_id);
CREATE INDEX idx_avail_vehicle     ON vehicle_availability (vehicle_id, blocked_from, blocked_to);
CREATE INDEX idx_rentals_reservation ON rentals (reservation_id);
```
(The GiST exclusion constraint in C1 also indexes the reservation range.)

### T1 — `inspection_photos` table (FR-5.3) — *frontend feature currently deferred*
```sql
CREATE TABLE inspection_photos (
  photo_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES inspections(inspection_id) ON DELETE CASCADE,
  url text NOT NULL,
  caption text,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
-- RLS: staff/admin write; read follows inspection visibility.
```
Unblocks the pickup/return inspection UI to attach multiple photos (currently inspections store a single fuel/odo note only).

### R1 — 5-role model (§6)
SRS roles: Customer, Branch Staff, Fleet Manager, Maintenance Technician, Administrator. Options:
- **(a)** Extend enum: `ALTER TYPE app_role ADD VALUE 'manager'; ADD VALUE 'technician';` then refine RLS so manager/technician map to the right tables (catalogue/reports vs. maintenance). Frontend `useAuth` + `RequireRole` + nav already centralize role logic — low blast radius.
- **(b)** Keep 3 DB roles, model the extra two as `staff.role` sub-types (UI already treats Fleet/Maintenance as staff views). Cheapest; least faithful.
Recommendation: **(a)** for the grading rubric's "five defined user roles".

### V1 — Reporting views (§8.4) — replace client-side computation
```sql
CREATE VIEW v_fleet_utilization AS ...;   -- booked days vs available days per vehicle/category
CREATE VIEW v_revenue_per_category AS ...; -- Σ bills.total grouped by category, by period
CREATE VIEW v_outstanding_bills AS ...;    -- unpaid bills per branch
CREATE VIEW v_branch_activity AS ...;      -- active rentals + upcoming pickups/returns per branch
CREATE VIEW v_maintenance_cost AS ...;     -- maintenance spend per vehicle/branch
```
`/manage/reports` and `/admin/reports` then `select` from views instead of aggregating in JS — transparent swap, faster, single source of truth.

### S1 — Object storage for photos (§11.2, future)
Create a Supabase Storage bucket for inspection photos; `inspection_photos.url` points at it. Add a signed-upload flow in the inspection UI. Lower priority — URL field works for the academic build.

### M1 — Migration reproducibility (NFR-6)
- Capture `bootstrap_first_admin()` and `set_user_role()` `CREATE FUNCTION` bodies into a checked-in migration (they exist live but aren't in `supabase/migrations/`).
- Add a **seed script** (branches, categories, vehicles, a demo customer + licence) so a fresh DB is reproducible for grading.

---

## 4. Suggested migration order
1. **M1** (capture missing functions) — make source reproduce live, before changing anything.
2. **C0 + I1** — cheap constraints + indexes (no behavior change, immediate integrity/perf).
3. **C1** (BR-1 exclusion) → **C2/C3/C4** (BR triggers) → **C5** (bill total).
4. **T1** (`inspection_photos`) + frontend photo UI (un-defer FR-5.3).
5. **V1** (views) + repoint reports.
6. **R1** (5-role split) + RLS refinement.
7. **S1** (storage) — optional/future.

## 5. Frontend touchpoints after DB hardening
- BR-1/BR-2/BR-3 UI pre-checks **stay** (fast feedback) but become non-authoritative; surface DB rejection messages gracefully (the insert/update handlers already `toast` Postgres errors).
- After **C1**, reservation confirmation should run in a transaction and treat a unique/exclusion violation as "just got taken."
- After **T1**, add the photo uploader to `/staff/pickup` and `/staff/return`.
- After **V1**, swap report queries to the views.
- After **R1**, extend `RequireRole` / nav with `manager` + `technician` (logic is already centralized).

## 6. Out of scope (per SRS §12)
Payment-gateway integration, telematics/GPS, notifications, multi-currency, native mobile. Payment status remains manual.
