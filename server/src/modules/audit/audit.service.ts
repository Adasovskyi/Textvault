import { auditRepository } from './audit.repository';
import { AuditAction, AuditLogRecord } from './audit.types';

export class AuditService {

    public async logEvent(
        userId: string,
        action: AuditAction,
        metadata: Record<string, unknown> = {}
    ): Promise<void> {
        try {
            await auditRepository.create(userId, action, metadata);
        } catch (error) {
            console.error('[AuditModule] Event Logging Error:', error);
        }
    }

    public async getUserLogs(userId: string): Promise<AuditLogRecord[]> {
        return auditRepository.findByUserId(userId);
    }
}

export const auditService = new AuditService();