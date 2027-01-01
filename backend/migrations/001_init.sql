CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS timers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(64) UNIQUE NOT NULL,
    edit_token VARCHAR(64) NOT NULL,
    title VARCHAR(120) NOT NULL,
    description TEXT,
    target_time TIMESTAMPTZ NOT NULL,
    theme VARCHAR(20) NOT NULL DEFAULT 'dark'
        CHECK (theme IN ('dark', 'light', 'blue', 'red')),
    action_url TEXT,
    action_label VARCHAR(50) NOT NULL DEFAULT 'Buka Tautan',
    is_pro BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timer_id UUID NOT NULL REFERENCES timers(id) ON DELETE CASCADE,
    xendit_invoice_id VARCHAR(100) UNIQUE NOT NULL,
    amount INTEGER NOT NULL CHECK (amount > 0),
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'PAID', 'EXPIRED')),
    payment_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscribers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timer_id UUID NOT NULL REFERENCES timers(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (timer_id, email)
);

CREATE INDEX IF NOT EXISTS subscribers_timer_created_idx
    ON subscribers (timer_id, created_at);
