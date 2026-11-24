import type {
    PublicKeyPacket,
    PrivateKeyPacket,
    EncryptedDataPacket,
} from './web-crypto.service';

class FileIoService {
    public downloadJson(filename: string, data: unknown): void {
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
        this.triggerDownload(filename.endsWith('.json') ? filename : `${filename}.json`, blob);
    }

    public downloadText(filename: string, text: string): void {
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        this.triggerDownload(filename.endsWith('.txt') ? filename : `${filename}.txt`, blob);
    }

    private triggerDownload(filename: string, blob: Blob): void {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    public parsePublicKeyPacket(rawJson: string): PublicKeyPacket {
        try {
            const parsed = JSON.parse(rawJson);
            if (parsed.algorithm !== 'ECC-P256' || !parsed.publicKey) {
                throw new Error('Incorrect format of public key packet.');
            }
            return parsed as PublicKeyPacket;
        } catch {
            throw new Error('Incorrect JSON-file of public key');
        }
    }

    public parsePrivateKeyPacket(rawJson: string): PrivateKeyPacket {
        try {
            const parsed = JSON.parse(rawJson);
            if (
                !parsed.encryptedPrivateKey ||
                !parsed.salt ||
                !parsed.iv ||
                typeof parsed.iterations !== 'number' ||
                !Number.isInteger(parsed.iterations)
            ) {
                throw new Error('Incorrect format of private key packet.');
            }
            return parsed as PrivateKeyPacket;
        } catch {
            throw new Error('Incorrect JSON-file of private key');
        }
    }

    public parseEncryptedDataPacket(rawJson: string): EncryptedDataPacket {
        try {
            const parsed = JSON.parse(rawJson);
            if (!parsed.ciphertext || !parsed.encryptedSessionKey || !parsed.iv || !parsed.ephemeralPublicKey) {
                throw new Error('Incorrect structure of encrypted data packet.');
            }
            return parsed as EncryptedDataPacket;
        } catch {
            throw new Error('Incorrect JSON-file of encrypted data packet.');
        }
    }
}

export const fileIoService = new FileIoService();