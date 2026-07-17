-- ============================================================================
-- Vroom — demo catalogue data (branches, categories, vehicles).
-- Run after schema.sql:  psql -d vroom -f db/seed.sql
-- Demo LOGIN accounts (with hashed passwords) are created separately by
--     npm run seed:users
-- because passwords must be bcrypt-hashed in Node.
-- ============================================================================

BEGIN;

-- ----- Branches -----
INSERT INTO branches (branch_name, city_state, address, phone_no, email) VALUES
  ('Vroom Bengaluru', 'Bengaluru, KA', 'MG Road, Bengaluru',    '+91-80-1234567', 'blr@vroom.example'),
  ('Vroom Mumbai',    'Mumbai, MH',    'Bandra West, Mumbai',   '+91-22-7654321', 'bom@vroom.example');

-- ----- Vehicle categories -----
INSERT INTO vehicle_categories
  (name, licence_class_required, description, base_rate_per_day, extra_km_charge, fuel_surcharge_rate, max_km_per_day) VALUES
  ('Hatchback', 'LMV', 'Compact, fuel-efficient city cars', 1500, 8,  3, 200),
  ('Sedan',     'LMV', 'Comfortable mid-size sedans',       2200, 10, 3, 250),
  ('SUV',       'LMV', 'Spacious SUVs for longer trips',    3200, 14, 4, 300);

-- ----- Vehicles -----
-- Rates default from the category; image_url uses stable Unsplash photos.
INSERT INTO vehicles (category_id, branch_id, reg_no, model, year, fuel_type, base_rate_per_day, extra_km_charges, status, image_url)
SELECT c.category_id, b.branch_id, d.reg_no, d.model, d.year, d.fuel_type, d.rate, d.extra, 'available', d.img
FROM (VALUES
  ('KA01AB1234', 'Maruti Swift',    2022, 'petrol',   1500::NUMERIC, 8::NUMERIC,  'Hatchback', 'Vroom Bengaluru', 'https://images.unsplash.com/photo-1549924231-f129b911e442?w=1200&q=80'),
  ('KA01AB5678', 'Tata Nexon EV',   2023, 'electric', 2600::NUMERIC, 10::NUMERIC, 'SUV',       'Vroom Bengaluru', 'https://images.unsplash.com/photo-1616422285623-13ff0162193c?w=1200&q=80'),
  ('KA01AB9012', 'Honda City',      2021, 'petrol',   2200::NUMERIC, 10::NUMERIC, 'Sedan',     'Vroom Bengaluru', 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80'),
  ('MH02CD1234', 'Hyundai Creta',   2023, 'diesel',   3200::NUMERIC, 14::NUMERIC, 'SUV',       'Vroom Mumbai',    'https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=1200&q=80'),
  ('MH02CD5678', 'Toyota Fortuner', 2022, 'diesel',   4500::NUMERIC, 16::NUMERIC, 'SUV',       'Vroom Mumbai',    'https://images.unsplash.com/photo-1567808291548-fc3ee04dbcf0?w=1200&q=80'),
  ('MH02CD9012', 'Hyundai Verna',   2021, 'petrol',   2200::NUMERIC, 10::NUMERIC, 'Sedan',     'Vroom Mumbai',    'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=1200&q=80')
) AS d(reg_no, model, year, fuel_type, rate, extra, cat, branch, img)
JOIN vehicle_categories c ON c.name = d.cat
JOIN branches b           ON b.branch_name = d.branch;

COMMIT;
