# Vroom — Frontend Plan

**Project:** Vehicle Rental Service Management System (VRSMS) — DBMS Course Project, Group 6
**This document covers the FRONTEND only.** The PostgreSQL/Supabase schema already exists (14 tables + role RPCs) and is **out of scope** for this plan — UI reads/writes existing tables, no DB changes.

> Source of truth: `Group 6_ Vehicle Rental Project.pdf` (SRS) + the ERD diagram. Feature IDs below map to the SRS functional requirements (FR-x.y), business rules (BR-x), and use cases (UC-x).

## Build status
- ✅ **Phase 0 — Foundations** (Vroom rebrand, Inter heading font, animated landing hero, role-aware header)
- ✅ **Phase 1 — Customer surface** (signup address/DOB, `/account` + licences, catalogue filters + availability, reserve gating, booking detail + bill view)
- ✅ **Phase 2 — Branch Staff** (`/staff` dashboard, reservations + licence verify, pickup, return + bill, bills + mark paid) — **Admin slice pulled forward**: `/admin` (bootstrap first admin), `/admin/branches`, `/admin/staff` (grant roles). Branch scoping: staff = own branch, admin = all. ⚠️ Inspection photos (FR-5.3) deferred — no `inspection_photos` table in DB.
- ✅ **Phase 3 — Fleet Manager** (`/manage` → vehicle CRUD + status, category CRUD, availability blocks, utilization + revenue reports). Gated to staff/admin.
- ✅ **Phase 4 — Maintenance** (`/maintenance` → schedule jobs that block availability + set out-of-service, complete to restore; surfaced from the Fleet hub) (FR-7, UC-4).
- ✅ **Phase 5 — Admin** (`/admin/reports` → outstanding bills, active rentals, maintenance cost per branch) (FR-9.3). Branches + staff/roles already shipped in Phase 2.

**All planned frontend phases complete.** Remaining items are DB-side and explicitly deferred (see §8): the 5-role enum split, `inspection_photos` table (FR-5.3), and authoritative BR-1..BR-4 trigger/constraint enforcement.

---

## 1. Tech Stack (as imported from Lovable)

| Layer | Tech |
|---|---|
| Framework | TanStack Start (React 19, SSR) + Vite 7 |
| Routing | TanStack Router (file-based, `src/routes/`) |
| UI kit | shadcn/ui (Radix primitives) — full set already in `src/components/ui/` |
| Styling | Tailwind CSS v4 |
| Data | Supabase JS client (`src/integrations/supabase/client.ts`) |
| Forms | react-hook-form + zod (installed, not yet used) |
| Toasts | sonner |
| Data fetching | @tanstack/react-query (installed, not yet wired) |

---

## 2. Foundational / Global Changes (apply before any phase)

These are app-wide and should land first regardless of build order.

- **F1 — Brand rename:** "Drive" → **"Vroom"** everywhere (header logo, page titles/meta, footer, landing copy, `__root.tsx` meta defaults currently say "Lovable App").
- **F2 — Heading font → Space Grotesk:** replace `--font-display: "Instrument Serif"` with **Space Grotesk** in `src/styles.css`; load via the `<link>` tags already added in `__root.tsx`. This fixes the serif look on "Available vehicles" and applies to all `h1–h4` (the base layer sets headings to `--font-display`).
- **F3 — Body font:** keep **Inter** (already wired) for body text.
- **F4 — Remove Lovable placeholders:** default meta title/description/author in `__root.tsx`, OG/twitter tags → Vroom branding.
- **F5 — Role-aware navigation:** header currently links to a non-existent `/admin`. Rebuild nav to be role-aware for the 5 SRS roles (see §5).

---

## 3. Current State Inventory (what already exists)

| Route | File | Status |
|---|---|---|
| `/` | `routes/index.tsx` | Landing page (hero + 3 feature cards). Customer-only copy. |
| `/auth` | `routes/auth.tsx` | Sign in / Sign up (email+password, name+phone on signup). |
| `/vehicles` | `routes/vehicles.index.tsx` | Catalogue: text search + category filter. **No date-range availability filter.** |
| `/vehicles/$id` | `routes/vehicles.$id.tsx` | Vehicle detail + reservation form (dates, pickup/dropoff, price estimate). |
| `/bookings` | `routes/bookings.tsx` | Customer reservations list + cancel. |
| `/admin` | — | **MISSING** (header links to it; 404). |

Supporting: `hooks/use-auth.ts` (session + `user_roles` → `isStaff`), `components/site-header.tsx`, `lib/vehicle-specs.ts` (derived spec display).

**Roles available in DB:** `app_role` enum = `customer | staff | admin`. RPCs: `bootstrap_first_admin`, `has_role`, `is_staff_or_admin`, `set_user_role`.
> Note: the SRS names **5 roles** (Customer, Branch Staff, Fleet Manager, Maintenance Technician, Administrator). The DB enum currently has **3** (customer/staff/admin). The frontend will model the 5 SRS roles in the UI; mapping the extra roles onto the DB enum is a later DB concern — flagged in §8.

---

## 4. Gap Analysis — SRS requirements vs. current frontend

