import { z } from 'zod';

const isSha256Hex = (val: string) => /^[a-f0-9]{64}$/i.test(val);
const isStrongRawPassword = (val: string) =>
    val.length >= 8 &&
    /[A-Z]/.test(val) &&
    /[0-9]/.test(val) &&
    /[^A-Za-z0-9]/.test(val);

const emailSchema = z
    .string()
    .trim()
    .max(255, 'The email address cannot exceed 255 characters')
    .pipe(z.email({ error: 'Incorrect email format' }));

export const registerBodySchema = z.object({
    email: emailSchema,
    password: z
        .string()
        .refine(
            (val) => isSha256Hex(val) || isStrongRawPassword(val),
            'Invalid cryptographic password digest or password does not meet security requirements'
        ),
});

export const loginBodySchema = z.object({
    email: emailSchema,
    password: z.string().min(1, 'Password is required').max(256),
});

export const deleteAccountBodySchema = z.object({
    password: z.string().min(1, 'Enter your password to confirm the deletion of your account').max(256),
});