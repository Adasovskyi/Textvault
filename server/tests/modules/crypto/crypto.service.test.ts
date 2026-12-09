import { describe, it, expect } from 'vitest';
import { CryptoService } from '../../../src/modules/crypto/crypto.service';
import { AppError } from '../../../src/shared/middleware/error.middleware';

describe('CryptoService', () => {
    const cryptoService = new CryptoService();
    const strongPassword = 'StrongPassword1!';

    it('generates valid ECC-P256 key pair packets with SHA-256 fingerprint', async () => {
        const { publicKeyPacket, privateKeyPacket } =
            await cryptoService.generateKeyPair(strongPassword);

        expect(publicKeyPacket.version).toBe('1.0');
        expect(publicKeyPacket.algorithm).toBe('ECC-P256');
        expect(publicKeyPacket.publicKey.length).toBeGreaterThan(0);
        expect(publicKeyPacket.fingerprint).toMatch(/^([0-9A-F]{2}:){15}[0-9A-F]{2}$/);

        expect(privateKeyPacket.version).toBe('1.0');
        expect(privateKeyPacket.algorithm).toBe('ECC-P256');
        expect(privateKeyPacket.encryptionAlgorithm).toBe('AES-GCM-256');
        expect(privateKeyPacket.kdf).toBe('PBKDF2-SHA256');
        expect(privateKeyPacket.iterations).toBe(100_000);
        expect(privateKeyPacket.salt.length).toBeGreaterThan(0);
        expect(privateKeyPacket.iv.length).toBeGreaterThan(0);
        expect(privateKeyPacket.encryptedPrivateKey.length).toBeGreaterThan(0);
    });

    it('encrypts and decrypts UTF-8 text end-to-end', async () => {
        const { publicKeyPacket, privateKeyPacket } =
            await cryptoService.generateKeyPair(strongPassword);
        const plaintext = 'Секретне повідомлення TextVault 🔒 12345';

        const encrypted = await cryptoService.encryptText(publicKeyPacket, plaintext);

        expect(encrypted.version).toBe('1.0');
        expect(encrypted.algorithm).toBe('HYBRID-ECC-P256-AES-GCM-256');
        expect(encrypted.ciphertext).not.toContain(plaintext);

        const decrypted = await cryptoService.decryptText(
            privateKeyPacket,
            encrypted,
            strongPassword
        );

        expect(decrypted.plaintext).toBe(plaintext);
        expect(decrypted.status).toBe('SUCCESS');
        expect(decrypted.mode).toBe('DELEGATED_SERVER_API');
    });

    it('throws 400 when recipient public key is corrupted', async () => {
        const { publicKeyPacket } = await cryptoService.generateKeyPair(strongPassword);
        const corruptedPacket = { ...publicKeyPacket, publicKey: 'bm90LWEtdmFsaWQta2V5' };

        await expect(
            cryptoService.encryptText(corruptedPacket, 'hello')
        ).rejects.toMatchObject({
            statusCode: 400,
            message: "The recipient's public key is invalid or corrupted",
        });
    });

    it('throws 400 when decrypting with wrong password', async () => {
        const { publicKeyPacket, privateKeyPacket } =
            await cryptoService.generateKeyPair(strongPassword);
        const encrypted = await cryptoService.encryptText(publicKeyPacket, 'secret');

        await expect(
            cryptoService.decryptText(privateKeyPacket, encrypted, 'WrongPassword1!')
        ).rejects.toMatchObject({
            statusCode: 400,
            message: 'The password for the private key is incorrect, or the key file is corrupted',
        });
    });

    it('throws 400 when ciphertext is tampered with', async () => {
        const { publicKeyPacket, privateKeyPacket } =
            await cryptoService.generateKeyPair(strongPassword);
        const encrypted = await cryptoService.encryptText(publicKeyPacket, 'secret');

        const raw = Buffer.from(encrypted.ciphertext, 'base64');
        raw[0] = (raw[0] ?? 0) ^ 0xff;
        const tampered = { ...encrypted, ciphertext: raw.toString('base64') };

        await expect(
            cryptoService.decryptText(privateKeyPacket, tampered, strongPassword)
        ).rejects.toMatchObject({
            statusCode: 400,
            message: 'Data decryption error: invalid private key or ciphertext integrity violation',
        });
    });

    it('throws 400 when decrypting with a different key pair', async () => {
        const alice = await cryptoService.generateKeyPair(strongPassword);
        const bob = await cryptoService.generateKeyPair(strongPassword);
        const encrypted = await cryptoService.encryptText(alice.publicKeyPacket, 'for alice');

        await expect(
            cryptoService.decryptText(bob.privateKeyPacket, encrypted, strongPassword)
        ).rejects.toBeInstanceOf(AppError);
    });

    it.each([99_999, 1_000_001, 150_000.5])(
        'throws 400 for invalid PBKDF2 iterations value: %s',
        async (iterations) => {
            const { publicKeyPacket, privateKeyPacket } =
                await cryptoService.generateKeyPair(strongPassword);
            const encrypted = await cryptoService.encryptText(publicKeyPacket, 'secret');

            await expect(
                cryptoService.decryptText(
                    { ...privateKeyPacket, iterations },
                    encrypted,
                    strongPassword
                )
            ).rejects.toMatchObject({ statusCode: 400 });
        }
    );
});