"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { getAuthToken, subscribeToAuth } from "@/lib/auth";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { CrisisAlertBanner } from "@/components/CrisisAlertBanner";
import { Input } from "@/components/Input";

type Hotline = {
  name: string;
  number: string;
  tel: string;
  description?: string;
};

type ChatMetadata = {
  sentiment: string;
  intent: string;
  distressScore: number;
  isCrisis: boolean;
  hotlines: Hotline[];
};

type ChatMessage = {
  id: number;
  role: "user" | "ai";
  content: string;
  metadata?: ChatMetadata;
};

type ChatResponse = {
  reply: string;
  sentiment: string;
  intent: string;
  distressScore: number;
  isCrisis: boolean;
  hotlines: Hotline[];
  sessionId: number | null;
};

type Session = {
  id: number;
  title: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage: string | null;
};

type SessionMessagesResponse = {
  session: {
    id: number;
    title: string;
    isArchived: boolean;
    createdAt: string;
    updatedAt: string;
  };
  messages: {
    id: number;
    sender: "user" | "ai";
    content: string;
    sentiment: string | null;
    intent: string | null;
    distressScore: number | null;
    isCrisis: boolean;
    createdAt: string;
  }[];
};

const WELCOME_MESSAGE: ChatMessage = {
  id: 0,
  role: "ai",
  content:
    "Hi, I'm MindBridge. This is a supportive, non-clinical space - how are you feeling today?",
};

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [sessionFilter, setSessionFilter] = useState<"active" | "archived">(
    "active"
  );
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const isAuthenticated = useSyncExternalStore(
    subscribeToAuth,
    () => Boolean(getAuthToken()),
    () => false
  );

  const crisisMessage = [...messages]
    .reverse()
    .find((message) => message.metadata?.isCrisis);

  const visibleSessions = sessions.filter((session) =>
    sessionFilter === "active" ? !session.isArchived : session.isArchived
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    apiFetch<{ sessions: Session[] }>("/api/chat/sessions")
      .then((data) => {
        if (active) setSessions(data.sessions);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  async function refreshSessions() {
    try {
      const data = await apiFetch<{ sessions: Session[] }>(
        "/api/chat/sessions"
      );
      setSessions(data.sessions);
    } catch {
      // Keep the current list if refreshing fails.
    }
  }

  function startNewChat() {
    setActiveSessionId(null);
    setMessages([WELCOME_MESSAGE]);
    setError(null);
    setSidebarOpen(false);
  }

  async function loadSession(sessionId: number) {
    setError(null);
    try {
      const data = await apiFetch<SessionMessagesResponse>(
        `/api/chat/sessions/${sessionId}/messages`
      );
      setActiveSessionId(sessionId);
      setMessages(
        data.messages.length === 0
          ? [WELCOME_MESSAGE]
          : data.messages.map((message) => ({
              id: message.id,
              role: message.sender,
              content: message.content,
              metadata:
                message.sender === "ai" && message.sentiment
                  ? {
                      sentiment: message.sentiment,
                      intent: message.intent ?? "unknown",
                      distressScore: message.distressScore ?? 0,
                      isCrisis: message.isCrisis,
                      hotlines: [],
                    }
                  : undefined,
            }))
      );
      setSidebarOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load that conversation."
      );
    }
  }

  function startRename(session: Session) {
    setEditingSessionId(session.id);
    setTitleDraft(session.title);
  }

  async function saveRename(sessionId: number) {
    if (!titleDraft.trim()) return;
    try {
      await apiFetch(`/api/chat/sessions/${sessionId}`, {
        method: "PATCH",
        body: JSON.stringify({ title: titleDraft }),
      });
      setEditingSessionId(null);
      await refreshSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to rename.");
    }
  }

  async function toggleArchive(session: Session) {
    try {
      await apiFetch(`/api/chat/sessions/${session.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived: !session.isArchived }),
      });
      await refreshSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to archive.");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();
    if (!text || loading) return;

    const history = messages
      .filter((message) => message.id !== WELCOME_MESSAGE.id)
      .map((message) => ({
        role: message.role === "ai" ? "assistant" : "user",
        content: message.content,
      }));

    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", content: text },
    ]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const data = await apiFetch<ChatResponse>("/api/chat", {
        method: "POST",
        body: JSON.stringify({
          message: text,
          history,
          sessionId: activeSessionId ?? undefined,
        }),
      });

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "ai",
          content: data.reply,
          metadata: {
            sentiment: data.sentiment,
            intent: data.intent,
            distressScore: data.distressScore,
            isCrisis: data.isCrisis,
            hotlines: data.hotlines,
          },
        },
      ]);

      if (data.sessionId) {
        setActiveSessionId(data.sessionId);
        await refreshSessions();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the AI service right now."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex h-[calc(100dvh-4rem)] w-full flex-col overflow-hidden px-6 py-4 lg:px-12">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Conversational AI Support
          </h1>
          <p className="text-sm text-muted-foreground">
            A safe, non-clinical space to share how you feel.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen((value) => !value)}
          aria-expanded={sidebarOpen}
          aria-label="Toggle conversations"
          className="inline-flex h-10 items-center justify-center rounded-full border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted md:hidden"
        >
          {sidebarOpen ? "Close" : "Chats"}
        </button>
      </div>

      {crisisMessage ? (
        <CrisisAlertBanner
          className="mt-3"
          title="You're not alone - immediate help is available"
          message="It sounds like you may be going through something serious. If you are in danger, please reach out to a hotline or emergency services right now."
        />
      ) : null}

      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 md:flex-row md:gap-4">
        <aside
          className={`w-full flex-col md:flex md:w-72 md:shrink-0 ${
            sidebarOpen ? "flex" : "hidden"
          }`}
        >
          <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border p-3">
              <Button type="button" size="sm" onClick={startNewChat}>
                New Chat
              </Button>
              <button
                type="button"
                onClick={refreshSessions}
                className="rounded-full px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Refresh
              </button>
            </div>

            <div className="flex gap-2 border-b border-border p-2">
              {(["active", "archived"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setSessionFilter(tab)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    sessionFilter === tab
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {tab === "active" ? "Active" : "Archived"}
                </button>
              ))}
            </div>

            {isAuthenticated ? (
              <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
                {visibleSessions.length === 0 ? (
                  <li className="px-2 py-3 text-xs text-muted-foreground">
                    No {sessionFilter} conversations yet.
                  </li>
                ) : (
                  visibleSessions.map((session) => (
                    <li
                      key={session.id}
                      className={`rounded-xl border p-2 ${
                        activeSessionId === session.id
                          ? "border-foreground/40 bg-muted"
                          : "border-transparent hover:bg-muted"
                      }`}
                    >
                      {editingSessionId === session.id ? (
                        <form
                          className="flex flex-col gap-2"
                          onSubmit={(event) => {
                            event.preventDefault();
                            saveRename(session.id);
                          }}
                        >
                          <Input
                            value={titleDraft}
                            onChange={(event) =>
                              setTitleDraft(event.target.value)
                            }
                            aria-label="Conversation title"
                          />
                          <div className="flex gap-2">
                            <Button type="submit" size="sm">
                              Save
                            </Button>
                            <button
                              type="button"
                              onClick={() => setEditingSessionId(null)}
                              className="rounded-full px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => loadSession(session.id)}
                            className="w-full text-left"
                          >
                            <p className="truncate text-sm font-medium text-foreground">
                              {session.title}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {session.lastMessage ?? "No messages yet"}
                            </p>
                          </button>
                          <div className="mt-1 flex items-center gap-3 text-xs">
                            <button
                              type="button"
                              onClick={() => startRename(session)}
                              className="text-muted-foreground transition-colors hover:text-foreground"
                            >
                              Rename
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleArchive(session)}
                              className="text-muted-foreground transition-colors hover:text-foreground"
                            >
                              {session.isArchived ? "Unarchive" : "Archive"}
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  ))
                )}
              </ul>
            ) : (
              <p className="p-4 text-xs text-muted-foreground">
                Sign in to save and revisit your conversations.
              </p>
            )}
          </Card>
        </aside>

        <Card
          className={`min-h-0 flex-1 flex-col overflow-hidden md:flex ${
            sidebarOpen ? "hidden" : "flex"
          }`}
        >
          <div
            className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6"
            aria-live="polite"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "flex justify-end"
                    : "flex justify-start"
                }
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "bg-foreground text-background"
                      : message.metadata?.isCrisis
                        ? "border border-crisis/40 bg-crisis/5 text-foreground"
                        : "border border-border bg-muted text-foreground"
                  }`}
                >
                  {message.content}
                  {message.role === "ai" && message.metadata ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge variant="muted">{message.metadata.sentiment}</Badge>
                      <Badge variant="sage">
                        {message.metadata.intent.replace(/_/g, " ")}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        distress{" "}
                        {Math.round(message.metadata.distressScore * 100)}%
                      </span>
                    </div>
                  ) : null}
                  {message.role === "ai" &&
                  message.metadata?.isCrisis &&
                  message.metadata.hotlines.length > 0 ? (
                    <ul className="mt-3 flex flex-col gap-2">
                      {message.metadata.hotlines.map((hotline) => (
                        <li key={`${hotline.name}-${hotline.number}`}>
                          <a
                            href={`tel:${hotline.tel}`}
                            className="flex flex-col rounded-lg border border-crisis/30 bg-card px-3 py-2"
                          >
                            <span className="text-xs font-semibold text-crisis">
                              {hotline.name}
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              {hotline.number}
                            </span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ))}
            {loading ? (
              <p className="text-sm text-muted-foreground">
                MindBridge is thinking...
              </p>
            ) : null}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:p-6"
          >
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Type how you're feeling..."
              aria-label="Message"
            />
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="sm:w-32"
            >
              Send
            </Button>
          </form>
          {error ? (
            <p className="px-4 pb-4 text-sm font-medium text-crisis sm:px-6">
              {error}
            </p>
          ) : null}
        </Card>
      </div>
    </section>
  );
}
