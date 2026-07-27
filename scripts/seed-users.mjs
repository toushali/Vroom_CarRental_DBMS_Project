// Creates the demo login accounts for every role, with bcrypt-hashed passwords.
// Run after schema.sql + seed.sql:   npm run seed:users
//
// All demo accounts use the password:  password123
//
// It reads DATABASE_URL from .env.local (or the environment).

import { readFileSync } from "node:fs";
import pg from "pg";
import bcrypt from "bcryptjs";

// Minimal .env.local loader (so we don't need an extra dependency).
try {
  const env = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
  for (const line of env.split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  // no .env.local — rely on process env
}

const PASSWORD = "password123";

const staff = [
  { name: "Alice Admin",       email: "admin@vroom.example",   role: "administrator",          branch: "Vroom Bengaluru" },
  { name: "Sam Staff",         email: "staff@vroom.example",   role: "branch_staff",           branch: "Vroom Bengaluru" },
  { name: "Farah Fleet",       email: "manager@vroom.example", role: "fleet_manager",          branch: "Vroom Bengaluru" },
  { name: "Tarun Technician",  email: "tech@vroom.example",    role: "maintenance_technician", branch: "Vroom Mumbai" },
];

const customer = {
  name: "Riya Customer",
  email: "customer@vroom.example",
  phone: "+91-99999-00000",
  address: "12 Residency Road, Bengaluru",
  dob: "1996-05-14",
};

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env.local first.");
    process.exit(1);
  }
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const hash = await bcrypt.hash(PASSWORD, 10);

  // Staff
  for (const s of staff) {
    const br = await pool.query("SELECT branch_id FROM branches WHERE branch_name = $1", [s.branch]);
    const branchId = br.rows[0]?.branch_id ?? null;
    await pool.query(
      `INSERT INTO staff (branch_id, staff_name, email, password_hash, role)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
      [branchId, s.name, s.email, hash, s.role]
    );
    console.log(`  staff  ${s.email.padEnd(24)} (${s.role})`);
  }

  // Customer (+ a verified LMV licence so reservations can be confirmed)
  const c = await pool.query(
    `INSERT INTO customers (name, email, password_hash, phone_no, address, dob)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
     RETURNING customer_id`,
    [customer.name, customer.email, hash, customer.phone, customer.address, customer.dob]
  );
  const customerId = c.rows[0].customer_id;
  // Verified licences: LMV (cars) + MCWG/MCWOG (bikes & scooters) so the demo
  // customer can book anything in the catalogue.
  for (const cls of ["LMV", "MCWG", "MCWOG"]) {
    const lic = await pool.query(
      "SELECT 1 FROM driving_licences WHERE customer_id = $1 AND category = $2",
      [customerId, cls]
    );
    if (lic.rowCount === 0) {
      await pool.query(
        `INSERT INTO driving_licences (customer_id, category, issuing_state, issuing_date, is_verified)
         VALUES ($1, $2, 'Karnataka', '2018-03-01', TRUE)`,
        [customerId, cls]
      );
    }
  }
  console.log(`  customer ${customer.email} (verified LMV + MCWG + MCWOG licences)`);

  await pool.end();
  console.log(`\nDone. All demo accounts use password: ${PASSWORD}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
