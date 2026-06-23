
-- ===== ROLES =====
CREATE TYPE public.app_role AS ENUM ('customer','staff','admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role IN ('staff','admin'))
$$;

CREATE POLICY "users read own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "admins manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ===== BRANCH =====
CREATE TABLE public.branches (
  branch_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_name text NOT NULL,
  city_state text NOT NULL,
  address text,
  phone_no text,
  email text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.branches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.branches TO authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "branches public read" ON public.branches FOR SELECT USING (true);
CREATE POLICY "branches staff write" ON public.branches FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== STAFF =====
CREATE TABLE public.staff (
  staff_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES public.branches(branch_id) ON DELETE SET NULL,
  staff_name text NOT NULL,
  phone_no text,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'agent',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.staff TO authenticated;
GRANT ALL ON public.staff TO service_role;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read self or staff" ON public.staff FOR SELECT TO authenticated USING (staff_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "staff admins manage" ON public.staff FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== CUSTOMER =====
CREATE TABLE public.customers (
  customer_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  email text NOT NULL,
  phone_no text,
  address text,
  dob date,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "customers self or staff read" ON public.customers FOR SELECT TO authenticated USING (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "customers self insert" ON public.customers FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "customers self update" ON public.customers FOR UPDATE TO authenticated USING (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "customers staff delete" ON public.customers FOR DELETE TO authenticated USING (public.is_staff_or_admin(auth.uid()));

-- ===== DRIVING LICENCE =====
CREATE TABLE public.driving_licences (
  licence_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(customer_id) ON DELETE CASCADE,
  issuing_date date,
  category text,
  is_verified boolean NOT NULL DEFAULT false,
  issuing_state text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.driving_licences TO authenticated;
GRANT ALL ON public.driving_licences TO service_role;
ALTER TABLE public.driving_licences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "licences self or staff" ON public.driving_licences FOR ALL TO authenticated
  USING (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()))
  WITH CHECK (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));

-- ===== VEHICLE CATEGORY =====
CREATE TABLE public.vehicle_categories (
  category_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name text NOT NULL,
  licence_class_required text,
  description text,
  base_rate_per_day numeric(10,2) NOT NULL DEFAULT 0,
  extra_km_charge numeric(10,2) NOT NULL DEFAULT 0,
  fuel_surcharge_rate numeric(10,2) NOT NULL DEFAULT 0,
  max_km_per_day integer NOT NULL DEFAULT 200
);
GRANT SELECT ON public.vehicle_categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.vehicle_categories TO authenticated;
GRANT ALL ON public.vehicle_categories TO service_role;
ALTER TABLE public.vehicle_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vc public read" ON public.vehicle_categories FOR SELECT USING (true);
CREATE POLICY "vc staff write" ON public.vehicle_categories FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== VEHICLE =====
CREATE TABLE public.vehicles (
  vehicle_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.vehicle_categories(category_id),
  branch_id uuid NOT NULL REFERENCES public.branches(branch_id),
  reg_no text NOT NULL UNIQUE,
  model text NOT NULL,
  year integer,
  fuel_type text,
  base_rate_per_day numeric(10,2),
  extra_km_charges numeric(10,2),
  status text NOT NULL DEFAULT 'available'
);
GRANT SELECT ON public.vehicles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.vehicles TO authenticated;
GRANT ALL ON public.vehicles TO service_role;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vehicles public read" ON public.vehicles FOR SELECT USING (true);
CREATE POLICY "vehicles staff write" ON public.vehicles FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== VEHICLE AVAILABILITY =====
CREATE TABLE public.vehicle_availability (
  availability_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id) ON DELETE CASCADE,
  blocked_from date NOT NULL,
  blocked_to date NOT NULL,
  reason text
);
GRANT SELECT ON public.vehicle_availability TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.vehicle_availability TO authenticated;
GRANT ALL ON public.vehicle_availability TO service_role;
ALTER TABLE public.vehicle_availability ENABLE ROW LEVEL SECURITY;
CREATE POLICY "va public read" ON public.vehicle_availability FOR SELECT USING (true);
CREATE POLICY "va staff write" ON public.vehicle_availability FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== RESERVATION =====
CREATE TABLE public.reservations (
  reservation_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(customer_id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id),
  pickup_branch_id uuid NOT NULL REFERENCES public.branches(branch_id),
  dropoff_branch_id uuid NOT NULL REFERENCES public.branches(branch_id),
  start_date timestamptz NOT NULL,
  end_date timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  distance integer DEFAULT 0,
  price numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reservations TO authenticated;
GRANT ALL ON public.reservations TO service_role;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "res self or staff read" ON public.reservations FOR SELECT TO authenticated USING (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "res self insert" ON public.reservations FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "res self update" ON public.reservations FOR UPDATE TO authenticated USING (customer_id = auth.uid() OR public.is_staff_or_admin(auth.uid()));
CREATE POLICY "res staff delete" ON public.reservations FOR DELETE TO authenticated USING (public.is_staff_or_admin(auth.uid()));

-- ===== RENTAL =====
CREATE TABLE public.rentals (
  rental_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(reservation_id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id),
  staff_id_issued uuid REFERENCES public.staff(staff_id),
  actual_pickup_time timestamptz,
  actual_dropoff_time timestamptz,
  odometer_out_km integer,
  odometer_in_km integer,
  fuel_level_out text,
  fuel_level_in text,
  rental_status text NOT NULL DEFAULT 'open',
  start_date timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rentals TO authenticated;
GRANT ALL ON public.rentals TO service_role;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rentals read" ON public.rentals FOR SELECT TO authenticated USING (
  public.is_staff_or_admin(auth.uid()) OR EXISTS (SELECT 1 FROM public.reservations r WHERE r.reservation_id = rentals.reservation_id AND r.customer_id = auth.uid())
);
CREATE POLICY "rentals staff write" ON public.rentals FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== BILL =====
CREATE TABLE public.bills (
  bill_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id uuid NOT NULL REFERENCES public.rentals(rental_id) ON DELETE CASCADE,
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id),
  duration_charges numeric(10,2) NOT NULL DEFAULT 0,
  extra_km_charges numeric(10,2) NOT NULL DEFAULT 0,
  fuel_charges numeric(10,2) NOT NULL DEFAULT 0,
  damage_charges numeric(10,2) NOT NULL DEFAULT 0,
  tax_amount numeric(10,2) NOT NULL DEFAULT 0,
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  payment_status text NOT NULL DEFAULT 'unpaid',
  payment_method text,
  billed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bills TO authenticated;
GRANT ALL ON public.bills TO service_role;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
CREATE POLICY "bills read" ON public.bills FOR SELECT TO authenticated USING (
  public.is_staff_or_admin(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.rentals rn JOIN public.reservations r ON r.reservation_id = rn.reservation_id
    WHERE rn.rental_id = bills.rental_id AND r.customer_id = auth.uid())
);
CREATE POLICY "bills staff write" ON public.bills FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== INSPECTION =====
CREATE TABLE public.inspections (
  inspection_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid REFERENCES public.staff(staff_id),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id),
  reservation_id uuid REFERENCES public.reservations(reservation_id) ON DELETE SET NULL,
  inspected_at timestamptz NOT NULL DEFAULT now(),
  inspection_types text,
  notes text,
  overall_condition text,
  fuel_odometer_note text
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.inspections TO authenticated;
GRANT ALL ON public.inspections TO service_role;
ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "insp staff" ON public.inspections FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== DAMAGE REPORT =====
CREATE TABLE public.damage_reports (
  damage_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_id uuid NOT NULL REFERENCES public.inspections(inspection_id) ON DELETE CASCADE,
  damage_area_severity text,
  estimated_cost numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'open'
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.damage_reports TO authenticated;
GRANT ALL ON public.damage_reports TO service_role;
ALTER TABLE public.damage_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dmg staff" ON public.damage_reports FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== MAINTENANCE =====
CREATE TABLE public.maintenance (
  maintenance_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid REFERENCES public.staff(staff_id),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(vehicle_id),
  status text NOT NULL DEFAULT 'scheduled',
  type text,
  cost numeric(10,2) NOT NULL DEFAULT 0,
  notes text,
  scheduled_date date,
  completed_date date
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.maintenance TO authenticated;
GRANT ALL ON public.maintenance TO service_role;
ALTER TABLE public.maintenance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mnt staff" ON public.maintenance FOR ALL TO authenticated USING (public.is_staff_or_admin(auth.uid())) WITH CHECK (public.is_staff_or_admin(auth.uid()));

-- ===== AUTO-CREATE CUSTOMER & ROLE ON SIGNUP =====
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.customers (customer_id, name, email, phone_no)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)), NEW.email, NEW.raw_user_meta_data->>'phone')
  ON CONFLICT DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
