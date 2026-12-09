import { describe, it, expect, vi, beforeEach } from 'vitest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { IdentityService } from '../../../src/modules/identity/identity.service';
import { identityRepository } from '../../../src/modules/identity/identity.repository';
import { auditService } from '../../../src/modules/audit/audit.service';

vi.mock('bcrypt');
vi.mock('jsonwebtoken');
vi.mock('../../../src/modules/identity/identity.repository', () => ({
    identityRepository: {
        findByEmail: vi.fn(),
        findById: vi.fn(),
        createUser: vi.fn(),
        deleteById: vi.fn(),
    },
}));
vi.mock('../../../src/modules/audit/audit.service', () => ({
    auditService: {
        logEvent: vi.fn(),
    },
}));

describe('IdentityService', () => {
    let service: IdentityService;

    const mockUser = {
        id: 'user-uuid-1',
        email: 'user@example.com',
        password_hash: '$2b$10$hashedvalue',
        created_at: '2026-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
        service = new IdentityService();
        vi.clearAllMocks();
    });

    describe('register', () => {
        it('registers a user with a strong raw password and logs audit event', async () => {
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(null);
            vi.mocked(bcrypt.hash).mockResolvedValue('$2b$10$hashed' as never);
            vi.mocked(identityRepository.createUser).mockResolvedValue(mockUser);

            const result = await service.register('user@example.com', 'StrongPass1!');

            expect(bcrypt.hash).toHaveBeenCalledWith('StrongPass1!', 10);
            expect(identityRepository.createUser).toHaveBeenCalledWith(
                'user@example.com',
                '$2b$10$hashed'
            );
            expect(auditService.logEvent).toHaveBeenCalledWith('user-uuid-1', 'USER_REGISTERED', {
                email: 'user@example.com',
            });
            expect(result).toEqual({
                id: mockUser.id,
                email: mockUser.email,
                createdAt: mockUser.created_at,
            });
        });

        it('accepts a valid 64-char SHA-256 hex digest as password', async () => {
            const sha256Digest = 'a'.repeat(64);
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(null);
            vi.mocked(bcrypt.hash).mockResolvedValue('$2b$10$hashed' as never);
            vi.mocked(identityRepository.createUser).mockResolvedValue(mockUser);

            await expect(service.register('user@example.com', sha256Digest)).resolves.toBeDefined();
        });

        it('throws 400 for invalid email format', async () => {
            await expect(service.register('bad-email', 'StrongPass1!')).rejects.toMatchObject({
                statusCode: 400,
                message: 'Невірний формат електронної пошти',
            });
        });

        it('throws 400 for weak password that is not SHA-256 hex', async () => {
            await expect(service.register('user@example.com', 'weak')).rejects.toMatchObject({
                statusCode: 400,
            });
        });

        it('throws 409 if email is already registered', async () => {
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(mockUser);

            await expect(
                service.register('user@example.com', 'StrongPass1!')
            ).rejects.toMatchObject({
                statusCode: 409,
                message: 'A user with this email address is already registered',
            });
        });
    });

    describe('login', () => {
        it('returns JWT token and user profile on valid credentials', async () => {
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(mockUser);
            vi.mocked(bcrypt.compare).mockResolvedValue(true as never);
            vi.mocked(jwt.sign).mockReturnValue('signed-jwt-token' as never);

            const result = await service.login('user@example.com', 'StrongPass1!');

            expect(auditService.logEvent).toHaveBeenCalledWith('user-uuid-1', 'LOGIN_SUCCESS');
            expect(result).toEqual({
                token: 'signed-jwt-token',
                user: {
                    id: mockUser.id,
                    email: mockUser.email,
                    createdAt: mockUser.created_at,
                },
            });
        });

        it('throws 401 when user does not exist', async () => {
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(null);

            await expect(service.login('none@example.com', 'pass')).rejects.toMatchObject({
                statusCode: 401,
                message: 'Incorrect email address or password',
            });
        });

        it('throws 401 when password does not match', async () => {
            vi.mocked(identityRepository.findByEmail).mockResolvedValue(mockUser);
            vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

            await expect(service.login('user@example.com', 'wrong')).rejects.toMatchObject({
                statusCode: 401,
            });
        });
    });

    describe('getProfile', () => {
        it('returns user profile when found', async () => {
            vi.mocked(identityRepository.findById).mockResolvedValue(mockUser);

            const profile = await service.getProfile('user-uuid-1');

            expect(profile).toEqual({
                id: mockUser.id,
                email: mockUser.email,
                createdAt: mockUser.created_at,
            });
        });

        it('throws 404 when user is not found', async () => {
            vi.mocked(identityRepository.findById).mockResolvedValue(null);

            await expect(service.getProfile('missing-id')).rejects.toMatchObject({
                statusCode: 404,
                message: 'Account not found',
            });
        });
    });

    describe('deleteAccount', () => {
        it('deletes account when password confirmation succeeds', async () => {
            vi.mocked(identityRepository.findById).mockResolvedValue(mockUser);
            vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

            await service.deleteAccount('user-uuid-1', 'StrongPass1!');

            expect(identityRepository.deleteById).toHaveBeenCalledWith('user-uuid-1');
        });

        it('throws 404 when account does not exist', async () => {
            vi.mocked(identityRepository.findById).mockResolvedValue(null);

            await expect(service.deleteAccount('missing', 'pass')).rejects.toMatchObject({
                statusCode: 404,
            });
        });

        it('throws 403 when confirmation password is invalid', async () => {
            vi.mocked(identityRepository.findById).mockResolvedValue(mockUser);
            vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

            await expect(service.deleteAccount('user-uuid-1', 'wrong')).rejects.toMatchObject({
                statusCode: 403,
            });
            expect(identityRepository.deleteById).not.toHaveBeenCalled();
        });
    });
});