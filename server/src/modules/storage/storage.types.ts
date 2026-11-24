import { EncryptedDataPacket } from '../../shared/types/crypto-packets';

export interface StoredPackageRecord {
    id: string;
    user_id: string;
    file_name: string;
    size_bytes: number;
    packet_json: EncryptedDataPacket;
    share_token: string | null;
    expires_at: string | null;
    created_at: string;
}

export interface SavePackageDto {
    fileName: string;
    packet: EncryptedDataPacket;
    ttlHours?: number | null;
}

export interface SharePackageDto {
    ttlHours: number;
}