Legend: ✅ done · 🟡 partial · ❌ missing

### 4.1 Customer & Licence (FR-1.x)
- FR-1.1 Register (name, email, phone, address, DOB) — 🟡 (signup captures name+phone only; **address/DOB missing**)
- FR-1.2 Store one+ driving licences (class, issuing state/date, verified flag) — ❌
- FR-1.3 Unverified customer cannot complete reservation — ❌ (no licence gate in UI)
- FR-1.4 Customer status + registration timestamp — ❌ (no profile page)

### 4.2 Vehicle & Catalogue (FR-2.x)
- FR-2.1 Categories (rates, licence class, max km/day) — 🟡 (shown read-only; no manager CRUD)
- FR-2.2 Vehicles (reg, model, year, fuel, branch, category, rates, status) — 🟡 (browse only; no CRUD)
- FR-2.3 Browse + filter by category/model/fuel/branch **availability for a date range** — 🟡 (missing fuel/branch filters + date-range availability)
- FR-2.4 Vehicle status tracking — 🟡 (displayed; not managed)

### 4.3 Reservation (FR-3.x)
- FR-3.1 Reserve with date range + pickup/(diff) dropoff — ✅
- FR-3.2 Reject overlapping reservation (BR-1) — ❌ UI feedback (DB enforces; UI should pre-check + show error)
- FR-3.3 Reject maintenance-window overlap (BR-2) — ❌ UI feedback
- FR-3.4 Verify valid/verified licence class matches category (BR-3) — ❌ UI gate
- FR-3.5 Estimated price at reservation — ✅ (days × base rate)
- FR-3.6 Reservation states + cancel before pickup — 🟡 (cancel exists; status lifecycle UI minimal)

### 4.4 Rental Pickup & Return (FR-4.x) — Branch Staff
- FR-4.1 Create rental from confirmed reservation (pickup time, staff, out-odo, out-fuel) — ❌
- FR-4.2 Record return (dropoff time, in-odo, in-fuel) — ❌
- FR-4.3 Rental status (active/returned/overdue) — ❌
- FR-4.4 On return update vehicle status + branch (one-way) — ❌

### 4.5 Inspection & Damage (FR-5.x) — Branch Staff
- FR-5.1 Pre/post-rental inspections (vehicle, staff, rental) — ❌
- FR-5.2 Inspection type, condition, fuel/odo note, notes — ❌
- FR-5.3 Multiple photos per inspection (url, caption, ts) — ❌
- FR-5.4 Damage reports from inspection (area/severity, cost, photo, status) — ❌
- FR-5.5 Damage charges only with post-rental inspection + report (BR-4) — ❌

### 4.6 Billing (FR-6.x)
- FR-6.1 Itemized bill (duration, extra-km, fuel, damage) — ❌
- FR-6.2 Extra-km charge from distance beyond allowance — ❌
- FR-6.3 Fuel charge from out/in fuel difference — ❌
- FR-6.4 Tax → total; payment status/method — ❌
- FR-6.5 Timestamp bill; mark paid — ❌
- (Customer-side: **view my bills** — ❌)

### 4.7 Maintenance (FR-7.x) — Technician / Manager
- FR-7.1 Record scheduled/unscheduled maintenance — ❌
- FR-7.2 Flag → availability block over window (BR-2) — ❌
- FR-7.3 Set out-of-service; restore on completion — ❌

### 4.8 Branch & Staff Admin (FR-8.x) — Administrator
- FR-8.1 CRUD branches — ❌
- FR-8.2 Create staff accounts (branch + role), activate/deactivate — ❌

### 4.9 Reporting (FR-9.x)
- FR-9.1 Fleet utilization (booked vs available days, per vehicle/category) — ❌
- FR-9.2 Revenue per category over period — ❌
- FR-9.3 Outstanding bills + active rentals per branch — ❌

### 4.10 Auth & Access (FR-10.x)
- FR-10.1 Authenticate + role-based module/record access — 🟡 (auth works; RBAC nav incomplete)
- FR-10.2 Branch staff restricted to own branch — ❌ (UI scoping)

---

## 5. Target Route Map (frontend deliverable)

### Customer surface
- `/` — landing (rebranded Vroom)
- `/auth` — sign in / sign up (**add address + DOB** → FR-1.1)
- `/vehicles` — catalogue with **date-range availability + fuel + branch filters** (FR-2.3)
- `/vehicles/$id` — detail + reserve, **with licence-class + availability gating** (BR-1/2/3)
- `/account` — **NEW** profile: details, status, **driving licences** add/list + verification state (FR-1.2/1.4)
- `/bookings` — my reservations (existing) + lifecycle states
- `/bookings/$id` — **NEW** reservation detail + **my bill view** (FR-6 customer read)

