const dotenv = require("dotenv");

dotenv.config();

const express = require("express");
const cors = require("cors");
const { pool } = require("../db");
const authRoutes = require("./routes/auth");
const usersRoutes = require("./routes/users");
const moodRoutes = require("./routes/mood");
const chatSessionsRoutes = require("./routes/chat");
const adminRoutes = require("./routes/admin");
const resourcesRoutes = require("./routes/resources");
const { optionalAuth } = require("./middleware/auth");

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
    database: { status: "down" },
    nlp: { status: "down", url: NLP_URL },
  };

  try {
    await pool.query("SELECT 1");
    health.database = { status: "up" };
  } catch (error) {
    health.database = { status: "down", error: error.message };
  }

  try {
    const nlpHealth = await fetchNlp("/health");
    health.nlp = { status: "up", url: NLP_URL, details: nlpHealth };
  } catch (error) {
    health.nlp = { status: "down", url: NLP_URL, error: error.message };
  }

  res.json(health);
});

app.use("/api/auth", authRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/mood", moodRoutes);
app.use("/api/chat/sessions", chatSessionsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/resources", resourcesRoutes);

app.post("/api/chat", optionalAuth, async (req, res) => {
  const { message, history, sessionId } = req.body ?? {};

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

  let session = null;

  if (req.user) {
    try {
      if (sessionId !== undefined && sessionId !== null) {
        const found = await pool.query(
          "SELECT id, title FROM chat_sessions WHERE id = $1 AND user_id = $2",
          [Number(sessionId), req.user.id]
        );

        if (found.rowCount === 0) {
          return res.status(404).json({ error: "Chat session not found." });
        }

        session = found.rows[0];
      } else {
        const created = await pool.query(
          `INSERT INTO chat_sessions (user_id, title)
           VALUES ($1, $2)
           RETURNING id, title`,
          [req.user.id, message.trim().slice(0, 80)]
        );
        session = created.rows[0];
      }
    } catch (error) {
      console.error("Chat session error:", error.message);
      return res
        .status(500)
        .json({ error: "Unable to prepare the chat session." });
    }
  }

  try {
    const analysis = await fetchNlp("/analyze", {
      method: "POST",
      body: JSON.stringify({ message: message.trim(), history: history ?? [] }),
    });

    if (session && req.user) {
      try {
        await pool.query(
          `INSERT INTO chat_messages (session_id, user_id, sender, content)
           VALUES ($1, $2, 'user', $3)`,
          [session.id, req.user.id, message.trim()]
        );

        await pool.query(
          `INSERT INTO chat_messages
             (session_id, user_id, sender, content, sentiment, intent, distress_score, is_crisis)
           VALUES ($1, $2, 'ai', $3, $4, $5, $6, $7)`,
          [
            session.id,
            req.user.id,
            analysis.reply,
            analysis.sentiment,
            analysis.intent,
            analysis.distressScore,
            analysis.isCrisis,
          ]
        );

        await pool.query(
          `UPDATE chat_sessions
           SET updated_at = NOW(),
               title = CASE WHEN title = 'New conversation' THEN $2 ELSE title END
           WHERE id = $1`,
          [session.id, message.trim().slice(0, 80)]
        );
      } catch (error) {
        console.error("Chat persistence error:", error.message);
      }
    }

    return res.json({
      reply: analysis.reply,
      sentiment: analysis.sentiment,
      intent: analysis.intent,
      distressScore: analysis.distressScore,
      isCrisis: analysis.isCrisis,
      hotlines: analysis.hotlines ?? [],
      sessionId: session ? session.id : null,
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
