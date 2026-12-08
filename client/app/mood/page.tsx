import type { Metadata } from "next";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";

export const metadata: Metadata = {
  title: "Mood Tracking | MindBridge",
};

export default function MoodPage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Daily Mood Tracking
      </h1>
      <p className="mt-2 text-muted-foreground">
        Log your emotional state and review your mood history over time.
      </p>
      <Card className="mt-8 p-8">
        <Badge variant="sage">Coming soon</Badge>
        <p className="mt-3 text-sm text-muted-foreground">
          Mood logging and emotional trend charts will appear here.
        </p>
      </Card>
    </section>
  );
}
