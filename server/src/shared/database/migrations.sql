-- Розширення для генерації криптографічно стійких UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Таблиця облікових записів користувачів
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Таблиця збережених зашифрованих пакетів даних
CREATE TABLE IF NOT EXISTS encrypted_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
    packet_json JSONB NOT NULL,
    share_token UUID UNIQUE DEFAULT NULL,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_packages_user_id ON encrypted_packages(user_id);
CREATE INDEX IF NOT EXISTS idx_packages_share_token ON encrypted_packages(share_token) WHERE share_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_packages_expires_at ON encrypted_packages(expires_at) WHERE expires_at IS NOT NULL;

-- Таблиця журналу подій
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action VARCHAR(64) NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
                                                                                         );

CREATE INDEX IF NOT EXISTS idx_audit_user_id_created ON audit_logs(user_id, created_at DESC);