import prisma from '../lib/prisma.js';

/**
 * Get aggregated Admin Dashboard statistics
 */
export const getAdminStats = async (req, res) => {
  try {
    const [
      totalWorkers,
      totalEmployers,
      verifiedWorkers,
      pendingVerification,
      activeJobs,
      totalApplications,
      pendingExperiences,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'worker' } }),
      prisma.user.count({ where: { role: 'employer' } }),
      prisma.user.count({ where: { role: 'worker', verificationStatus: 'verified' } }),
      prisma.user.count({ where: { verificationStatus: 'pending' } }),
      prisma.job.count({ where: { status: 'active' } }),
      prisma.application.count(),
      prisma.experienceStory.count({ where: { status: 'pending' } }),
    ]);

    const currentMonth = new Date();
    const firstMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 11, 1);
    const [workerRegistrations, jobPostings, occupationGroups, divisionGroups] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'worker', createdAt: { gte: firstMonth } },
        select: { createdAt: true },
      }),
      prisma.job.findMany({
        where: { createdAt: { gte: firstMonth } },
        select: { createdAt: true },
      }),
      prisma.workerProfile.groupBy({
        by: ['occupation'],
        where: { occupation: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { occupation: 'desc' } },
        take: 6,
      }),
      prisma.workerProfile.groupBy({
        by: ['division'],
        where: { division: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { division: 'desc' } },
        take: 5,
      }),
    ]);

    const occupationDistribution = occupationGroups.map(({ occupation, _count }) => ({
      name: occupation,
      count: _count._all,
      percentage: totalWorkers ? Math.round((_count._all / totalWorkers) * 100) : 0,
    }));
    const divisionDistribution = divisionGroups.map(({ division, _count }) => ({
      name: division,
      count: _count._all,
      percentage: totalWorkers ? Math.round((_count._all / totalWorkers) * 100) : 0,
    }));

    const monthlyTrends = Array.from({ length: 12 }, (_, index) => {
      const monthDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 11 + index, 1);
      const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`;
      const countMonth = (records) => records.filter(({ createdAt }) =>
        `${createdAt.getFullYear()}-${String(createdAt.getMonth() + 1).padStart(2, '0')}` === key
      ).length;

      return {
        key,
        month: monthDate.toLocaleDateString('bn-BD', { month: 'short' }),
        workers: countMonth(workerRegistrations),
        jobs: countMonth(jobPostings),
      };
    });

    const recentActivities = await prisma.notification.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalWorkers,
          totalEmployers,
          verifiedWorkers,
          pendingVerification,
          activeJobs,
          totalApplications,
          pendingExperiences,
        },
        monthlyTrends,
        occupationDistribution,
        divisionDistribution,
        recentActivities,
      },
    });
  } catch (error) {
    console.error('Get admin stats error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch admin statistics',
      error: error.message,
    });
  }
};

/**
 * Get Verification Queue (Pending Workers & Employers)
 */
export const getVerificationQueue = async (req, res) => {
  try {
    const { role } = req.query;

    const pendingUsers = await prisma.user.findMany({
      where: {
        verificationStatus: 'pending',
        ...(role && { role }),
      },
      include: {
        workerProfile: {
          include: {
            skills: true,
            trainings: true,
          },
        },
        employerProfile: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const sanitized = pendingUsers.map((user) => {
      const safeUser = { ...user };
      delete safeUser.passwordHash;
      return safeUser;
    });

    return res.status(200).json({
      success: true,
      data: sanitized,
    });
  } catch (error) {
    console.error('Get verification queue error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch verification queue',
      error: error.message,
    });
  }
};

/**
 * Approve or Reject Verification
 */
export const updateVerificationStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { status, remarks } = req.body; // status: 'verified' | 'rejected'

    if (!['verified', 'rejected', 'pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be verified, rejected, or pending.',
      });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        verificationStatus: status,
      },
      include: {
        workerProfile: true,
        employerProfile: true,
      },
    });

    // Notify user
    await prisma.notification.create({
      data: {
        userId,
        title: `Verification ${status === 'verified' ? 'Approved' : 'Rejected'}`,
        message:
          status === 'verified'
            ? 'Congratulations! Your ShramikID profile has been verified.'
            : `Your verification request was rejected. ${remarks ? `Reason: ${remarks}` : ''}`,
        type: status === 'verified' ? 'success' : 'warning',
      },
    });

    const sanitized = { ...updatedUser };
    delete sanitized.passwordHash;

    return res.status(200).json({
      success: true,
      message: `User verification status updated to ${status}`,
      data: sanitized,
    });
  } catch (error) {
    console.error('Update verification status error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update verification status',
      error: error.message,
    });
  }
};
