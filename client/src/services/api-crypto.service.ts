import type {
    PublicKeyPacket,
    PrivateKeyPacket,
    EncryptedDataPacket,
    DecryptedResultPacket,
} from './web-crypto.service';

const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const API_BASE_URL = `${API_BASE}/crypto`;

class ApiCryptoService {
    private async post<T>(endpoint: string, payload: unknown, fallbackError: string): Promise<T> {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(data?.message || `${fallbackError} (HTTP ${response.status})`);
        }

        if (data === null) {
            throw new Error('The server returned an invalid response');
        }

        return data as T;
    }

    public async generateKeyPair(password: string): Promise<{
        publicKeyPacket: PublicKeyPacket;
        privateKeyPacket: PrivateKeyPacket;
        warning: string;
    }> {
        return this.post('/generate-keys', { password }, 'Server key generation error');
    }

    public async encryptText(
        recipientPublicKeyPacket: PublicKeyPacket,
        plaintext: string
    ): Promise<{ encryptedPacket: EncryptedDataPacket; warning: string }> {
        return this.post(
            '/encrypt',
            { recipientPublicKeyPacket, plaintext },
            'Server encryption error'
        );
    }

    public async decryptText(
        privateKeyPacket: PrivateKeyPacket,
        encryptedDataPacket: EncryptedDataPacket,
        password: string
    ): Promise<DecryptedResultPacket & { warning: string }> {
        return this.post(
            '/decrypt',
            { privateKeyPacket, encryptedDataPacket, password },
            'Server decryption error'
        );
    }
}

export const apiCryptoService = new ApiCryptoService();