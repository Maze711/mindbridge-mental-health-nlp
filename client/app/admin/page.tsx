import type { Metadata } from "next";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";

export const metadata: Metadata = {
  title: "Administrative Portal | MindBridge",
};

export default function AdminPage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Administrative Portal
      </h1>
      <p className="mt-2 text-muted-foreground">
        Manage user accounts, review anonymized emotional trends, alerts, and
        analytics, and update crisis resources and support materials.
      </p>
      <Card className="mt-8 p-8">
        <Badge variant="sage">Coming soon</Badge>
        <p className="mt-3 text-sm text-muted-foreground">
          Administrative tools will appear here.
        </p>
      </Card>
    </section>
  );
}
