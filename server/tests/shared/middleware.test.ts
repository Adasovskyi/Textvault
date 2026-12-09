import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { requireAuth } from '../../src/shared/middleware/auth.middleware';
import { AppError, errorHandler } from '../../src/shared/middleware/error.middleware';
import { validate } from '../../src/shared/middleware/validate.middleware';
import { env } from '../../src/shared/config/env';

function createMockRes() {
    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    };
    return res as unknown as Response;
}

describe('Shared Middleware', () => {
    let next: NextFunction;

    beforeEach(() => {
        next = vi.fn();
    });

    describe('requireAuth', () => {
        it('returns 401 when Authorization header is missing', () => {
            const req = { headers: {} } as Request;
            const res = createMockRes();

            requireAuth(req, res, next);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(next).not.toHaveBeenCalled();
        });

        it('returns 401 when token is invalid', () => {
            const req = { headers: { authorization: 'Bearer invalid.jwt.token' } } as Request;
            const res = createMockRes();

            requireAuth(req, res, next);

            expect(res.status).toHaveBeenCalledWith(401);
            expect(res.json).toHaveBeenCalledWith({ message: 'Invalid or expired token' });
            expect(next).not.toHaveBeenCalled();
        });

        it('attaches user payload and calls next for valid JWT', () => {
            const token = jwt.sign({ id: 'u-1', email: 'a@b.com' }, env.JWT_SECRET);
            const req = { headers: { authorization: `Bearer ${token}` } } as Request;
            const res = createMockRes();

            requireAuth(req, res, next);

            expect(req.user).toMatchObject({ id: 'u-1', email: 'a@b.com' });
            expect(next).toHaveBeenCalledOnce();
        });
    });

    describe('errorHandler', () => {
        it('returns custom status code and message for AppError', () => {
            const res = createMockRes();
            const err = new AppError(409, 'Conflict occurred');

            errorHandler(err, {} as Request, res, next);

            expect(res.status).toHaveBeenCalledWith(409);
            expect(res.json).toHaveBeenCalledWith({ message: 'Conflict occurred' });
        });

        it('returns 500 for unexpected errors', () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            const res = createMockRes();

            errorHandler(new Error('Boom'), {} as Request, res, next);

            expect(consoleSpy).toHaveBeenCalled();
            expect(res.status).toHaveBeenCalledWith(500);
            expect(res.json).toHaveBeenCalledWith({ message: 'Internal server error' });
        });
    });

    describe('validate', () => {
        const middleware = validate({
            body: z.object({
                email: z.string().trim().pipe(z.email({ error: 'Bad email' })),
            }),
            params: z.object({
                id: z.uuid({ error: 'Bad UUID' }),
            }),
        });

        it('parses and transforms valid input, then calls next', () => {
            const req = {
                body: { email: '  test@example.com  ' },
                params: { id: '550e8400-e29b-41d4-a716-446655440000' },
                query: {},
            } as unknown as Request;
            const res = createMockRes();

            middleware(req, res, next);

            expect(req.body.email).toBe('test@example.com');
            expect(next).toHaveBeenCalledOnce();
        });

        it('returns 400 with structured errors on ZodError', () => {
            const req = {
                body: { email: 'invalid' },
                params: { id: '550e8400-e29b-41d4-a716-446655440000' },
                query: {},
            } as unknown as Request;
            const res = createMockRes();

            middleware(req, res, next);

            expect(res.status).toHaveBeenCalledWith(400);
            expect(res.json).toHaveBeenCalledWith({
                message: 'Bad email',
                errors: [{ path: 'email', message: 'Bad email' }],
            });
            expect(next).not.toHaveBeenCalled();
        });
    });
});