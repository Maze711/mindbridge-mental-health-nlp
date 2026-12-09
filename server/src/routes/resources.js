const express = require("express");
const { pool } = require("../../db");

const router = express.Router();

router.get("/", async (_req, res) => {
  try {
    const hotlines = await pool.query(
      `SELECT id, name, phone, description
       FROM crisis_hotlines WHERE is_active ORDER BY id`
    );
    const selfCare = await pool.query(
      `SELECT id, title, category, description, steps
       FROM self_care_resources WHERE is_active ORDER BY id`
    );

    return res.json({
      hotlines: hotlines.rows.map((row) => ({
        id: row.id,
        name: row.name,
        phone: row.phone,
        description: row.description,
      })),
      selfCare: selfCare.rows.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        description: row.description,
        steps: row.steps,
      })),
    });
  } catch (error) {
    console.error("Public resources error:", error.message);
    return res.status(500).json({ error: "Unable to load resources." });
  }
});

module.exports = router;
