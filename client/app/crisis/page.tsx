import type { Metadata } from "next";
import { CrisisAlertBanner } from "@/components/CrisisAlertBanner";
import { CrisisResources } from "./CrisisResources";

export const metadata: Metadata = {
  title: "Crisis Support | MindBridge",
};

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
        className="mt-6"
        title="Immediate help is available"
        message="If you are in danger or thinking about harming yourself, please reach out to a hotline below now. You are not alone."
      />
      <CrisisResources />
    </section>
  );
}
