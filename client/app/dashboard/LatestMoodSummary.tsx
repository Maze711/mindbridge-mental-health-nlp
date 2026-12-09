"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/Badge";
import { Card } from "@/components/Card";

type Mood = {
  id: number;
  moodLabel: string;
  moodScore: number;
  note: string | null;
  loggedAt: string;
};

export function LatestMoodSummary() {
  const [mood, setMood] = useState<Mood | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch<{ moods: Mood[] }>("/api/mood?limit=1")
      .then((data) => {
        if (active) setMood(data.moods[0] ?? null);
      })
      .catch(() => {
        if (active) setFailed(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <Card className="p-6 text-sm text-muted-foreground">
        Loading your latest mood...
      </Card>
    );
  }

  if (failed) return null;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-foreground">Latest mood</h2>
        <Badge variant="sage">
          {mood ? mood.moodLabel : "No entries yet"}
        </Badge>
      </div>
      {mood ? (
        <>
          <p className="mt-2 text-2xl font-semibold text-foreground">
            {mood.moodScore} / 5
          </p>
          {mood.note ? (
            <p className="mt-1 text-sm text-muted-foreground">{mood.note}</p>
          ) : null}
          <p className="mt-1 text-xs text-muted-foreground">
            {new Date(mood.loggedAt).toLocaleString()}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Log a mood to see your summary here.
        </p>
      )}
      <Link
        href="/mood"
        className="mt-4 inline-block text-sm font-medium underline"
      >
        Go to mood tracking
      </Link>
    </Card>
  );
}
