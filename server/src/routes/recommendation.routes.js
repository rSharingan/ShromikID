import express from 'express';
import { getJobRecommendations } from '../controllers/recommendation.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/jobs', requireAuth, requireRole('worker'), getJobRecommendations);

export default router;
