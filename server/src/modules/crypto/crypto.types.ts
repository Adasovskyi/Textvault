import {
    PublicKeyPacket,
    PrivateKeyPacket,
    EncryptedDataPacket,
    DecryptedResultPacket,
} from '../../shared/types/crypto-packets';

export interface GenerateKeysRequestDto {
    password: string;
}

export interface GenerateKeysResponseDto {
    publicKeyPacket: PublicKeyPacket;
    privateKeyPacket: PrivateKeyPacket;
    warning: string;
}

export interface EncryptRequestDto {
    recipientPublicKeyPacket: PublicKeyPacket;
    plaintext: string;
}

export interface DecryptionRequestDto {
    privateKeyPacket: PrivateKeyPacket;
    encryptedDataPacket: EncryptedDataPacket;
    password: string;
}

export {
    PublicKeyPacket,
    PrivateKeyPacket,
    EncryptedDataPacket,
    DecryptedResultPacket,
};