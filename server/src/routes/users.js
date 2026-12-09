const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function serializeUser(row) {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role,
    emergencyContact: row.emergency_contact,
    createdAt: row.created_at,
  };
}

router.get("/me", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, emergency_contact, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Account not found." });
    }

    return res.json({ user: serializeUser(result.rows[0]) });
  } catch (error) {
    console.error("Get profile error:", error.message);
    return res.status(500).json({ error: "Unable to load the profile." });
  }
});

router.patch("/me", requireAuth, async (req, res) => {
  const { displayName, emergencyContact, currentPassword, newPassword } =
    req.body ?? {};

  const updates = [];
  const values = [];

  if (displayName !== undefined) {
    if (typeof displayName !== "string" || !displayName.trim()) {
      return res
        .status(400)
        .json({ error: "Field 'displayName' must be a non-empty string." });
    }
    values.push(displayName.trim());
    updates.push(`full_name = $${values.length}`);
  }

  if (emergencyContact !== undefined) {
    if (emergencyContact !== null && typeof emergencyContact !== "string") {
      return res
        .status(400)
        .json({ error: "Field 'emergencyContact' must be a string or null." });
    }
    values.push(
      typeof emergencyContact === "string" && emergencyContact.trim()
        ? emergencyContact.trim()
        : null
    );
    updates.push(`emergency_contact = $${values.length}`);
  }

  try {
    if (newPassword !== undefined) {
      if (typeof newPassword !== "string" || newPassword.length < 8) {
        return res
          .status(400)
          .json({ error: "New password must be at least 8 characters." });
      }
      if (typeof currentPassword !== "string" || !currentPassword) {
        return res.status(400).json({
          error: "Current password is required to set a new password.",
        });
      }

      const existing = await pool.query(
        "SELECT password_hash FROM users WHERE id = $1",
        [req.user.id]
      );
      if (existing.rowCount === 0) {
        return res.status(404).json({ error: "Account not found." });
      }

      const validPassword = await bcrypt.compare(
        currentPassword,
        existing.rows[0].password_hash
      );
      if (!validPassword) {
        return res.status(401).json({ error: "Current password is incorrect." });
      }

      values.push(await bcrypt.hash(newPassword, 10));
      updates.push(`password_hash = $${values.length}`);
    }

    if (updates.length === 0) {
      return res
        .status(400)
        .json({ error: "No supported fields were provided." });
    }

    values.push(req.user.id);
    const result = await pool.query(
      `UPDATE users SET ${updates.join(", ")} WHERE id = $${values.length}
       RETURNING id, full_name, email, role, emergency_contact, created_at`,
      values
    );

    return res.json({ user: serializeUser(result.rows[0]) });
  } catch (error) {
    console.error("Update profile error:", error.message);
    return res.status(500).json({ error: "Unable to update the profile." });
  }
});

module.exports = router;
