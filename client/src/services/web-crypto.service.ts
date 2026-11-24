export interface PublicKeyPacket {
    version: '1.0';
    algorithm: 'ECC-P256';
    publicKey: string;
    fingerprint: string;
    createdAt: string;
}

export interface PrivateKeyPacket {
    version: '1.0';
    algorithm: 'ECC-P256';
    encryptionAlgorithm: 'AES-GCM-256';
    kdf: 'PBKDF2-SHA256';
    iterations: number;
    salt: string;
    iv: string;
    encryptedPrivateKey: string;
    createdAt: string;
}

export interface EncryptedDataPacket {
    version: '1.0';
    algorithm: 'HYBRID-ECC-P256-AES-GCM-256';
    ephemeralPublicKey: string;
    encryptedSessionKey: string;
    iv: string;
    ciphertext: string;
    createdAt: string;
}

export interface DecryptedResultPacket {
    plaintext: string;
    decryptedAt: string;
    status: 'SUCCESS';
    mode: 'ZERO_KNOWLEDGE_CLIENT' | 'DELEGATED_SERVER_API';
}

export interface PasswordValidationResult {
    isValid: boolean;
    hasMinLength: boolean;
    hasUppercase: boolean;
    hasNumber: boolean;
    hasSpecialChar: boolean;
}

const PBKDF2_ITERATIONS = 100_000;
const MIN_PBKDF2_ITERATIONS = 100_000;
const MAX_PBKDF2_ITERATIONS = 1_000_000;

class WebCryptoService {
    private validateIterations(iterations: number): number {
        if (
            typeof iterations !== 'number' ||
            !Number.isInteger(iterations) ||
            iterations < MIN_PBKDF2_ITERATIONS ||
            iterations > MAX_PBKDF2_ITERATIONS
        ) {
            throw new Error(
                `Invalid number of PBKDF2 iterations (valid range: ${MIN_PBKDF2_ITERATIONS}–${MAX_PBKDF2_ITERATIONS})`
            );
        }
        return iterations;
    }

    private toBase64(buffer: ArrayBuffer | Uint8Array): string {
        const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }

    private fromBase64(base64: string): Uint8Array {
        const binary = window.atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes;
    }

    /**
     * Перевірка надійності пароля
     */
    public validatePasswordStrength(password: string): PasswordValidationResult {
        const hasMinLength = password.length >= 8;
        const hasUppercase = /[A-Z]/.test(password);
        const hasNumber = /[0-9]/.test(password);
        const hasSpecialChar = /[^A-Za-z0-9]/.test(password);

        return {
            isValid: hasMinLength && hasUppercase && hasNumber && hasSpecialChar,
            hasMinLength,
            hasUppercase,
            hasNumber,
            hasSpecialChar,
        };
    }

