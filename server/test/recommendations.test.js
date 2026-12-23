import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import express from 'express';
import jwt from 'jsonwebtoken';

test('recommendations: hard filtering, ranking, privacy, includeOther, and AI validation', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'recommendations-'));
  writeFileSync(join(dir, 'test.db'), '');
  process.env.DATABASE_URL = 'file:' + join(dir, 'test.db').replaceAll('\\', '/');
  process.env.JWT_SECRET = 'local-test-only';
  process.env.NODE_ENV = 'test';
  process.env.AI_RECOMMENDATION_ENABLED = 'false';

  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'], {
    cwd: join(import.meta.dirname, '..'),
  });

  const { default: prisma } = await import('../src/lib/prisma.js');
  const { default: recommendationRoutes } = await import('../src/routes/recommendation.routes.js');
  const { validateAiRankings } = await import('../src/services/recommendation.service.js');

  const app = express();
  app.use(express.json());
  app.use('/api/recommendations', recommendationRoutes);
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await prisma.$disconnect();
    rmSync(dir, { recursive: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));

  async function request(path, status, { userId } = {}) {
    const headers = {};
    if (userId) headers.Authorization = 'Bearer ' + jwt.sign({ userId }, process.env.JWT_SECRET);
    const response = await fetch('http://127.0.0.1:' + server.address().port + path, { headers });
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify(json));
    return json;
  }

  // Seed employer
  const employer = await prisma.user.create({
    data: {
      id: 'emp-1',
      role: 'employer',
      name: 'ABC Employer',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      employerProfile: {
        create: {
          companyName: 'ABC Construction Ltd',
          district: 'Dhaka',
          division: 'Dhaka',
        },
      },
    },
  });

  // Seed diverse workers
  await prisma.user.create({
    data: {
      id: 'w-elec',
      role: 'worker',
      name: 'Electrician Worker',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      workerProfile: {
        create: {
          occupation: 'সিনিয়র ইন্ডাস্ট্রিয়াল ইলেকট্রিশিয়ান',
          district: 'Dhaka',
          division: 'Dhaka',
          experienceYears: 7,
          salaryExpected: 1000,
          salaryType: 'daily',
          availability: 'immediately',
          skills: {
            create: [
              { name: 'প্যানেল বোর্ড ওয়্যারিং', proficiency: 'expert', isVerified: true },
              { name: '৩-ফেজ ইন্ডাস্ট্রিয়াল ওয়্যারিং', proficiency: 'expert', isVerified: true },
              { name: 'জেনারেটর সার্ভিসিং', proficiency: 'intermediate', isVerified: false },
            ],
          },
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      id: 'w-mason',
      role: 'worker',
      name: 'Mason Worker',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      workerProfile: {
        create: {
          occupation: 'রাজমিস্ত্রি',
          district: 'Dhaka',
          division: 'Dhaka',
          experienceYears: 5,
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      id: 'w-plumber',
      role: 'worker',
      name: 'Plumber Worker',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      workerProfile: {
        create: {
          occupation: 'স্যানিটারি ও পাইপ ফিটিং মিস্ত্রি',
          district: 'Sylhet',
          division: 'Sylhet',
          experienceYears: 4,
          skills: {
            create: [{ name: 'পিভিসি পাইপ ফিটিং', proficiency: 'expert', isVerified: true }],
          },
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      id: 'w-painter',
      role: 'worker',
      name: 'Painter Worker',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      workerProfile: {
        create: {
          occupation: 'পেইন্টার',
          district: 'Chittagong',
          division: 'Chittagong',
          experienceYears: 3,
        },
      },
    },
  });

  await prisma.user.create({
    data: {
      id: 'w-mixed',
      role: 'worker',
      name: 'Mixed Skill Worker',
      passwordHash: 'unused',
      verificationStatus: 'verified',
      workerProfile: {
        create: {
          occupation: 'ইলেকট্রিশিয়ান',
          district: 'Dhaka',
          division: 'Dhaka',
          experienceYears: 6,
          skills: {
            create: [{ name: 'এসি মেরামত', proficiency: 'intermediate', isVerified: false }],
          },
        },
      },
    },
  });

  // Seed permanent jobs
  const elecBest = await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'ইন্ডাস্ট্রিয়াল ইলেকট্রিশিয়ান ও প্যানেল বোর্ড ওয়্যারিং স্পেশালিস্ট',
      category: 'Electrical & Electronics',
      description: '৩-ফেজ ইন্ডাস্ট্রিয়াল ওয়্যারিং এবং প্যানেল বোর্ড ওয়্যারিং ও জেনারেটর রক্ষণাবেক্ষণ।',
      requirements: '৫ বছরের অভিজ্ঞতা আবশ্যক।',
      district: 'Dhaka',
      division: 'Dhaka',
      salaryMin: 900,
      salaryMax: 1200,
      salaryType: 'daily',
      employmentType: 'full-time',
      status: 'active',
    },
  });

  const elecWeaker = await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'সহকারী ইলেকট্রিশিয়ান',
      category: 'Electrical & Electronics',
      description: 'সাধারণ ইলেকট্রিক্যাল কাজ।',
      requirements: '২ বছরের অভিজ্ঞতা।',
      district: 'Rangpur',
      division: 'Rangpur',
      salaryMin: 500,
      salaryMax: 650,
      salaryType: 'daily',
      employmentType: 'contract',
      status: 'active',
    },
  });

  await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'অভিজ্ঞ সিভিল রাজমিস্ত্রি',
      category: 'Construction & Masonry',
      description: 'ব্রিকওয়ার্ক ফিনিশিং, প্লাস্টারিং ও ইন্ডাস্ট্রিয়াল সেটআপ কাজ।',
      district: 'Dhaka',
      division: 'Dhaka',
      salaryMin: 800,
      salaryMax: 1000,
      salaryType: 'daily',
      status: 'active',
    },
  });

  await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'রপ্তানিমুখী গার্মেন্টস মাস্টার টেইলার',
      category: 'Tailoring & Garments',
      description: 'ইন্ডাস্ট্রিয়াল সেলাই ও প্যাটার্ন কাটিং।',
      district: 'Chittagong',
      division: 'Chittagong',
      salaryMin: 22000,
      salaryMax: 28000,
      salaryType: 'monthly',
      status: 'active',
    },
  });

  await prisma.job.create({
    data: {
      employerId: employer.id,
      title: 'স্যানিটারি ও প্লাম্বিং টেকনিশিয়ান',
      category: 'Plumbing & Sanitation',
      description: 'পাইপ ফিটিং ও ড্রেনেজ কাজ।',
      district: 'Sylhet',
      division: 'Sylhet',
      salaryMin: 700,
      salaryMax: 900,
      salaryType: 'daily',
      status: 'active',
    },
  });

  // Seed temporary jobs (with private fields that must NEVER leak)
  const expiresAt = new Date(Date.now() + 86400000);
  const tempElec = await prisma.temporaryJob.create({
    data: {
      trade: 'electrical',
      description: 'Secret electrical fault description',
      urgent: true,
      duration: 2,
      durationUnit: 'hour',
      pay: 1200,
      payUnit: 'total',
      district: 'Dhaka',
      address: 'Secret House 12, Road 5',
      latitude: 23.8103,
      longitude: 90.4125,
      phone: '01711111111',
      closeHash: 'secret-hash',
      expiresAt,
    },
  });

  await prisma.temporaryJob.create({
    data: {
      trade: 'cooling',
      description: 'Secret AC repair description',
      urgent: true,
      duration: 2,
      durationUnit: 'hour',
      pay: 1500,
      payUnit: 'total',
      district: 'Dhaka',
      address: 'Secret AC House',
      latitude: 23.81,
      longitude: 90.41,
      phone: '01722222222',
      closeHash: 'secret-hash-2',
      expiresAt,
    },
  });

  await prisma.temporaryJob.create({
    data: {
      trade: 'paint',
      description: 'Secret paint job',
      urgent: false,
      startDate: '2099-10-10',
      duration: 3,
      durationUnit: 'day',
      pay: 3000,
      payUnit: 'total',
      district: 'Chittagong',
      address: 'Secret Paint House',
      latitude: 22.35,
      longitude: 91.78,
      phone: '01733333333',
      closeHash: 'secret-hash-3',
      expiresAt,
    },
  });

  // 1. Auth & role guards
  await request('/api/recommendations/jobs', 401);
  await request('/api/recommendations/jobs', 403, { userId: 'emp-1' });

  // 2. Electrical worker: ONLY electrical jobs, ranked best-first, zero private temp fields
  const elecRes = await request('/api/recommendations/jobs', 200, { userId: 'w-elec' });
  assert.equal(elecRes.permanentJobs.length, 2);
  assert.equal(elecRes.permanentJobs[0].id, elecBest.id);
  assert.equal(elecRes.permanentJobs[1].id, elecWeaker.id);
  assert.ok(elecRes.permanentJobs[0].matchScore > elecRes.permanentJobs[1].matchScore);
  assert.ok(elecRes.permanentJobs[0].reasons.length > 0);
  assert.equal(elecRes.otherRelevantJobs.length, 0);

  assert.equal(elecRes.temporaryJobs.length, 1);
  assert.equal(elecRes.temporaryJobs[0].id, tempElec.id);
  for (const forbidden of ['address', 'latitude', 'longitude', 'phone', 'description', 'closeHash']) {
    assert.equal(forbidden in elecRes.temporaryJobs[0], false, `must not expose ${forbidden}`);
  }

  // 3. includeOther=true keeps unrelated jobs strictly isolated in otherRelevantJobs
  const elecWithOther = await request('/api/recommendations/jobs?includeOther=true', 200, { userId: 'w-elec' });
  assert.equal(elecWithOther.permanentJobs.length, 2);
  assert.equal(elecWithOther.temporaryJobs.length, 1);
  assert.equal(elecWithOther.otherRelevantJobs.length, 3);

  // 4. Mason worker: only masonry job (not Rangpur electrical job!)
  const masonRes = await request('/api/recommendations/jobs', 200, { userId: 'w-mason' });
  assert.equal(masonRes.permanentJobs.length, 1);
  assert.equal(masonRes.permanentJobs[0].category, 'Construction & Masonry');
  assert.equal(masonRes.temporaryJobs.length, 0);

  // 5. Plumber worker: only plumbing job
  const plumberRes = await request('/api/recommendations/jobs', 200, { userId: 'w-plumber' });
  assert.equal(plumberRes.permanentJobs.length, 1);
  assert.equal(plumberRes.permanentJobs[0].category, 'Plumbing & Sanitation');

  // 6. Painter worker: matches paint temporary job, NOT Rangpur electrical job!
  const painterRes = await request('/api/recommendations/jobs', 200, { userId: 'w-painter' });
  assert.equal(painterRes.permanentJobs.length, 0);
  assert.equal(painterRes.temporaryJobs.length, 1);
  assert.equal(painterRes.temporaryJobs[0].trade, 'paint');

  // 7. Mixed-skill worker (electrician + AC repair): matches both electrical and cooling temporary jobs
  const mixedRes = await request('/api/recommendations/jobs', 200, { userId: 'w-mixed' });
  assert.deepEqual(
    mixedRes.temporaryJobs.map((j) => j.trade).sort(),
    ['cooling', 'electrical'],
  );

  // 8. AI response schema validation
  const validCandidates = new Set([`permanent:${elecBest.id}`]);
  assert.equal(validateAiRankings('not json', validCandidates), null);
  assert.equal(
    validateAiRankings(
      JSON.stringify({
        rankings: [
          { jobId: 'hallucinated-id', jobType: 'permanent', matchScore: 99, reasons: ['fake'] },
          { jobId: elecBest.id, jobType: 'permanent', matchScore: 150, reasons: ['out of range'] },
        ],
      }),
      validCandidates,
    ),
    null,
  );
  const parsed = validateAiRankings(
    JSON.stringify({
      rankings: [
        { jobId: elecBest.id, jobType: 'permanent', matchScore: 94, reasons: ['দারুণ মিল'] },
        { jobId: 'hallucinated-id', jobType: 'permanent', matchScore: 99, reasons: ['ignored'] },
      ],
    }),
    validCandidates,
  );
  assert.equal(parsed.size, 1);
  assert.equal(parsed.get(`permanent:${elecBest.id}`).matchScore, 94);
});
