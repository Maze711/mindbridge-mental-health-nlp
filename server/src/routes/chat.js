const express = require("express");
const { pool } = require("../../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function serializeSession(row) {
  return {
    id: row.id,
    title: row.title,
    isArchived: row.is_archived,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    messageCount: Number(row.message_count ?? 0),
    lastMessage: row.last_message ?? null,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const { status } = req.query;
  const clauses = ["s.user_id = $1"];
  const values = [req.user.id];

  if (status === "active") clauses.push("s.is_archived = FALSE");
  if (status === "archived") clauses.push("s.is_archived = TRUE");

  try {
    const result = await pool.query(
      `SELECT s.id, s.title, s.is_archived, s.created_at, s.updated_at,
              (SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id) AS message_count,
              (SELECT m.content FROM chat_messages m WHERE m.session_id = s.id
               ORDER BY m.created_at DESC, m.id DESC LIMIT 1) AS last_message
       FROM chat_sessions s
       WHERE ${clauses.join(" AND ")}
       ORDER BY s.updated_at DESC`,
      values
    );

    return res.json({ sessions: result.rows.map(serializeSession) });
  } catch (error) {
    console.error("List sessions error:", error.message);
    return res.status(500).json({ error: "Unable to load conversations." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const { title, firstMessage } = req.body ?? {};

  const rawTitle =
    typeof title === "string" && title.trim()
      ? title.trim()
      : typeof firstMessage === "string" && firstMessage.trim()
        ? firstMessage.trim()
        : "New conversation";

  try {
    const result = await pool.query(
      `INSERT INTO chat_sessions (user_id, title)
       VALUES ($1, $2)
       RETURNING id, title, is_archived, created_at, updated_at`,
      [req.user.id, rawTitle.slice(0, 80)]
    );

    return res.status(201).json({ session: serializeSession(result.rows[0]) });
  } catch (error) {
    console.error("Create session error:", error.message);
    return res.status(500).json({ error: "Unable to create a conversation." });
  }
});

router.get("/:id/messages", requireAuth, async (req, res) => {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId)) {
    return res.status(400).json({ error: "Invalid session id." });
  }

  try {
    const session = await pool.query(
      `SELECT id, title, is_archived, created_at, updated_at
       FROM chat_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, req.user.id]
    );

    if (session.rowCount === 0) {
      return res.status(404).json({ error: "Chat session not found." });
    }

    const messages = await pool.query(
      `SELECT id, sender, content, sentiment, intent, distress_score, is_crisis, created_at
       FROM chat_messages
       WHERE session_id = $1
       ORDER BY created_at ASC, id ASC`,
      [sessionId]
    );

    const row = session.rows[0];

    return res.json({
      session: {
        id: row.id,
        title: row.title,
        isArchived: row.is_archived,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
      messages: messages.rows.map((message) => ({
        id: message.id,
        sender: message.sender,
        content: message.content,
        sentiment: message.sentiment,
        intent: message.intent,
        distressScore:
          message.distress_score === null
            ? null
            : Number(message.distress_score),
        isCrisis: message.is_crisis,
        createdAt: message.created_at,
      })),
    });
  } catch (error) {
    console.error("Load messages error:", error.message);
    return res.status(500).json({ error: "Unable to load chat history." });
  }
});

router.patch("/:id", requireAuth, async (req, res) => {
  const sessionId = Number(req.params.id);
  if (!Number.isInteger(sessionId)) {
    return res.status(400).json({ error: "Invalid session id." });
  }

  const { title, isArchived } = req.body ?? {};
  const updates = [];
  const values = [];

  if (title !== undefined) {
    if (typeof title !== "string" || !title.trim()) {
      return res
        .status(400)
        .json({ error: "Field 'title' must be a non-empty string." });
    }
    values.push(title.trim().slice(0, 80));
    updates.push(`title = $${values.length}`);
  }

  if (isArchived !== undefined) {
    if (typeof isArchived !== "boolean") {
      return res
        .status(400)
        .json({ error: "Field 'isArchived' must be a boolean." });
    }
    values.push(isArchived);
    updates.push(`is_archived = $${values.length}`);
  }

  if (updates.length === 0) {
    return res
      .status(400)
      .json({ error: "Provide 'title' or 'isArchived' to update." });
  }

  updates.push("updated_at = NOW()");
  values.push(sessionId, req.user.id);

  try {
    const result = await pool.query(
      `UPDATE chat_sessions SET ${updates.join(", ")}
       WHERE id = $${values.length - 1} AND user_id = $${values.length}
       RETURNING id, title, is_archived, created_at, updated_at`,
      values
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Chat session not found." });
    }

    return res.json({ session: serializeSession(result.rows[0]) });
  } catch (error) {
    console.error("Update session error:", error.message);
    return res.status(500).json({ error: "Unable to update the conversation." });
  }
});

module.exports = router;
