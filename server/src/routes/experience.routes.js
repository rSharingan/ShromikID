import express from 'express';
import { createExperience, getApprovedExperiences } from '../controllers/experience.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', getApprovedExperiences);
router.post('/', requireAuth, requireRole('worker', 'employer'), createExperience);

export default router;