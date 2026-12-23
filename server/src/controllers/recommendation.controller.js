import { getRecommendedJobsForWorker } from '../services/recommendation.service.js';

/**
 * GET /api/recommendations/jobs
 * Returns personalized, hard-filtered permanent and temporary job recommendations
 * for the authenticated worker.
 */
export const getJobRecommendations = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    const includeOther = req.query.includeOther === 'true' || req.query.includeOther === '1';
    const limit = req.query.limit ? Number(req.query.limit) : 10;

    const result = await getRecommendedJobsForWorker(req.user.id, { includeOther, limit });

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error('Get job recommendations error:', error);
    return res.status(500).json({
      success: false,
      message: 'সুপারিশকৃত কাজের তালিকা লোড করা যায়নি।',
    });
  }
};
