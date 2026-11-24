import { Router } from 'express';
import { auditController } from './audit.controller';
import { requireAuth } from '../../shared/middleware/auth.middleware';

const router = Router();

router.get('/logs', requireAuth, (req, res, next) => auditController.getLogs(req, res, next));

export default router;