# Vroom — Demo Walkthrough

A sequential script for demonstrating the project end to end, across all five roles. The goal is to show every major feature and prove the four business rules are enforced by the database, not just the UI.

**Length:** ~12–15 minutes. **Accounts:** all use password `password123`.

| Role | Login |
|---|---|
| Customer | `customer@vroom.example` |
| Branch Staff (Bengaluru) | `staff@vroom.example` |
| Fleet Manager | `manager@vroom.example` |
| Maintenance Technician (Mumbai) | `tech@vroom.example` |
| Administrator | `admin@vroom.example` |

---

## 0. Setup (before recording)

1. PostgreSQL running, database loaded (`schema.sql` + `seed.sql`), demo users seeded (`npm run seed:users`). `seed.sql` includes all cars and bikes.
2. `npm run dev` → open `http://localhost:3000`.
3. Keep a psql window connected to `vroom` open — used in Act 6 to prove the rules fire at the database level.

---

## Act 1 — Landing & catalogue (Customer)

1. Open `/`. Point out the three "how it works" steps.
2. Click **Browse vehicles** (`/vehicles`). Show the catalogue: cars and bikes — SUVs, sedans, hatchbacks, an MPV, a luxury sedan, scooters, motorcycles.
3. Demonstrate filters: search "Royal Enfield", filter by category (e.g. Cruiser Bike), by fuel (electric → Tata Nexon EV), by branch, and set an available-from/to date range — vehicles reserved or under maintenance in that window drop out.

**Covers:** FR-2.1–2.4, date-range availability (FR-2.3).

---

## Act 2 — Register, licence, reserve (Customer)

1. Sign in as `customer@vroom.example` (or register a new customer live to show FR-1.1).
2. Go to **Account** (`/account`). Show the existing verified LMV, MCWG, and MCWOG licences. Add a new licence — note it starts unverified until staff approve it.
3. Go to **Vehicles → pick a car** (e.g. Honda City). Show rate, home branch, free-km/day, licence class required, and any unavailable windows.
4. Choose start/end dates, keep pickup = Bengaluru, set drop-off = Mumbai (one-way), watch the price estimate update, click **Confirm reservation**.
5. Land on the booking detail page — status confirmed. Open **My Bookings** to show the list and Cancel option.

**Covers:** FR-1.1/1.2, one-way (FR-3.1), price (FR-3.5), states/cancel (FR-3.6).

Note: this reservation was only accepted because the database checked BR-1, BR-2, and BR-3 at insert time. Act 6 proves those rules block bad data.

---

## Act 3 — Branch Staff: verify, pick up, return, bill

Sign in as `staff@vroom.example` (Bengaluru).

1. **Staff dashboard** (`/staff`): today's awaiting-pickup and active rentals. An active rental past its end date shows an overdue badge (FR-4.3).
2. **Reservations & licences** (`/staff/reservations`): verify a licence awaiting approval (FR-1.3 — gate for BR-3), then find the customer's confirmed reservation and click **Pick up**.
3. **Pickup** (`/staff/pickup/…`): record the pre-rental inspection — condition, note, multiple photo URLs (FR-5.3) — plus out-odometer and out-fuel. Submit → a rental is created and the vehicle becomes rented (FR-4.1, UC-2).

   Example inputs:

   | Field | Value |
   |---|---|
   | Out odometer (km) | `45120` |
   | Out fuel (%) | `90` |
   | Pre-rental condition | `good` |
   | Inspection note | `Minor scratch on rear bumper; tyres, lights and AC OK` |
   | Photo URL 1 | `https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80` |
   | Photo URL 2 | `https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80` |

   At return, use an in-odometer higher than `45120` (e.g. `45680`) and in-fuel lower than `90` (e.g. `70`) so the bill shows real extra-km and fuel charges.

4. Back on the dashboard, click **Return** (`/staff/return/…`):
   - Record the post-rental inspection (condition + photos).
   - Add a damage report (e.g. "scratched left door", ₹2,000) — the evidence BR-4 requires.
   - Enter in-odometer and in-fuel → **Complete return & generate bill**.
