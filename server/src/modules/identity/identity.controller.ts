import { Request, Response, NextFunction } from 'express';
import { identityService } from './identity.service';
import { auditService } from '../audit/audit.service';
import {
    RegisterRequestDto,
    LoginRequestDto,
    DeleteAccountRequestDto,
} from './identity.types';

export class IdentityController {
    public async register(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body as RegisterRequestDto;
            const user = await identityService.register(email, password);
            res.status(201).json({ message: 'Account has been successfully created', user });
        } catch (error) {
            next(error);
        }
    }

    public async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body as LoginRequestDto;
            const result = await identityService.login(email, password);
            res.status(200).json(result);
        } catch (error) {
            next(error);
        }
    }

    public async me(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const profile = await identityService.getProfile(req.user!.id);
            res.status(200).json({ user: profile });
        } catch (error) {
            next(error);
        }
    }

    public async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            if (req.user) {
                await auditService.logEvent(req.user.id, 'USER_LOGOUT');
            }
            res.status(200).json({ message: 'The session has been successfully finished' });
        } catch (error) {
            next(error);
        }
    }

    public async deleteAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { password } = req.body as DeleteAccountRequestDto;
            await identityService.deleteAccount(req.user!.id, password);
            res.status(200).json({ message: 'The account and all associated data have been deleted' });
        } catch (error) {
            next(error);
        }
    }
}

export const identityController = new IdentityController();