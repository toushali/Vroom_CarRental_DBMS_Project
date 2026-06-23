// Derive presentational spec sheet from existing vehicle fields.
// (Keeps DB schema unchanged — these are display-only defaults per category.)

export type Specs = {
  engine: string;
  turbo: string;
  transmission: string;
  drivetrain: string;
  aerodynamics: string;
  seating: string;
  topSpeed: string;
  zeroToHundred: string;
  mileage: string;
};

const BY_CATEGORY: Record<string, Partial<Specs>> = {
  Economy:    { engine: "1.2L 3-cyl petrol",        turbo: "Naturally aspirated", transmission: "5-speed manual",  drivetrain: "FWD", aerodynamics: "Cd 0.32 · flat underbody", seating: "5", topSpeed: "165 km/h", zeroToHundred: "12.4 s", mileage: "22 km/L" },
  Compact:    { engine: "1.5L 4-cyl petrol",        turbo: "Naturally aspirated", transmission: "6-speed manual",  drivetrain: "FWD", aerodynamics: "Cd 0.30 · rear spoiler",  seating: "5", topSpeed: "180 km/h", zeroToHundred: "10.8 s", mileage: "18 km/L" },
  Sedan:      { engine: "1.5L 4-cyl turbo petrol",  turbo: "Single-scroll turbo", transmission: "7-speed DCT",     drivetrain: "FWD", aerodynamics: "Cd 0.28 · active grille shutter", seating: "5", topSpeed: "210 km/h", zeroToHundred: "8.6 s",  mileage: "16 km/L" },
  SUV:        { engine: "2.0L 4-cyl turbo diesel",  turbo: "Variable-geometry",   transmission: "8-speed automatic", drivetrain: "AWD", aerodynamics: "Cd 0.34 · roof rails",   seating: "7", topSpeed: "200 km/h", zeroToHundred: "9.2 s",  mileage: "14 km/L" },
  Luxury:     { engine: "3.0L inline-6 twin-turbo", turbo: "Twin-turbo",          transmission: "8-speed ZF auto", drivetrain: "RWD", aerodynamics: "Cd 0.25 · active aero",   seating: "5", topSpeed: "250 km/h", zeroToHundred: "5.4 s",  mileage: "11 km/L" },
  Sports:     { engine: "3.0L V6 twin-turbo",       turbo: "Twin-turbo",          transmission: "7-speed PDK",     drivetrain: "AWD", aerodynamics: "Cd 0.29 · active rear wing", seating: "2", topSpeed: "295 km/h", zeroToHundred: "3.6 s",  mileage: "9 km/L" },
  Van:        { engine: "2.2L 4-cyl diesel",        turbo: "Single turbo",        transmission: "6-speed manual",  drivetrain: "RWD", aerodynamics: "Cd 0.33 · boxy profile",  seating: "9", topSpeed: "170 km/h", zeroToHundred: "13.5 s", mileage: "13 km/L" },
  Electric:   { engine: "Dual permanent-magnet motor", turbo: "N/A (electric)",   transmission: "Single-speed",    drivetrain: "AWD", aerodynamics: "Cd 0.23 · sealed underbody", seating: "5", topSpeed: "225 km/h", zeroToHundred: "4.8 s",  mileage: "480 km range" },
};

const FUEL_OVERRIDES: Record<string, Partial<Specs>> = {
  Electric: { engine: "Electric motor", turbo: "N/A (electric)", transmission: "Single-speed", mileage: "450 km range" },
  Hybrid:   { turbo: "Atkinson-cycle + e-motor", transmission: "e-CVT" },
  Diesel:   { turbo: "Turbocharged" },
};

export function getSpecs(category?: string | null, fuel?: string | null): Specs {
  const base: Specs = {
    engine: "1.5L 4-cyl petrol", turbo: "Naturally aspirated", transmission: "6-speed manual",
    drivetrain: "FWD", aerodynamics: "Cd 0.30", seating: "5", topSpeed: "180 km/h",
    zeroToHundred: "10.5 s", mileage: "16 km/L",
  };
  return { ...base, ...(category ? BY_CATEGORY[category] ?? {} : {}), ...(fuel ? FUEL_OVERRIDES[fuel] ?? {} : {}) };
}
