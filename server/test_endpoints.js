import { randomInt } from 'node:crypto';
import prisma from './src/lib/prisma.js';

const BASE_URL = 'http://localhost:5000/api';
const createdUserIds = [];

async function request(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  return { status: response.status, data: await response.json() };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function runTests() {
  try {
    const health = await request('/health');
    assert(health.status === 200 && health.data.status === 'ok', 'Healthcheck failed');

    const adminResponse = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@shramikid.demo', password: 'Admin@123', role: 'admin' },
    });
    assert(adminResponse.status === 200 && adminResponse.data.token, 'Admin demo login failed');
    const adminToken = adminResponse.data.token;

    const workerEmail = `audit-worker-${Date.now()}@example.test`;
    const workerPhone = `019${randomInt(10_000_000, 99_999_999)}`;
    const otpResponse = await request('/auth/send-otp', {
      method: 'POST',
      body: { phone: workerPhone, purpose: 'REGISTRATION' },
    });
    assert(otpResponse.status === 200 && otpResponse.data.demoOtp, 'Sandbox registration OTP was not issued');

    const otpBypass = await request('/auth/register/worker', {
      method: 'POST',
      body: {
        name: 'Unverified Worker',
        email: `no-otp-${Date.now()}@example.test`,
        phone: workerPhone,
        password: 'TempPass123',
        occupation: 'Test Worker',
      },
    });
    assert(otpBypass.status === 400, 'Worker registration bypassed phone OTP verification');

    const workerResponse = await request('/auth/register/worker', {
      method: 'POST',
      body: {
        name: 'Audit Worker',
        email: workerEmail,
        phone: workerPhone,
        password: 'TempPass123',
        otp: otpResponse.data.demoOtp,
        occupation: 'Test Worker',
        division: 'Dhaka',
        district: 'Dhaka',
      },
    });
    assert(workerResponse.status === 201 && workerResponse.data.pendingApproval && !workerResponse.data.token, 'Worker must register as pending without a session');
    const workerId = workerResponse.data.user.id;
    createdUserIds.push(workerId);

    const companyEmail = `audit-company-${Date.now()}@example.test`;
    const companyResponse = await request('/auth/register/employer', {
      method: 'POST',
      body: {
        companyName: 'Audit Company',
        email: companyEmail,
        phone: `018${randomInt(10_000_000, 99_999_999)}`,
        password: 'TempPass123',
        contactPerson: 'Audit Contact',
        district: 'Dhaka',
      },
    });
    assert(companyResponse.status === 201 && companyResponse.data.pendingApproval && !companyResponse.data.token, 'Company must register as pending without a session');
    const companyId = companyResponse.data.user.id;
    createdUserIds.push(companyId);

    const duplicateCompany = await request('/auth/register/employer', {
      method: 'POST',
      body: {
        companyName: 'Duplicate Audit Company',
        email: companyEmail.toUpperCase(),
        phone: `017${randomInt(10_000_000, 99_999_999)}`,
        password: 'TempPass123',
      },
    });
    assert(duplicateCompany.status === 400, 'Duplicate company email was accepted');

    const queueResponse = await request('/admin/verification-queue', { token: adminToken });
    assert(queueResponse.status === 200, 'Admin verification queue could not load');
    assert(queueResponse.data.data.some((user) => user.id === workerId), 'New worker missing from admin queue');
    assert(queueResponse.data.data.some((user) => user.id === companyId), 'New company missing from admin queue');
    const adminCompanyList = await request(`/employers?search=${encodeURIComponent(companyEmail)}&status=all`, { token: adminToken });
    assert(adminCompanyList.status === 200 && adminCompanyList.data.data.some((user) => user.id === companyId), 'Pending company missing from admin employer list');

    const [workersDirectory, companiesDirectory] = await Promise.all([
      request(`/workers?search=${encodeURIComponent(workerEmail)}`),
      request(`/employers?search=${encodeURIComponent(companyEmail)}`),
    ]);
    assert(workersDirectory.data.data.length === 0, 'Pending worker was exposed in the public directory');
    assert(companiesDirectory.data.data.length === 0, 'Pending company was exposed in the public directory');

    const pendingLogin = await request('/auth/login', {
      method: 'POST',
      body: { email: workerEmail, password: 'TempPass123' },
    });
    assert(pendingLogin.status === 403, 'Pending worker login was not blocked');

    for (const userId of [workerId, companyId]) {
      const approval = await request(`/admin/verify/${userId}`, {
        method: 'PATCH',
        body: { status: 'verified' },
        token: adminToken,
      });
      assert(approval.status === 200, `Admin could not approve ${userId}`);
    }

    const [workerLogin, companyLogin] = await Promise.all([
      request('/auth/login', { method: 'POST', body: { email: workerEmail, password: 'TempPass123' } }),
      request('/auth/login', { method: 'POST', body: { email: companyEmail, password: 'TempPass123' } }),
    ]);
    assert(workerLogin.status === 200 && workerLogin.data.token, 'Approved worker could not log in');
    assert(companyLogin.status === 200 && companyLogin.data.token, 'Approved company could not log in');

    const avatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l3sAAAAASUVORK5CYII=';
    const unverifiedContactChange = await request('/auth/profile', {
      method: 'PUT',
      body: { email: 'changed@example.test' },
      token: workerLogin.data.token,
    });
    assert(unverifiedContactChange.status === 403, 'Unverified email change was accepted');

    const invalidAvatar = await request('/auth/profile', {
      method: 'PUT',
      body: { avatar: 'javascript:alert(1)' },
      token: workerLogin.data.token,
    });
    assert(invalidAvatar.status === 400, 'Unsupported avatar payload was accepted');

    const saveProfile = await request('/auth/profile', {
      method: 'PUT',
      body: { id: 'SHR-A-IMPERSONATED', userId: 'SHR-A-IMPERSONATED', avatar, occupation: 'Test Worker', experienceYears: 1 },
      token: workerLogin.data.token,
    });
    assert(saveProfile.status === 200, 'Avatar/profile save failed');
    const restoredProfile = await request('/auth/me', { token: workerLogin.data.token });
    assert(restoredProfile.data.user.avatar === avatar, 'Avatar did not persist in the database');
    assert(restoredProfile.data.user.id === workerId, 'Profile update changed the account identity');

    const rejected = await request(`/admin/verify/${workerId}`, {
      method: 'PATCH',
      body: { status: 'rejected' },
      token: adminToken,
    });
    assert(rejected.status === 200, 'Admin could not reject the test worker');
    const staleSession = await request('/workers/stats', { token: workerLogin.data.token });
    assert(staleSession.status === 403, 'Rejected account retained protected API access');

    console.log('PASS: worker and company registrations enter the admin approval queue');
    console.log('PASS: pending companies appear in the admin employer list');
    console.log('PASS: pending profiles are hidden and pending login is blocked');
    console.log('PASS: admin approval enables login for both account types');
    console.log('PASS: avatar is saved and read back from the database');
    console.log('PASS: rejection revokes access from an existing session');
    console.log('PASS: OTP, duplicate-contact, invalid-image, and identity-tampering attempts are rejected');
  } finally {
    if (createdUserIds.length) {
      const result = await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
      console.log(`Cleaned up ${result.count} disposable test accounts.`);
    }
    await prisma.$disconnect();
  }
}

runTests().catch((error) => {
  console.error('Backend integration test failed:', error);
  process.exitCode = 1;
});