5. The itemized bill appears: duration + extra-km + fuel + damage + 18% tax = total (FR-6). The vehicle returns to available at the drop-off branch (FR-4.4).
6. **Bills** (`/staff/bills`) → **Mark paid** (FR-6.5).

**Covers:** FR-1.3, FR-4.1–4.4, FR-5.1–5.4, FR-6.1–6.5, UC-2, UC-3.

---

## Act 4 — Fleet Manager: catalogue, availability, reports

Sign in as `manager@vroom.example`.

1. **Fleet → Vehicles** (`/manage/vehicles`): add a vehicle (category, branch, reg-no, model, rate, image), and change a vehicle's status inline (FR-2.2/2.4).
2. **Fleet → Categories** (`/manage/categories`): add a category with licence class, base rate, extra-km, fuel surcharge, max-km/day (FR-2.1).
3. **Fleet → Availability** (`/manage/availability`): add a manual block on a vehicle for a date window, then remove it (BR-2 data).
4. **Fleet → Reports** (`/manage/reports`): show fleet utilization and revenue per category. Set a from/to period and click **Apply period** — revenue recomputes for that range (FR-9.2).

**Covers:** FR-2.1/2.2/2.4, FR-9.1/9.2. Reports read from database views (`v_fleet_utilization`, `v_revenue_per_category`).

---

## Act 5 — Maintenance Technician (BR-2 in action)

Sign in as `tech@vroom.example`.

1. **Maintenance** (`/maintenance`): schedule a job on a vehicle with a date window. On save, the system creates an availability block and sets the vehicle to under maintenance (FR-7.1/7.2, UC-4).
2. Sign back in as the customer, go to that vehicle, and try to reserve it inside the maintenance window → the booking is rejected ("BR-2: vehicle is blocked…").
3. Back as the technician, click **Complete** → the block clears and the vehicle returns to available (FR-7.3).

**Covers:** FR-7, UC-4, live BR-2 rejection through the UI.

---

## Act 6 — Business rules at the database level (psql)

Run these in psql to prove each rule is enforced by PostgreSQL, not the app. Each statement is expected to fail.

```sql
\c vroom

-- BR-1: no overlapping reservations (GiST exclusion constraint)
-- First booking (succeeds):
INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, price)
SELECT c.customer_id, v.vehicle_id, v.branch_id, v.branch_id, '2026-08-01', '2026-08-05', 'confirmed', 6000
FROM customers c, vehicles v WHERE c.email='customer@vroom.example' AND v.reg_no='KA01AB1234';

-- Overlapping booking on the same car (fails: exclusion_violation):
INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, price)
SELECT c.customer_id, v.vehicle_id, v.branch_id, v.branch_id, '2026-08-03', '2026-08-07', 'confirmed', 6000
FROM customers c, vehicles v WHERE c.email='customer@vroom.example' AND v.reg_no='KA01AB1234';

-- BR-2: no reservation during a maintenance/availability block
INSERT INTO vehicle_availability (vehicle_id, blocked_from, blocked_to, reason)
SELECT vehicle_id, '2026-10-01', '2026-10-10', 'Maintenance: demo' FROM vehicles WHERE reg_no='KA01AB9012';

INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, price)
SELECT c.customer_id, v.vehicle_id, v.branch_id, v.branch_id, '2026-10-05', '2026-10-08', 'confirmed', 6600
FROM customers c, vehicles v WHERE c.email='customer@vroom.example' AND v.reg_no='KA01AB9012';
-- fails: "BR-2: vehicle … is blocked …"

-- BR-3: verified, class-matching licence required to confirm
INSERT INTO customers (name, email, password_hash, status) VALUES ('No Licence','nolic@demo.example','x','active');

INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, price)
SELECT c.customer_id, v.vehicle_id, v.branch_id, v.branch_id, '2026-09-01', '2026-09-03', 'confirmed', 3000
FROM customers c, vehicles v WHERE c.email='nolic@demo.example' AND v.reg_no='MH02CD1234';
-- fails: "BR-3: customer … has no verified licence of class LMV …"

-- BR-4: damage charges need a post-rental inspection + damage report
-- (run after at least one pickup in Act 3, so a rental exists)
INSERT INTO bills (rental_id, vehicle_id, duration_charges, damage_charges, tax_amount, total_amount)
SELECT rn.rental_id, rn.vehicle_id, 1000, 500, 270, 1770
FROM rentals rn
WHERE NOT EXISTS (SELECT 1 FROM bills b WHERE b.rental_id = rn.rental_id)
  AND NOT EXISTS (SELECT 1 FROM inspections i JOIN damage_reports d ON d.inspection_id=i.inspection_id
                  WHERE i.rental_id=rn.rental_id AND i.inspection_type='post')
LIMIT 1;
-- fails: "BR-4: damage charges require a post-rental inspection with a damage report …"
```

