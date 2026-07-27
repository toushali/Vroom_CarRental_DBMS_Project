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
  ('KA01AB1234', 'Maruti Swift',    2022, 'petrol',   1500::NUMERIC, 8::NUMERIC,  'Hatchback', 'Vroom Bengaluru', 'https://images.unsplash.com/photo-1699862335489-36f7dec55c0e?w=1200&q=80'),
  ('KA01AB5678', 'Tata Nexon EV',   2023, 'electric', 2600::NUMERIC, 10::NUMERIC, 'SUV',       'Vroom Bengaluru', 'https://images.unsplash.com/photo-1722915310936-b4d042e2fafc?w=1200&q=80'),
  ('KA01AB9012', 'Honda City',      2021, 'petrol',   2200::NUMERIC, 10::NUMERIC, 'Sedan',     'Vroom Bengaluru', 'https://images.unsplash.com/photo-1706495227612-fde52c357c69?w=1200&q=80'),
  ('MH02CD1234', 'Hyundai Creta',   2023, 'diesel',   3200::NUMERIC, 14::NUMERIC, 'SUV',       'Vroom Mumbai',    'https://images.unsplash.com/photo-1705624843697-4461f9dce482?w=1200&q=80'),
  ('MH02CD5678', 'Toyota Fortuner', 2022, 'diesel',   4500::NUMERIC, 16::NUMERIC, 'SUV',       'Vroom Mumbai',    'https://images.unsplash.com/photo-1547245324-d777c6f05e80?w=1200&q=80'),
  ('MH02CD9012', 'Hyundai Verna',   2021, 'petrol',   2200::NUMERIC, 10::NUMERIC, 'Sedan',     'Vroom Mumbai',    'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80')
) AS d(reg_no, model, year, fuel_type, rate, extra, cat, branch, img)
JOIN vehicle_categories c ON c.name = d.cat
JOIN branches b           ON b.branch_name = d.branch;

-- ----- More car classes + bike/scooter classes (car-and-bike service) -----
INSERT INTO vehicle_categories
  (name, licence_class_required, description, base_rate_per_day, extra_km_charge, fuel_surcharge_rate, max_km_per_day) VALUES
  ('MPV',           'LMV',   '7-seater people carriers',           3000, 12, 4, 300),
  ('Luxury Sedan',  'LMV',   'Premium chauffeur-grade sedans',     6000, 20, 5, 250),
  ('Scooter',       'MCWOG', 'Gearless scooters, easy city rides',  400,  3, 2, 150),
  ('Commuter Bike', 'MCWG',  'Everyday geared motorcycles',         500,  3, 2, 200),
  ('Cruiser Bike',  'MCWG',  'Relaxed long-distance cruisers',     1200,  5, 3, 250),
  ('Sport Bike',    'MCWG',  'High-performance motorcycles',       1500,  6, 3, 200);

-- ----- More cars + bikes -----
INSERT INTO vehicles (category_id, branch_id, reg_no, model, year, fuel_type, base_rate_per_day, extra_km_charges, status, image_url)
SELECT c.category_id, b.branch_id, d.reg_no, d.model, d.year, d.fuel_type, d.rate, d.extra, 'available', d.img
FROM (VALUES
  ('KA01AB3456','Maruti Baleno',            2023,'petrol', 1600::NUMERIC, 8::NUMERIC,  'Hatchback',    'Vroom Bengaluru','https://images.unsplash.com/photo-1471444928139-48c5bf5173f8?w=1200&q=80'),
  ('KA01AB7788','Kia Seltos',               2023,'petrol', 3400::NUMERIC, 14::NUMERIC, 'SUV',          'Vroom Bengaluru','https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1200&q=80'),
  ('KA01AB9900','Mercedes-Benz E-Class',    2023,'petrol', 6500::NUMERIC, 20::NUMERIC, 'Luxury Sedan', 'Vroom Bengaluru','https://images.unsplash.com/photo-1625690096555-a0a4d190901c?w=1200&q=80'),
  ('MH02CD3456','Mahindra Thar',            2022,'diesel', 3600::NUMERIC, 14::NUMERIC, 'SUV',          'Vroom Mumbai',   'https://images.unsplash.com/photo-1588899451848-d1e3418c126f?w=1200&q=80'),
  ('MH02CD7788','Toyota Innova Crysta',     2022,'diesel', 3200::NUMERIC, 12::NUMERIC, 'MPV',          'Vroom Mumbai',   'https://images.unsplash.com/photo-1587813369290-091c9d432daf?w=1200&q=80'),
  ('KA02BK1111','Royal Enfield Classic 350',2022,'petrol', 1200::NUMERIC, 5::NUMERIC,  'Cruiser Bike', 'Vroom Bengaluru','https://images.unsplash.com/photo-1609630875171-b1321377ee65?w=1200&q=80'),
  ('KA02BK2222','Honda Activa 6G',          2023,'petrol', 450::NUMERIC,  3::NUMERIC,  'Scooter',      'Vroom Bengaluru','https://images.unsplash.com/photo-1554223789-df81106a45ed?w=1200&q=80'),
  ('KA02BK3333','Bajaj Pulsar NS200',       2022,'petrol', 600::NUMERIC,  3::NUMERIC,  'Commuter Bike','Vroom Bengaluru','https://images.unsplash.com/photo-1591637333184-19aa84b3e01f?w=1200&q=80'),
  ('MH03BK4444','Yamaha MT-15',             2023,'petrol', 900::NUMERIC,  4::NUMERIC,  'Sport Bike',   'Vroom Mumbai',   'https://images.unsplash.com/photo-1622185135505-2d795003994a?w=1200&q=80'),
  ('MH03BK5555','Royal Enfield Meteor 350', 2022,'petrol', 1300::NUMERIC, 5::NUMERIC,  'Cruiser Bike', 'Vroom Mumbai',   'https://images.unsplash.com/photo-1559289431-9f12ee08f8b6?w=1200&q=80'),
  ('MH03BK6666','TVS Jupiter',              2023,'petrol', 450::NUMERIC,  3::NUMERIC,  'Scooter',      'Vroom Mumbai',   'https://images.unsplash.com/photo-1503434396599-58ba8a18d932?w=1200&q=80')
) AS d(reg_no, model, year, fuel_type, rate, extra, cat, branch, img)
JOIN vehicle_categories c ON c.name = d.cat
JOIN branches b           ON b.branch_name = d.branch;

COMMIT;
