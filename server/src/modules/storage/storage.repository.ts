import { randomUUID } from 'node:crypto';
import { query } from '../../shared/database/db';
import { EncryptedDataPacket } from '../../shared/types/crypto-packets';
import { StoredPackageRecord } from './storage.types';

export class StorageRepository {
    public async createPackage(params: {
        userId: string;
        fileName: string;
        sizeBytes: number;
        packet: EncryptedDataPacket;
        shareToken: string | null;
        expiresAt: Date | null;
    }): Promise<StoredPackageRecord> {
        const result = await query<StoredPackageRecord>(
            `INSERT INTO encrypted_packages
        (user_id, file_name, size_bytes, packet_json, share_token, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [
                params.userId,
                params.fileName,
                params.sizeBytes,
                JSON.stringify(params.packet),
                params.shareToken,
                params.expiresAt,
            ]
        );
        return result.rows[0];
    }

    public async findAllByUserId(userId: string): Promise<StoredPackageRecord[]> {
        const result = await query<StoredPackageRecord>(
            `SELECT * FROM encrypted_packages
       WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())
       ORDER BY created_at DESC`,
            [userId]
        );
        return result.rows;
    }

    public async getTotalUserSizeBytes(userId: string): Promise<number> {
        const result = await query<{ total: string }>(
            `SELECT COALESCE(SUM(size_bytes), 0) AS total
             FROM encrypted_packages
             WHERE user_id = $1 AND (expires_at IS NULL OR expires_at > NOW())`,
            [userId]
        );
        return parseInt(result.rows[0].total, 10);
    }

    public async findByIdAndUserId(id: string, userId: string): Promise<StoredPackageRecord | null> {
        const result = await query<StoredPackageRecord>(
            'SELECT * FROM encrypted_packages WHERE id = $1 AND user_id = $2',
            [id, userId]
        );
        return result.rows[0] || null;
    }

    public async deleteById(id: string): Promise<void> {
        await query('DELETE FROM encrypted_packages WHERE id = $1', [id]);
    }

    public async createShareLink(
        id: string,
        userId: string,
        expiresAt: Date | null
    ): Promise<StoredPackageRecord | null> {
        const token = randomUUID();
        const result = await query<StoredPackageRecord>(
            `UPDATE encrypted_packages
       SET share_token = $1, expires_at = $2
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
            [token, expiresAt, id, userId]
        );
        return result.rows[0] || null;
    }

    public async findByShareToken(token: string): Promise<StoredPackageRecord | null> {
        const result = await query<StoredPackageRecord>(
            `SELECT * FROM encrypted_packages
       WHERE share_token = $1 AND (expires_at IS NULL OR expires_at > NOW())`,
            [token]
        );
        return result.rows[0] || null;
    }

    public async deleteExpiredPackages(): Promise<number> {
        const result = await query(
            'DELETE FROM encrypted_packages WHERE expires_at IS NOT NULL AND expires_at <= NOW()'
        );
        return result.rowCount || 0;
    }
}

export const storageRepository = new StorageRepository();