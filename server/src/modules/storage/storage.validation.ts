import { z } from 'zod';
import { encryptedDataPacketSchema } from '../../shared/validation/crypto-packets.schema';

export const packageIdParamsSchema = z.object({
    id: z.uuid({ error: '‘Invalid package ID (UUID expected)' }),
});

export const shareTokenParamsSchema = z.object({
    token: z.uuid({ error: 'Invalid referral token (UUID expected)' }),
});

export const savePackageBodySchema = z.object({
    fileName: z
        .string()
        .trim()
        .min(1, 'File name cannot be empty')
        .max(255, 'The file name cannot exceed 255 characters'),
    packet: encryptedDataPacketSchema,
    ttlHours: z
        .number()
        .min(0, 'TTL cannot be negative')
        .max(8760, 'Maximum TTL is 8760 hours (1 year)')
        .nullable()
        .optional(),
});

export const sharePackageBodySchema = z.object({
    ttlHours: z
        .number()
        .positive('The link\'s TTL must be greater than 0')
        .max(8760, 'Maximum TTL is 8760 hours (1 year)'),
});