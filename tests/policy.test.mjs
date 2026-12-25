import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes, nextRuleId } from '../docs/engine/policy.js';
import { analyzeFiling, ruleMatches } from '../docs/engine/triage.js';
import { SCENARIOS, LEARNING_EPISODES } from '../docs/data/scenarios.js';
import { evaluate, predictionsFromResult } from '../docs/engine/evaluate.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const fpOf = (rules) => SCENARIOS.reduce((a, s) => a + evaluate(predictionsFromResult(analyzeFiling(s, { rules })), s.mustFlag).fp, 0);
const fnOf = (rules) => SCENARIOS.reduce((a, s) => a + evaluate(predictionsFromResult(analyzeFiling(s, { rules })), s.mustFlag).fn, 0);

test('nextRuleId — 기존 번호 다음으로', () => {
  assert.equal(nextRuleId([]), 'R-1');
  assert.equal(nextRuleId([{ id: 'R-1' }, { id: 'R-3' }]), 'R-4');
});

test('buildRuleCandidate — boundary_ok 는 "면적 경계" 분류 전체 규칙으로', () => {
  const res = analyzeFiling(sc('F29'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A1');
  const rule = buildRuleCandidate(f, 'boundary_ok', '면적 경계는 알리지 않음', 'F29', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'boundary');
  assert.equal(rule.scope.exact, undefined);
  assert.equal(rule.effect, 'quiet');
  assert.equal(rule.status, 'pending');
});

test('buildRuleCandidate — seal_check_ok 는 "날인 확인" 분류 규칙으로', () => {
  const res = analyzeFiling(sc('F31'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A1');
  const rule = buildRuleCandidate(f, 'seal_check_ok', '', 'F31', []);
  assert.equal(rule.scope.grayClass, 'seal_check');
});

test('buildRuleCandidate — expiry_check_ok 는 "유효기간 임박 확인" 분류 규칙으로', () => {
  const res = analyzeFiling(sc('F21'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A3');
  const rule = buildRuleCandidate(f, 'expiry_check_ok', '', 'F21', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'expiry_check');
});

test('buildRuleCandidate — gray_ok 는 고른 알림의 판단 갈림 분류를 그대로 범위로 쓴다', () => {
  const res = analyzeFiling(sc('F30'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A1');
  const rule = buildRuleCandidate(f, 'gray_ok', '', 'F30', []);
  assert.equal(rule.scope.reasonType, 'gray');
  assert.equal(rule.scope.grayClass, 'boundary');
});

test('buildRuleCandidate — this_only 는 그 시나리오·그 서류 한 건에만 (quoteSq 포함)', () => {
  const res = analyzeFiling(sc('F21'), { rules: [] });
  const a1 = res.alerts.find((x) => x.docId === 'A1');
  const a2 = res.alerts.find((x) => x.docId === 'A2');
  const rule = buildRuleCandidate(a1, 'this_only', '', 'F21', []);
  assert.equal(rule.scope.exact, true);
  assert.equal(rule.scope.scenarioId, 'F21');
  assert.equal(rule.scope.docId, 'A1');
  assert.ok(rule.scope.quoteSq.length > 0);
  assert.equal(ruleMatches(rule, a1, 'F21'), true);
  assert.equal(ruleMatches(rule, a2, 'F21'), false);
  assert.equal(ruleMatches(rule, { ...a1 }, 'F22'), false);
});

test('validateCandidate — boundary_ok: 오탐 2건 감소(F29·F30), 미탐 0건 → 통과', () => {
  const res = analyzeFiling(sc('F29'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A1');
  const rule = buildRuleCandidate(f, 'boundary_ok', '', 'F29', []);
  const before = fpOf([]);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, true);
  assert.equal(v.fpBefore, before);
  assert.equal(v.fpAfter, before - 2);
  assert.equal(v.misses, 0);
  assert.equal(v.cases, 32);
  assert.equal(v.fpFixed.length, 2);
  assert.equal(v.fpFixed.map((x) => x.scenarioId).sort().join(','), 'F29,F30');
});

test('validateCandidate — seal_check_ok 는 오탐을 3→1 로 더 줄인다 (F31·F32)', () => {
  const f1 = analyzeFiling(sc('F29'), { rules: [] }).alerts.find((x) => x.docId === 'A1');
  const r1 = buildRuleCandidate(f1, 'boundary_ok', '', 'F29', []);
  assert.equal(validateCandidate(r1, SCENARIOS, []).passed, true);
  r1.status = 'active';
  const f2 = analyzeFiling(sc('F31'), { rules: [r1] }).alerts.find((x) => x.docId === 'A1');
  const r2 = buildRuleCandidate(f2, 'seal_check_ok', '', 'F31', [r1]);
  const v2 = validateCandidate(r2, SCENARIOS, [r1]);
  assert.equal(v2.passed, true);
  assert.equal(v2.fpBefore, 3);
  assert.equal(v2.fpAfter, 1);
  assert.equal(v2.misses, 0);
});

test('validateCandidate — 진짜 보완 알림을 이 한 건만 넘기려는 거절은 미탐 1건으로 차단', () => {
  const res = analyzeFiling(sc('F13'), { rules: [] });
  const f = res.alerts.find((x) => x.docId === 'A1');
  const rule = buildRuleCandidate(f, 'this_only', '', 'F13', []);
  const v = validateCandidate(rule, SCENARIOS, []);
  assert.equal(v.passed, false);
  assert.equal(v.misses, 1);
  assert.equal(v.missList.length, 1);
  assert.equal(v.missList[0].scenarioId, 'F13');
  assert.equal(v.missList[0].doc, 'A1');
  assert.ok(v.reason.includes('미탐 1건'));
});

test('validateCandidate — 고른 알림이 이미 다른 규칙에 덮여 조용해졌으면 통과 판정이 아니다', () => {
  const f1 = analyzeFiling(sc('F29'), { rules: [] }).alerts.find((x) => x.docId === 'A1');
  const r1 = buildRuleCandidate(f1, 'boundary_ok', '', 'F29', []);
  r1.status = 'active';
  const dup = { ...r1, id: 'R-2', scope: { reasonType: 'gray', grayClass: 'boundary' } };
  const v = validateCandidate(dup, SCENARIOS, [r1]);
  assert.equal(v.passed, false);
  assert.equal(v.fpReduced, 0);
  assert.ok(v.reason.includes('오탐 감소 없음'));
});

test('learnFromEpisodes — 스크립트 에피소드 3건: 2건 활성(R-1·R-2), 1건 차단(R-3)', () => {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  assert.equal(learned.activeRules.length, 2);
  assert.deepEqual(learned.activeRules.map((r) => r.id), ['R-1', 'R-2']);
  assert.equal(learned.log.length, 3);
  assert.deepEqual(learned.log.map((l) => l.accepted), [true, true, false]);
  assert.equal(learned.log[2].rule.id, 'R-3');
  assert.equal(learned.log[2].rule.status, 'blocked');
  assert.equal(learned.log[2].validation.misses, 1);
  assert.equal(learned.log[0].rule.scope.grayClass, 'boundary');
  assert.equal(learned.log[1].rule.scope.grayClass, 'seal_check');
});

test('학습 후 — 오탐 5→1, 미탐 0 유지 (FP 1, FN 0)', () => {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  assert.equal(fpOf([]), 5);
  assert.equal(fpOf(learned.activeRules), 1);
  assert.equal(fnOf(learned.activeRules), 0);
});

test('학습 후 남은 오탐 1건은 F21 의 유효기간 확인 — 다른 판단 갈림은 규칙이 닿지 않는다', () => {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const left = [];
  for (const s of SCENARIOS) {
    const res = analyzeFiling(s, { rules: learned.activeRules });
    for (const f of res.alerts) if (f.reasonType === 'gray') left.push(`${s.id}:${f.docId}:${f.grayClass || f.reasonType}`);
  }
  assert.deepEqual(left, ['F21:A3:expiry_check']);
});

test('화면 흐름 — F21 A3 를 expiry_check_ok 로 거절하면 R-4 활성(오탐 1→0), F13 A1 거절은 R-5 차단', () => {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const blocked = learned.log.filter((l) => l.rule && !l.accepted).map((l) => l.rule);
  const existing = [...learned.activeRules, ...blocked];
  const g21 = analyzeFiling(sc('F21'), { rules: learned.activeRules });
  const f = g21.alerts.find((x) => x.docId === 'A3');
  const r4 = buildRuleCandidate(f, 'expiry_check_ok', '', 'F21', existing);
  assert.equal(r4.id, 'R-4');
  const v4 = validateCandidate(r4, SCENARIOS, learned.activeRules);
  assert.equal(v4.passed, true);
  assert.equal(v4.fpBefore, 1);
  assert.equal(v4.fpAfter, 0);
  assert.equal(v4.misses, 0);
  r4.status = 'active';
  const after = analyzeFiling(sc('F21'), { rules: [...learned.activeRules, r4] });
  assert.equal(after.alerts.filter((x) => x.reasonType === 'gray').length, 0);

  const f13 = analyzeFiling(sc('F13'), { rules: learned.activeRules });
  const a1 = f13.alerts.find((x) => x.docId === 'A1');
  const r5 = buildRuleCandidate(a1, 'this_only', '', 'F13', [...existing, r4]);
  assert.equal(r5.id, 'R-5');
  const v5 = validateCandidate(r5, SCENARIOS, learned.activeRules);
  assert.equal(v5.passed, false);
  assert.equal(v5.misses, 1);
  assert.equal(r5.status, 'pending');
});
