-- ============================================================================
-- Vroom — Vehicle Rental Service Management System (VRSMS)
-- PostgreSQL schema.  Target: Third Normal Form (3NF).
--
-- Run once against an empty database:
--     createdb vroom
--     psql -d vroom -f db/schema.sql
--
-- This file is the authoritative DDL: 14 entities, all foreign keys, the four
-- core business rules (BR-1..BR-4) enforced by constraints/triggers, integrity
-- CHECKs, performance indexes, and reporting views.  (FSD §7, §8.)
-- ============================================================================

BEGIN;

-- Required for the BR-1 GiST exclusion constraint (overlap detection).
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Drop in dependency order so the script is re-runnable during development.
DROP VIEW  IF EXISTS v_maintenance_cost, v_active_rentals, v_outstanding_bills,
                     v_revenue_per_category, v_fleet_utilization CASCADE;
DROP TABLE IF EXISTS damage_reports, inspection_photos, inspections, bills,
                     rentals, reservations, maintenance, vehicle_availability,
                     vehicles, vehicle_categories, driving_licences, customers,
                     staff, branches CASCADE;
DROP TYPE  IF EXISTS app_role CASCADE;

-- The five system roles (FSD §6).  A customer row implies role 'customer';
-- a staff row carries one of the four back-office roles.
CREATE TYPE app_role AS ENUM (
  'customer',
  'branch_staff',
  'fleet_manager',
  'maintenance_technician',
  'administrator'
);

