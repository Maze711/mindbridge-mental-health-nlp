import Link from "next/link";
import type { Metadata } from "next";
import { Card } from "@/components/Card";
import { LatestMoodSummary } from "./LatestMoodSummary";

export const metadata: Metadata = {
  title: "Dashboard | MindBridge",
};

const MODULES = [
  {
    href: "/mood",
    title: "Daily Mood Tracking",
    description: "Log your emotional state and review emotional trends over time.",
  },
  {
    href: "/chat",
    title: "Conversational AI Support",
    description: "Chat with the NLP powered empathetic companion.",
  },
  {
    href: "/self-care",
    title: "Self-Care and Coping Resources",
    description: "Curated wellness tips and coping strategies.",
  },
  {
    href: "/crisis",
    title: "Crisis Support",
    description: "Immediate hotlines and safety resources when distress is high.",
  },
];

export default function DashboardPage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Welcome back
      </h1>
      <p className="mt-2 text-muted-foreground">
        Your wellness space, on your own pace.
      </p>
      <div className="mt-6 max-w-md">
        <LatestMoodSummary />
      </div>
      <div className="mt-10 grid gap-6 sm:grid-cols-2">
        {MODULES.map((module) => (
          <Link key={module.href} href={module.href}>
            <Card className="h-full p-6 transition-colors hover:bg-muted">
              <h2 className="text-lg font-semibold text-card-foreground">
                {module.title}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {module.description}
              </p>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  );
}
