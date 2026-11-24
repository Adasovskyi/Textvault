import { z } from 'zod';

const nonEmptyBase64 = z
    .string()
    .min(1, 'A required field is missing')
    .regex(/^[A-Za-z0-9+/]+=*$/, 'Invalid format');

export const publicKeyPacketSchema = z.object({
    version: z.literal('1.0'),
    algorithm: z.literal('ECC-P256'),
    publicKey: nonEmptyBase64,
    fingerprint: z.string().min(1, 'A key fingerprint is required'),
    createdAt: z.string().min(1),
});

export const privateKeyPacketSchema = z.object({
    version: z.literal('1.0'),
    algorithm: z.literal('ECC-P256'),
    encryptionAlgorithm: z.literal('AES-GCM-256'),
    kdf: z.literal('PBKDF2-SHA256'),
    iterations: z
        .number()
        .int('The number of iterations must be an integer')
        .min(100_000, 'Minimum number of iterations PBKDF2 - 100 000')
        .max(1_000_000, 'Maximum number of iterations PBKDF2 - 1 000 000'),
    salt: nonEmptyBase64,
    iv: nonEmptyBase64,
    encryptedPrivateKey: nonEmptyBase64,
    createdAt: z.string().min(1),
});

export const encryptedDataPacketSchema = z.object({
    version: z.literal('1.0'),
    algorithm: z.literal('HYBRID-ECC-P256-AES-GCM-256'),
    ephemeralPublicKey: nonEmptyBase64,
    encryptedSessionKey: nonEmptyBase64,
    iv: nonEmptyBase64,
    ciphertext: nonEmptyBase64,
    createdAt: z.string().min(1),
});