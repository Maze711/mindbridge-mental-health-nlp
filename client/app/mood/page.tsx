import type { Metadata } from "next";
import { MoodTracker } from "./MoodTracker";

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
      <MoodTracker />
    </section>
  );
}
