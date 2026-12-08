"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { apiFetch } from "@/lib/api";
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
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const crisisMessage = [...messages]
    .reverse()
    .find((message) => message.metadata?.isCrisis);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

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
        body: JSON.stringify({ message: text, history }),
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
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Conversational AI Support
        </h1>
        <p className="text-sm text-muted-foreground">
          A safe, non-clinical space to share how you feel.
        </p>
      </div>

      {crisisMessage ? (
        <CrisisAlertBanner
          className="mt-3"
          title="You're not alone - immediate help is available"
          message="It sounds like you may be going through something serious. If you are in danger, please reach out to a hotline or emergency services right now."
        />
      ) : null}

      <Card className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6"
          aria-live="polite"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={
                message.role === "user" ? "flex justify-end" : "flex justify-start"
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
    </section>
  );
}
