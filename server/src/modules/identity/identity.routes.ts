import { Router } from 'express';
import { identityController } from './identity.controller';
import { requireAuth } from '../../shared/middleware/auth.middleware';
import { authRateLimiter } from '../../shared/middleware/rate-limit';
import { validate } from '../../shared/middleware/validate.middleware';
import {
    registerBodySchema,
    loginBodySchema,
    deleteAccountBodySchema,
} from './identity.validation';

const router = Router();

router.post('/register', authRateLimiter, validate({ body: registerBodySchema }), (req, res, next) =>
    identityController.register(req, res, next)
);
router.post('/login', authRateLimiter, validate({ body: loginBodySchema }), (req, res, next) =>
    identityController.login(req, res, next)
);
router.get('/me', requireAuth, (req, res, next) => identityController.me(req, res, next));
router.post('/logout', requireAuth, (req, res, next) => identityController.logout(req, res, next));
router.delete('/account', requireAuth, validate({ body: deleteAccountBodySchema }), (req, res, next) =>
    identityController.deleteAccount(req, res, next)
);

export default router;