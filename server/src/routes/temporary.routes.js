import { Router } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import prisma from '../lib/prisma.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { normalizeBdPhone, verifyOtpCode, consumePhoneVerification } from '../services/sms.service.js';
import { TRADES as trades, matchesTrade } from '../lib/trades.js';

const router = Router();
const matches = (profile, trade) => matchesTrade(profile, trade);

const hash = key => createHash('sha256').update(key).digest('hex');
const handle = fn => (req, res, next) => fn(req, res).catch(next);
const worker = [requireAuth, requireRole('worker')];
const summary = {
  id: true, trade: true, district: true, urgent: true, startDate: true,
  duration: true, durationUnit: true, pay: true, payUnit: true, expiresAt: true,
};

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

function list(req, res) {
  const profile = req.user?.workerProfile;
  const categories = Object.entries(trades).map(([id, [label]]) => ({
    id, label, matched: !!profile && matches(profile, id),
  }));
  return prisma.temporaryJob.findMany({
    where: { expiresAt: { gt: new Date() } },
    select: summary,
    orderBy: [{ urgent: 'desc' }, { createdAt: 'desc' }],
  }).then(data => res.json({ categories, data }));
}

router.get('/', handle(list));
router.get('/worker', ...worker, handle(list));
router.get('/:id/details', ...worker, handle(async (req, res) => {
  const job = await prisma.temporaryJob.findFirst({
    where: { id: req.params.id, expiresAt: { gt: new Date() } },
    select: { trade: true, description: true, phone: true, address: true, latitude: true, longitude: true },
  });
  if (!job) return res.status(404).json({ message: 'এই কাজের বিজ্ঞপ্তি বন্ধ হয়েছে।' });
  if (!matches(req.user.workerProfile, job.trade)) {
    return res.status(403).json({ message: 'এই কাজের সঙ্গে আপনার পেশা বা দক্ষতা মিলছে না।' });
  }
  res.json({ data: job });
}));

const validText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
router.post('/', handle(async (req, res) => {
  const { trade, description, district, address, latitude, longitude, urgent, startDate,
    duration, durationUnit, pay, payUnit, otp } = req.body;
  const phone = normalizeBdPhone(req.body.phone);
  if (!phone || typeof trade !== 'string' || !Object.hasOwn(trades, trade) ||
      !validText(description, 1200) || !validText(district, 60) || !validText(address, 300) ||
      !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
      typeof urgent !== 'boolean' || !Number.isInteger(duration) || duration < 1 || duration > 365 ||
      !['hour','day','week','month'].includes(durationUnit) ||
      !Number.isInteger(pay) || pay < 1 || pay > 100000000 ||
      !['total','hour','day','month'].includes(payUnit)) {
    return res.status(400).json({ message: 'কাজের তথ্য, মজুরি, মোবাইল নম্বর ও অবস্থান যাচাই করুন।' });
  }
  // Listing lifetime is separate from the time needed to finish the work.
  let expiresAt = new Date(Date.now() + 86400000);
  if (!urgent) {
    const start = new Date(String(startDate) + 'T00:00:00Z');
    if (!Number.isFinite(start.getTime()) || start.toISOString().slice(0, 10) !== startDate ||
        startDate < new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Dhaka' })) {
      return res.status(400).json({ message: 'কাজ শুরুর সঠিক তারিখ দিন।' });
    }
    expiresAt = new Date(startDate + 'T23:59:59.999+06:00');
  }
  const check = verifyOtpCode(phone, otp, 'TEMPORARY_JOB');
  if (!check.success) return res.status(400).json({ message: check.message });
  consumePhoneVerification(phone);
  const closeKey = randomBytes(32).toString('hex');
  const job = await prisma.temporaryJob.create({
    data: { trade, description: description.trim(), district: district.trim(), address: address.trim(),
      latitude, longitude, urgent, startDate: urgent ? null : startDate, duration, durationUnit,
      pay, payUnit, phone, closeHash: hash(closeKey), expiresAt },
    select: summary,
  });
  res.status(201).json({ job, closeKey });
}));

router.delete('/:id', handle(async (req, res) => {
  const { count } = await prisma.temporaryJob.deleteMany({
    where: { id: req.params.id, closeHash: hash(String(req.body?.closeKey)) },
  });
  if (!count) return res.status(403).json({ message: 'বিজ্ঞপ্তি বন্ধ করা যায়নি।' });
  res.json({ success: true });
}));

export default router;
