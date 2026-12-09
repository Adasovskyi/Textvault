import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StorageService } from '../../../src/modules/storage/storage.service';
import { storageRepository } from '../../../src/modules/storage/storage.repository';
import { auditService } from '../../../src/modules/audit/audit.service';
import { EncryptedDataPacket } from '../../../src/shared/types/crypto-packets';
import { StoredPackageRecord } from '../../../src/modules/storage/storage.types';

vi.mock('../../../src/modules/storage/storage.repository', () => ({
    storageRepository: {
        getTotalUserSizeBytes: vi.fn(),
        createPackage: vi.fn(),
        findAllByUserId: vi.fn(),
        findByIdAndUserId: vi.fn(),
        deleteById: vi.fn(),
        createShareLink: vi.fn(),
        findByShareToken: vi.fn(),
    },
}));

vi.mock('../../../src/modules/audit/audit.service', () => ({
    auditService: {
        logEvent: vi.fn(),
    },
}));

describe('StorageService', () => {
    let service: StorageService;

    const validPacket: EncryptedDataPacket = {
        version: '1.0',
        algorithm: 'HYBRID-ECC-P256-AES-GCM-256',
        ephemeralPublicKey: 'QUJDRA==',
        encryptedSessionKey: 'RUZHSA==',
        iv: 'MTIzNDU2Nzg5MDEy',
        ciphertext: 'Y2lwaGVydGV4dA==',
        createdAt: '2026-01-01T00:00:00.000Z',
    };

    const storedRecord: StoredPackageRecord = {
        id: 'pkg-1',
        user_id: 'user-1',
        file_name: 'notes.txt',
        size_bytes: 200,
        packet_json: validPacket,
        share_token: null,
        expires_at: null,
        created_at: '2026-01-01T00:00:00.000Z',
    };

    beforeEach(() => {
        service = new StorageService();
        vi.clearAllMocks();
    });

    describe('savePackage', () => {
        it('saves a permanent package without TTL and logs audit event', async () => {
            vi.mocked(storageRepository.getTotalUserSizeBytes).mockResolvedValue(1000);
            vi.mocked(storageRepository.createPackage).mockResolvedValue(storedRecord);

            const result = await service.savePackage('user-1', {
                fileName: '  notes.txt  ',
                packet: validPacket,
            });

            expect(storageRepository.createPackage).toHaveBeenCalledWith(
                expect.objectContaining({
                    userId: 'user-1',
                    fileName: 'notes.txt',
                    shareToken: null,
                    expiresAt: null,
                })
            );
            expect(auditService.logEvent).toHaveBeenCalledWith(
                'user-1',
                'PACKAGE_SAVED',
                expect.objectContaining({ packageId: 'pkg-1', fileName: 'notes.txt' })
            );
            expect(result).toEqual(storedRecord);
        });

        it('generates shareToken and expiresAt when ttlHours > 0', async () => {
            vi.mocked(storageRepository.getTotalUserSizeBytes).mockResolvedValue(0);
            vi.mocked(storageRepository.createPackage).mockResolvedValue(storedRecord);

            await service.savePackage('user-1', {
                fileName: 'temp.txt',
                packet: validPacket,
                ttlHours: 2,
            });

            const callArgs = vi.mocked(storageRepository.createPackage).mock.calls[0]?.[0];
            expect(callArgs?.shareToken).toMatch(
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
            );
            expect(callArgs?.expiresAt).toBeInstanceOf(Date);
        });

        it('throws 400 when packet structure or fileName is incomplete', async () => {
            await expect(
                service.savePackage('user-1', {
                    fileName: '',
                    packet: validPacket,
                })
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        it('throws 413 when personal storage quota is exceeded', async () => {
            vi.mocked(storageRepository.getTotalUserSizeBytes).mockResolvedValue(10_485_750);

            await expect(
                service.savePackage('user-1', {
                    fileName: 'too-big.txt',
                    packet: validPacket,
                })
            ).rejects.toMatchObject({
                statusCode: 413,
                message: 'Personal storage quota has been exceeded (maximum 10 MB)',
            });
            expect(storageRepository.createPackage).not.toHaveBeenCalled();
        });
    });

    describe('listUserPackages', () => {
        it('returns packages with usage summary and quota', async () => {
            vi.mocked(storageRepository.findAllByUserId).mockResolvedValue([storedRecord]);
            vi.mocked(storageRepository.getTotalUserSizeBytes).mockResolvedValue(200);

            const result = await service.listUserPackages('user-1');

            expect(result).toEqual({
                packages: [storedRecord],
                totalCount: 1,
                totalBytes: 200,
                quotaBytes: 10_485_760,
            });
        });
    });

    describe('deletePackage', () => {
        it('deletes existing package and writes audit log', async () => {
            vi.mocked(storageRepository.findByIdAndUserId).mockResolvedValue(storedRecord);

            await service.deletePackage('user-1', 'pkg-1');

            expect(storageRepository.deleteById).toHaveBeenCalledWith('pkg-1');
            expect(auditService.logEvent).toHaveBeenCalledWith('user-1', 'PACKAGE_DELETED', {
                packageId: 'pkg-1',
                fileName: 'notes.txt',
            });
        });

        it('throws 404 when package does not exist or belongs to another user', async () => {
            vi.mocked(storageRepository.findByIdAndUserId).mockResolvedValue(null);

            await expect(service.deletePackage('user-1', 'pkg-999')).rejects.toMatchObject({
                statusCode: 404,
            });
        });
    });

    describe('generateShareLink', () => {
        it('creates share link and logs audit event', async () => {
            const shared = { ...storedRecord, share_token: 'tok-123' };
            vi.mocked(storageRepository.createShareLink).mockResolvedValue(shared);

            const result = await service.generateShareLink('user-1', 'pkg-1', { ttlHours: 24 });

            expect(result).toEqual(shared);
            expect(auditService.logEvent).toHaveBeenCalledWith('user-1', 'PACKAGE_SHARED_TTL', {
                packageId: 'pkg-1',
                fileName: 'notes.txt',
                ttlHours: 24,
            });
        });

        it('throws 404 when package is not found', async () => {
            vi.mocked(storageRepository.createShareLink).mockResolvedValue(null);

            await expect(
                service.generateShareLink('user-1', 'missing', { ttlHours: 24 })
            ).rejects.toMatchObject({ statusCode: 404 });
        });
    });

    describe('getSharedPackageByToken', () => {
        it('returns public DTO when token is valid', async () => {
            vi.mocked(storageRepository.findByShareToken).mockResolvedValue(storedRecord);

            const result = await service.getSharedPackageByToken('valid-token');

            expect(result).toEqual({
                id: storedRecord.id,
                fileName: storedRecord.file_name,
                packet: storedRecord.packet_json,
                createdAt: storedRecord.created_at,
            });
        });

        it('throws 404 when token is invalid or expired', async () => {
            vi.mocked(storageRepository.findByShareToken).mockResolvedValue(null);

            await expect(service.getSharedPackageByToken('expired')).rejects.toMatchObject({
                statusCode: 404,
            });
        });
    });
});