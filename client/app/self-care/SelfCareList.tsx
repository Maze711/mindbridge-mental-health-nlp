"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";

type SelfCareResource = {
  id: number;
  title: string;
  category: string;
  description: string | null;
  steps: string[];
};

const FALLBACK_RESOURCES: SelfCareResource[] = [
  {
    id: -1,
    title: "Slow breathing",
    category: "breathing",
    description: "Practice slow breathing in a quiet environment.",
    steps: [],
  },
  {
    id: -2,
    title: "Gratitude journaling",
    category: "reflection",
    description: "Write down three things that went well today.",
    steps: [],
  },
  {
    id: -3,
    title: "Short walk or stretch",
    category: "movement",
    description: "Take a short walk or stretch for five minutes.",
    steps: [],
  },
  {
    id: -4,
    title: "5-4-3-2-1 grounding",
    category: "grounding",
    description: "Use a grounding exercise such as naming five senses.",
    steps: [],
  },
];

export function SelfCareList() {
  const [resources, setResources] =
    useState<SelfCareResource[]>(FALLBACK_RESOURCES);

  useEffect(() => {
    let active = true;
    apiFetch<{ selfCare: SelfCareResource[] }>("/api/resources")
      .then((data) => {
        if (active && data.selfCare.length > 0) setResources(data.selfCare);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <ul className="mt-8 grid gap-4 sm:grid-cols-2">
      {resources.map((resource) => (
        <li key={resource.id}>
          <Card className="h-full p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-foreground">
                {resource.title}
              </h2>
              <Badge variant="sage">{resource.category}</Badge>
            </div>
            {resource.description ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {resource.description}
              </p>
            ) : null}
            {resource.steps.length > 0 ? (
              <ol className="mt-3 list-decimal space-y-1 pl-4 text-sm text-muted-foreground">
                {resource.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            ) : null}
          </Card>
        </li>
      ))}
    </ul>
  );
}
