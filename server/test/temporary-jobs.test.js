import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import express from 'express';
import jwt from 'jsonwebtoken';

test('household jobs: publication, matching, privacy and closing', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'temporary-jobs-'));
  writeFileSync(join(dir, 'test.db'), '');
  process.env.DATABASE_URL = 'file:' + join(dir, 'test.db').replaceAll('\\', '/');
  process.env.JWT_SECRET = 'local-test-only';
  process.env.NODE_ENV = 'test';
  process.env.SMS_GATEWAY_PROVIDER = 'sandbox';
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'db', 'push', '--skip-generate'], {
    cwd: join(import.meta.dirname, '..'),
  });
  const { default: prisma } = await import('../src/lib/prisma.js');
  const { default: routes } = await import('../src/routes/temporary.routes.js');
  const { default: auth } = await import('../src/routes/auth.routes.js');
  const app = express();
  app.use(express.json());
  app.use('/auth', auth);
  app.use('/work', routes);
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    await prisma.$disconnect();
    rmSync(dir, { recursive: true });
  });
  await new Promise(resolve => server.once('listening', resolve));

  async function request(path, status, { method = 'GET', body, user } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (user) headers.Authorization = 'Bearer ' + jwt.sign({ userId: user }, process.env.JWT_SECRET);
    const response = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method, headers, body: JSON.stringify(body),
    });
    const json = await response.json();
    assert.equal(response.status, status, JSON.stringify(json));
    return json;
  }
  for (const [id, occupation] of [['electrical', 'ইলেকট্রিশিয়ান'], ['cooling', 'এসি ও ফ্রিজ মেকানিক'], ['masonry', 'রাজমিস্ত্রি']]) {
    await prisma.user.create({ data: {
      id, role: 'worker', name: id, passwordHash: 'unused', verificationStatus: 'verified',
      workerProfile: { create: { occupation } },
    } });
  }
  const post = (path, body, status = 200) => request(path, status, { method: 'POST', body });
  const created = [];
  for (const [i, trade] of ['electrical', 'masonry', 'cooling'].entries()) {
    const phone = '0170000090' + i;
    const purpose = 'TEMPORARY_JOB';
    const { demoOtp: otp } = await post('/auth/send-otp', { phone, purpose });
    await post('/auth/verify-otp', { phone, purpose, otp });
    const body = { phone, trade, otp, description: 'Test repair', district: 'Dhaka', address: 'Private address',
      latitude: 23.8, longitude: 90.4, urgent: i !== 1, startDate: '2099-10-10',
      duration: 1, durationUnit: i === 1 ? 'month' : 'hour', pay: 1500, payUnit: 'total' };
    await post('/work', { ...body, pay: 0 }, 400);
    const result = await post('/work', body, 201);
    created.push(result);
    await post('/work', body, 400);
    const path = '/work/' + result.job.id + '/details';
    await request(path, 401);
    await request(path, 403, { user: i === 0 ? 'masonry' : 'electrical' });
    const { data } = await request(path, 200, { user: trade });
    assert.equal(data.phone, phone);
    assert.equal(data.address, body.address);
    assert.equal(data.longitude, body.longitude);
  }
  const { data } = await request('/work', 200);
  assert.equal(data.length, 3);
  assert.equal(data[2].durationUnit, 'month');
  for (const key of ['address', 'latitude', 'longitude', 'phone', 'description', 'closeHash']) {
    assert.equal(key in data[0], false);
  }
  const { job, closeKey } = created[0];
  const url = '/work/' + job.id;
  await request(url, 403, { method: 'DELETE', body: { closeKey: 'wrong' } });
  await request(url, 200, { method: 'DELETE', body: { closeKey } });
  await request(url + '/details', 404, { user: 'electrical' });
  await prisma.temporaryJob.updateMany({ data: { expiresAt: new Date(0) } });
  assert.equal((await request('/work', 200)).data.length, 0);
});
