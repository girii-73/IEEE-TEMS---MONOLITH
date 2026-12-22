import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { FlipTimer } from "@/components/FlipTimer";

export const metadata: Metadata = {
  title: "Timer · MONOLITH",
  description: "Flip-clock countdown timer for MONOLITH sessions.",
  robots: { index: false, follow: false },
};

export default function TimerPage() {
  return (
    <main
      id="main-content"
      className="relative min-h-screen overflow-hidden bg-void"
    >
      <div
        aria-hidden="true"
        className="hero-atmosphere pointer-events-none absolute inset-0"
      />
      <Link
        href="/"
        className="absolute left-4 top-4 z-10 inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-mute transition-colors hover:text-lilac focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilac/60 sm:left-8 sm:top-6"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        MONOLITH
      </Link>
      <div className="relative z-[1]">
        <FlipTimer />
      </div>
    </main>
  );
}
