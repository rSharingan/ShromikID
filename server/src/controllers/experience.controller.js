import prisma from '../lib/prisma.js';

export const getApprovedExperiences = async (req, res) => {
  try {
    const experiences = await prisma.experienceStory.findMany({
      where: { status: 'approved' },
      take: 12,
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { name: true, role: true } } },
    });

    return res.status(200).json({ success: true, data: experiences });
  } catch (error) {
    console.error('Get approved experiences error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load experiences' });
  }
};

export const createExperience = async (req, res) => {
  try {
    const { headline, occupation, organization, location, rating = 5, story } = req.body;
    const normalizedHeadline = typeof headline === 'string' ? headline.trim() : '';
    const normalizedOccupation = typeof occupation === 'string' ? occupation.trim() : '';
    const normalizedStory = typeof story === 'string' ? story.trim() : '';
    const numericRating = Number(rating);

    if (normalizedHeadline.length < 4 || normalizedHeadline.length > 100) {
      return res.status(400).json({ success: false, message: 'Headline must be between 4 and 100 characters.' });
    }
    if (normalizedOccupation.length < 2 || normalizedOccupation.length > 80) {
      return res.status(400).json({ success: false, message: 'Enter an occupation between 2 and 80 characters.' });
    }
    if (normalizedStory.length < 40 || normalizedStory.length > 2000) {
      return res.status(400).json({ success: false, message: 'Experience must be between 40 and 2000 characters.' });
    }
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const experience = await prisma.experienceStory.create({
      data: {
        userId: req.user.id,
        headline: normalizedHeadline,
        occupation: normalizedOccupation,
        organization: typeof organization === 'string' ? organization.trim().slice(0, 100) || null : null,
        location: typeof location === 'string' ? location.trim().slice(0, 100) || null : null,
        rating: numericRating,
        story: normalizedStory,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Experience submitted for admin review.',
      data: experience,
    });
  } catch (error) {
    console.error('Create experience error:', error);
    return res.status(500).json({ success: false, message: 'Failed to submit experience' });
  }
};

export const getPendingExperiences = async (req, res) => {
  try {
    const experiences = await prisma.experienceStory.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      include: { user: { select: { name: true, role: true } } },
    });
    return res.status(200).json({ success: true, data: experiences });
  } catch (error) {
    console.error('Get pending experiences error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load pending experiences' });
  }
};

export const updateExperienceStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be approved or rejected.' });
    }

    const experience = await prisma.experienceStory.update({
      where: { id: req.params.id },
      data: { status },
    });
    return res.status(200).json({ success: true, data: experience });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Experience not found.' });
    }
    console.error('Update experience status error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update experience status' });
  }
};