import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/app.js';
import { memoryStore } from '../src/config/database.js';

function request(server, method, path, body = null) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: addr.port,
        path,
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

test('Backend API lifecycle: health, player registration, score validation & leaderboard', async () => {
  memoryStore.players.clear();
  memoryStore.scores.length = 0;
  memoryStore.levelProgress.clear();
  memoryStore.sessions.clear();
  const app = createApp({ serveStatic: false });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));

  try {
    const health = await request(server, 'GET', '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const reg = await request(server, 'POST', '/api/players/register', {
      playerId: 'cb_test_climber_01',
      displayName: 'Summit Tester',
    });
    assert.equal(reg.status, 200);
    assert.ok(reg.body.data.token);

    // Reject physically impossible score/time claims
    const cheatRes = await request(server, 'POST', '/api/scores', {
      playerId: 'cb_test_climber_01',
      displayName: 'Summit Tester',
      levelId: 1,
      score: 99999,
      completionTime: 25,
      perfectFlashes: 1,
      deaths: 0,
      stars: 3,
    });
    assert.equal(cheatRes.status, 400);

    // Valid score submission
    const validScore = await request(server, 'POST', '/api/scores', {
      playerId: 'cb_test_climber_01',
      displayName: 'Summit Tester',
      levelId: 1,
      score: 1850,
      completionTime: 32.4,
      perfectFlashes: 1,
      deaths: 0,
      stars: 3,
    });
    assert.equal(validScore.status, 201);
    assert.equal(validScore.body.data.player.totalScore, 1850);

    const lb = await request(server, 'GET', '/api/leaderboard/1');
    assert.equal(lb.status, 200);
    assert.equal(lb.body.data.entries[0].displayName, 'Summit Tester');

    // Renaming climber updates both overall and per-level leaderboard entries
    const rename = await request(server, 'POST', '/api/players/register', {
      playerId: 'cb_test_climber_01',
      displayName: 'Summit Renamed',
    });
    assert.equal(rename.status, 200);
    const lbRenamed = await request(server, 'GET', '/api/leaderboard/1');
    assert.equal(lbRenamed.body.data.entries[0].displayName, 'Summit Renamed');

    // Adding a second new climber shows both climbers in leaderboard
    await request(server, 'POST', '/api/scores', {
      playerId: 'cb_test_climber_02',
      displayName: 'New Challenger',
      levelId: 1,
      score: 1600,
      completionTime: 36.0,
      perfectFlashes: 1,
      deaths: 0,
      stars: 2,
    });
    const lbOverall = await request(server, 'GET', '/api/leaderboard');
    assert.equal(lbOverall.body.data.entries.length, 2);

    // Anyone who registers/starts playing (even 0 score) is also visible in overall leaderboard
    await request(server, 'POST', '/api/players/register', {
      playerId: 'cb_test_climber_03',
      displayName: 'Active Rookie',
    });
    const lbWithRookie = await request(server, 'GET', '/api/leaderboard');
    assert.equal(lbWithRookie.body.data.entries.length, 3);
    const rookie = lbWithRookie.body.data.entries.find((e) => e.displayName === 'Active Rookie');
    assert.ok(rookie);
    assert.equal(rookie.status, 'Exploring');
    const leader = lbWithRookie.body.data.entries[0];
    assert.equal(leader.status, 'In Progress');
    assert.equal(leader.perfectFlashes, 1);

    const sess = await request(server, 'POST', '/api/sessions/start', {
      playerId: 'cb_test_climber_01',
      levelId: 2,
    });
    assert.equal(sess.status, 201);
    assert.ok(sess.body.data.session.sessionId);

    const sessDone = await request(
      server,
      'PATCH',
      `/api/sessions/${sess.body.data.session.sessionId}`,
      { status: 'COMPLETED', flashesTriggered: 2 }
    );
    assert.equal(sessDone.status, 200);
    assert.equal(sessDone.body.data.session.status, 'COMPLETED');
    assert.equal(sessDone.body.data.session.flashesTriggered, 2);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
