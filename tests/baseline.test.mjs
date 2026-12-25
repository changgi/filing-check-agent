import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baselineAnalyze, baselineKeywords, baselineText } from '../docs/engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline, round3 } from '../docs/engine/evaluate.js';
import { analyzeFiling } from '../docs/engine/triage.js';
import { SCENARIOS } from '../docs/data/scenarios.js';

const sc = (id) => SCENARIOS.find((s) => s.id === id);

test('baselineKeywords — 내 관심 키워드 + 신청서·증명서', () => {
  const keys = baselineKeywords(sc('F01'));
  assert.ok(keys.includes('휴게음식점'));
  assert.ok(keys.includes('분식'));
  assert.ok(keys.includes('신청서'));
  assert.ok(keys.includes('증명서'));
  assert.equal(baselineKeywords(sc('F01')).length, 5);
});

test('baselineText — 서류 제목과 기재 내용 줄을 합친다', () => {
  const t = baselineText(sc('F01').documents[0]);
  assert.ok(t.includes('식품영업신고서'));
  assert.ok(t.includes('접수처'));
});

test('Baseline — 기재 내용에 업종·관심 키워드가 보이면 자격을 가리지 않고 4건 모두 올린다 (F01)', () => {
  const out = baselineAnalyze(sc('F01'));
  assert.equal(out.flags.length, 4);
  assert.ok(out.flags.every((f) => f.reason === 'keyword_hit'));
  assert.deepEqual(out.flags.map((f) => f.docId), ['A1', 'A2', 'A3', 'A4']);
});

test('Baseline — 정답 1건은 맞히지만 나머지 3건도 오탐으로 올린다', () => {
  const ev = evaluate(predictionsFromBaseline(baselineAnalyze(sc('F01'))), sc('F01').mustFlag);
  assert.equal(ev.tp, 1);
  assert.equal(ev.fp, 3);
  assert.equal(ev.fn, 0);
});

test('Baseline — 관심 키워드가 없는 플레인 서류는 정답이어도 놓친다 (F04·F05·F06·F07·F10·F14·F17·F18·F19·F20)', () => {
  for (const id of ['F04', 'F05', 'F06', 'F07', 'F10', 'F14', 'F17', 'F18', 'F19', 'F20']) {
    const ev = evaluate(predictionsFromBaseline(baselineAnalyze(sc(id))), sc(id).mustFlag);
    assert.equal(ev.tp, 0, id);
    assert.equal(ev.fn, 1, id);
  }
});

test('Baseline — 기한이 지난 서류도 키워드가 보이면 후보로 올린다 (F24 전부 오탐)', () => {
  const out = baselineAnalyze(sc('F24'));
  assert.equal(out.flags.length, 4);
  const ev = evaluate(predictionsFromBaseline(out), sc('F24').mustFlag);
  assert.equal(ev.tp, 0);
  assert.equal(ev.fp, 4);
});

test('Baseline — 채점하면 미탐 10건을 놓치고 오탐 98건을 낸다', () => {
  let tp = 0, fp = 0, fn = 0;
  for (const s of SCENARIOS) {
    const ev = evaluate(predictionsFromBaseline(baselineAnalyze(s)), s.mustFlag);
    tp += ev.tp; fp += ev.fp; fn += ev.fn;
  }
  assert.equal(tp, 16);
  assert.equal(fp, 98);
  assert.equal(fn, 10);
});

test('evaluate — 정밀도·재현율·F1·오알람률 산식', () => {
  const r = evaluate([{ docId: 'A1', type: 'supplement' }, { docId: 'A2', type: 'gray' }], [{ doc: 'A1', type: 'supplement' }]);
  assert.equal(r.tp, 1);
  assert.equal(r.fp, 1);
  assert.equal(r.fn, 0);
  assert.equal(round3(r.precision), 0.5);
  assert.equal(r.recall, 1);
  assert.equal(round3(r.f1), 0.667);
  assert.equal(r.falseAlarmRate, 0.5);
});

test('evaluate — 같은 서류라도 알림 유형이 다르면 맞춘 것으로 세지 않는다', () => {
  const r = evaluate([{ docId: 'A1', type: 'supplement' }], [{ doc: 'A1', type: 'deadline' }]);
  assert.equal(r.tp, 0);
  assert.equal(r.fn, 1);
});

test('evaluate — baseline 의 any 유형은 서류만 같으면 맞춘다', () => {
  const r = evaluate([{ docId: 'A3', type: 'any' }], [{ doc: 'A3', type: 'expiry' }]);
  assert.equal(r.tp, 1);
});

test('evaluate — 정답이 없고 알림도 없으면 만점(정밀도 1·재현율 1)', () => {
  const r = evaluate([], []);
  assert.equal(r.tp, 0); assert.equal(r.fp, 0); assert.equal(r.fn, 0);
  assert.equal(r.precision, 1); assert.equal(r.recall, 1); assert.equal(r.f1, 1);
});

test('predictions — 에이전트 예측은 서류·알림 유형을 싣고, Baseline 예측은 any 유형', () => {
  const res = analyzeFiling(sc('F21'), { rules: [] });
  const preds = predictionsFromResult(res);
  assert.equal(preds.length, 3);
  assert.equal(preds[0].docId, 'A1');
  assert.equal(preds[0].type, 'supplement');
  assert.equal(preds[2].type, 'gray');
  const bp = predictionsFromBaseline(baselineAnalyze(sc('F21')));
  assert.equal(bp.length, 4);
  assert.ok(bp.every((p) => p.type === 'any'));
});

test('F21 — 에이전트가 Baseline 을 이긴다', () => {
  const s = sc('F21');
  const a = evaluate(predictionsFromResult(analyzeFiling(s, { rules: [] })), s.mustFlag);
  const b = evaluate(predictionsFromBaseline(baselineAnalyze(s)), s.mustFlag);
  assert.equal(a.tp, 2); assert.equal(a.fp, 1); assert.equal(a.fn, 0);
  assert.equal(b.tp, 2); assert.equal(b.fp, 2); assert.equal(b.fn, 0);
  assert.ok(a.f1 > b.f1);
});

test('F13 — 영업신고서 보완 알림 1건은 Baseline 도 잡는다', () => {
  const s = sc('F13');
  const a = evaluate(predictionsFromResult(analyzeFiling(s, { rules: [] })), s.mustFlag);
  const b = evaluate(predictionsFromBaseline(baselineAnalyze(s)), s.mustFlag);
  assert.equal(a.tp, 1);
  assert.equal(b.tp, 1);
  assert.equal(b.fp, 3);
});

test('F31 — Baseline 은 4건을 올려 오탐 3, 에이전트는 1건만 올려 오탐 0', () => {
  const s = sc('F31');
  const a = evaluate(predictionsFromResult(analyzeFiling(s, { rules: [] })), s.mustFlag);
  const b = evaluate(predictionsFromBaseline(baselineAnalyze(s)), s.mustFlag);
  assert.equal(a.tp, 0); assert.equal(a.fp, 1); assert.equal(a.fn, 0);
  assert.equal(b.tp, 0); assert.equal(b.fp, 4); assert.equal(b.fn, 0);
});
