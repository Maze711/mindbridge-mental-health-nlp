const express = require("express");
const { pool } = require("../../db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.use(requireAuth);

const oversightRoles = requireRole("admin", "psychologist");
const adminOnly = requireRole("admin");

const RESOURCE_TYPES = ["hotline", "self_care"];
const ROLES = ["user", "psychologist", "admin"];

function serializeHotline(row) {
  return {
    id: row.id,
    type: "hotline",
    name: row.name,
    phone: row.phone,
    description: row.description,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}

function serializeSelfCare(row) {
  return {
    id: row.id,
    type: "self_care",
    title: row.title,
    category: row.category,
    description: row.description,
    steps: row.steps,
    isActive: row.is_active,
    updatedAt: row.updated_at,
  };
}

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

router.get("/overview", oversightRoles, async (_req, res) => {
  try {
    const counts = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE role = 'user') AS users_user,
        (SELECT COUNT(*) FROM users WHERE role = 'psychologist') AS users_psychologist,
        (SELECT COUNT(*) FROM users WHERE role = 'admin') AS users_admin,
        (SELECT COUNT(*) FROM mood_logs) AS mood_logs,
        (SELECT COUNT(*) FROM chat_sessions) AS chat_sessions,
        (SELECT COUNT(*) FROM chat_messages) AS chat_messages,
        (SELECT COUNT(*) FROM chat_messages WHERE is_crisis) AS crisis_messages,
        (SELECT COUNT(*) FROM crisis_hotlines WHERE is_active) AS active_hotlines,
        (SELECT COUNT(*) FROM self_care_resources WHERE is_active) AS active_self_care
    `);

    const distress = await pool.query(`
      SELECT
        ROUND(AVG(distress_score)::numeric, 3) AS average_distress,
        COUNT(*) FILTER (WHERE distress_score >= 0.7) AS high_distress,
        COUNT(*) FILTER (WHERE is_crisis) AS crisis
      FROM chat_messages
      WHERE sender = 'ai'
    `);

    const row = counts.rows[0];
    const distressRow = distress.rows[0];

    return res.json({
      counts: {
        users: Number(row.users),
        usersByRole: {
          user: Number(row.users_user),
          psychologist: Number(row.users_psychologist),
          admin: Number(row.users_admin),
        },
        moodLogs: Number(row.mood_logs),
        chatSessions: Number(row.chat_sessions),
        chatMessages: Number(row.chat_messages),
        crisisMessages: Number(row.crisis_messages),
        activeHotlines: Number(row.active_hotlines),
        activeSelfCareResources: Number(row.active_self_care),
      },
      distressSummary: {
        averageDistress:
          distressRow.average_distress === null
            ? null
            : Number(distressRow.average_distress),
        highDistressMessages: Number(distressRow.high_distress),
        crisisMessages: Number(distressRow.crisis),
      },
    });
  } catch (error) {
    console.error("Admin overview error:", error.message);
    return res.status(500).json({ error: "Unable to load the overview." });
  }
});

router.get("/resources", oversightRoles, async (_req, res) => {
  try {
    const hotlines = await pool.query(
      `SELECT id, name, phone, description, is_active, updated_at
       FROM crisis_hotlines ORDER BY id`
    );
    const selfCare = await pool.query(
      `SELECT id, title, category, description, steps, is_active, updated_at
       FROM self_care_resources ORDER BY id`
    );

    return res.json({
      hotlines: hotlines.rows.map(serializeHotline),
      selfCare: selfCare.rows.map(serializeSelfCare),
    });
  } catch (error) {
    console.error("Admin resources error:", error.message);
    return res.status(500).json({ error: "Unable to load resources." });
  }
});

router.post("/resources", oversightRoles, async (req, res) => {
  const body = req.body ?? {};

  if (!RESOURCE_TYPES.includes(body.type)) {
    return res
      .status(400)
      .json({ error: "Field 'type' must be 'hotline' or 'self_care'." });
  }

  try {
    if (body.type === "hotline") {
      const { name, phone, description } = body;

      if (typeof name !== "string" || !name.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'name' must be a non-empty string." });
      }
      if (typeof phone !== "string" || !phone.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'phone' must be a non-empty string." });
      }
      if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
      ) {
        return res
          .status(400)
          .json({ error: "Field 'description' must be a string or null." });
      }

      const result = await pool.query(
        `INSERT INTO crisis_hotlines (name, phone, description)
         VALUES ($1, $2, $3)
         RETURNING id, name, phone, description, is_active, updated_at`,
        [name.trim(), phone.trim(), description?.trim() || null]
      );

      return res
        .status(201)
        .json({ resource: serializeHotline(result.rows[0]) });
    }

    const { title, category, description, steps } = body;

    if (typeof title !== "string" || !title.trim()) {
      return res
        .status(400)
        .json({ error: "Field 'title' must be a non-empty string." });
    }
    if (
      steps !== undefined &&
      (!Array.isArray(steps) ||
        steps.some((step) => typeof step !== "string"))
    ) {
      return res
        .status(400)
        .json({ error: "Field 'steps' must be an array of strings." });
    }

    const result = await pool.query(
      `INSERT INTO self_care_resources (title, category, description, steps)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, category, description, steps, is_active, updated_at`,
      [
        title.trim(),
        typeof category === "string" && category.trim()
          ? category.trim()
          : "general",
        description?.trim() || null,
        steps ?? [],
      ]
    );

    return res.status(201).json({ resource: serializeSelfCare(result.rows[0]) });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "A resource with that name or number already exists.",
      });
    }
    console.error("Create resource error:", error.message);
    return res.status(500).json({ error: "Unable to create the resource." });
  }
});

router.patch("/resources/:id", oversightRoles, async (req, res) => {
  const id = Number(req.params.id);
  const body = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid resource id." });
  }
  if (!RESOURCE_TYPES.includes(body.type)) {
    return res
      .status(400)
      .json({ error: "Field 'type' must be 'hotline' or 'self_care'." });
  }

  const updates = [];
  const values = [];
  const addUpdate = (column, value) => {
    values.push(value);
    updates.push(`${column} = $${values.length}`);
  };

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return res
        .status(400)
        .json({ error: "Field 'isActive' must be a boolean." });
    }
    addUpdate("is_active", body.isActive);
  }

  if (body.type === "hotline") {
    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'name' must be a non-empty string." });
      }
      addUpdate("name", body.name.trim());
    }
    if (body.phone !== undefined) {
      if (typeof body.phone !== "string" || !body.phone.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'phone' must be a non-empty string." });
      }
      addUpdate("phone", body.phone.trim());
    }
    if (body.description !== undefined) {
      if (body.description !== null && typeof body.description !== "string") {
        return res
          .status(400)
          .json({ error: "Field 'description' must be a string or null." });
      }
      addUpdate("description", body.description ? body.description.trim() : null);
    }
  } else {
    if (body.title !== undefined) {
      if (typeof body.title !== "string" || !body.title.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'title' must be a non-empty string." });
      }
      addUpdate("title", body.title.trim());
    }
    if (body.category !== undefined) {
      if (typeof body.category !== "string" || !body.category.trim()) {
        return res
          .status(400)
          .json({ error: "Field 'category' must be a non-empty string." });
      }
      addUpdate("category", body.category.trim());
    }
    if (body.description !== undefined) {
      if (body.description !== null && typeof body.description !== "string") {
        return res
          .status(400)
          .json({ error: "Field 'description' must be a string or null." });
      }
      addUpdate("description", body.description ? body.description.trim() : null);
    }
    if (body.steps !== undefined) {
      if (
        !Array.isArray(body.steps) ||
        body.steps.some((step) => typeof step !== "string")
      ) {
        return res
          .status(400)
          .json({ error: "Field 'steps' must be an array of strings." });
      }
      addUpdate("steps", body.steps);
    }
  }

  if (updates.length === 0) {
    return res
      .status(400)
      .json({ error: "No supported fields were provided." });
  }

  updates.push("updated_at = NOW()");
  values.push(id);

  const table = body.type === "hotline" ? "crisis_hotlines" : "self_care_resources";
  const returning =
    body.type === "hotline"
      ? "id, name, phone, description, is_active, updated_at"
      : "id, title, category, description, steps, is_active, updated_at";

  try {
    const result = await pool.query(
      `UPDATE ${table} SET ${updates.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${returning}`,
      values
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Resource not found." });
    }

    return res.json({
      resource:
        body.type === "hotline"
          ? serializeHotline(result.rows[0])
          : serializeSelfCare(result.rows[0]),
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "A resource with that name or number already exists.",
      });
    }
    console.error("Update resource error:", error.message);
    return res.status(500).json({ error: "Unable to update the resource." });
  }
});

router.get("/users", adminOnly, async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, full_name, email, role, emergency_contact, created_at
       FROM users ORDER BY created_at ASC`
    );
    return res.json({ users: result.rows.map(serializeUser) });
  } catch (error) {
    console.error("Admin users error:", error.message);
    return res.status(500).json({ error: "Unable to load users." });
  }
});

router.patch("/users/:id/role", adminOnly, async (req, res) => {
  const id = Number(req.params.id);
  const { role } = req.body ?? {};

  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid user id." });
  }
  if (!ROLES.includes(role)) {
    return res
      .status(400)
      .json({ error: "Field 'role' must be 'user', 'psychologist', or 'admin'." });
  }
  if (id === req.user.id) {
    return res
      .status(400)
      .json({ error: "You cannot change your own role." });
  }

  try {
    const result = await pool.query(
      `UPDATE users SET role = $1 WHERE id = $2
       RETURNING id, full_name, email, role, emergency_contact, created_at`,
      [role, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.json({ user: serializeUser(result.rows[0]) });
  } catch (error) {
    console.error("Update role error:", error.message);
    return res.status(500).json({ error: "Unable to update the role." });
  }
});

module.exports = router;
