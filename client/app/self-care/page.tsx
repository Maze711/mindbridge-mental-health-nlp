import type { Metadata } from "next";
import { SelfCareList } from "./SelfCareList";

export const metadata: Metadata = {
  title: "Self-Care and Coping Resources | MindBridge",
};

export default function SelfCarePage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Self-Care and Coping Resources
      </h1>
      <p className="mt-2 text-muted-foreground">
        Curated wellness tips and coping strategies to support your wellbeing.
      </p>
      <SelfCareList />
    </section>
  );
}
