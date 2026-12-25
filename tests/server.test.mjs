import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8899;
const BASE = `http://127.0.0.1:${PORT}`;
let child;

async function waitUp() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE + '/api/health');
      if (r.ok) return;
    } catch { /* 아직 안 떴음 */ }
    await sleep(100);
  }
  throw new Error('server did not start');
}
const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
  return { status: r.status, body: await r.json() };
};

before(async () => {
  child = spawn(process.execPath, [join(ROOT, 'server', 'server.mjs')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: 'ignore' });
  await waitUp();
  await post('/api/reset');
});
after(() => { if (child) child.kill(); });

test('GET /api/health — ok·버전·시나리오 32·활성 규칙 2', async () => {
  const r = await fetch(BASE + '/api/health');
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.equal(j.service, 'filing-check-agent');
  assert.equal(j.scenarios, 32);
  assert.equal(j.activeRules, 2);
});

test('정적 파일 — / · /app/app.js · /app/styles.css · /reports/benchmark.js · /data/scenarios.js 200', async () => {
  for (const p of ['/', '/app/app.js', '/app/styles.css', '/reports/benchmark.js', '/data/scenarios.js']) {
    const r = await fetch(BASE + p);
    assert.equal(r.status, 200, p);
  }
  const bad = await fetch(BASE + '/..%2f..%2fpackage.json');
  assert.ok([403, 404].includes(bad.status));
});

test('GET /api/scenarios — 32개 시나리오·서류·정답', async () => {
  const r = await fetch(BASE + '/api/scenarios');
  const j = await r.json();
  assert.equal(j.count, 32);
  assert.equal(j.scenarios.length, 32);
  const f21 = j.scenarios.find((s) => s.id === 'F21');
  assert.equal(f21.mustFlag.length, 2);
  assert.equal(f21.documents.length, 4);
  assert.equal(f21.applicant.area, 110);
  const f29 = j.scenarios.find((s) => s.id === 'F29');
  assert.equal(f29.documents[0].docArea, 51.3);
});

test('POST /api/analyze — 시나리오와 ad hoc(프로필+서류) 모두', async () => {
  const a = await post('/api/analyze', { scenarioId: 'F21' });
  assert.equal(a.status, 200);
  assert.equal(a.body.alerts.length, 3);
  assert.equal(a.body.trace.length, 9);

  const b = await post('/api/analyze', {
    title: '직접 입력 검수',
    applicant: { label: '테스트', bizName: '테스트상회', ceo: '홍길동', bizNo: '123-45-67890', address: '세종특별자치시 한누리대로 1', area: 30, industry: '음식점', filingType: '영업신고' },
    documents: [
      { id: 'A1', title: '영업신고서', docType: '신청서', issuer: '세종시청 민원실', deadlineDays: 5 },
      { id: 'A2', title: '사업자등록증 사본', docType: '첨부서류', issuer: '국세청 홈택스', deadlineDays: 5, docBizNo: '123-45-67891' },
    ],
  });
  assert.equal(b.status, 200);
  assert.equal(b.body.alerts.length, 1);
  assert.equal(b.body.alerts[0].reasonType, 'supplement');
  assert.equal(b.body.findings.find((f) => f.docId === 'A2').reasonType, 'supplement');
  assert.equal(b.body.findings.find((f) => f.docId === 'A1').quietClass, 'clean');
});

test('POST /api/analyze?lang=en — 영어 제목·설명', async () => {
  const r = await fetch(BASE + '/api/analyze?lang=en', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scenarioId: 'F21' }) });
  const j = await r.json();
  assert.equal(j.lang, 'en');
  assert.ok(j.alerts[0].title.includes('Development Permit Application'));
  assert.ok(j.trace[0].label.includes('Normalize'));
});

test('POST /api/compare — 에이전트 vs Baseline 채점을 함께 돌려준다', async () => {
  const r = await post('/api/compare', { scenarioId: 'F21' });
  assert.equal(r.status, 200);
  assert.equal(r.body.agent.score.tp, 2);
  assert.equal(r.body.agent.score.fp, 1);
  assert.equal(r.body.baseline.score.tp, 2);
  assert.equal(r.body.baseline.score.fp, 2);
});

test('POST /api/decide — 승인은 보완·제출 목록에 담기만 하고(자동 제출 없음) 결정 기록을 남긴다', async () => {
  const r = await post('/api/decide', { scenarioId: 'F21', findingId: 'K-01', decision: 'approve' });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.decision, 'approve');
  assert.ok(r.body.message.includes('자동 제출 없음'));
  const rules = await (await fetch(BASE + '/api/rules')).json();
  assert.equal(rules.decisions.length, 1);
  assert.equal(rules.decisions[0].decision, 'approve');
});

test('POST /api/decide — 거절(expiry_check_ok)은 회귀시험을 통과해 새 규칙을 활성화한다', async () => {
  const r = await post('/api/decide', { scenarioId: 'F21', findingId: 'K-03', decision: 'reject', reasonCode: 'expiry_check_ok', reasonText: '유효기간 임박 확인은 알리지 않음' });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.validation.passed, true);
  assert.equal(r.body.validation.fpBefore, 1);
  assert.equal(r.body.validation.fpAfter, 0);
  assert.equal(r.body.rule.id, 'R-4');
  assert.equal(r.body.rule.status, 'active');
  const h = await (await fetch(BASE + '/api/health')).json();
  assert.equal(h.activeRules, 3);
});

test('POST /api/decide — 진짜 보완 알림 거절은 미탐으로 차단된다 (F13)', async () => {
  const r = await post('/api/decide', { scenarioId: 'F13', findingId: 'K-01', decision: 'reject', reasonCode: 'this_only' });
  assert.equal(r.status, 200);
  assert.equal(r.body.validation.passed, false);
  assert.equal(r.body.validation.misses, 1);
  assert.equal(r.body.rule.status, 'blocked');
  assert.equal(r.body.rule.id, 'R-5');
  assert.ok(r.body.message.includes('차단'));
});

test('POST /api/decide — 없는 findingId 는 404', async () => {
  const r = await post('/api/decide', { scenarioId: 'F21', findingId: 'K-99', decision: 'approve' });
  assert.equal(r.status, 404);
});

test('POST /api/reset — 학습 초기 상태(활성 2 · 차단 1 · 결정 0)로 되돌린다', async () => {
  const r = await post('/api/reset');
  assert.equal(r.status, 200);
  assert.equal(r.body.activeRules, 2);
  assert.equal(r.body.blocked, 1);
  const rules = await (await fetch(BASE + '/api/rules')).json();
  assert.equal(rules.decisions.length, 0);
});

test('알 수 없는 API 는 404', async () => {
  const r = await fetch(BASE + '/api/nope');
  assert.equal(r.status, 404);
});
