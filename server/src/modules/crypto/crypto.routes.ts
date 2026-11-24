import { Router } from 'express';
import { cryptoController } from './crypto.controller';
import { cryptoRateLimiter } from '../../shared/middleware/rate-limit';
import { validate } from '../../shared/middleware/validate.middleware';
import {
    generateKeysBodySchema,
    encryptBodySchema,
    decryptBodySchema,
} from './crypto.validation';

const router = Router();

router.use(cryptoRateLimiter);

router.post('/generate-keys', validate({ body: generateKeysBodySchema }), (req, res, next) =>
    cryptoController.generateKeys(req, res, next)
);
router.post('/encrypt', validate({ body: encryptBodySchema }), (req, res, next) =>
    cryptoController.encrypt(req, res, next)
);
router.post('/decrypt', validate({ body: decryptBodySchema }), (req, res, next) =>
    cryptoController.decrypt(req, res, next)
);

export default router;