### Staff / Back-office (role-gated under a shared layout, e.g. `/staff` + `/admin`)
- `/staff` — branch dashboard (today's pickups/returns, active rentals) (FR-9.3, UC-2/3)
- `/staff/reservations` — confirm/manage reservations; verify licences (FR-1.3)
- `/staff/pickup/$reservationId` — pre-rental inspection + create rental (UC-2, FR-4.1, FR-5.1-3)
- `/staff/return/$rentalId` — post-rental inspection + damage + generate bill (UC-3, FR-4.2, FR-5.4-5, FR-6)
- `/staff/inspections` — inspection log + photos + damage reports (FR-5)
- `/staff/bills` — billing list, mark paid (FR-6.5)

### Fleet Manager
- `/manage/vehicles` — vehicle CRUD + status (FR-2.2/2.4)
- `/manage/categories` — category CRUD (FR-2.1)
- `/manage/availability` — availability blocks view (FR-2.4, BR-2)
- `/manage/reports` — utilization + revenue (FR-9.1/9.2)

### Maintenance Technician
- `/maintenance` — maintenance jobs list + create/close; sets out-of-service + availability block (FR-7, UC-4)

### Administrator
- `/admin` — overview
- `/admin/branches` — branch CRUD (FR-8.1)
- `/admin/staff` — staff accounts + roles + activate/deactivate (FR-8.2, uses `set_user_role` RPC)
- `/admin/reports` — system-wide reports (FR-9)

> All back-office routes are **role-gated** in the UI; branch-scoped lists honor FR-10.2 where applicable.

---

## 6. Shared UI / Components to build

- **`RoleGate` / route guards** — redirect non-authorized users; drive nav visibility.
- **Role-aware `SiteHeader`** — show Customer vs Staff vs Manager vs Tech vs Admin nav (replaces broken `/admin` link).
- **`DateRangePicker`** — reused by catalogue filter + reservation (uses installed `react-day-picker`).
- **`StatusBadge`** — consistent status pills (reservation/rental/vehicle/bill/payment statuses).
- **`DataTable`** — sortable/filterable table wrapper (shadcn `table` + tanstack-query) for back-office lists.
- **`FormField` patterns** — adopt react-hook-form + zod for all create/edit forms (NFR-5 validation feedback).
- **`PhotoUploader`** — inspection photos: URL field now (per SRS assumption a public URL field is acceptable), Supabase Storage later.
- **`Money` / formatting helpers** — consistent ₹ formatting, dates.
- **`EmptyState`, `LoadingState`, `ErrorState`** — consistent async UX.

---

## 7. Proposed Build Phases (pick one to start — awaiting your call)

**Phase 0 — Foundations (do first, small):** F1–F5 (Vroom rename, Space Grotesk, role-aware header, remove Lovable placeholders). Low risk, visible win.

**Phase 1 — Customer surface (complete):**
- Signup: add address + DOB (FR-1.1)
- `/account`: profile + driving licences add/list + verified flag display (FR-1.2/1.4)
- Catalogue: date-range + fuel + branch availability filters (FR-2.3)
- Reservation gating: licence-class + availability/overlap pre-checks with clear UI errors (BR-1/2/3, FR-3.x)
- `/bookings/$id` + customer bill view (FR-6 read)

**Phase 2 — Branch Staff workflows:**
- `/staff` dashboard, reservation confirm + licence verification (FR-1.3)
- Pickup → pre-rental inspection + rental create (UC-2, FR-4.1, FR-5.1-3)
- Return → post-rental inspection + damage reports + bill generation (UC-3, FR-4.2, FR-5.4-5, FR-6)
- Bills list + mark paid (FR-6.5)

**Phase 3 — Fleet Manager:** vehicle/category CRUD, availability, reports (FR-2, FR-9.1/9.2)

**Phase 4 — Maintenance Technician:** maintenance jobs + availability blocks + out-of-service (FR-7, UC-4)

**Phase 5 — Administrator:** branches CRUD, staff/roles management, system reports (FR-8, FR-9.3)

> Recommended order: **Phase 0 → 1 → 2 → 3 → 4 → 5**. Each phase is independently demoable.

---

## 8. Notes, Risks & Deferred-to-DB items (not built now)

- **Role enum mismatch:** SRS has 5 roles; DB enum has 3 (`customer/staff/admin`). Frontend will represent Fleet Manager / Maintenance Technician as specialized staff views for now; extending the enum/RLS is a **DB task for later**.
- **Business-rule enforcement (BR-1..BR-4):** authoritative enforcement is in the DB (constraints/triggers per SRS §7). Frontend adds **pre-checks + friendly error messages** only; it must not be the sole guard (NFR-2).
- **RLS / permissions:** back-office writes depend on Supabase RLS policies being in place. If a write is blocked, that's a **DB/policy task**, not a frontend bug — will be flagged when encountered.
- **Photo storage:** using URL fields per SRS assumption (§11.2); Supabase Storage upload is a future enhancement.
- **Reports:** SRS suggests DB views for utilization/revenue (§8.4). Frontend can compute from base tables initially; swapping to views later is transparent.
- **No payment gateway** (out of scope per SRS §12) — payment status set manually.

---

## 9. Acceptance check per phase

Each phase is "done" when: (a) all listed routes render without errors, (b) forms have zod validation + toast feedback (NFR-5), (c) role-gating hides unauthorized nav, (d) async states (loading/empty/error) are handled, and (e) it visibly demos the mapped FRs against the live Supabase data.
