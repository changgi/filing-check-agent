import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeFiling, deriveSignals, classifyDocument, normalizeApplicant, normalizeDocument,
  describeRequirements, STATE_MACHINE, RUNBOOK, ruleMatches, VERSION, AREA_TOL_PCT, AREA_BOUNDARY_PCT,
} from '../docs/engine/triage.js';
import { SCENARIOS } from '../docs/data/scenarios.js';
import { evaluate, predictionsFromResult } from '../docs/engine/evaluate.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);
const find = (r, docId) => r.findings.find((f) => f.docId === docId);
const quietClassOf = (r, docId) => find(r, docId).quietClass;

test('VERSION 은 1.0.0', () => {
  assert.equal(VERSION, '1.0.0');
});

test('상태 머신 — 9단계 파이프라인 + 승인/거절 종료 상태', () => {
  assert.equal(STATE_MACHINE.initial, 'ingested');
  assert.deepEqual(STATE_MACHINE.transitions.ingested, ['normalized']);
  assert.deepEqual(STATE_MACHINE.transitions.policy_checked, ['alert_pending', 'closed']);
  assert.deepEqual(STATE_MACHINE.transitions.alert_pending, ['approved', 'rejected']);
  assert.equal(STATE_MACHINE.states.length, 12);
});

test('런북 — 조용히 통과 Q1–Q8 · 알림 W1–W3 · 판단 갈림 G1', () => {
  assert.equal(RUNBOOK.filter((r) => r.kind === 'quiet').length, 8);
  assert.equal(RUNBOOK.filter((r) => r.kind === 'alert').length, 3);
  assert.equal(RUNBOOK.filter((r) => r.kind === 'gray').length, 1);
  assert.equal(RUNBOOK.length, 12);
});

test('면적 허용 오차 상수 — 2% / 경계 3%', () => {
  assert.equal(AREA_TOL_PCT, 2);
  assert.equal(AREA_BOUNDARY_PCT, 3);
});

test('정규화 — 신청자 기본값 · 서류 숫자 변환 · 수수료 구조', () => {
  const a = normalizeApplicant({ label: 'x' });
  assert.equal(a.feeExempt, false);
  assert.equal(a.area, 0);
  assert.equal(a.hasSeal, false);
  const d = normalizeDocument({ id: 'A1', title: 't', deadlineDays: '3', validUntilDays: '12', fee: { amount: '30000', paid: 'yes' } }, 0);
  assert.equal(d.deadlineDays, 3);
  assert.equal(d.validUntilDays, 12);
  assert.equal(d.fee.amount, 30000);
  assert.equal(d.fee.paid, false);
  assert.equal(d.submitted, true);
  const e = normalizeDocument({ title: 't' }, 1);
  assert.equal(e.id, 'A2');
  assert.equal(e.docType, '첨부서류');
  assert.equal(e.fee, null);
});

test('describeRequirements — 기한·대표자·날인·수수료·유효기간을 문장으로 (한국어/영어)', () => {
  const d = normalizeDocument(sc('F22').documents[1], 1);
  const ko = describeRequirements(d, 'ko');
  assert.ok(ko.some((x) => x.includes('접수 기한: D-8')));
  assert.ok(ko.some((x) => x.includes('유효기간: D-15')));
  const en = describeRequirements(d, 'en');
  assert.ok(en.some((x) => x.includes('Validity: D-15')));
  const fee = describeRequirements(normalizeDocument(sc('F14').documents[0], 0), 'ko');
  assert.ok(fee.some((x) => x.includes('수수료')));
  assert.ok(fee.some((x) => x.includes('미납')));
});

