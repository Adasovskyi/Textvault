import bcrypt from 'bcrypt';
import { env } from '../../shared/config/env';
import jwt from 'jsonwebtoken';
import { identityRepository } from './identity.repository';
import { auditService } from '../audit/audit.service';
import { AppError } from '../../shared/middleware/error.middleware';

export class IdentityService {
    private readonly SALT_ROUNDS = 10;

    private validateCredentials(email: string, passwordHashFromClient: string): void {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email || !emailRegex.test(email)) {
            throw new AppError(400, 'Невірний формат електронної пошти');
        }

        // Перевіряємо, що клієнт надіслав SHA-256 дайджест (64 hex-символи) або надійний пароль (для прямих викликів із Postman)
        const isSha256Hex = /^[a-f0-9]{64}$/i.test(passwordHashFromClient);
        const isRawStrongPassword =
            passwordHashFromClient &&
            passwordHashFromClient.length >= 8 &&
            /[A-Z]/.test(passwordHashFromClient) &&
            /[0-9]/.test(passwordHashFromClient) &&
            /[^A-Za-z0-9]/.test(passwordHashFromClient);

        if (!isSha256Hex && !isRawStrongPassword) {
            throw new AppError(
                400,
                'Invalid cryptographic password digest or password does not meet security requirements'
            );
        }
    }

    public async register(email: string, password: string) {
        this.validateCredentials(email, password);

        const existingUser = await identityRepository.findByEmail(email);
        if (existingUser) {
            throw new AppError(409, 'A user with this email address is already registered');
        }

        const passwordHash = await bcrypt.hash(password, this.SALT_ROUNDS);
        const newUser = await identityRepository.createUser(email, passwordHash);

        await auditService.logEvent(newUser.id, 'USER_REGISTERED', { email: newUser.email });

        return {
            id: newUser.id,
            email: newUser.email,
            createdAt: newUser.created_at,
        };
    }

    public async login(email: string, password: string) {
        const user = await identityRepository.findByEmail(email);
        if (!user) {
            throw new AppError(401, 'Incorrect email address or password');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            throw new AppError(401, 'Incorrect email address or password');
        }

        const token = jwt.sign({ id: user.id, email: user.email }, env.JWT_SECRET, {
            expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
        });

        await auditService.logEvent(user.id, 'LOGIN_SUCCESS');

        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                createdAt: user.created_at,
            },
        };
    }

    public async getProfile(userId: string) {
        const user = await identityRepository.findById(userId);
        if (!user) {
            throw new AppError(404, 'Account not found');
        }
        return {
            id: user.id,
            email: user.email,
            createdAt: user.created_at,
        };
    }

    public async deleteAccount(userId: string, password: string): Promise<void> {
        const user = await identityRepository.findById(userId);
        if (!user) {
            throw new AppError(404, 'Account not found');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            throw new AppError(403, 'The confirmation password is incorrect. The deletion operation has been canceled.');
        }

        await identityRepository.deleteById(userId);
    }
}

export const identityService = new IdentityService();