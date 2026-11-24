import { webcrypto } from 'node:crypto';
import {
    PublicKeyPacket,
    PrivateKeyPacket,
    EncryptedDataPacket,
    DecryptedResultPacket,
} from '../../shared/types/crypto-packets';
import { AppError } from '../../shared/middleware/error.middleware';

const subtle = webcrypto.subtle;

export class CryptoService {
    private readonly PBKDF2_ITERATIONS = 100_000;
    private readonly MIN_PBKDF2_ITERATIONS = 100_000;
    private readonly MAX_PBKDF2_ITERATIONS = 1_000_000;

    private validateIterations(iterations: number): number {
        if (
            typeof iterations !== 'number' ||
            !Number.isInteger(iterations) ||
            iterations < this.MIN_PBKDF2_ITERATIONS ||
            iterations > this.MAX_PBKDF2_ITERATIONS
        ) {
            throw new AppError(
                400,
                `Invalid number of PBKDF2 iterations (valid range: ${this.MIN_PBKDF2_ITERATIONS}–${this.MAX_PBKDF2_ITERATIONS})`
            );
        }
        return iterations;
    }

    private toBase64(buffer: ArrayBuffer | Uint8Array): string {
        return Buffer.from(buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)).toString('base64');
    }

    private fromBase64(base64: string): Uint8Array {
        return new Uint8Array(Buffer.from(base64, 'base64'));
    }

    /**
     * Обчислення цифрового відбитка публічного ключа
     */
    private async computeFingerprint(spkiBuffer: ArrayBuffer): Promise<string> {
        const hashBuffer = await subtle.digest('SHA-256', spkiBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray
            .slice(0, 16)
            .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
            .join(':');
    }

    /**
     * Виведення ключа AES-GCM-256 із пароля користувача та солі (PBKDF2)
     */
    private async deriveKeyFromPassword(
        password: string,
        salt: Uint8Array,
        iterations: number = this.PBKDF2_ITERATIONS
    ): Promise<webcrypto.CryptoKey> {
        const encoder = new TextEncoder();
        const baseKey = await subtle.importKey(
            'raw',
            encoder.encode(password),
            'PBKDF2',
            false,
            ['deriveKey']
        );

        return subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt,
                iterations,
                hash: 'SHA-256',
            },
            baseKey,
            { name: 'AES-GCM', length: 256 },
            false,
            ['wrapKey', 'unwrapKey', 'encrypt', 'decrypt']
        );
    }

    /**
     * Генерація криптографічної пари ключів ЕСС (P-256)
     */
    public async generateKeyPair(password: string): Promise<{
        publicKeyPacket: PublicKeyPacket;
        privateKeyPacket: PrivateKeyPacket;
    }> {
        // Генерація пари ключів
        const keyPair = await subtle.generateKey(
            { name: 'ECDH', namedCurve: 'P-256' },
            true,
            ['deriveKey', 'deriveBits']
        );

        // Експорт публічного ключа та розрахунок його відбитка
        const spkiBuffer = await subtle.exportKey('spki', keyPair.publicKey);
        const fingerprint = await this.computeFingerprint(spkiBuffer);

        // Створення випадкової солі та вектора ініціалізації IV
        const salt = webcrypto.getRandomValues(new Uint8Array(16));
        const iv = webcrypto.getRandomValues(new Uint8Array(12));

        // Виведення ключа AES-GCM з пароля та шифрування приватного ключа ЕСС
        const wrappingKey = await this.deriveKeyFromPassword(password, salt);
        const wrappedPrivateKeyBuffer = await subtle.wrapKey(
            'pkcs8',
            keyPair.privateKey,
            wrappingKey,
            { name: 'AES-GCM', iv }
        );

        const now = new Date().toISOString();

        const publicKeyPacket: PublicKeyPacket = {
            version: '1.0',
            algorithm: 'ECC-P256',
            publicKey: this.toBase64(spkiBuffer),
            fingerprint,
            createdAt: now,
        };

        const privateKeyPacket: PrivateKeyPacket = {
            version: '1.0',
            algorithm: 'ECC-P256',
            encryptionAlgorithm: 'AES-GCM-256',
            kdf: 'PBKDF2-SHA256',
            iterations: this.PBKDF2_ITERATIONS,
            salt: this.toBase64(salt),
            iv: this.toBase64(iv),
            encryptedPrivateKey: this.toBase64(wrappedPrivateKeyBuffer),
            createdAt: now,
        };

        return { publicKeyPacket, privateKeyPacket };
    }

    /**
     * Гібридне шифрування (ECC P-256 + AES-GCM-256)
     */
    public async encryptText(
        recipientPublicKeyPacket: PublicKeyPacket,
        plaintext: string
    ): Promise<EncryptedDataPacket> {
        let recipientPublicKey: webcrypto.CryptoKey;
        try {
            recipientPublicKey = await subtle.importKey(
                'spki',
                this.fromBase64(recipientPublicKeyPacket.publicKey),
                { name: 'ECDH', namedCurve: 'P-256' },
                false,
                []
            );
        } catch {
            throw new AppError(400, 'The recipient\'s public key is invalid or corrupted');
        }

        // Генерація ефемерної пари ключів ЕСС для ECDH
        const ephemeralKeyPair = await subtle.generateKey(
            { name: 'ECDH', namedCurve: 'P-256' },
            false,
            ['deriveKey']
        );

        // Виведення Wrapping Key через ECDH
        const sharedWrappingKey = await subtle.deriveKey(
            { name: 'ECDH', public: recipientPublicKey },
            ephemeralKeyPair.privateKey,
            { name: 'AES-KW', length: 256 },
            false, // extractable: false
            ['wrapKey']
        );

        // Генерація одноразового сеансового ключа AES-GCM-256
        const sessionKey = await subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            true,
            ['encrypt', 'decrypt']
        );

        // Шифрування тексту сеансовим ключем AES-GCM
        const iv = webcrypto.getRandomValues(new Uint8Array(12));
        const encodedText = new TextEncoder().encode(plaintext);
        const ciphertextBuffer = await subtle.encrypt(
            { name: 'AES-GCM', iv },
            sessionKey,
            encodedText
        );

        // Шифрування сеансового ключа за допомогою спільного секрету ЕСС
        const encryptedSessionKeyBuffer = await subtle.wrapKey(
            'raw',
            sessionKey,
            sharedWrappingKey,
            'AES-KW'
        );

        const ephemeralPublicSpki = await subtle.exportKey('spki', ephemeralKeyPair.publicKey);

        return {
            version: '1.0',
            algorithm: 'HYBRID-ECC-P256-AES-GCM-256',
            ephemeralPublicKey: this.toBase64(ephemeralPublicSpki),
            encryptedSessionKey: this.toBase64(encryptedSessionKeyBuffer),
            iv: this.toBase64(iv),
            ciphertext: this.toBase64(ciphertextBuffer),
            createdAt: new Date().toISOString(),
        };
    }

    /**
     * Дешифрування текстової інформації
     */
    public async decryptText(
        privateKeyPacket: PrivateKeyPacket,
        encryptedDataPacket: EncryptedDataPacket,
        password: string
    ): Promise<DecryptedResultPacket> {
        const iterations = this.validateIterations(privateKeyPacket.iterations);
        const salt = this.fromBase64(privateKeyPacket.salt);
        const keyIv = this.fromBase64(privateKeyPacket.iv);
        const unwrappingKey = await this.deriveKeyFromPassword(password, salt, iterations);

        let recipientPrivateKey: webcrypto.CryptoKey;
        try {
            recipientPrivateKey = await subtle.unwrapKey(
                'pkcs8',
                this.fromBase64(privateKeyPacket.encryptedPrivateKey),
                unwrappingKey,
                { name: 'AES-GCM', iv: keyIv },
                { name: 'ECDH', namedCurve: 'P-256' },
                false,
                ['deriveKey']
            );
        } catch {
            throw new AppError(400, 'The password for the private key is incorrect, or the key file is corrupted');
        }

        try {
            const ephemeralPublicKey = await subtle.importKey(
                'spki',
                this.fromBase64(encryptedDataPacket.ephemeralPublicKey),
                { name: 'ECDH', namedCurve: 'P-256' },
                false,
                []
            );

            const sharedUnwrappingKey = await subtle.deriveKey(
                { name: 'ECDH', public: ephemeralPublicKey },
                recipientPrivateKey,
                { name: 'AES-KW', length: 256 },
                false,
                ['unwrapKey']
            );

            const sessionKey = await subtle.unwrapKey(
                'raw',
                this.fromBase64(encryptedDataPacket.encryptedSessionKey),
                sharedUnwrappingKey,
                'AES-KW',
                { name: 'AES-GCM', length: 256 },
                false,
                ['decrypt']
            );

            const dataIv = this.fromBase64(encryptedDataPacket.iv);
            const decryptedBuffer = await subtle.decrypt(
                { name: 'AES-GCM', iv: dataIv },
                sessionKey,
                this.fromBase64(encryptedDataPacket.ciphertext)
            );

            const plaintext = new TextDecoder().decode(decryptedBuffer);

            return {
                plaintext,
                decryptedAt: new Date().toISOString(),
                status: 'SUCCESS',
                mode: 'DELEGATED_SERVER_API',
            };
        } catch {
            throw new AppError(
                400,
                'Data decryption error: invalid private key or ciphertext integrity violation'
            );
        }
    }
}

export const cryptoService = new CryptoService();