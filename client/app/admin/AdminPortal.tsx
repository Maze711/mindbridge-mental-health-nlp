"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";

type Role = "user" | "psychologist" | "admin";

type Profile = {
  id: number;
  fullName: string;
  email: string;
  role: Role;
};

type Overview = {
  counts: {
    users: number;
    usersByRole: { user: number; psychologist: number; admin: number };
    moodLogs: number;
    chatSessions: number;
    chatMessages: number;
    crisisMessages: number;
    activeHotlines: number;
    activeSelfCareResources: number;
  };
  distressSummary: {
    averageDistress: number | null;
    highDistressMessages: number;
    crisisMessages: number;
  };
};

type HotlineResource = {
  id: number;
  type: "hotline";
  name: string;
  phone: string;
  description: string | null;
  isActive: boolean;
  updatedAt: string;
};

type SelfCareResource = {
  id: number;
  type: "self_care";
  title: string;
  category: string;
  description: string | null;
  steps: string[];
  isActive: boolean;
  updatedAt: string;
};

type Resources = {
  hotlines: HotlineResource[];
  selfCare: SelfCareResource[];
};

type UserRow = {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  emergencyContact: string | null;
  createdAt: string;
};

type StatCard = {
  label: string;
  value: number;
  hint?: string;
  crisis?: boolean;
};

const ROLE_OPTIONS: Role[] = ["user", "psychologist", "admin"];

