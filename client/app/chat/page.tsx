import type { Metadata } from "next";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";

export const metadata: Metadata = {
  title: "AI Support Chat | MindBridge",
};

export default function ChatPage() {
  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Conversational AI Support
      </h1>
      <p className="mt-2 text-muted-foreground">
        Chat with the empathetic conversational agent that analyzes sentiment
        and intent.
      </p>
      <Card className="mt-8 p-8">
        <Badge variant="sage">Coming soon</Badge>
        <p className="mt-3 text-sm text-muted-foreground">
          The supportive AI conversation will appear here.
        </p>
      </Card>
    </section>
  );
}
