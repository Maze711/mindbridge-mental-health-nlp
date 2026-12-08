import type { Metadata } from "next";
import { Card } from "@/components/Card";

export const metadata: Metadata = {
  title: "Self-Care and Coping Resources | MindBridge",
};

const COPING_STRATEGIES = [
  "Practice slow breathing in a quiet environment.",
  "Write down three things that went well today.",
  "Take a short walk or stretch for five minutes.",
  "Use a grounding exercise such as naming five senses.",
];

export default function SelfCarePage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Self-Care and Coping Resources
      </h1>
      <p className="mt-2 text-muted-foreground">
        Curated wellness tips and coping strategies to support your wellbeing.
      </p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {COPING_STRATEGIES.map((strategy) => (
          <li key={strategy}>
            <Card className="p-6 text-sm text-card-foreground">{strategy}</Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
