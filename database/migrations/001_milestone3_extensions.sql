-- MindBridge - Milestone 3 extensions
-- Run in pgAdmin Query Tool on the mindbridge database (or via psql).
-- Adds the columns required by profile settings and chat session archiving.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS emergency_contact TEXT;

ALTER TABLE chat_sessions
    ADD COLUMN IF NOT EXISTS is_archived BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE chat_sessions
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS chat_sessions_user_updated_idx
    ON chat_sessions (user_id, updated_at DESC);
