import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuditService } from '../../../src/modules/audit/audit.service';
import { auditRepository } from '../../../src/modules/audit/audit.repository';

vi.mock('../../../src/modules/audit/audit.repository', () => ({
    auditRepository: {
        create: vi.fn(),
        findByUserId: vi.fn(),
    },
}));

describe('AuditService', () => {
    let service: AuditService;

    beforeEach(() => {
        service = new AuditService();
        vi.clearAllMocks();
    });

    it('delegates event logging to repository', async () => {
        vi.mocked(auditRepository.create).mockResolvedValue(undefined);

        await service.logEvent('user-1', 'LOGIN_SUCCESS', { ip: '127.0.0.1' });

        expect(auditRepository.create).toHaveBeenCalledWith('user-1', 'LOGIN_SUCCESS', {
            ip: '127.0.0.1',
        });
    });

    it('catches repository errors without rethrowing', async () => {
        const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.mocked(auditRepository.create).mockRejectedValue(new Error('DB down'));

        await expect(service.logEvent('user-1', 'USER_LOGOUT')).resolves.toBeUndefined();
        expect(consoleSpy).toHaveBeenCalledWith(
            '[AuditModule] Event Logging Error:',
            expect.any(Error)
        );
    });

    it('returns user logs from repository', async () => {
        const logs = [
            {
                id: '1',
                user_id: 'user-1',
                action: 'USER_REGISTERED' as const,
                metadata: {},
                created_at: '2026-01-01T00:00:00.000Z',
            },
        ];
        vi.mocked(auditRepository.findByUserId).mockResolvedValue(logs);

        const result = await service.getUserLogs('user-1');

        expect(auditRepository.findByUserId).toHaveBeenCalledWith('user-1');
        expect(result).toEqual(logs);
    });
});