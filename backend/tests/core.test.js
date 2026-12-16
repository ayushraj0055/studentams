import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateDistanceMeters, validateGpsPayload } from '../utils/geo.js';
import { computeMarkOutcome } from '../utils/grading.js';
import { createApp } from '../app.js';
import { setPool } from '../config/db.js';
import { signAuthToken } from '../middleware/auth.js';

test('calculateDistanceMeters computes accurate Haversine distance', () => {
  // Same point = 0m
  assert.equal(calculateDistanceMeters(12.9715987, 77.5945627, 12.9715987, 77.5945627), 0);

  // ~50m north
  const d = calculateDistanceMeters(12.9715987, 77.5945627, 12.972048, 77.5945627);
  assert.ok(d > 45 && d < 55, `Expected ~50m, got ${d}`);

  // ~500m away (outside 100m radius)
  const far = calculateDistanceMeters(12.9715987, 77.5945627, 12.9760987, 77.5945627);
  assert.ok(far > 490 && far < 510, `Expected ~500m, got ${far}`);
});

test('validateGpsPayload detects mock GPS, null-island, and teleportation spoofing', () => {
  const valid = validateGpsPayload({
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 15,
  });
  assert.equal(valid.valid, true);

  const nullIsland = validateGpsPayload({ latitude: 0, longitude: 0, accuracyMeters: 10 });
  assert.equal(nullIsland.valid, false);
  assert.equal(nullIsland.spoofSuspected, true);

  const zeroAcc = validateGpsPayload({ latitude: 12.9716, longitude: 77.5946, accuracyMeters: 0 });
  assert.equal(zeroAcc.valid, false);
  assert.equal(zeroAcc.spoofSuspected, true);

  const mocked = validateGpsPayload({
    latitude: 12.9716,
    longitude: 77.5946,
    accuracyMeters: 10,
    isMocked: true,
  });
  assert.equal(mocked.valid, false);
  assert.equal(mocked.spoofSuspected, true);

  const jump = validateGpsPayload({
    latitude: 13.5,
    longitude: 77.5946,
    accuracyMeters: 12,
    previousAttempt: {
      latitude: 12.9716,
      longitude: 77.5945,
      createdAt: new Date(Date.now() - 10_000).toISOString(),
    },
  });
  assert.equal(jump.valid, false);
  assert.equal(jump.spoofSuspected, true);
});

test('computeMarkOutcome calculates total, percentage, grade, and pass/fail', () => {
  const high = computeMarkOutcome({ internalMarks: 38, externalMarks: 54 });
  assert.equal(high.totalMarks, 92);
  assert.equal(high.grade, 'O');
  assert.equal(high.resultStatus, 'PASS');

  const fail = computeMarkOutcome({ internalMarks: 12, externalMarks: 22, passingMarks: 40 });
  assert.equal(fail.totalMarks, 34);
  assert.equal(fail.grade, 'F');
  assert.equal(fail.resultStatus, 'FAIL');

  const absent = computeMarkOutcome({ internalMarks: 30, externalMarks: 0, isAbsent: true });
  assert.equal(absent.grade, 'AB');
  assert.equal(absent.resultStatus, 'ABSENT');
});

test('RBAC prevents student from accessing admin endpoints or marking attendance for others', async () => {
  // Inject a minimal mock pool for HTTP route testing
  setPool({
    async execute(sql) {
      if (sql.includes('FROM users u')) {
        return [
          [
            {
              id: 5,
              email: 'aarav.patel@studentams.edu',
              full_name: 'Aarav Patel',
              role: 'STUDENT',
              phone: '+91-98200-30001',
              is_active: 1,
              student_id: 1,
              roll_number: 'CSE24A001',
              student_department_id: 1,
              student_course_id: 1,
              student_semester_id: 1,
              student_section_id: 1,
            },
          ],
        ];
      }
      if (sql.includes('FROM attendance_sessions s')) {
        return [
          [
            {
              id: 4,
              department_id: 1,
              semester_id: 1,
              section_id: 1,
              subject_id: 1,
              faculty_id: 1,
              session_date: '2026-12-15',
              campus_latitude: 12.9715987,
              campus_longitude: 77.5945627,
              radius_meters: 100,
              campus_name: 'Main Academic Campus - Block A',
              status: 'ACTIVE',
              expires_at: new Date(Date.now() + 600_000).toISOString(),
              created_at: new Date().toISOString(),
            },
          ],
        ];
      }
      return [[]];
    },
  });

  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    const token = signAuthToken({
      id: 5,
      email: 'aarav.patel@studentams.edu',
      role: 'STUDENT',
      full_name: 'Aarav Patel',
    });

    // Student blocked from admin dashboard
    const adminRes = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(adminRes.status, 403);

    // Student blocked from publishing marks
    const marksPubRes = await fetch(`${baseUrl}/marks/publish`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ examinationId: 1 }),
    });
    assert.equal(marksPubRes.status, 403);

    // Student outside 100m geofence is rejected by backend
    const outsideRes = await fetch(`${baseUrl}/attendance/mark`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 4,
        latitude: 12.98,
        longitude: 77.6,
        accuracyMeters: 15,
      }),
    });
    assert.equal(outsideRes.status, 403);
    const outsideBody = await outsideRes.json();
    assert.match(outsideBody.error, /outside the permitted attendance location/i);
  } finally {
    server.close();
  }
});
