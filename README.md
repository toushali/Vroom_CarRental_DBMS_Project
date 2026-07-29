# Vroom — Vehicle Rental Service Management System (VRSMS)

**DBMS Course Project · Group 6.** A multi-branch car-and-bike rental system covering the full
rental lifecycle: customer registration & licence verification, a searchable catalogue with
date-range availability, reservations with one-way drop-off, pickup & return, inspections &
damage reports, itemized billing, maintenance, and management reports.

**Author** : Toushali Banerjee, Arghya Sardar, Debolina Dey

---

## 1. Technology stack (as specified in the FSD)

| Layer | Technology |
|---|---|
| Database | **PostgreSQL** — schema with constraints, indexes, views, and triggers (the graded core) |
| Backend / API | **Node.js via Next.js API routes** — REST-style endpoints under `pages/api/` |
| Front end | **Next.js (React) + TypeScript**, Pages Router, **Tailwind CSS** |
| Auth & access | **bcrypt-hashed passwords + JWT** (httpOnly cookie), role-based access for the **5 roles** |
| DB access | `pg` (node-postgres) connection pool. No ORM, no cloud services. |

Everything runs locally against a standard PostgreSQL instance.

---

## 2. Prerequisites

- **PostgreSQL 14+** (developed on 18) installed and running.
- **Node.js 18+** and npm.

---

## 3. Setup — step by step

### 3.1 Make sure the PostgreSQL server is running

If `psql` says *"connection refused"*, the server is stopped. Start it (one line, in an
**Administrator** PowerShell — adjust `18` to your version):

```powershell
& "C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe" start -D "C:\Program Files\PostgreSQL\18\data" -l "C:\Program Files\PostgreSQL\18\data\log\manual_start.log"
```

Verify it's listening:

```powershell
Test-NetConnection localhost -Port 5432   # expect TcpTestSucceeded : True
```

(Optional, so it auto-starts on boot:
`& "...\pg_ctl.exe" register -N "postgresql-18" -D "...\data" -S auto`.)

### 3.2 Create the database and load the schema + demo data

Open **SQL Shell (psql)** (Start menu), press Enter through the prompts, enter your
`postgres` password, then run:

```sql
CREATE DATABASE vroom;
\c vroom
\i 'D:/Vroom/db/schema.sql'   -- tables, constraints, BR-1..BR-4 triggers, indexes, views
\i 'D:/Vroom/db/seed.sql'     -- demo branches, categories, vehicles (9 categories, 17 cars & bikes)
```

Use **forward slashes** in the paths, even on Windows. Expected: a stream of `CREATE …`
messages ending in `COMMIT`, then several `INSERT 0 N` lines and a final `COMMIT`.

> **Resetting the database:** `db/schema.sql` starts by dropping every table, so you can
> re-run it any time to get a clean schema, then re-run `db/seed.sql` (catalogue) and
> `npm run seed:users` (accounts) to refill. `db/seed.sql` loads all 9 categories and 17
> cars & bikes with correct images.

### 3.3 Install dependencies

```powershell
npm install
```

### 3.4 Configure environment

```powershell
copy .env.example .env.local
```

Edit `.env.local` and set your real Postgres password + any random secret:

```
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@localhost:5432/vroom
JWT_SECRET=any-long-random-string
```

### 3.5 Create the demo login accounts

This hashes the passwords with bcrypt and inserts all five accounts (§4):

```powershell
npm run seed:users
```

### 3.6 Start the app

```powershell
npm run dev
```

Open **http://localhost:3000**.

---

## 4. Pre-added users (created by `npm run seed:users`)

**Every demo account uses the password: `password123`**

| # | Email | Password | Role | What they can do |
|---|---|---|---|---|
| 1 | `admin@vroom.example` | `password123` | **Administrator** | Everything: branches, staff accounts & roles, system reports — plus all staff/fleet screens |
| 2 | `staff@vroom.example` | `password123` | **Branch Staff** | Confirm reservations, verify licences, pickup, return, generate & settle bills |
| 3 | `manager@vroom.example` | `password123` | **Fleet Manager** | Manage vehicles & categories, availability blocks, utilization & revenue reports |
| 4 | `tech@vroom.example` | `password123` | **Maintenance Technician** | Schedule/close maintenance jobs (auto-blocks the vehicle, sets out-of-service) |
| 5 | `customer@vroom.example` | `password123` | **Customer** | Browse, reserve, view bookings & bills, manage licences. **Has verified LMV + MCWG + MCWOG licences** so it can book both cars and bikes immediately |

You can also create a brand-new customer from the **Register** page. New staff/admins are
created **inside the app** by an administrator (Admin → Staff & roles) — there is no
self-registration for staff (this is intentional RBAC).

### The five roles (FSD §6)

`customer` · `branch_staff` · `fleet_manager` · `maintenance_technician` · `administrator`.
A customer row implies the `customer` role; a staff row carries one of the four back-office
roles. Each login lands on its own home page, and the top-nav only shows sections the role may use.

