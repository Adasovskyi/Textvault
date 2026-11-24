import { query } from '../../shared/database/db';
import { AuditAction, AuditLogRecord } from './audit.types';

export class AuditRepository {
    public async create(
        userId: string,
        action: AuditAction,
        metadata: Record<string, unknown> = {}
    ): Promise<void> {
        await query(
            `INSERT INTO audit_logs (user_id, action, metadata)
            VALUES ($1, $2, $3)`,
            [userId, action, JSON.stringify(metadata)]
        );
    }

    public async findByUserId(userId: string, limit = 50): Promise<AuditLogRecord[]> {
        const result = await query<AuditLogRecord>(
            `SELECT id, user_id, action, metadata, created_at
            FROM audit_logs
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2`,
            [userId, limit]
        );
        return result.rows;
    }
}

export const auditRepository = new AuditRepository();