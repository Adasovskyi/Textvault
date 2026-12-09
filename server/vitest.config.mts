import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        setupFiles: ['./tests/setup.ts'],
        include: ['tests/**/*.test.ts'],
        clearMocks: true,
        restoreMocks: true,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            include: [
                'src/**/*.service.ts',
                'src/**/*.validation.ts',
                'src/shared/middleware/auth.middleware.ts',
                'src/shared/middleware/error.middleware.ts',
                'src/shared/middleware/validate.middleware.ts',
            ],
        },
    },
});