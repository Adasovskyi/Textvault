process.env.PORT = '4000';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/textvault_test';
process.env.JWT_SECRET = 'test_jwt_secret_key_32_chars_min';
process.env.JWT_EXPIRES_IN = '1h';
process.env.STORAGE_QUOTA_BYTES = '10485760';
process.env.CORS_ORIGIN = 'http://localhost:5173';