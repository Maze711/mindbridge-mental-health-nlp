const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const NLP_URL = process.env.NLP_URL || "http://127.0.0.1:8000";
const NLP_TIMEOUT_MS = Number(process.env.NLP_TIMEOUT_MS || 20000);

async function fetchNlp(path, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), NLP_TIMEOUT_MS);

  try {
    const response = await fetch(`${NLP_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message =
        (data && (data.detail || data.message)) ||
        `NLP service responded with status ${response.status}`;
      const error = new Error(message);
      error.status = response.status;
      throw error;
    }

    return data;
  } finally {
    clearTimeout(timeout);
  }
}

app.get("/api/health", async (_req, res) => {
  const health = {
    status: "ok",
    service: "mindbridge-api",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    nlp: { status: "down", url: NLP_URL },
  };

  try {
    const nlpHealth = await fetchNlp("/health");
    health.nlp = { status: "up", url: NLP_URL, details: nlpHealth };
  } catch (error) {
    health.nlp = { status: "down", url: NLP_URL, error: error.message };
  }

  res.json(health);
});

app.post("/api/chat", async (req, res) => {
  const { message, history } = req.body ?? {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Field 'message' is required and must be a non-empty string.",
    });
  }

  if (history !== undefined && !Array.isArray(history)) {
    return res.status(400).json({
      error: "Field 'history' must be an array when provided.",
    });
  }

  try {
    const analysis = await fetchNlp("/analyze", {
      method: "POST",
      body: JSON.stringify({ message: message.trim(), history: history ?? [] }),
    });

    return res.json({
      reply: analysis.reply,
      sentiment: analysis.sentiment,
      intent: analysis.intent,
      distressScore: analysis.distressScore,
      isCrisis: analysis.isCrisis,
      hotlines: analysis.hotlines ?? [],
    });
  } catch (error) {
    return res.status(502).json({
      error:
        "The NLP service is unavailable right now. Please try again in a moment.",
      details: error.message,
    });
  }
});

module.exports = app;
