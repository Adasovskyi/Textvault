import { z } from 'zod';
import {
    publicKeyPacketSchema,
    privateKeyPacketSchema,
    encryptedDataPacketSchema,
} from '../../shared/validation/crypto-packets.schema';

export const generateKeysBodySchema = z.object({
    password: z
        .string()
        .min(8, 'The password must contain at least 8 characters')
        .max(256, 'The password is too long')
        .regex(/[A-Z]/, 'The password must contain at least one uppercase letter')
        .regex(/[0-9]/, 'The password must contain at least one digit')
        .regex(/[^A-Za-z0-9]/, 'The password must contain at least one special character'),
});

export const encryptBodySchema = z.object({
    recipientPublicKeyPacket: publicKeyPacketSchema,
    plaintext: z.string().min(1, 'The text to be encrypted cannot be empty'),
});

export const decryptBodySchema = z.object({
    privateKeyPacket: privateKeyPacketSchema,
    encryptedDataPacket: encryptedDataPacketSchema,
    password: z.string().min(1, 'A password for the private key is required').max(256),
});