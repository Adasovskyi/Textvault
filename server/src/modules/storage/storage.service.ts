import { randomUUID } from 'node:crypto';
import { env } from '../../shared/config/env';
import { storageRepository } from './storage.repository';
import { auditService } from '../audit/audit.service';
import { AppError } from '../../shared/middleware/error.middleware';
import { SavePackageDto, SharePackageDto, StoredPackageRecord } from './storage.types';

export class StorageService {
    private readonly QUOTA_BYTES = env.STORAGE_QUOTA_BYTES;

    public async savePackage(
        userId: string,
        dto: SavePackageDto,
    ): Promise<StoredPackageRecord> {
        if (!dto.fileName || !dto.packet?.ciphertext || !dto.packet?.encryptedSessionKey) {
            throw new AppError(400, 'Incorrect structure of the encrypted data packet');
        }

        const serialized = JSON.stringify(dto.packet);
        const sizeBytes = Buffer.byteLength(serialized, 'utf8');
        const currentUsage = await storageRepository.getTotalUserSizeBytes(userId);

        if (currentUsage + sizeBytes > this.QUOTA_BYTES) {
            throw new AppError(413, 'Personal storage quota has been exceeded (maximum 10 MB)');
        }

        const expiresAt =
            dto.ttlHours && dto.ttlHours > 0
                ? new Date(Date.now() + dto.ttlHours * 3600 * 1000)
                : null;

        const shareToken = expiresAt ? randomUUID() : null;

        const created = await storageRepository.createPackage({
            userId,
            fileName: dto.fileName.trim(),
            sizeBytes,
            packet: dto.packet,
            shareToken,
            expiresAt,
        });

        await auditService.logEvent(userId, 'PACKAGE_SAVED', {
            packageId: created.id,
            fileName: created.file_name,
            sizeBytes,
        });

        return created;
    }

    public async listUserPackages(userId: string) {
        const packages = await storageRepository.findAllByUserId(userId);
        const totalBytes = await storageRepository.getTotalUserSizeBytes(userId);
        return {
            packages,
            totalCount: packages.length,
            totalBytes,
            quotaBytes: this.QUOTA_BYTES,
        };
    }

    public async deletePackage(userId: string, packageId: string): Promise<void> {
        const pkg = await storageRepository.findByIdAndUserId(packageId, userId);
        if (!pkg) {
            throw new AppError(404, 'Encrypted packet not found');
        }

        await storageRepository.deleteById(packageId);
        await auditService.logEvent(userId, 'PACKAGE_DELETED', {
            packageId,
            fileName: pkg.file_name,
        });
    }

    public async generateShareLink(
        userId: string,
        packageId: string,
        dto: SharePackageDto,
    ): Promise<StoredPackageRecord> {
        const expiresAt =
            dto.ttlHours > 0 ? new Date(Date.now() + dto.ttlHours * 3600 * 1000) : null;

        const updated = await storageRepository.createShareLink(
            packageId,
            userId,
            expiresAt
        );

        if (!updated) {
            throw new AppError(404, 'Package not found');
        }

        await auditService.logEvent(userId, 'PACKAGE_SHARED_TTL', {
            packageId,
            fileName: updated.file_name,
            ttlHours: dto.ttlHours,
        });

        return updated;
    }

    public async getSharedPackageByToken(token: string) {
        const pkg = await storageRepository.findByShareToken(token);
        if (!pkg) {
            throw new AppError(404, 'The link is invalid, has expired, or the package has already been deleted');
        }

        return {
            id: pkg.id,
            fileName: pkg.file_name,
            packet: pkg.packet_json,
            createdAt: pkg.created_at,
        };
    }
}

export const storageService = new StorageService();