    /**
     * Попереднє клієнтське хешування пароля акаунту
     */
    public async hashAuthPassword(email: string, password: string): Promise<string> {
        const normalizedEmail = email.toLowerCase().trim();
        const data = new TextEncoder().encode(`${normalizedEmail}:${password}`);
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(hashBuffer))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
    }

    /**
     * Розрахунок SHA-256 відбитка публічного ключа у форматі
     */
    public async computeFingerprint(spkiBase64OrBuffer: string | ArrayBuffer): Promise<string> {
        const buffer =
            typeof spkiBase64OrBuffer === 'string'
                ? this.fromBase64(spkiBase64OrBuffer)
                : spkiBase64OrBuffer;
        const hashBuffer = await window.crypto.subtle.digest('SHA-256', buffer);
        return Array.from(new Uint8Array(hashBuffer))
            .slice(0, 16)
            .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
            .join(':');
    }

    private async deriveKeyFromPassword(
        password: string,
        salt: Uint8Array,
        iterations: number = PBKDF2_ITERATIONS
    ): Promise<CryptoKey> {
        const encoder = new TextEncoder();
        const baseKey = await window.crypto.subtle.importKey(
            'raw',
            encoder.encode(password),
            'PBKDF2',
            false, // extractable: false
            ['deriveKey']
        );

        return window.crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt,
                iterations,
                hash: 'SHA-256',
            },
            baseKey,
            { name: 'AES-GCM', length: 256 },
            false, // extractable: false
            ['wrapKey', 'unwrapKey']
        );
    }

    /**
     * Генерація пари ключів ЕСС у браузері
     */
    public async generateKeyPair(password: string): Promise<{
        publicKeyPacket: PublicKeyPacket;
        privateKeyPacket: PrivateKeyPacket;
    }> {
        const validation = this.validatePasswordStrength(password);
        if (!validation.isValid) {
            throw new Error('The password does not meet the security requirements (at least 8 characters, one uppercase letter, one number, and one special character)');
        }

        const keyPair = await window.crypto.subtle.generateKey(
            { name: 'ECDH', namedCurve: 'P-256' },
            true,
            ['deriveKey']
        );

        const spkiBuffer = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
        const fingerprint = await this.computeFingerprint(spkiBuffer);

        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const iv = window.crypto.getRandomValues(new Uint8Array(12));

        const wrappingKey = await this.deriveKeyFromPassword(password, salt);
        const wrappedPrivateKey = await window.crypto.subtle.wrapKey(
            'pkcs8',
            keyPair.privateKey,
            wrappingKey,
            { name: 'AES-GCM', iv }
        );

        const now = new Date().toISOString();

        return {
            publicKeyPacket: {
                version: '1.0',
                algorithm: 'ECC-P256',
                publicKey: this.toBase64(spkiBuffer),
                fingerprint,
                createdAt: now,
            },
            privateKeyPacket: {
                version: '1.0',
                algorithm: 'ECC-P256',
                encryptionAlgorithm: 'AES-GCM-256',
                kdf: 'PBKDF2-SHA256',
                iterations: PBKDF2_ITERATIONS,
                salt: this.toBase64(salt),
                iv: this.toBase64(iv),
                encryptedPrivateKey: this.toBase64(wrappedPrivateKey),
                createdAt: now,
            },
        };
    }

    /**
     * Гібридне шифрування тексту на стороні клієнта
     */
    public async encryptText(
        recipientPublicKeyPacket: PublicKeyPacket,
        plaintext: string
    ): Promise<EncryptedDataPacket> {
        const recipientPublicKey = await window.crypto.subtle.importKey(
            'spki',
            this.fromBase64(recipientPublicKeyPacket.publicKey),
            { name: 'ECDH', namedCurve: 'P-256' },
            false,
            []
        );

        const ephemeralKeyPair = await window.crypto.subtle.generateKey(
            { name: 'ECDH', namedCurve: 'P-256' },
            false, // extractable: false
            ['deriveKey']
        );

        const sharedWrappingKey = await window.crypto.subtle.deriveKey(
            { name: 'ECDH', public: recipientPublicKey },
            ephemeralKeyPair.privateKey,
            { name: 'AES-KW', length: 256 },
            false, // extractable: false
            ['wrapKey']
        );

        const sessionKey = await window.crypto.subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            true,
            ['encrypt', 'decrypt']
        );

        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const encodedText = new TextEncoder().encode(plaintext);
        const ciphertextBuffer = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv },
            sessionKey,
            encodedText
        );

        const encryptedSessionKeyBuffer = await window.crypto.subtle.wrapKey(
            'raw',
            sessionKey,
            sharedWrappingKey,
            'AES-KW'
        );

        const ephemeralPublicSpki = await window.crypto.subtle.exportKey(
            'spki',
            ephemeralKeyPair.publicKey
        );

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
     * Гібридне дешифрування тексту на стороні клієнта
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

        let recipientPrivateKey: CryptoKey;
        try {
            recipientPrivateKey = await window.crypto.subtle.unwrapKey(
                'pkcs8',
                this.fromBase64(privateKeyPacket.encryptedPrivateKey),
                unwrappingKey,
                { name: 'AES-GCM', iv: keyIv },
                { name: 'ECDH', namedCurve: 'P-256' },
                false, // extractable: false — ключ захищено у пам'яті браузера
                ['deriveKey']
            );
        } catch {
            throw new Error('The password for the private key is incorrect, or the key file is corrupted');
        }

        const ephemeralPublicKey = await window.crypto.subtle.importKey(
            'spki',
            this.fromBase64(encryptedDataPacket.ephemeralPublicKey),
            { name: 'ECDH', namedCurve: 'P-256' },
            false,
            []
        );

        const sharedUnwrappingKey = await window.crypto.subtle.deriveKey(
            { name: 'ECDH', public: ephemeralPublicKey },
            recipientPrivateKey,
            { name: 'AES-KW', length: 256 },
            false,
            ['unwrapKey']
        );

        const sessionKey = await window.crypto.subtle.unwrapKey(
            'raw',
            this.fromBase64(encryptedDataPacket.encryptedSessionKey),
            sharedUnwrappingKey,
            'AES-KW',
            { name: 'AES-GCM', length: 256 },
            false,
            ['decrypt']
        );

        const dataIv = this.fromBase64(encryptedDataPacket.iv);
        const decryptedBuffer = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: dataIv },
            sessionKey,
            this.fromBase64(encryptedDataPacket.ciphertext)
        );

        return {
            plaintext: new TextDecoder().decode(decryptedBuffer),
            decryptedAt: new Date().toISOString(),
            status: 'SUCCESS',
            mode: 'ZERO_KNOWLEDGE_CLIENT',
        };
    }
}

export const webCryptoService = new WebCryptoService();