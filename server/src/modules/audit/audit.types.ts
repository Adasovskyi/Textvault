export type AuditAction =
    | 'USER_REGISTERED'
    | 'LOGIN_SUCCESS'
    | 'USER_LOGOUT'
    | 'PACKAGE_SAVED'
    | 'PACKAGE_DELETED'
    | 'PACKAGE_SHARED_TTL';

export interface AuditLogRecord {
    id: string;
    user_id: string;
    action: AuditAction;
    metadata: Record<string, unknown>;
    created_at: string;
}