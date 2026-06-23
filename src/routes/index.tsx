import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Search, CalendarClock, Car } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vroom — Car Rentals" },
      { name: "description", content: "Reserve cars across our branches. Simple, transparent, professional car rental." },
    ],
  }),
  component: Index,
});

/** Sleek side-profile sports-car silhouette (points right). */
function CarSilhouette() {
  return (
    <svg viewBox="0 0 300 110" className="w-full h-auto" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      {/* body */}
      <path
        d="M10 82 L60 82 A26 26 0 0 0 112 82 L198 82 A26 26 0 0 0 250 82 L286 82
           C294 82 297 79 296 73 L292 61 L226 50
           C210 38 192 30 166 29 L140 29
           C112 30 92 40 78 56 L34 62
           C18 64 10 70 10 80 Z"
        fill="var(--primary)"
      />
      {/* windows */}
      <path
        d="M86 55 C99 43 116 35 138 34 L150 35 L150 51 Z"
        fill="rgba(255,255,255,0.22)"
      />
      <path
        d="M158 35 C180 36 196 42 210 51 L162 51 Z"
        fill="rgba(255,255,255,0.16)"
      />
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
    <section className="border-b border-border">
      <div className="mx-auto max-w-6xl px-6">
        <div className="hero-stage flex items-center justify-center">
          {/* skid marks */}
          <div className="hero-skid" aria-hidden="true" />

          {/* the reveal */}
          <div className="relative z-[2] text-center select-none">
            <p className="hero-content text-xs uppercase tracking-[0.25em] text-muted-foreground mb-3">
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
        <div className="hero-content text-center pb-16 md:pb-20 pt-2">
          <p className="text-muted-foreground max-w-xl mx-auto mb-7 leading-relaxed">
            Reserve a vehicle, pick it up at any branch, and drive. Transparent pricing,
            multi-branch fleet, and the full rental lifecycle in one place.
          </p>
          <div className="flex gap-3 justify-center">
            <Link to="/vehicles"><Button size="lg">Browse vehicles</Button></Link>
            <Link to="/auth"><Button size="lg" variant="outline">Sign in</Button></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: Search, t: "Browse", d: "Explore the fleet across branches and filter by category, fuel, and dates that suit you." },
    { icon: CalendarClock, t: "Reserve", d: "Pick your dates and pickup/drop-off branches. Get a transparent price estimate up front." },
    { icon: Car, t: "Drive", d: "Collect your vehicle at the branch and hit the road. Manage everything from your bookings." },
  ];
  return (
    <section className="mx-auto max-w-6xl px-6 py-16 md:py-24">
      <div className="text-center mb-12">
        <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-2">How it works</h2>
        <p className="text-muted-foreground">Three steps from browsing to the open road.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {steps.map((s, i) => (
          <div key={s.t} className="relative border border-border rounded-lg p-6">
            <span className="absolute top-6 right-6 text-sm font-semibold text-muted-foreground/50">
              0{i + 1}
            </span>
            <div className="inline-flex items-center justify-center h-11 w-11 rounded-lg bg-secondary mb-4">
              <s.icon className="h-5 w-5" />
            </div>
            <h3 className="font-semibold mb-1.5">{s.t}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{s.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Index() {
  return (
    <div>
      <Hero />
      <HowItWorks />
    </div>
  );
}
