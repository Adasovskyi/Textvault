import { Request, Response, NextFunction } from 'express';
import { cryptoService } from './crypto.service';
import {
    GenerateKeysRequestDto,
    EncryptRequestDto,
    DecryptionRequestDto,
} from './crypto.types';

const NON_ZK_WARNING =
    'Attention! This operation is NOT Zero-Knowledge.Cryptographic operations are delegated to the server-side module Crypto. Data is not stored on the server, but is processed in the backend’s RAM..';

export class CryptoController {
    public async generateKeys(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { password } = req.body as GenerateKeysRequestDto;
            const result = await cryptoService.generateKeyPair(password);
            res.status(200).json({
                ...result,
                warning: NON_ZK_WARNING,
            });
        } catch (error) {
            next(error);
        }
    }

    public async encrypt(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { recipientPublicKeyPacket, plaintext } = req.body as EncryptRequestDto;
            const encryptedPacket = await cryptoService.encryptText(recipientPublicKeyPacket, plaintext);
            res.status(200).json({
                encryptedPacket,
                warning: NON_ZK_WARNING,
            });
        } catch (error) {
            next(error);
        }
    }

    public async decrypt(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { privateKeyPacket, encryptedDataPacket, password } = req.body as DecryptionRequestDto;
            const result = await cryptoService.decryptText(privateKeyPacket, encryptedDataPacket, password);
            res.status(200).json({
                ...result,
                warning: NON_ZK_WARNING,
            });
        } catch (error) {
            next(error);
        }
    }
}

export const cryptoController = new CryptoController();