test('F01 — 상호 불일치 신청서 1건만 보완 필요, 나머지는 이상 없음·허용 오차', () => {
  const r = analyzeFiling(sc('F01'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').runbookId, 'W1');
  assert.equal(find(r, 'A1').detail.includes('상호 불일치'), true);
  assert.equal(quietClassOf(r, 'A2'), 'clean');
  assert.equal(quietClassOf(r, 'A3'), 'mismatch');
  assert.equal(quietClassOf(r, 'A4'), 'clean');
});

test('F02 — 대표자 성명 오기 1건, 도면 면적 31.6㎡ 는 허용 오차(1.3%)', () => {
  const r = analyzeFiling(sc('F02'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('대표자 불일치'), true);
  assert.equal(quietClassOf(r, 'A3'), 'mismatch');
});

test('F03 — 사업자등록번호 불일치 1건, 주소 표기 차이는 허용 오차, 직접 제출은 조용히', () => {
  const r = analyzeFiling(sc('F03'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('사업자등록번호 불일치'), true);
  assert.equal(quietClassOf(r, 'A3'), 'mismatch');
  assert.equal(quietClassOf(r, 'A4'), 'direct_only');
});

test('F04 — 면적 67.2㎡ vs 60㎡ (12%) 불일치 1건', () => {
  const r = analyzeFiling(sc('F04'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('면적 불일치'), true);
  assert.equal(quietClassOf(r, 'A4'), 'mismatch');
});

test('F05 — 면적 44.8㎡ vs 40㎡ (12%) 불일치 1건', () => {
  const r = analyzeFiling(sc('F05'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('44.8㎡'), true);
});

test('F06 — 면적 79㎡ vs 85㎡ (7.1%) 불일치 1건', () => {
  const r = analyzeFiling(sc('F06'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('79㎡'), true);
});

test('F07 — 유효기간 D+5 만료된 화재보험 확인서 1건', () => {
  const r = analyzeFiling(sc('F07'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('만료'), true);
});

test('F08 — 위생교육 수료증 유효기간 D-12 → 유효기간 임박(expiry, W3)', () => {
  const r = analyzeFiling(sc('F08'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'expiry');
  assert.equal(find(r, 'A1').runbookId, 'W3');
  assert.equal(quietClassOf(r, 'A4'), 'mismatch');
});

test('F09 — 위생교육 수료증 유효기간 D-25 → expiry, 직접 제출 도면은 조용히', () => {
  const r = analyzeFiling(sc('F09'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A2').reasonType, 'expiry');
  assert.equal(quietClassOf(r, 'A4'), 'direct_only');
});

test('F10 — 신청서 날인·서명 누락 1건', () => {
  const r = analyzeFiling(sc('F10'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A1').detail.includes('날인·서명 누락'), true);
});

test('F11 — 위임장 날인 누락 1건 (신청서는 이상 없음)', () => {
  const r = analyzeFiling(sc('F11'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A2').reasonType, 'supplement');
  assert.equal(quietClassOf(r, 'A1'), 'clean');
});

test('F12 — 옥외광고물 신고서 서명 누락 1건', () => {
  const r = analyzeFiling(sc('F12'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
});

test('F13 — 영업신고서 날인 누락 1건 (거절 시험용)', () => {
  const r = analyzeFiling(sc('F13'), { rules: [] });
  assert.equal(r.alerts.length, 1);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(quietClassOf(r, 'A4'), 'direct_only');
});

test('F14–F16 — 수수료 미납 1건씩 (4만 5,000원 · 3만원 · 3만원)', () => {
  for (const id of ['F14', 'F15', 'F16']) {
    const r = analyzeFiling(sc(id), { rules: [] });
    assert.equal(r.alerts.length, 1, id);
    assert.equal(find(r, 'A1').reasonType, 'supplement', id);
    assert.equal(find(r, 'A1').detail.includes('수수료'), true, id);
  }
});

test('F17–F20 — 필수 서류 미제출 1건씩, 임의 서류 누락은 조용히', () => {
  const f17 = analyzeFiling(sc('F17'), { rules: [] });
  assert.equal(find(f17, 'A2').reasonType, 'supplement');
  assert.equal(find(f17, 'A2').detail.includes('필수 서류'), true);
  const f18 = analyzeFiling(sc('F18'), { rules: [] });
  assert.equal(find(f18, 'A2').reasonType, 'supplement');
  assert.equal(quietClassOf(f18, 'A4'), 'missing');
  const f19 = analyzeFiling(sc('F19'), { rules: [] });
  assert.equal(find(f19, 'A2').reasonType, 'supplement');
  assert.equal(quietClassOf(f19, 'A4'), 'direct_only');
  const f20 = analyzeFiling(sc('F20'), { rules: [] });
  assert.equal(find(f20, 'A2').reasonType, 'supplement');
  assert.equal(quietClassOf(f20, 'A1'), 'missing');
});

test('F21 복합 — 보완 1 + 기한 임박 1 + 유효기간 확인(판단 갈림) 1 + 직접 제출 1', () => {
  const r = analyzeFiling(sc('F21'), { rules: [] });
  assert.equal(r.alerts.length, 3);
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A2').reasonType, 'deadline');
  assert.equal(find(r, 'A2').runbookId, 'W2');
  assert.equal(find(r, 'A3').reasonType, 'gray');
  assert.equal(find(r, 'A3').grayClass, 'expiry_check');
  assert.equal(find(r, 'A4').quietClass, 'direct_only');
  assert.equal(find(r, 'A3').title.includes('유효기간'), true);
});

test('F22 복합 — 대표자 불일치 보완 + 임대차계약서 유효기간 임박 expiry', () => {
  const r = analyzeFiling(sc('F22'), { rules: [] });
  assert.equal(find(r, 'A1').reasonType, 'supplement');
  assert.equal(find(r, 'A2').reasonType, 'expiry');
  assert.equal(quietClassOf(r, 'A4'), 'direct_only');
});

test('F23 복합 — 기한 임박(D-1) + 사업자등록번호 불일치, 이미 접수·기한 만료는 조용히', () => {
  const r = analyzeFiling(sc('F23'), { rules: [] });
  assert.equal(find(r, 'A1').reasonType, 'deadline');
  assert.equal(find(r, 'A2').reasonType, 'supplement');
  assert.equal(quietClassOf(r, 'A3'), 'already_filed');
  assert.equal(quietClassOf(r, 'A4'), 'expired');
});

test('F24–F25 조용한 시나리오 — 기한 만료 4건 / 직접 제출 전용 4건', () => {
  const a = analyzeFiling(sc('F24'), { rules: [] });
  assert.equal(a.alerts.length, 0);
  assert.ok(a.findings.every((f) => f.quietClass === 'expired'));
  const b = analyzeFiling(sc('F25'), { rules: [] });
  assert.equal(b.alerts.length, 0);
  assert.ok(b.findings.every((f) => f.quietClass === 'direct_only'));
});

test('F26–F28 조용한 시나리오 — 해당 없음·임의 누락·허용 오차·이상 없음 / 면제·이미 접수 / 기한 지남', () => {
  const a = analyzeFiling(sc('F26'), { rules: [] });
  assert.equal(a.alerts.length, 0);
  assert.deepEqual(a.findings.map((f) => f.quietClass), ['not_required', 'missing', 'mismatch', 'clean']);
  const b = analyzeFiling(sc('F27'), { rules: [] });
  assert.deepEqual(b.findings.map((f) => f.quietClass), ['already_filed', 'fee_exempt', 'mismatch', 'direct_only']);
  const c = analyzeFiling(sc('F28'), { rules: [] });
  assert.deepEqual(c.findings.map((f) => f.quietClass), ['expired', 'not_required', 'missing', 'fee_exempt']);
});

test('F29–F32 판단 갈림 — 면적 경계 2건 · 날인 확인 2건, 나머지는 조용히', () => {
  for (const id of ['F29', 'F30']) {
    const r = analyzeFiling(sc(id), { rules: [] });
    assert.equal(r.alerts.length, 1);
    assert.equal(r.alerts[0].grayClass, 'boundary');
  }
  for (const id of ['F31', 'F32']) {
    const r = analyzeFiling(sc(id), { rules: [] });
    assert.equal(r.alerts.length, 1);
    assert.equal(r.alerts[0].grayClass, 'seal_check');
  }
  assert.equal(quietClassOf(analyzeFiling(sc('F29'), { rules: [] }), 'A3'), 'expired');
  assert.equal(quietClassOf(analyzeFiling(sc('F31'), { rules: [] }), 'A2'), 'clean');
});

test('알림마다 보완·제출 카드 — 고칠 항목·마감·접수처·제출 전 확인이 붙는다', () => {
  const r = analyzeFiling(sc('F01'), { rules: [] });
  const f = find(r, 'A1');
  assert.ok(f.prepare);
  assert.equal(f.prepare.deadline, 'D-5');
  assert.ok(f.prepare.checklist.length >= 2);
  assert.ok(f.prepare.checklist[0].includes('무늬김밥'));
  assert.ok(f.prepare.applyTo.length > 0);
  assert.ok(f.prepare.verify.includes('제출 전 확인'));
  assert.equal(f.prepare.tentative, false);
  assert.ok(f.prepare.after.includes('자동 제출·자동 첨부 없음'));
});

test('판단 갈림 카드의 보완 카드는 제안(tentative) 표시를 단다', () => {
  const r = analyzeFiling(sc('F21'), { rules: [] });
  assert.equal(find(r, 'A3').prepare.tentative, true);
  assert.equal(find(r, 'A1').prepare.tentative, false);
});

test('trace — 9단계 도구 호출과 상태 전이 경로가 남는다', () => {
  const r = analyzeFiling(sc('F21'), { rules: [] });
  assert.equal(r.trace.length, 9);
  assert.deepEqual(r.trace.map((t) => t.tool), [
    'normalize_filing', 'parse_documents', 'match_profile', 'extract_signals', 'assess_deadlines',
    'match_runbook', 'classify_impact', 'apply_policy', 'escalate_hitl',
  ]);
  const alertFinding = find(r, 'A1');
  assert.equal(alertFinding.state, 'alert_pending');
  assert.deepEqual(alertFinding.states.slice(-2), ['policy_checked', 'alert_pending']);
  assert.equal(find(r, 'A4').state, 'closed');
});

test('priority — 보완·기한 임박은 high, 유효기간 임박은 medium, 조용히 통과·판단 갈림은 low', () => {
  const g21 = analyzeFiling(sc('F21'), { rules: [] });
  assert.equal(find(g21, 'A1').priority.level, 'high');
  assert.equal(find(g21, 'A2').priority.level, 'high');
  assert.equal(find(g21, 'A3').priority.level, 'low');
  assert.equal(find(g21, 'A4').priority.level, 'low');
  assert.equal(analyzeFiling(sc('F08'), { rules: [] }).alerts[0].priority.level, 'medium');
});

test('deriveSignals — 면적 경계·유효기간 확인·수수료 미납·날인 누락을 구조로 가른다', () => {
  const f29 = sc('F29');
  const s29 = deriveSignals(f29, normalizeDocument(f29.documents[0], 0));
  assert.equal(s29.eligible, true);
  assert.deepEqual(s29.grays.map((g) => g.grayClass), ['boundary']);
  const f21 = sc('F21');
  const s21 = deriveSignals(f21, normalizeDocument(f21.documents[2], 2));
  assert.deepEqual(s21.grays.map((g) => g.grayClass), ['expiry_check']);
  const s14 = deriveSignals(sc('F14'), normalizeDocument(sc('F14').documents[0], 0));
  assert.deepEqual(s14.fails.map((f) => f.axis), ['fee']);
  const s10 = deriveSignals(sc('F10'), normalizeDocument(sc('F10').documents[0], 0));
  assert.deepEqual(s10.fails.map((f) => f.axis), ['seal']);
  const s01 = deriveSignals(sc('F01'), normalizeDocument(sc('F01').documents[2], 2));
  assert.deepEqual(s01.tolerances.map((t) => t.axis), ['address']);
});

test('classifyDocument — 같은 서류도 언어에 따라 문장이 바뀐다', () => {
  const s = sc('F29');
  const d = normalizeDocument(s.documents[0], 0);
  const sig = deriveSignals(s, d);
  const cls = classifyDocument(s, d, sig, 'ko');
  assert.equal(cls.disposition, 'alert');
  assert.equal(cls.reasonType, 'gray');
  assert.ok(cls.title.includes('면적 허용 오차 경계'));
  const en = classifyDocument(s, d, sig, 'en');
  assert.ok(en.title.includes('Area difference near tolerance'));
  assert.ok(en.detail.includes('2.6%'));
});

test('영어 분석 — lang:"en" 이면 제목·설명·보완 카드가 영어로 나온다', () => {
  const r = analyzeFiling(sc('F21'), { rules: [], lang: 'en' });
  const f = find(r, 'A1');
  assert.ok(f.title.includes('Development Permit Application'));
  assert.ok(f.detail.includes('Fix this before you submit'));
  assert.ok(f.prepare.verify.includes('Pre-submit check'));
  assert.ok(r.trace[0].label.includes('Normalize'));
  assert.equal(r.alerts.length, 3);
});

test('학습 규칙 — grayClass 범위 규칙이 해당 판단 갈림만 조용히 내린다', () => {
  const f29 = analyzeFiling(sc('F29'), { rules: [] });
  const f = f29.alerts[0];
  const rule = { id: 'R-1', status: 'active', reasonText: '면적 경계는 알리지 않음', scope: { reasonType: 'gray', grayClass: 'boundary' } };
  assert.equal(ruleMatches(rule, f, 'F29'), true);
  assert.equal(ruleMatches(rule, { ...f, grayClass: 'seal_check' }, 'F29'), false);
  const after = analyzeFiling(sc('F29'), { rules: [rule] });
  assert.equal(after.alerts.length, 0);
  assert.equal(after.findings.find((x) => x.docId === 'A1').ruleId, 'R-1');
  assert.equal(after.findings.find((x) => x.docId === 'A1').state, 'closed');
  assert.equal(analyzeFiling(sc('F30'), { rules: [rule] }).alerts.length, 0);
  assert.equal(analyzeFiling(sc('F31'), { rules: [rule] }).alerts.length, 1);
  assert.equal(analyzeFiling(sc('F01'), { rules: [rule] }).alerts.length, 1);
});

test('면적 허용 오차 — 1.99% 이하는 허용, 2.1~3% 는 경계, 3% 초과는 보완', () => {
  const base = sc('F01');
  const mk = (area) => ({ ...base, mustFlag: [], documents: [{ ...base.documents[1], docArea: area }] });
  assert.equal(analyzeFiling(mk(45.9), { rules: [] }).findings[0].quietClass, 'mismatch'); // 2.0%
  assert.equal(analyzeFiling(mk(46.3), { rules: [] }).findings[0].grayClass, 'boundary'); // 2.9%
  assert.equal(analyzeFiling(mk(47), { rules: [] }).findings[0].reasonType, 'supplement'); // 4.4%
});

test('코퍼스 32개 시나리오 · 서류 128건 · 정답 알림 26건', () => {
  assert.equal(SCENARIOS.length, 32);
  assert.equal(SCENARIOS.reduce((a, s) => a + s.documents.length, 0), 128);
  assert.equal(SCENARIOS.reduce((a, s) => a + s.mustFlag.length, 0), 26);
});

test('기본 규칙 — 정답 알림 26건을 모두 잡고(미탐 0) 오탐은 5건(판단 갈림)', () => {
  let tp = 0, fp = 0, fn = 0;
  for (const s of SCENARIOS) {
    const ev = evaluate(predictionsFromResult(analyzeFiling(s, { rules: [] })), s.mustFlag);
    tp += ev.tp; fp += ev.fp; fn += ev.fn;
  }
  assert.equal(tp, 26);
  assert.equal(fp, 5);
  assert.equal(fn, 0);
});
