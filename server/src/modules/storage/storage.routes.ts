import { Router } from 'express';
import { storageController } from './storage.controller';
import { requireAuth } from '../../shared/middleware/auth.middleware';
import { sharedPackageRateLimiter } from '../../shared/middleware/rate-limit';
import { validate } from '../../shared/middleware/validate.middleware';
import {
    packageIdParamsSchema,
    shareTokenParamsSchema,
    savePackageBodySchema,
    sharePackageBodySchema,
} from './storage.validation';

const router = Router();

// Публічний маршрут для відкриття тимчасового TTL-посилання
router.get(
    '/shared/:token',
    sharedPackageRateLimiter,
    validate({ params: shareTokenParamsSchema }),
    (req, res, next) => storageController.getSharedPackage(req, res, next)
);

// Захищені маршрути особистого кабінету
router.get('/packages', requireAuth, (req, res, next) => storageController.listPackages(req, res, next));
router.post('/packages', requireAuth, validate({ body: savePackageBodySchema }), (req, res, next) =>
    storageController.savePackage(req, res, next)
);
router.delete('/packages/:id', requireAuth, validate({ params: packageIdParamsSchema }), (req, res, next) =>
    storageController.deletePackage(req, res, next)
);
router.post(
    '/packages/:id/share',
    requireAuth,
    validate({ params: packageIdParamsSchema, body: sharePackageBodySchema }),
    (req, res, next) => storageController.sharePackage(req, res, next)
);

export default router;