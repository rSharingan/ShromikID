import express from 'express';
import {
  getEmployers,
  getEmployerById,
  getEmployerStats,
} from '../controllers/employer.controller.js';
import { requireAuth, requireRole, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, getEmployers);
router.get('/stats', requireAuth, requireRole('employer'), getEmployerStats);
router.get('/:id', optionalAuth, getEmployerById);

export default router;
