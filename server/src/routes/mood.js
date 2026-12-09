const express = require("express");
const { pool } = require("../../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const MOOD_LABELS = {
  1: "Very Low",
  2: "Low",
  3: "Okay",
  4: "Good",
  5: "Great",
};

function serializeMood(row) {
  return {
    id: row.id,
    moodLabel: row.mood_label,
    moodScore: row.mood_score,
    note: row.note,
    loggedAt: row.logged_at,
  };
}

router.get("/", requireAuth, async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 100);

  try {
    const result = await pool.query(
      `SELECT id, mood_label, mood_score, note, logged_at
       FROM mood_logs
       WHERE user_id = $1
       ORDER BY logged_at DESC, id DESC
       LIMIT $2`,
      [req.user.id, limit]
    );

    return res.json({ moods: result.rows.map(serializeMood) });
  } catch (error) {
    console.error("List moods error:", error.message);
    return res.status(500).json({ error: "Unable to load mood history." });
  }
});

router.post("/", requireAuth, async (req, res) => {
  const { moodScore, moodLabel, note, loggedAt } = req.body ?? {};
  const score = Number(moodScore);

  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({
      error: "Field 'moodScore' must be an integer from 1 to 5.",
    });
  }

  if (note !== undefined && note !== null && typeof note !== "string") {
    return res.status(400).json({ error: "Field 'note' must be a string." });
  }

  const label =
    typeof moodLabel === "string" && moodLabel.trim()
      ? moodLabel.trim()
      : MOOD_LABELS[score];

  const timestamp = loggedAt ? new Date(loggedAt) : new Date();
  if (Number.isNaN(timestamp.getTime())) {
    return res.status(400).json({ error: "Field 'loggedAt' is not a valid date." });
  }

  try {
    const result = await pool.query(
      `INSERT INTO mood_logs (user_id, mood_label, mood_score, note, logged_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, mood_label, mood_score, note, logged_at`,
      [req.user.id, label, score, note?.trim() || null, timestamp]
    );

    return res.status(201).json({ mood: serializeMood(result.rows[0]) });
  } catch (error) {
    console.error("Create mood error:", error.message);
    return res.status(500).json({ error: "Unable to save the mood entry." });
  }
});

module.exports = router;