Other integrity constraints worth showing:

```sql
-- end_date must be after start_date:
INSERT INTO reservations (customer_id, vehicle_id, pickup_branch_id, dropoff_branch_id, start_date, end_date, status, price)
SELECT c.customer_id, v.vehicle_id, v.branch_id, v.branch_id, '2026-08-10','2026-08-09','confirmed',0
FROM customers c, vehicles v WHERE c.email='customer@vroom.example' AND v.reg_no='KA01AB5678';
-- fails: check constraint "res_dates_chk"

-- duplicate registration number:
INSERT INTO vehicles (category_id, branch_id, reg_no, model)
SELECT category_id, branch_id, 'KA01AB1234', 'Dupe' FROM vehicles WHERE reg_no='KA01AB1234';
-- fails: unique violation on reg_no
```

Clean up afterwards:

```sql
DELETE FROM reservations WHERE start_date >= '2026-08-01' AND start_date < '2026-11-01';
DELETE FROM vehicle_availability WHERE reason='Maintenance: demo';
DELETE FROM customers WHERE email='nolic@demo.example';
```

**Covers:** BR-1 (exclusion constraint), BR-2/BR-3/BR-4 (triggers), plus CHECK/UNIQUE integrity (FSD §7, NFR-2, NFR-3).

---

## Act 7 — Administrator: branches, staff, customers, scoping

Sign in as `admin@vroom.example`.

1. **Branches** (`/admin/branches`): create, edit, deactivate, and delete a branch (deleting one that still has vehicles/staff is blocked — deactivate instead) (FR-8.1).
2. **Staff & roles** (`/admin/staff`): create a staff account with a role and branch; change a member's role inline; deactivate one (FR-8.2, RBAC).
3. **Customers** (`/admin/customers`): view registered customers and licence counts; suspend one, then try to sign in as them (blocked at login); reactivate (FR-1.4).
4. **Operations report** (`/admin/reports`): outstanding bills, active rentals, maintenance cost per branch (FR-9.3).
5. **Branch scoping** (FR-10.2): sign in as `staff@vroom.example` (Bengaluru) — dashboard and reservations show only Bengaluru. Sign in as admin — same lists show all branches, scoped by the JWT's `branch_id`.

**Covers:** FR-8.1/8.2, FR-1.4, FR-9.3, FR-10.1/10.2.

---

## Closing summary

Every workflow — reserve, pick up, inspect, bill, maintain, report — writes to a single normalized PostgreSQL database. The four business rules are enforced there by a GiST exclusion constraint and three triggers, with foreign keys, CHECKs, and UNIQUE constraints for the rest, so the UI can never let the data go inconsistent. Access is role-based across the five defined roles, and branch staff are scoped to their own branch. Stack: Next.js, Node.js API routes, PostgreSQL.

### FR coverage at a glance
Customer & licence (FR-1) · catalogue + availability (FR-2) · reservations + BR-1/2/3 (FR-3) · pickup/return (FR-4) · inspections & damage (FR-5) · billing (FR-6) · maintenance (FR-7) · branch/staff admin (FR-8) · reporting (FR-9) · auth + RBAC + branch scoping (FR-10). Full table in `plan/gap-analysis.md`.