-- ===================== 1. BRANCH =====================
CREATE TABLE branches (
  branch_id   SERIAL PRIMARY KEY,
  branch_name TEXT NOT NULL,
  city_state  TEXT NOT NULL,
  address     TEXT,
  phone_no    TEXT,
  email       TEXT,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===================== 2. STAFF (has login) =====================
CREATE TABLE staff (
  staff_id      SERIAL PRIMARY KEY,
  branch_id     INTEGER REFERENCES branches(branch_id) ON DELETE SET NULL,
  staff_name    TEXT NOT NULL,
  phone_no      TEXT,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          app_role NOT NULL DEFAULT 'branch_staff',
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT staff_role_not_customer CHECK (role <> 'customer')
);

-- ===================== 3. CUSTOMER (has login) =====================
CREATE TABLE customers (
  customer_id   SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,               -- FSD §7: unique email
  password_hash TEXT NOT NULL,
  phone_no      TEXT,
  address       TEXT,
  dob           DATE,
  status        TEXT NOT NULL DEFAULT 'active'
                CHECK (status IN ('active', 'suspended')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()  -- registration timestamp
);

-- ===================== 4. DRIVING_LICENCE =====================
CREATE TABLE driving_licences (
  licence_id    SERIAL PRIMARY KEY,
  customer_id   INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
  category      TEXT,                 -- licence class, e.g. 'LMV', 'MCWG'
  issuing_state TEXT,
  issuing_date  DATE,
  is_verified   BOOLEAN NOT NULL DEFAULT FALSE
);

-- ===================== 5. VEHICLE_CATEGORY =====================
CREATE TABLE vehicle_categories (
  category_id            SERIAL PRIMARY KEY,
  name                   TEXT NOT NULL,
  licence_class_required TEXT,
  description            TEXT,
  base_rate_per_day      NUMERIC(10,2) NOT NULL DEFAULT 0,
  extra_km_charge        NUMERIC(10,2) NOT NULL DEFAULT 0,
  fuel_surcharge_rate    NUMERIC(10,2) NOT NULL DEFAULT 0,
  max_km_per_day         INTEGER NOT NULL DEFAULT 200
);

-- ===================== 6. VEHICLE =====================
CREATE TABLE vehicles (
  vehicle_id        SERIAL PRIMARY KEY,
  category_id       INTEGER NOT NULL REFERENCES vehicle_categories(category_id),
  branch_id         INTEGER NOT NULL REFERENCES branches(branch_id),
  reg_no            TEXT NOT NULL UNIQUE,           -- FSD §7: unique reg. number
  model             TEXT NOT NULL,
  year              INTEGER,
  fuel_type         TEXT,
  base_rate_per_day NUMERIC(10,2),
  extra_km_charges  NUMERIC(10,2),
  status            TEXT NOT NULL DEFAULT 'available'
                    CHECK (status IN ('available','reserved','rented',
                                      'under_maintenance','out_of_service')),
  image_url         TEXT
);

-- ===================== 7. VEHICLE_AVAILABILITY (blocks) =====================
CREATE TABLE vehicle_availability (
  availability_id SERIAL PRIMARY KEY,
  vehicle_id      INTEGER NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
  blocked_from    DATE NOT NULL,
  blocked_to      DATE NOT NULL,
  reason          TEXT,
  CONSTRAINT avail_dates_chk CHECK (blocked_to >= blocked_from)
);

-- ===================== 8. RESERVATION =====================
CREATE TABLE reservations (
  reservation_id   SERIAL PRIMARY KEY,
  customer_id      INTEGER NOT NULL REFERENCES customers(customer_id) ON DELETE CASCADE,
  vehicle_id       INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
  pickup_branch_id INTEGER NOT NULL REFERENCES branches(branch_id),
  dropoff_branch_id INTEGER NOT NULL REFERENCES branches(branch_id),
  start_date       TIMESTAMPTZ NOT NULL,
  end_date         TIMESTAMPTZ NOT NULL,
  status           TEXT NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending','confirmed','cancelled','completed')),
  distance         INTEGER NOT NULL DEFAULT 0,
  price            NUMERIC(10,2) NOT NULL DEFAULT 0,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT res_dates_chk CHECK (end_date > start_date),
  -- BR-1: a vehicle cannot be reserved for overlapping date ranges.  Enforced
  -- by the database, not just the app.  Cancelled reservations are excluded.
  CONSTRAINT reservations_no_overlap
    EXCLUDE USING gist (
      vehicle_id WITH =,
      tstzrange(start_date, end_date) WITH &&
    ) WHERE (status <> 'cancelled')
);

-- ===================== 9. RENTAL =====================
CREATE TABLE rentals (
  rental_id          SERIAL PRIMARY KEY,
  reservation_id     INTEGER NOT NULL UNIQUE       -- 1 : 0..1
                     REFERENCES reservations(reservation_id) ON DELETE CASCADE,
  vehicle_id         INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
  staff_id_issued    INTEGER REFERENCES staff(staff_id),
  actual_pickup_time TIMESTAMPTZ,
  actual_dropoff_time TIMESTAMPTZ,
  odometer_out_km    INTEGER,
  odometer_in_km     INTEGER,
  fuel_level_out     INTEGER CHECK (fuel_level_out  BETWEEN 0 AND 100),
  fuel_level_in      INTEGER CHECK (fuel_level_in   BETWEEN 0 AND 100),
  rental_status      TEXT NOT NULL DEFAULT 'active'
                     CHECK (rental_status IN ('active','returned','overdue')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- FSD §7: odometer_in must be >= odometer_out.
  CONSTRAINT rental_odo_chk
    CHECK (odometer_in_km IS NULL OR odometer_out_km IS NULL
           OR odometer_in_km >= odometer_out_km)
);

-- ===================== 10. BILL =====================
CREATE TABLE bills (
  bill_id          SERIAL PRIMARY KEY,
  rental_id        INTEGER NOT NULL UNIQUE          -- 1 : 1
                   REFERENCES rentals(rental_id) ON DELETE CASCADE,
  vehicle_id       INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
  duration_charges NUMERIC(10,2) NOT NULL DEFAULT 0,
  extra_km_charges NUMERIC(10,2) NOT NULL DEFAULT 0,
  fuel_charges     NUMERIC(10,2) NOT NULL DEFAULT 0,
  damage_charges   NUMERIC(10,2) NOT NULL DEFAULT 0,
  tax_amount       NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount     NUMERIC(10,2) NOT NULL DEFAULT 0,
  payment_status   TEXT NOT NULL DEFAULT 'unpaid'
                   CHECK (payment_status IN ('unpaid','paid','partial')),
  payment_method   TEXT,
  billed_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- FSD §7/§8.4: total must equal the sum of its component charges plus tax.
  CONSTRAINT bill_total_chk CHECK (
    abs(total_amount - (duration_charges + extra_km_charges
        + fuel_charges + damage_charges + tax_amount)) < 0.01
  )
);

-- ===================== 11. INSPECTION_DETAILS =====================
CREATE TABLE inspections (
  inspection_id     SERIAL PRIMARY KEY,
  staff_id          INTEGER REFERENCES staff(staff_id),
  vehicle_id        INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
  rental_id         INTEGER REFERENCES rentals(rental_id) ON DELETE CASCADE,
  inspection_type   TEXT NOT NULL CHECK (inspection_type IN ('pre','post')),
  overall_condition TEXT,
  fuel_odometer_note TEXT,
  notes             TEXT,
  inspected_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===================== 12. INSPECTION_PHOTOS =====================
CREATE TABLE inspection_photos (
  photo_id      SERIAL PRIMARY KEY,
  inspection_id INTEGER NOT NULL REFERENCES inspections(inspection_id) ON DELETE CASCADE,
  url           TEXT NOT NULL,
  caption       TEXT,
  uploaded_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===================== 13. DAMAGE_REPORT =====================
CREATE TABLE damage_reports (
  damage_id           SERIAL PRIMARY KEY,
  inspection_id       INTEGER NOT NULL REFERENCES inspections(inspection_id) ON DELETE CASCADE,
  photo_id            INTEGER REFERENCES inspection_photos(photo_id) ON DELETE SET NULL,
  damage_area_severity TEXT,
  estimated_cost      NUMERIC(10,2) NOT NULL DEFAULT 0,
  status              TEXT NOT NULL DEFAULT 'open'
                      CHECK (status IN ('open','resolved','waived'))
);

-- ===================== 14. MAINTENANCE =====================
CREATE TABLE maintenance (
  maintenance_id SERIAL PRIMARY KEY,
  staff_id       INTEGER REFERENCES staff(staff_id),
  vehicle_id     INTEGER NOT NULL REFERENCES vehicles(vehicle_id),
  status         TEXT NOT NULL DEFAULT 'scheduled'
                 CHECK (status IN ('scheduled','in_progress','completed')),
  type           TEXT,
  cost           NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes          TEXT,
  scheduled_date DATE,
  completed_date DATE
);

-- ============================================================================
-- BUSINESS-RULE TRIGGERS  (FSD §7)
-- ============================================================================

-- BR-2: a vehicle flagged for maintenance (an availability block) cannot be
-- reserved during that window.  Reject any reservation whose range overlaps a
-- block for the same vehicle.
CREATE OR REPLACE FUNCTION trg_reservation_block_overlap()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status <> 'cancelled' AND EXISTS (
    SELECT 1 FROM vehicle_availability a
    WHERE a.vehicle_id = NEW.vehicle_id
      AND daterange(a.blocked_from, a.blocked_to, '[]')
          && daterange(NEW.start_date::date, NEW.end_date::date, '[]')
  ) THEN
    RAISE EXCEPTION 'BR-2: vehicle % is blocked (maintenance/hold) during the requested dates',
      NEW.vehicle_id;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER reservation_block_overlap
  BEFORE INSERT OR UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION trg_reservation_block_overlap();

-- BR-3: before a reservation is confirmed, the customer must hold a verified
-- driving licence whose class matches the vehicle category's requirement.
CREATE OR REPLACE FUNCTION trg_reservation_licence_check()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  required_class TEXT;
BEGIN
  IF NEW.status = 'confirmed' THEN
    SELECT vc.licence_class_required INTO required_class
    FROM vehicles v
    JOIN vehicle_categories vc ON vc.category_id = v.category_id
    WHERE v.vehicle_id = NEW.vehicle_id;

    IF required_class IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM driving_licences dl
      WHERE dl.customer_id = NEW.customer_id
        AND dl.is_verified = TRUE
        AND dl.category = required_class
    ) THEN
      RAISE EXCEPTION 'BR-3: customer % has no verified licence of class % required for this vehicle',
        NEW.customer_id, required_class;
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER reservation_licence_check
  BEFORE INSERT OR UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION trg_reservation_licence_check();

-- BR-4: a bill may carry damage_charges only if a post-rental inspection with a
-- linked damage report exists for that rental.
CREATE OR REPLACE FUNCTION trg_bill_damage_evidence()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.damage_charges > 0 AND NOT EXISTS (
    SELECT 1
    FROM inspections i
    JOIN damage_reports d ON d.inspection_id = i.inspection_id
    WHERE i.rental_id = NEW.rental_id
      AND i.inspection_type = 'post'
  ) THEN
    RAISE EXCEPTION 'BR-4: damage charges require a post-rental inspection with a damage report for rental %',
      NEW.rental_id;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER bill_damage_evidence
  BEFORE INSERT OR UPDATE ON bills
  FOR EACH ROW EXECUTE FUNCTION trg_bill_damage_evidence();

-- ============================================================================
-- PERFORMANCE INDEXES  (FSD §8.4, NFR-1)
-- ============================================================================
CREATE INDEX idx_res_vehicle_dates       ON reservations (vehicle_id, start_date, end_date);
CREATE INDEX idx_res_customer            ON reservations (customer_id);
CREATE INDEX idx_res_pickup_branch       ON reservations (pickup_branch_id);
CREATE INDEX idx_vehicles_cat_branch_st  ON vehicles (category_id, branch_id, status);
CREATE INDEX idx_bills_rental            ON bills (rental_id);
CREATE INDEX idx_rentals_reservation     ON rentals (reservation_id);
CREATE INDEX idx_avail_vehicle           ON vehicle_availability (vehicle_id, blocked_from, blocked_to);
CREATE INDEX idx_licences_customer       ON driving_licences (customer_id);

-- ============================================================================
-- REPORTING VIEWS  (FSD §9, §10)
-- ============================================================================

-- Fleet utilization: booked days and booking count per vehicle/category.
CREATE VIEW v_fleet_utilization AS
SELECT v.vehicle_id, v.reg_no, v.model, vc.name AS category,
       COALESCE(SUM(
         EXTRACT(EPOCH FROM (r.end_date - r.start_date)) / 86400
       ) FILTER (WHERE r.status IN ('confirmed','completed')), 0)::NUMERIC(10,1) AS booked_days,
       COUNT(r.reservation_id) FILTER (WHERE r.status IN ('confirmed','completed')) AS bookings
FROM vehicles v
JOIN vehicle_categories vc ON vc.category_id = v.category_id
LEFT JOIN reservations r    ON r.vehicle_id = v.vehicle_id
GROUP BY v.vehicle_id, v.reg_no, v.model, vc.name;

-- Revenue per vehicle category.
CREATE VIEW v_revenue_per_category AS
SELECT vc.category_id, vc.name AS category,
       COUNT(b.bill_id) AS bills,
       COALESCE(SUM(b.total_amount), 0)::NUMERIC(12,2) AS revenue
FROM vehicle_categories vc
LEFT JOIN vehicles v ON v.category_id = vc.category_id
LEFT JOIN bills b    ON b.vehicle_id = v.vehicle_id
GROUP BY vc.category_id, vc.name;

-- Outstanding (unpaid / partial) bills, with branch.
CREATE VIEW v_outstanding_bills AS
SELECT b.bill_id, b.total_amount, b.payment_status, b.billed_at,
       v.reg_no, v.model, br.branch_id, br.branch_name
FROM bills b
JOIN vehicles v  ON v.vehicle_id = b.vehicle_id
JOIN branches br ON br.branch_id = v.branch_id
WHERE b.payment_status <> 'paid';

-- Active rentals per branch (branch activity).
CREATE VIEW v_active_rentals AS
SELECT rn.rental_id, rn.rental_status, rn.actual_pickup_time,
       v.reg_no, v.model, br.branch_id, br.branch_name,
       c.name AS customer_name
FROM rentals rn
JOIN vehicles v      ON v.vehicle_id = rn.vehicle_id
JOIN branches br     ON br.branch_id = v.branch_id
JOIN reservations r  ON r.reservation_id = rn.reservation_id
JOIN customers c     ON c.customer_id = r.customer_id
WHERE rn.rental_status = 'active';

-- Maintenance spend per vehicle/branch.
CREATE VIEW v_maintenance_cost AS
SELECT br.branch_id, br.branch_name, v.vehicle_id, v.reg_no,
       COUNT(m.maintenance_id) AS jobs,
       COALESCE(SUM(m.cost), 0)::NUMERIC(12,2) AS total_cost
FROM maintenance m
JOIN vehicles v  ON v.vehicle_id = m.vehicle_id
JOIN branches br ON br.branch_id = v.branch_id
GROUP BY br.branch_id, br.branch_name, v.vehicle_id, v.reg_no;

COMMIT;