---

## 5. How to use it (typical demo flow)

1. **Customer** (`customer@vroom.example`) → **Vehicles** → open a car → pick dates & branches →
   **Confirm reservation**. It is created as **confirmed** because this customer already has a
   verified LMV licence. (A customer without a verified licence is rejected — that's BR-3.)
2. **Branch Staff / Admin** → **Staff → Reservations & licences**:
   - **Verify licences** awaiting approval (needed before a customer can book).
   - **Confirm** any `pending` reservation, then **Pick up** a confirmed one → records a
     pre-rental inspection and creates the rental (vehicle becomes `rented`).
   - **Return** the rental → post-rental inspection + optional damage reports →
     the system generates the **itemized bill** (duration + extra-km + fuel + damage + 18% tax).
   - **Bills** → **Mark paid**.
3. **Fleet Manager** → **Fleet** → add vehicles/categories, set availability blocks, view reports.
4. **Maintenance Technician** → **Maintenance** → schedule a job (auto-creates an availability
   block so the vehicle can't be reserved — BR-2); **Complete** it to restore the vehicle.
5. **Administrator** → **Admin** → branches, staff & roles, and the operations report
   (outstanding bills, active rentals, maintenance cost per branch).

> **"Accepting" reservations:** normal customer bookings are auto-confirmed by the database
> (BR-1/2/3 pass at booking time), so there's nothing to approve — you just handle
> **pickup → return → billing** from *Staff → Reservations & licences*. Any `pending`
> reservation there has a **Confirm** button.

### Feature highlights

- **Cars *and* bikes** — the catalogue has 9 categories and 17 vehicles (SUVs, sedans, hatchbacks,
  MPV, luxury, plus scooters and motorcycles). Bikes require a two-wheeler licence class
  (**MCWG**/**MCWOG**), which the BR-3 licence check enforces.
- **Branch scoping (FR-10.2)** — branch staff see only their **own branch's** reservations and bills;
  administrators see all branches.
- **Overdue rentals (FR-4.3)** — an active rental past its end date is badged **overdue** on the
  staff dashboard.
- **Report period (FR-9.2)** — the Reports page has a **from/to** date filter for revenue per category.
- **Multi-photo inspections (FR-5.3)** — pickup/return let staff attach several photo URLs per inspection.
- **Admin depth** — full branch **create/edit/delete**, and **customer suspend/reactivate**
  (Admin → Customers). A suspended customer is blocked at login.

See `plan/gap-analysis.md` for the full FSD-vs-built coverage table.

---

## 6. Business rules — enforced in the database (FSD §7)

| Rule | Enforcement (see `db/schema.sql`) |
|---|---|
| **BR-1** no overlapping reservations | GiST **exclusion constraint** on `(vehicle_id, tstzrange(start_date,end_date))` |
| **BR-2** no reservation during a maintenance/availability block | trigger `reservation_block_overlap` |
| **BR-3** verified, class-matching licence before confirm | trigger `reservation_licence_check` |
| **BR-4** damage charges need a post-inspection + damage report | trigger `bill_damage_evidence` |

Plus integrity constraints: `end_date > start_date`, `odometer_in ≥ odometer_out`, fuel 0–100,
bill total = Σ components + tax, unique `reg_no` / emails, `rentals.reservation_id` &
`bills.rental_id` UNIQUE. To see a rule fire, try to book the same car for overlapping dates,
or book a car that's under maintenance — the database rejects it and the message shows in the UI.

---

## 7. Project structure

```
db/schema.sql          # all DDL: tables, constraints, triggers, indexes, views
db/seed.sql            # demo branches, categories, vehicles
scripts/seed-users.mjs # demo login accounts (bcrypt-hashed)
lib/                   # db pool, auth (bcrypt/JWT), api guards, formatting
pages/                 # React screens (Pages Router)
pages/api/             # Node.js REST endpoints
components/            # Layout (role-aware nav), shared UI

```

Reports read straight from database **views**: `v_fleet_utilization`, `v_revenue_per_category`,
`v_outstanding_bills`, `v_active_rentals`, `v_maintenance_cost`.

---

## 8. Troubleshooting

- **`psql: connection refused`** → the server is stopped; run the `pg_ctl start` command in §3.1.
- **`password authentication failed`** → wrong password in the psql prompt or in
  `DATABASE_URL`. They must match your Postgres `postgres` user password.
- **App loads but no vehicles** → you skipped `db/seed.sql` (§3.2).
- **Login says "Invalid email or password"** → you skipped `npm run seed:users` (§3.5),
  or you edited `.env.local` after starting the server (restart `npm run dev`).
- **Changed `.env.local` or `tailwind.config.js`** → restart `npm run dev` (env/config are read at startup).
- **pgAdmin won't open** → not needed; use SQL Shell (psql). pgAdmin being broken doesn't affect the app.

---

## 9. Notes / out of scope (FSD §12)

- Payment is recorded manually (no payment gateway).
- Inspection photos use a URL field (object storage is a future enhancement).
