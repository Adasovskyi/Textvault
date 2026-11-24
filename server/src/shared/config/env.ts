import dotenv from 'dotenv';

dotenv.config();

function requireEnv(name: string): string {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`error: the ${name} environment variable is not defined in the .env file`);
    }
    return value;
}

export const env = {
    PORT: parseInt(process.env.PORT || '4000', 10),
    DATABASE_URL: requireEnv('DATABASE_URL'),
    JWT_SECRET: requireEnv('JWT_SECRET'),
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
    STORAGE_QUOTA_BYTES: parseInt(process.env.STORAGE_QUOTA_BYTES || '10485760', 10),
    CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
};