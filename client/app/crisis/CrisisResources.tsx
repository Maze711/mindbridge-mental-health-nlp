"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Card } from "@/components/Card";

type Hotline = {
  id: number;
  name: string;
  phone: string;
  description: string | null;
};

const FALLBACK_HOTLINES: Hotline[] = [
  {
    id: -1,
    name: "Suicide and Crisis Lifeline",
    phone: "Call or text 988 (United States)",
    description: null,
  },
  {
    id: -2,
    name: "Crisis Text Line",
    phone: "Text HOME to 741741",
    description: null,
  },
  {
    id: -3,
    name: "Hopeline Philippines",
    phone: "804-HOPE (4673)",
    description: null,
  },
  {
    id: -4,
    name: "National Center for Mental Health Crisis Line",
    phone: "1553",
    description: null,
  },
];

function telHref(phone: string) {
  return `tel:${phone.replace(/[^0-9+]/g, "")}`;
}

export function CrisisResources() {
  const [hotlines, setHotlines] = useState<Hotline[]>(FALLBACK_HOTLINES);

  useEffect(() => {
    let active = true;
    apiFetch<{ hotlines: Hotline[] }>("/api/resources")
      .then((data) => {
        if (active && data.hotlines.length > 0) setHotlines(data.hotlines);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2">
      {hotlines.map((hotline) => (
        <Card key={hotline.id} className="p-6">
          <h2 className="text-lg font-semibold text-foreground">
            {hotline.name}
          </h2>
          <a
            href={telHref(hotline.phone)}
            className="mt-2 block text-sm font-medium text-crisis underline-offset-4 hover:underline"
          >
            {hotline.phone}
          </a>
          {hotline.description ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {hotline.description}
            </p>
          ) : null}
        </Card>
      ))}
    </div>
  );
}
