"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";

type Profile = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  emergencyContact: string | null;
  createdAt: string;
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch<{ user: Profile }>("/api/users/me")
      .then((data) => {
        if (!active) return;
        setProfile(data.user);
        setDisplayName(data.user.fullName);
        setEmergencyContact(data.user.emergencyContact ?? "");
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load your profile."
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

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const data = await apiFetch<{ user: Profile }>("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({
          displayName,
          emergencyContact: emergencyContact.trim() ? emergencyContact : null,
        }),
      });
      setProfile(data.user);
      setMessage("Profile updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Password updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update your password."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="w-full px-6 py-16 lg:px-12">
      <h1 className="text-3xl font-semibold tracking-tight text-foreground">
        Your profile
      </h1>
      <p className="mt-2 text-muted-foreground">
        Account details and settings.
      </p>

      {loading ? (
        <p className="mt-8 text-sm text-muted-foreground">
          Loading your profile...
        </p>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">Account</h2>
            <p className="mt-3 text-sm font-medium text-foreground">
              {profile?.fullName}
            </p>
            <p className="text-sm text-muted-foreground">{profile?.email}</p>
            <div className="mt-3">
              <Badge variant="sage">{profile?.role}</Badge>
            </div>
            {profile &&
            (profile.role === "admin" || profile.role === "psychologist") ? (
              <Link
                href="/admin"
                className="mt-4 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Open Administrative Portal
              </Link>
            ) : null}
            <p className="mt-3 text-sm text-muted-foreground">
              {profile?.emergencyContact
                ? `Emergency contact: ${profile.emergencyContact}`
                : "No emergency contact saved yet."}
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-sm font-medium">
              <Link href="/mood" className="underline">
                Mood logs
              </Link>
              <Link href="/chat" className="underline">
                Chat & archive
              </Link>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Profile settings
            </h2>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={handleProfileSubmit}
            >
              <label
                htmlFor="displayName"
                className="flex flex-col gap-2 text-sm font-medium text-foreground"
              >
                Display name
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  required
                />
              </label>
              <label
                htmlFor="emergencyContact"
                className="flex flex-col gap-2 text-sm font-medium text-foreground"
              >
                Emergency contact (optional)
                <Input
                  id="emergencyContact"
                  value={emergencyContact}
                  onChange={(event) => setEmergencyContact(event.target.value)}
                  placeholder="Name and phone number"
                />
              </label>
              <Button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto"
              >
                {saving ? "Saving..." : "Save profile"}
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Change password
            </h2>
            <form
              className="mt-4 flex flex-col gap-4"
              onSubmit={handlePasswordSubmit}
            >
              <label
                htmlFor="currentPassword"
                className="flex flex-col gap-2 text-sm font-medium text-foreground"
              >
                Current password
                <Input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </label>
              <label
                htmlFor="newPassword"
                className="flex flex-col gap-2 text-sm font-medium text-foreground"
              >
                New password
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  required
                />
              </label>
              <Button
                type="submit"
                disabled={saving}
                className="w-full sm:w-auto"
              >
                {saving ? "Saving..." : "Update password"}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {message ? (
        <p className="mt-6 text-sm font-medium text-foreground">{message}</p>
      ) : null}
      {error ? (
        <p className="mt-6 text-sm font-medium text-crisis">{error}</p>
      ) : null}
    </section>
  );
}
