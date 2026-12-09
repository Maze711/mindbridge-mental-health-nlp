-- MindBridge - PostgreSQL schema
-- Target database: mindbridge
-- pgAdmin: create the database first, open Query Tool on it, paste this file, press F5.

CREATE TABLE IF NOT EXISTS users (
    id                BIGSERIAL   PRIMARY KEY,
    full_name         TEXT        NOT NULL,
    email             TEXT        NOT NULL UNIQUE,
    password_hash     TEXT        NOT NULL,
    role              TEXT        NOT NULL DEFAULT 'user'
                      CHECK (role IN ('user', 'psychologist', 'admin')),
    emergency_contact TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS mood_logs (
    id         BIGSERIAL   PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    mood_label TEXT        NOT NULL,
    mood_score SMALLINT    NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
    note       TEXT,
    logged_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS mood_logs_user_logged_idx
    ON mood_logs (user_id, logged_at DESC);

CREATE TABLE IF NOT EXISTS chat_sessions (
    id          BIGSERIAL   PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       TEXT        NOT NULL DEFAULT 'New conversation',
    is_archived BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chat_sessions_user_created_idx
    ON chat_sessions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS chat_sessions_user_updated_idx
    ON chat_sessions (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS chat_messages (
    id             BIGSERIAL    PRIMARY KEY,
    session_id     BIGINT       NOT NULL REFERENCES chat_sessions (id) ON DELETE CASCADE,
    user_id        BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    sender         TEXT         NOT NULL CHECK (sender IN ('user', 'ai')),
    content        TEXT         NOT NULL,
    sentiment      TEXT,
    intent         TEXT,
    distress_score NUMERIC(4, 3) CHECK (distress_score BETWEEN 0 AND 1),
    is_crisis      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS chat_messages_session_created_idx
    ON chat_messages (session_id, created_at);

CREATE TABLE IF NOT EXISTS crisis_hotlines (
    id          BIGSERIAL   PRIMARY KEY,
    name        TEXT        NOT NULL,
    phone       TEXT        NOT NULL UNIQUE,
    description TEXT,
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS self_care_resources (
    id          BIGSERIAL   PRIMARY KEY,
    title       TEXT        NOT NULL UNIQUE,
    category    TEXT        NOT NULL DEFAULT 'general',
    description TEXT,
    steps       TEXT[]      NOT NULL DEFAULT '{}',
    is_active   BOOLEAN     NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
