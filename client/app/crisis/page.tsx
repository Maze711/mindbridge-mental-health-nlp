import type { Metadata } from "next";
import { CrisisAlertBanner } from "@/components/CrisisAlertBanner";

export const metadata: Metadata = {
  title: "Crisis Support | MindBridge",
};

const HOTLINES = [
  { name: "Suicide and Crisis Lifeline", value: "Call or text 988 (United States)" },
  { name: "Crisis Text Line", value: "Text HOME to 741741" },
  { name: "Hopeline Philippines", value: "Call 804-HOPE (4673)" },
  { name: "National Center for Mental Health Crisis Line", value: "Call or text 1553" },
];

export default function CrisisPage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Crisis Support
      </h1>
      <p className="mt-2 text-muted-foreground">
        If you or someone else may be in immediate danger, contact local
        emergency services or a crisis hotline right away.
      </p>
      <CrisisAlertBanner
        className="mt-8"
        title="Immediate help is available"
        message="If you are in danger or thinking about harming yourself, please reach out to a hotline below now. You are not alone."
      />
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {HOTLINES.map((hotline) => (
          <div
            key={hotline.name}
            className="rounded-2xl border border-crisis/30 bg-crisis/5 p-6"
          >
            <h2 className="text-lg font-semibold text-foreground">
              {hotline.name}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{hotline.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