export function AdminPortal() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [resources, setResources] = useState<Resources | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [tab, setTab] = useState<"overview" | "resources" | "users">("overview");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [hotlineForm, setHotlineForm] = useState({
    name: "",
    phone: "",
    description: "",
  });
  const [selfCareForm, setSelfCareForm] = useState({
    title: "",
    category: "",
    description: "",
    steps: "",
  });

  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    let active = true;
    apiFetch<{ user: Profile }>("/api/auth/me")
      .then((data) => {
        if (active) setProfile(data.user);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load your account."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    let active = true;

    apiFetch<Overview>("/api/admin/overview")
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load the overview."
          );
        }
      });

    apiFetch<Resources>("/api/admin/resources")
      .then((data) => {
        if (active) setResources(data);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load resources."
          );
        }
      });

    if (profile.role === "admin") {
      apiFetch<{ users: UserRow[] }>("/api/admin/users")
        .then((data) => {
          if (active) setUsers(data.users);
        })
        .catch((err) => {
          if (active) {
            setError(
              err instanceof Error ? err.message : "Unable to load users."
            );
          }
        });
    }

    return () => {
      active = false;
    };
  }, [profile]);

  async function refreshResources() {
    const data = await apiFetch<Resources>("/api/admin/resources");
    setResources(data);
  }

  async function handleHotlineSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/api/admin/resources", {
        method: "POST",
        body: JSON.stringify({ type: "hotline", ...hotlineForm }),
      });
      setHotlineForm({ name: "", phone: "", description: "" });
      await refreshResources();
      setMessage("Hotline added.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add the hotline."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSelfCareSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiFetch("/api/admin/resources", {
        method: "POST",
        body: JSON.stringify({
          type: "self_care",
          title: selfCareForm.title,
          category: selfCareForm.category,
          description: selfCareForm.description,
          steps: selfCareForm.steps
            .split("\n")
            .map((step) => step.trim())
            .filter(Boolean),
        }),
      });
      setSelfCareForm({ title: "", category: "", description: "", steps: "" });
      await refreshResources();
      setMessage("Self-care resource added.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to add the resource."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleResource(
    type: "hotline" | "self_care",
    id: number,
    isActive: boolean
  ) {
    setError(null);
    try {
      await apiFetch(`/api/admin/resources/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ type, isActive: !isActive }),
      });
      await refreshResources();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update the resource."
      );
    }
  }

  async function updateUserRole(id: number, role: Role) {
    setError(null);
    setMessage(null);
    try {
      const data = await apiFetch<{ user: UserRow }>(
        `/api/admin/users/${id}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role }),
        }
      );
      setUsers((current) =>
        current.map((user) => (user.id === id ? data.user : user))
      );
      setMessage("Role updated.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update the role."
      );
    }
  }

  const tabs: ("overview" | "resources" | "users")[] = isAdmin
    ? ["overview", "resources", "users"]
    : ["overview", "resources"];

  const overviewStats: StatCard[] = overview
    ? [
        {
          label: "Users",
          value: overview.counts.users,
          hint: `${overview.counts.usersByRole.user} users / ${overview.counts.usersByRole.psychologist} psychologists / ${overview.counts.usersByRole.admin} admins`,
        },
        { label: "Mood logs", value: overview.counts.moodLogs },
        { label: "Chat sessions", value: overview.counts.chatSessions },
        { label: "Chat messages", value: overview.counts.chatMessages },
        {
          label: "Crisis flags",
          value: overview.counts.crisisMessages,
          crisis: true,
        },
        {
          label: "Active resources",
          value:
            overview.counts.activeHotlines +
            overview.counts.activeSelfCareResources,
          hint: `${overview.counts.activeHotlines} hotlines / ${overview.counts.activeSelfCareResources} self-care`,
        },
      ]
    : [];

  return (
    <section className="w-full px-6 py-12 lg:px-12">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Administrative Portal
        </h1>
        <p className="text-muted-foreground">
          {profile
            ? `Signed in as ${profile.fullName} (${profile.role})`
            : "Loading your portal..."}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition-colors ${
              tab === item
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {item === "users" ? "Users & roles" : item}
          </button>
        ))}
      </div>

      {error ? (
        <p className="mt-4 text-sm font-medium text-crisis">{error}</p>
      ) : null}
      {message ? (
        <p className="mt-4 text-sm font-medium text-foreground">{message}</p>
      ) : null}

      {tab === "overview" ? (
        overview ? (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overviewStats.map((item) => (
                <Card key={item.label} className="p-6">
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <p
                    className={`mt-1 text-3xl font-semibold ${
                      item.crisis ? "text-crisis" : "text-foreground"
                    }`}
                  >
                    {item.value}
                  </p>
                  {item.hint ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.hint}
                    </p>
                  ) : null}
                </Card>
              ))}
            </div>

            <Card className="mt-4 p-6">
              <h2 className="text-lg font-semibold text-foreground">
                Anonymized distress summary
              </h2>
              <div className="mt-3 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-muted-foreground">
                    Average distress
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">
                    {overview.distressSummary.averageDistress === null
                      ? "n/a"
                      : overview.distressSummary.averageDistress.toFixed(2)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    High-distress messages
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">
                    {overview.distressSummary.highDistressMessages}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">
                    Crisis messages
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-crisis">
                    {overview.distressSummary.crisisMessages}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Aggregated only - no user-identifying information is shown.
              </p>
            </Card>
          </>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">
            Loading overview...
          </p>
        )
      ) : null}

      {tab === "resources" ? (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Crisis hotlines
            </h2>
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={handleHotlineSubmit}
            >
              <Input
                placeholder="Name"
                value={hotlineForm.name}
                onChange={(event) =>
                  setHotlineForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))
                }
                required
              />
              <Input
                placeholder="Phone number"
                value={hotlineForm.phone}
                onChange={(event) =>
                  setHotlineForm((current) => ({
                    ...current,
                    phone: event.target.value,
                  }))
                }
                required
              />
              <Input
                placeholder="Description (optional)"
                value={hotlineForm.description}
                onChange={(event) =>
                  setHotlineForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
              <Button type="submit" size="sm" disabled={saving}>
                Add hotline
              </Button>
            </form>
            <ul className="mt-4 flex flex-col gap-2">
              {resources?.hotlines.map((hotline) => (
                <li
                  key={hotline.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {hotline.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {hotline.phone}
                      {hotline.description ? ` - ${hotline.description}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleResource("hotline", hotline.id, hotline.isActive)
                    }
                    className="shrink-0"
                    aria-label={`Toggle ${hotline.name}`}
                  >
                    <Badge variant={hotline.isActive ? "sage" : "muted"}>
                      {hotline.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-foreground">
              Self-care resources
            </h2>
            <form
              className="mt-4 flex flex-col gap-3"
              onSubmit={handleSelfCareSubmit}
            >
              <Input
                placeholder="Title"
                value={selfCareForm.title}
                onChange={(event) =>
                  setSelfCareForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                required
              />
              <Input
                placeholder="Category (optional)"
                value={selfCareForm.category}
                onChange={(event) =>
                  setSelfCareForm((current) => ({
                    ...current,
                    category: event.target.value,
                  }))
                }
              />
              <Input
                placeholder="Description (optional)"
                value={selfCareForm.description}
                onChange={(event) =>
                  setSelfCareForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
              />
              <textarea
                value={selfCareForm.steps}
                onChange={(event) =>
                  setSelfCareForm((current) => ({
                    ...current,
                    steps: event.target.value,
                  }))
                }
                placeholder="Steps (one per line, optional)"
                rows={3}
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              />
              <Button type="submit" size="sm" disabled={saving}>
                Add self-care resource
              </Button>
            </form>
            <ul className="mt-4 flex flex-col gap-2">
              {resources?.selfCare.map((resource) => (
                <li
                  key={resource.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {resource.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {resource.category}
                      {resource.description
                        ? ` - ${resource.description}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleResource("self_care", resource.id, resource.isActive)
                    }
                    className="shrink-0"
                    aria-label={`Toggle ${resource.title}`}
                  >
                    <Badge variant={resource.isActive ? "sage" : "muted"}>
                      {resource.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      ) : null}

      {tab === "users" && isAdmin ? (
        <Card className="mt-6 overflow-hidden">
          <div className="border-b border-border p-6">
            <h2 className="text-lg font-semibold text-foreground">
              User & role management
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Admin only. You cannot change your own role.
            </p>
          </div>
          <ul className="divide-y divide-border">
            {users.map((user) => (
              <li
                key={user.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {user.fullName}
                    {user.id === profile?.id ? " (you)" : ""}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <select
                  value={user.role}
                  onChange={(event) =>
                    updateUserRole(user.id, event.target.value as Role)
                  }
                  disabled={user.id === profile?.id}
                  aria-label={`Role for ${user.fullName}`}
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </section>
  );
}
