import { Request, Response, NextFunction } from 'express';
import { auditService } from './audit.service';

export class AuditController {
    public async getLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const userId = req.user!.id;
            const logs = await auditService.getUserLogs(userId);
            res.status(200).json({ logs });
        } catch (error) {
            next(error);
        }
    }
}

export const auditController = new AuditController();