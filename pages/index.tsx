import Link from "next/link";

/** Sleek side-profile sports-car silhouette (points right). */
function CarSilhouette() {
  return (
    <svg viewBox="0 0 300 110" className="h-auto w-full" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      {/* body */}
      <path
        d="M10 82 L60 82 A26 26 0 0 0 112 82 L198 82 A26 26 0 0 0 250 82 L286 82
           C294 82 297 79 296 73 L292 61 L226 50
           C210 38 192 30 166 29 L140 29
           C112 30 92 40 78 56 L34 62
           C18 64 10 70 10 80 Z"
        fill="#111827"
      />
      {/* windows */}
      <path d="M86 55 C99 43 116 35 138 34 L150 35 L150 51 Z" fill="rgba(255,255,255,0.22)" />
      <path d="M158 35 C180 36 196 42 210 51 L162 51 Z" fill="rgba(255,255,255,0.16)" />
      {/* headlight */}
      <circle cx="284" cy="66" r="4" fill="rgba(255,255,255,0.85)" />
      {/* wheels */}
      <g>
        <circle cx="86" cy="82" r="24" fill="#0b0f1a" />
        <circle cx="86" cy="82" r="10" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="3" />
        <circle cx="224" cy="82" r="24" fill="#0b0f1a" />
        <circle cx="224" cy="82" r="10" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="3" />
      </g>
    </svg>
  );
}

function Hero() {
  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="hero-stage flex items-center justify-center">
        {/* skid marks */}
        <div className="hero-skid" aria-hidden="true" />

        {/* the reveal */}
        <div className="relative z-[2] select-none text-center">
          <p className="hero-content mb-3 text-xs uppercase tracking-[0.25em] text-gray-500">
            Car Rental System
          </p>
          <h1 className="hero-wordmark text-7xl md:text-9xl">Vroom</h1>
          <div className="hero-underline mx-auto mt-2 w-40 md:w-56" aria-hidden="true" />
        </div>

        {/* the car + speed streaks */}
        <div className="hero-racer" aria-hidden="true">
          <div className="hero-streaks">
            <span /><span /><span /><span /><span />
          </div>
          <div className="hero-racer-body">
            <CarSilhouette />
          </div>
        </div>
      </div>

      {/* tagline + CTAs */}
      <div className="hero-content px-6 pb-16 pt-2 text-center md:pb-20">
        <p className="mx-auto mb-7 max-w-xl leading-relaxed text-gray-600">
          Reserve a vehicle, pick it up at any branch, and drive. Transparent pricing,
          multi-branch fleet, and the full rental lifecycle in one place.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/vehicles" className="btn bg-black px-6 py-3 text-white hover:bg-gray-800">
            Browse vehicles
          </Link>
          <Link href="/login" className="btn border border-gray-300 bg-white px-6 py-3 text-black hover:bg-gray-100">
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { badge: "🔎", t: "Browse", d: "Explore the fleet across branches and filter by category, fuel, and dates that suit you." },
    { badge: "📅", t: "Reserve", d: "Pick your dates and pickup/drop-off branches. Get a transparent price estimate up front." },
    { badge: "🚗", t: "Drive", d: "Collect your vehicle at the branch and hit the road. Manage everything from your bookings." },
  ];
  return (
    <section className="mx-auto max-w-6xl py-16 md:py-24">
      <div className="mb-12 text-center">
        <h2 className="mb-2 text-2xl font-semibold tracking-tight md:text-3xl">How it works</h2>
        <p className="text-gray-500">Three steps from browsing to the open road.</p>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.t} className="relative rounded-lg border border-gray-200 p-6">
            <span className="absolute right-6 top-6 text-sm font-semibold text-gray-300">0{i + 1}</span>
            <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-gray-100 text-lg">
              {s.badge}
            </div>
            <h3 className="mb-1.5 font-semibold">{s.t}</h3>
            <p className="text-sm leading-relaxed text-gray-600">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div>
      <Hero />
      <HowItWorks />
    </div>
  );
}
