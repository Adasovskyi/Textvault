import { describe, it, expect } from 'vitest';
import { registerBodySchema } from '../../src/modules/identity/identity.validation';
import { generateKeysBodySchema } from '../../src/modules/crypto/crypto.validation';
import {
    packageIdParamsSchema,
    sharePackageBodySchema,
} from '../../src/modules/storage/storage.validation';

describe('Zod Validation Schemas', () => {
    it('accepts strong password and SHA-256 hex in registerBodySchema', () => {
        expect(
            registerBodySchema.safeParse({
                email: 'user@example.com',
                password: 'Password1!',
            }).success
        ).toBe(true);

        expect(
            registerBodySchema.safeParse({
                email: 'user@example.com',
                password: 'f'.repeat(64),
            }).success
        ).toBe(true);
    });

    it('rejects password without special char in generateKeysBodySchema', () => {
        const result = generateKeysBodySchema.safeParse({ password: 'Password123' });
        expect(result.success).toBe(false);
    });

    it('validates UUID in packageIdParamsSchema', () => {
        expect(
            packageIdParamsSchema.safeParse({
                id: '550e8400-e29b-41d4-a716-446655440000',
            }).success
        ).toBe(true);

        expect(packageIdParamsSchema.safeParse({ id: 'not-a-uuid' }).success).toBe(false);
    });

    it('enforces TTL bounds in sharePackageBodySchema', () => {
        expect(sharePackageBodySchema.safeParse({ ttlHours: 0 }).success).toBe(false);
        expect(sharePackageBodySchema.safeParse({ ttlHours: 8761 }).success).toBe(false);
        expect(sharePackageBodySchema.safeParse({ ttlHours: 24 }).success).toBe(true);
    });
});