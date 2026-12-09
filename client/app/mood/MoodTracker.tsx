"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";

type Mood = {
  id: number;
  moodLabel: string;
  moodScore: number;
  note: string | null;
  loggedAt: string;
};

const MOOD_OPTIONS = [
  { score: 1, label: "Very Low" },
  { score: 2, label: "Low" },
  { score: 3, label: "Okay" },
  { score: 4, label: "Good" },
  { score: 5, label: "Great" },
];

export function MoodTracker() {
  const [moods, setMoods] = useState<Mood[]>([]);
  const [score, setScore] = useState(3);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ moods: Mood[] }>("/api/mood")
      .then((data) => {
        if (active) setMoods(data.moods);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load mood history."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError(null);

    const label =
      MOOD_OPTIONS.find((option) => option.score === score)?.label ?? "Okay";

    try {
      const data = await apiFetch<{ mood: Mood }>("/api/mood", {
        method: "POST",
        body: JSON.stringify({
          moodScore: score,
          moodLabel: label,
          note: note.trim() || undefined,
        }),
      });
      setMoods((current) => [data.mood, ...current]);
      setNote("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save the mood entry."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-2">
      <Card className="p-6">
        <h2 className="text-lg font-semibold text-foreground">
          How are you feeling?
        </h2>
        <form className="mt-4 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="grid grid-cols-5 gap-2">
            {MOOD_OPTIONS.map((option) => (
              <button
                key={option.score}
                type="button"
                onClick={() => setScore(option.score)}
                aria-pressed={score === option.score}
                className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs font-medium transition-colors ${
                  score === option.score
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:bg-muted"
                }`}
              >
                <span className="text-base font-semibold">{option.score}</span>
                {option.label}
              </button>
            ))}
          </div>
          <label
            htmlFor="mood-note"
            className="flex flex-col gap-2 text-sm font-medium text-foreground"
          >
            Note (optional)
            <Input
              id="mood-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="What's on your mind?"
            />
          </label>
          <Button type="submit" disabled={saving} className="w-full sm:w-auto">
            {saving ? "Saving..." : "Save mood"}
          </Button>
        </form>
        {error ? (
          <p className="mt-4 text-sm font-medium text-crisis">{error}</p>
        ) : null}
      </Card>

      <Card className="flex flex-col p-6">
        <h2 className="text-lg font-semibold text-foreground">
          Your mood history
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-muted-foreground">Loading...</p>
        ) : moods.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No mood entries yet. Log your first one.
          </p>
        ) : (
          <ul className="mt-4 flex max-h-96 flex-col gap-3 overflow-y-auto">
            {moods.map((mood) => (
              <li key={mood.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="sage">{mood.moodLabel}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(mood.loggedAt).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Score {mood.moodScore} / 5
                </p>
                {mood.note ? (
                  <p className="mt-2 text-sm text-foreground">{mood.note}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
