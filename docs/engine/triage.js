// 서류 검수대 — 행정·인허가·신고 서류 사전 검수 에이전트 핵심 (브라우저·Node 공용, 의존성 0)
// 신청자/사업자 프로필 1명과 제출 서류 4건을 받아
// ① 접수 전에 사람이 손봐야 할 서류(보완 필요 · 기한 임박 · 첨부 유효기간 임박)만 근거·보완 카드와 함께 Alert
// ② 기한 만료·직접 제출 전용·해당 없음·임의 서류 누락·허용 오차 내 불일치·수수료 면제·이미 접수·이상 없음은 이유와 함께 Quiet(무음)
// ③ 면적 경계·유효기간 임박 확인·날인 확인 등 조건이 걸리는 서류는 판단 갈림으로 사람에게 묻는다
// 파이프라인의 판단 과정을 9단계 trace 로 남긴다. 보완·제출 결정은 사람 승인(HITL) 뒤에만 한다.

import { nfc, squeeze, digits, bizKey, clip, won } from './text.js';
import {
  REASON_LABELS, REASON_LABELS_EN, QUIET_LABELS, QUIET_LABELS_EN, GRAY_LABELS, GRAY_LABELS_EN,
  GRAY_REASONS, GRAY_REASONS_EN, QUIET_REASONS, QUIET_REASONS_EN,
} from './lexicon.js';

export const VERSION = '1.0.0';
export const AREA_TOL_PCT = 2;       // 면적 허용 오차 (%) — 이 안이면 조용히 통과
export const AREA_BOUNDARY_PCT = 3;  // 허용 오차 경계 상한 (%) — 2~3% 는 판단 갈림
export const EXPIRY_SOON_DAYS = 7;   // 이 안에 유효기간이 끝나면 판단 갈림
export const EXPIRY_ALERT_DAYS = 30; // 이 안에 끝나면 알림(유효기간 임박)

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const round = (x) => Math.round(x * 100) / 100;
const L = (lang, ko, en) => (lang === 'en' ? en : ko);

const DOCTYPE_LABELS = {
  신청서: 'Application form', 첨부서류: 'Attachment', 증명서: 'Certificate', 도면: 'Drawing',
  위임장: 'Power of attorney', 계약서: 'Contract', 영수증: 'Receipt', 견적서: 'Quotation', 확인서: 'Confirmation',
};
export function docTypeLabel(type, lang = 'ko') {
  return lang === 'en' ? (DOCTYPE_LABELS[type] || type) : type;
}

// ───────────────────────────── 상태 머신 ─────────────────────────────
// 서류 하나가 거치는 상태 전이. 파이프라인은 이 표에 있는 전이만 허용한다.

export const STATE_MACHINE = {
  initial: 'ingested',
  states: ['ingested', 'normalized', 'parsed', 'matched', 'signalized', 'scored', 'triaged', 'policy_checked', 'alert_pending', 'closed', 'approved', 'rejected'],
  transitions: {
    ingested: ['normalized'],
    normalized: ['parsed'],
    parsed: ['matched'],
    matched: ['signalized'],
    signalized: ['scored'],
    scored: ['triaged'],
    triaged: ['policy_checked'],
    policy_checked: ['alert_pending', 'closed'],
    alert_pending: ['approved', 'rejected'],
    closed: [],
    approved: [],
    rejected: [],
  },
};

function walkStates(steps) {
  let cur = STATE_MACHINE.initial;
  const path = [cur];
  for (const next of steps) {
    const allowed = STATE_MACHINE.transitions[cur] || [];
    if (!allowed.includes(next)) throw new Error(`invalid state transition ${cur} → ${next}`);
    cur = next;
    path.push(cur);
  }
  return path;
}

// ───────────────────────────── 런북 규칙표 ─────────────────────────────

export const RUNBOOK = [
  { id: 'Q1', kind: 'quiet', quietClass: 'expired', name: '기한 만료', when: '접수 기한이 지나 접수할 수 없음' },
  { id: 'Q2', kind: 'quiet', quietClass: 'direct_only', name: '직접 제출 전용', when: '방문·창구 직접 제출만 가능한 서류' },
  { id: 'Q3', kind: 'quiet', quietClass: 'not_required', name: '해당 없음', when: '이 신청 유형에 요구되지 않는 서류' },
  { id: 'Q4', kind: 'quiet', quietClass: 'missing', name: '임의 서류 누락', when: '임의(선택) 첨부 서류가 빠짐 — 반려 사유 아님' },
  { id: 'Q5', kind: 'quiet', quietClass: 'already_filed', name: '이미 접수·확인', when: '접수처에서 이미 확인·수리한 서류' },
  { id: 'Q6', kind: 'quiet', quietClass: 'fee_exempt', name: '수수료 면제 대상', when: '면제·감면 대상이라 미납이 문제가 아님' },
  { id: 'Q7', kind: 'quiet', quietClass: 'mismatch', name: '허용 오차 내 불일치', when: '표기 차이·반올림 등 반려 사유가 아닌 차이' },
  { id: 'Q8', kind: 'quiet', quietClass: 'clean', name: '검수 이상 없음', when: '기재·날인·수수료·유효기간 모두 맞음' },
  { id: 'W1', kind: 'alert', reasonType: 'supplement', name: '보완 필요', when: '필수 누락·불일치·날인 누락·수수료 미납·증명서 만료 — 반려 위험' },
  { id: 'W2', kind: 'alert', reasonType: 'deadline', name: '기한 임박(D-3 이내)', when: '이상 없음이지만 접수 기한이 3일 이내' },
  { id: 'W3', kind: 'alert', reasonType: 'expiry', name: '첨부 유효기간 임박(30일 이내)', when: '이상 없으나 첨부 유효기간이 30일 안에 끝남' },
  { id: 'G1', kind: 'gray', reasonType: 'gray', name: '판단 갈림', when: '면적 경계·유효기간 임박 확인·날인 확인 등 — 사람이 정함' },
];

const ALERT_RUNBOOK = { supplement: 'W1', deadline: 'W2', expiry: 'W3' };
const ALERT_HIGH = new Set(['supplement', 'deadline']);
const QUIET_RUNBOOK = { expired: 'Q1', direct_only: 'Q2', not_required: 'Q3', missing: 'Q4', already_filed: 'Q5', fee_exempt: 'Q6', mismatch: 'Q7', clean: 'Q8' };

// ───────────────────────────── 정규화 ─────────────────────────────

export function normalizeApplicant(a) {
  const x = a || {};
  const num = (v) => (v == null || v === '' ? null : Number(v));
  return {
    id: nfc(x.id || 'P1'),
    label: nfc(x.label || ''),
    labelEn: nfc(x.labelEn || ''),
    bizName: nfc(x.bizName || ''),
    ceo: nfc(x.ceo || ''),
    bizNo: nfc(x.bizNo || ''),
    address: nfc(x.address || ''),
    area: Number(x.area || 0),
    industry: nfc(x.industry || ''),
    industryEn: nfc(x.industryEn || x.industry || ''),
    filingType: nfc(x.filingType || ''),
    filingTypeEn: nfc(x.filingTypeEn || x.filingType || ''),
    hasSeal: x.hasSeal === true,
    feeExempt: x.feeExempt === true,
    interests: (Array.isArray(x.interests) ? x.interests : []).map((s) => nfc(s)),
  };
}

export function normalizeDocument(d, i) {
  const x = d || {};
  const num = (v) => (v == null || v === '' ? null : Number(v));
  const fee = x.fee && Number(x.fee.amount || 0) > 0 ? { amount: Number(x.fee.amount), paid: x.fee.paid === true } : null;
  return {
    id: nfc(x.id || `A${i + 1}`),
    title: nfc(x.title || ''),
    titleEn: nfc(x.titleEn || x.title || ''),
    docType: nfc(x.docType || '첨부서류'),
    docTypeEn: nfc(x.docTypeEn || DOCTYPE_LABELS[x.docType] || x.docType || 'Attachment'),
    issuer: nfc(x.issuer || ''),
    issuerEn: nfc(x.issuerEn || x.issuer || ''),
    deadlineDays: Number.isFinite(Number(x.deadlineDays)) ? Number(x.deadlineDays) : 0,
    submitted: x.submitted !== false,
    optional: x.optional === true,
    directOnly: x.directOnly === true,
    notRequired: x.notRequired === true,
    alreadyFiled: x.alreadyFiled === true,
    validUntilDays: num(x.validUntilDays),
    seal: x.seal == null ? null : nfc(x.seal),
    fee,
    docBizName: x.docBizName == null ? null : nfc(x.docBizName),
    docCeo: x.docCeo == null ? null : nfc(x.docCeo),
    docBizNo: x.docBizNo == null ? null : nfc(x.docBizNo),
    docAddress: x.docAddress == null ? null : nfc(x.docAddress),
    docArea: num(x.docArea),
    docIndustry: x.docIndustry == null ? null : nfc(x.docIndustry),
    summary: nfc(x.summary || ''),
    summaryEn: nfc(x.summaryEn || x.summary || ''),
    applyTo: nfc(x.applyTo || ''),
    applyToEn: nfc(x.applyToEn || x.applyTo || ''),
    caution: nfc(x.caution || ''),
    cautionEn: nfc(x.cautionEn || x.caution || ''),
    checklist: (Array.isArray(x.checklist) ? x.checklist : []).map(nfc),
    checklistEn: (Array.isArray(x.checklistEn) ? x.checklistEn : x.checklist || []).map(nfc),
    lines: (Array.isArray(x.lines) ? x.lines : []).map(nfc),
    linesEn: (Array.isArray(x.linesEn) ? x.linesEn : []).map(nfc),
  };
}

// ───────────────────────────── 서류 요건 문장 (화면·trace 공용) ─────────────────────────────

/** 서류의 기재·요건을 사람이 읽는 문장 목록으로 — lang 에 맞춰 한국어/영어 */
export function describeRequirements(doc, lang = 'ko') {
  const en = lang === 'en';
  const out = [];
  const dl = doc.deadlineDays >= 0 ? `D-${doc.deadlineDays}` : `D+${-doc.deadlineDays}`;
  out.push(en ? `Deadline: ${dl}` : `접수 기한: ${dl}`);
  out.push(en ? `Document: ${doc.docTypeEn} · ${doc.issuerEn}` : `문서: ${doc.docType} · 접수처 ${doc.issuer}`);
  if (!doc.submitted) out.push(en ? (doc.optional ? 'Optional — not submitted' : 'Required — not submitted') : (doc.optional ? '임의 첨부 — 미제출' : '필수 서류 — 미제출'));
  if (doc.docBizName != null) out.push(en ? `Business name: ${doc.docBizName}` : `기재 상호: ${doc.docBizName}`);
  if (doc.docCeo != null) out.push(en ? `Representative: ${doc.docCeo}` : `기재 대표자: ${doc.docCeo}`);
  if (doc.docBizNo != null) out.push(en ? `Biz no.: ${doc.docBizNo}` : `기재 사업자등록번호: ${doc.docBizNo}`);
  if (doc.docAddress != null) out.push(en ? `Address: ${doc.docAddress}` : `기재 주소: ${doc.docAddress}`);
  if (doc.docArea != null) out.push(en ? `Area: ${doc.docArea}㎡` : `기재 면적: ${doc.docArea}㎡`);
  if (doc.docIndustry != null) out.push(en ? `Industry: ${doc.docIndustry}` : `기재 업종: ${doc.docIndustry}`);
  if (doc.seal === 'ok') out.push(en ? 'Seal / signature: present' : '날인·서명: 확인');
  if (doc.seal === 'missing') out.push(en ? 'Seal / signature: missing' : '날인·서명: 누락');
  if (doc.seal === 'unclear') out.push(en ? 'Seal / signature: unclear' : '날인·서명: 확인 필요');
  if (doc.fee) out.push(en ? `Fee: ₩${doc.fee.amount.toLocaleString('en-US')} ${doc.fee.paid ? '(paid)' : '(unpaid)'}` : `수수료: ${won(doc.fee.amount)} ${doc.fee.paid ? '납부' : '미납'}`);
  if (doc.validUntilDays != null) out.push(en ? `Validity: ${doc.validUntilDays >= 0 ? `D-${doc.validUntilDays}` : `expired ${-doc.validUntilDays} days ago`}` : `유효기간: ${doc.validUntilDays >= 0 ? `D-${doc.validUntilDays}` : `D+${-doc.validUntilDays} 만료`}`);
  if (doc.directOnly) out.push(en ? 'In-person filing only' : '직접 제출(방문) 전용');
  if (doc.notRequired) out.push(en ? 'Not required for this filing' : '이 신청 유형에는 해당 없음');
  if (doc.alreadyFiled) out.push(en ? 'Already filed / confirmed' : '이미 접수·확인 완료');
  if (doc.optional) out.push(en ? 'Optional attachment' : '임의(선택) 첨부');
  return out;
}

// ───────────────────────────── 신호 추출 ─────────────────────────────
// 서류의 기재 내용과 신청자 프로필을 항목별로 맞대어 통과·불일치·허용 오차·확인 필요를 가른다.

export function deriveSignals(sc, doc) {
  const p = sc.applicant;
  const checks = [];
  const fails = [];
  const grays = [];
  const quies = [];
  const tolerances = [];

  const pass = (axis, ko, en) => checks.push({ axis, status: 'pass', detail: ko, detailEn: en });
  const fail = (axis, ko, en) => { fails.push({ axis, detail: ko, detailEn: en }); checks.push({ axis, status: 'fail', detail: ko, detailEn: en }); };
  const gray = (grayClass, ko, en) => { grays.push({ grayClass, detail: ko, detailEn: en }); checks.push({ axis: 'gray', grayClass, status: 'unknown', detail: ko, detailEn: en }); };
  const quietScope = (quietClass, ko, en) => { quies.push({ quietClass, detail: ko, detailEn: en }); checks.push({ axis: quietClass, status: 'skip', detail: ko, detailEn: en }); };
  const tolerance = (axis, ko, en) => { tolerances.push({ axis, detail: ko, detailEn: en }); checks.push({ axis, status: 'tolerance', detail: ko, detailEn: en }); };

  // ── 0) 검수 범위 밖(조용히 통과) 사유 — 나중에 우선 적용된다
  if (doc.deadlineDays < 0) {
    quietScope('expired', `접수 기한 D+${-doc.deadlineDays} 지남 — 접수 종료`, `Deadline passed ${-doc.deadlineDays} days ago — closed`);
  }
  if (doc.directOnly) {
    quietScope('direct_only', '직접 제출(방문) 전용 — 온라인 사전 검수 대상 아님', 'In-person filing only — outside online pre-check');
  }
  if (doc.notRequired) {
    quietScope('not_required', `${p.filingType} 신청에는 요구되지 않는 서류`, `Not required for a ${p.filingTypeEn} filing`);
  }
  if (doc.alreadyFiled) {
    quietScope('already_filed', '접수처 확인 완료 — 다시 검수하지 않음', 'Already confirmed by the agency — not re-checked');
  }

  // ── 1) 제출 여부
  if (!doc.submitted) {
    if (doc.optional) {
      quietScope('missing', `임의(선택) 첨부 "${doc.title}" 미제출 — 반려 사유 아님`, `Optional attachment "${doc.titleEn}" not submitted — not grounds for rejection`);
    } else {
      fail('missing', `필수 서류 "${doc.title}" 미제출`, `Required document "${doc.titleEn}" not submitted`);
    }
  }

  // ── 2) 기재 내용 ↔ 프로필 (제출된 서류만)
  if (doc.submitted) {
    if (doc.docBizName != null && squeeze(doc.docBizName)) {
      if (bizKey(doc.docBizName) === bizKey(p.bizName)) pass('identity', `상호 일치 — "${p.bizName}"`, `Business name matches — "${p.bizName}"`);
      else fail('identity', `상호 불일치 — 서류 "${doc.docBizName}" ≠ 등록 "${p.bizName}"`, `Business name mismatch — document "${doc.docBizName}" ≠ registered "${p.bizName}"`);
    }
    if (doc.docCeo != null && squeeze(doc.docCeo)) {
      if (squeeze(doc.docCeo) === squeeze(p.ceo)) pass('identity', `대표자 일치 — ${p.ceo}`, `Representative matches — ${p.ceo}`);
      else fail('identity', `대표자 불일치 — 서류 "${doc.docCeo}" ≠ 등록 "${p.ceo}"`, `Representative mismatch — document "${doc.docCeo}" ≠ registered "${p.ceo}"`);
    }
    if (doc.docBizNo != null && digits(doc.docBizNo)) {
      if (digits(doc.docBizNo) === digits(p.bizNo)) pass('identity', `사업자등록번호 일치 — ${p.bizNo}`, `Business number matches — ${p.bizNo}`);
      else fail('identity', `사업자등록번호 불일치 — 서류 ${doc.docBizNo} ≠ 등록 ${p.bizNo}`, `Business number mismatch — document ${doc.docBizNo} ≠ registered ${p.bizNo}`);
    }
    if (doc.docAddress != null && squeeze(doc.docAddress)) {
      const a = squeeze(doc.docAddress);
      const b = squeeze(p.address);
      if (a === b) pass('address', `주소 일치 — ${p.address}`, `Address matches — ${p.address}`);
      else if (a.includes(b) || b.includes(a)) tolerance('address', `주소 표기 차이 — "${doc.docAddress}" (등록 주소와 상세주소만 다름)`, `Address notation differs — "${doc.docAddress}" (same base address, different detail)`);
      else fail('address', `주소 불일치 — 서류 "${doc.docAddress}" ≠ 등록 "${p.address}"`, `Address mismatch — document "${doc.docAddress}" ≠ registered "${p.address}"`);
    }
    if (doc.docArea != null) {
      const pct = p.area ? (Math.abs(doc.docArea - p.area) / p.area) * 100 : 0;
      const pctTxt = `${Math.round(pct * 10) / 10}%`;
      if (pct === 0) pass('area', `면적 일치 — ${p.area}㎡`, `Area matches — ${p.area}㎡`);
      else if (pct <= AREA_TOL_PCT) tolerance('area', `면적 차이 ${pctTxt} — 허용 오차(±${AREA_TOL_PCT}%) 이내 (서류 ${doc.docArea}㎡ / 등록 ${p.area}㎡)`, `Area difference ${pctTxt} within ±${AREA_TOL_PCT}% tolerance (document ${doc.docArea}㎡ / registered ${p.area}㎡)`);
      else if (pct <= AREA_BOUNDARY_PCT) gray('boundary', `면적 차이 ${pctTxt} — 허용 오차 경계(${AREA_TOL_PCT}~${AREA_BOUNDARY_PCT}%) · 확인 필요 (서류 ${doc.docArea}㎡ / 등록 ${p.area}㎡)`, `Area difference ${pctTxt} — boundary of the ${AREA_TOL_PCT}–${AREA_BOUNDARY_PCT}% tolerance · needs a check (document ${doc.docArea}㎡ / registered ${p.area}㎡)`);
      else fail('area', `면적 불일치 ${pctTxt} — 서류 ${doc.docArea}㎡ ≠ 등록 ${p.area}㎡ (허용 오차 ±${AREA_TOL_PCT}% 초과)`, `Area mismatch ${pctTxt} — document ${doc.docArea}㎡ ≠ registered ${p.area}㎡ (over ±${AREA_TOL_PCT}% tolerance)`);
    }
    if (doc.docIndustry != null && squeeze(doc.docIndustry)) {
      if (squeeze(doc.docIndustry) === squeeze(p.industry)) pass('industry', `업종 일치 — ${p.industry}`, `Industry matches — ${p.industryEn}`);
      else fail('industry', `업종 불일치 — 서류 "${doc.docIndustry}" ≠ 등록 "${p.industry}"`, `Industry mismatch — document "${doc.docIndustry}" ≠ registered "${p.industryEn}"`);
    }

    // ── 3) 날인·서명
    if (doc.seal === 'ok') pass('seal', '날인·서명 확인', 'Seal / signature confirmed');
    else if (doc.seal === 'missing') fail('seal', `날인·서명 누락 — "${doc.title}" 에 서명·날인이 없습니다`, `Seal / signature missing — "${doc.titleEn}" is not signed or sealed`);
    else if (doc.seal === 'unclear') gray('seal_check', `날인·서명 확인 필요 — "${doc.title}" 의 날인이 흐리거나 대리 서명입니다`, `Seal check needed — "${doc.titleEn}" looks faint or signed by proxy`);

    // ── 4) 수수료
    if (doc.fee && doc.fee.amount > 0) {
      if (doc.fee.paid) pass('fee', `수수료 ${won(doc.fee.amount)} 납부 확인`, `Fee ₩${doc.fee.amount.toLocaleString('en-US')} paid`);
      else if (p.feeExempt) quietScope('fee_exempt', `수수료 ${won(doc.fee.amount)} 면제 대상 — 미납 문제 없음`, `Fee ₩${doc.fee.amount.toLocaleString('en-US')} — exempt, unpaid is fine`);
      else fail('fee', `수수료 ${won(doc.fee.amount)} 미납 — 납부 후 영수증을 첨부하세요`, `Fee ₩${doc.fee.amount.toLocaleString('en-US')} unpaid — pay and attach the receipt`);
    }

    // ── 5) 첨부 유효기간
    if (doc.validUntilDays != null) {
      const v = doc.validUntilDays;
      if (v < 0) fail('expiry', `유효기간 D+${-v} 만료 — 새로 발급받아야 합니다`, `Validity expired ${-v} days ago — reissue it`);
      else if (v <= EXPIRY_SOON_DAYS) gray('expiry_check', `유효기간 D-${v} — ${EXPIRY_SOON_DAYS}일 이내 만료 · 확인 필요`, `Validity D-${v} — expires within ${EXPIRY_SOON_DAYS} days · needs a check`);
      else if (v <= EXPIRY_ALERT_DAYS) pass('expiry', `유효기간 D-${v} — ${EXPIRY_ALERT_DAYS}일 이내 만료`, `Validity D-${v} — expires within ${EXPIRY_ALERT_DAYS} days`);
      else pass('expiry', `유효기간 D-${v}`, `Validity D-${v}`);
    }
  }

  const nearExpiry = doc.validUntilDays != null && doc.validUntilDays > EXPIRY_SOON_DAYS && doc.validUntilDays <= EXPIRY_ALERT_DAYS;
  const scoped = quies.length > 0;
  const blockedByScope = scoped;
  const hasFail = !blockedByScope && fails.length > 0;
  const hasGray = !blockedByScope && !hasFail && grays.length > 0;

  let reasonType = null;
  if (!blockedByScope && !hasFail && !hasGray) {
    if (doc.deadlineDays <= 3) reasonType = 'deadline';
    else if (nearExpiry) reasonType = 'expiry';
  }
  const cleanQuiet = !blockedByScope && !hasFail && !hasGray && !reasonType;
  if (cleanQuiet) {
    if (tolerances.length) quies.push({ quietClass: 'mismatch', detail: tolerances[0].detail, detailEn: tolerances[0].detailEn });
    else quies.push({ quietClass: 'clean', detail: '검수 이상 없음 — 그대로 제출할 수 있습니다', detailEn: 'No issues found — ready to submit' });
  }

  return {
    checks, fails, grays, quies, tolerances, nearExpiry,
    eligible: !blockedByScope && !fails.length,
    reasonType,
    deadline: { daysLeft: doc.deadlineDays, closed: doc.deadlineDays < 0, urgent: doc.deadlineDays >= 0 && doc.deadlineDays <= 3 },
    validUntil: doc.validUntilDays,
  };
}

// ───────────────────────────── 서류 분류 ─────────────────────────────

/**
 * 서류 하나를 런북(Q1..Q8 → W1..W3 → G1)에 태워 disposition·분류·설명을 정한다.
 * @returns {{disposition:'quiet'|'alert', reasonType:string|null, quietClass:string|null, grayClass:string|null, runbookId:string, confidence:string|null, detail:string, title:string}}
 */
export function classifyDocument(sc, doc, sig, lang = 'ko') {
  const s = sig || deriveSignals(sc, doc);
  const en = lang === 'en';
  const tr = en ? doc.titleEn : doc.title;

  const A = (reasonType, detail) => {
    const runbookId = ALERT_RUNBOOK[reasonType];
    const label = en ? REASON_LABELS_EN[reasonType] : REASON_LABELS[reasonType];
    return {
      disposition: 'alert', reasonType, quietClass: null, grayClass: null, runbookId, confidence: 'high', detail,
      title: `${tr} — ${label}`,
    };
  };
  const G = (grayClass, detail) => ({
    disposition: 'alert', reasonType: 'gray', quietClass: null, grayClass, runbookId: 'G1', confidence: 'low', detail,
    title: `${tr} — ${en ? GRAY_LABELS_EN[grayClass] || grayClass : GRAY_LABELS[grayClass] || grayClass}`,
  });
  const Q = (quietClass, detail) => ({
    disposition: 'quiet', reasonType: null, quietClass, grayClass: null, runbookId: QUIET_RUNBOOK[quietClass], confidence: null, detail,
    title: `${tr} — ${en ? QUIET_LABELS_EN[quietClass] || quietClass : QUIET_LABELS[quietClass] || quietClass}`,
  });

  // 1) 검수 범위 밖(기한 만료·직접 제출·해당 없음·임의 누락·이미 접수·수수료 면제) — 조용히 통과
  if (s.quies.length) {
    const q = s.quies[0];
    const reason = en ? QUIET_REASONS_EN[q.quietClass] : QUIET_REASONS[q.quietClass];
    const detail = en ? `${doc.titleEn} — ${q.detailEn} · ${reason}` : `${doc.title} — ${q.detail} · ${reason}`;
    return Q(q.quietClass, detail);
  }

  // 2) 보완 필요 — 반려 위험
  if (s.fails.length) {
    const f = s.fails[0];
    const detail = en
      ? `${doc.titleEn} — ${f.detailEn}. Fix this before you submit — otherwise the agency will ask for a correction or reject it.`
      : `${doc.title} — ${f.detail}. 접수 전에 보완하지 않으면 보완 요청·반려 대상입니다.`;
    return A('supplement', detail);
  }

  // 3) 판단 갈림
  if (s.grays.length) {
    const g = s.grays[0];
    return G(g.grayClass, en ? `${doc.titleEn} — ${g.detailEn}` : `${doc.title} — ${g.detail}`);
  }

  // 4) 기한 임박 · 첨부 유효기간 임박
  const d = doc.deadlineDays;
  if (s.reasonType === 'deadline') {
    return A('deadline', en
      ? `${doc.titleEn} — no issues found, but the filing deadline is ${d === 0 ? 'today' : `${d} day(s) away`} (D-${d}). Submit today.`
      : `${doc.title} — 검수 이상 없음. 접수 기한이 ${d === 0 ? '오늘' : `${d}일 남았습니다`}(D-${d}). 오늘 접수하세요.`);
  }
  if (s.reasonType === 'expiry') {
    return A('expiry', en
      ? `${doc.titleEn} — no issues found, but its validity ends in ${doc.validUntilDays} day(s) (D-${doc.validUntilDays}). Submit before it expires.`
      : `${doc.title} — 검수 이상 없으나 첨부 유효기간이 ${doc.validUntilDays}일 남았습니다(D-${doc.validUntilDays}). 그 전에 접수하세요.`);
  }

  // 5) 허용 오차 내 불일치 · 이상 없음 — 조용히 통과 (deriveSignals 가 quies 에 넣어 두었지만 여기 도달하면 방어적으로 처리)
  if (s.tolerances.length) {
    const t = s.tolerances[0];
    return Q('mismatch', en ? `${doc.titleEn} — ${t.detailEn} · ${QUIET_REASONS_EN.mismatch}` : `${doc.title} — ${t.detail} · ${QUIET_REASONS.mismatch}`);
  }
  return Q('clean', en ? `${doc.titleEn} — ${QUIET_REASONS_EN.clean}` : `${doc.title} — ${QUIET_REASONS.clean}`);
}

export function priorityOf(sc, doc, sig, cls, lang = 'ko') {
  const en = lang === 'en';
  const reasons = [];
  let level = 'low';
  if (cls.disposition === 'alert' && cls.reasonType !== 'gray') {
    level = ALERT_HIGH.has(cls.reasonType) ? 'high' : 'medium';
    reasons.push(en
      ? `${REASON_LABELS_EN[cls.reasonType] || cls.reasonType} — filing check`
      : `${REASON_LABELS[cls.reasonType] || cls.reasonType} — 서류 검수 결과`);
  } else if (cls.reasonType === 'gray') {
    reasons.push(en ? (GRAY_LABELS_EN[cls.grayClass] || cls.grayClass) : (GRAY_LABELS[cls.grayClass] || cls.grayClass));
  } else {
    reasons.push(en ? (QUIET_LABELS_EN[cls.quietClass] || cls.quietClass) : (QUIET_LABELS[cls.quietClass] || cls.quietClass));
  }
  return { level, reasons };
}

// ───────────────────────────── 보완·제출 카드 ─────────────────────────────
// 승인하면 사람이 손으로 보완·제출할 고칠 항목·마감·접수처를 만든다 — 자동 제출·자동 첨부는 하지 않는다

export function buildPrepare(doc, reasonType, lang = 'ko') {
  const en = lang === 'en';
  const deadline = doc.deadlineDays >= 0 ? `D-${doc.deadlineDays}` : `D+${-doc.deadlineDays}`;
  const checklist = (en ? doc.checklistEn : doc.checklist).length
    ? (en ? doc.checklistEn : doc.checklist)
    : [en ? 'Re-check the document against the agency notice' : '접수처 안내문과 서류를 다시 대조'];
  const note = en
    ? (doc.cautionEn || 'Double-check the notice for required documents and the exact filing time.')
    : (doc.caution || '접수처 안내에서 제출 서류와 접수 마감 시각을 다시 확인하세요.');
  const tentative = reasonType === 'gray';
  return {
    docId: doc.id,
    deadline,
    daysLeft: doc.deadlineDays,
    summary: en ? doc.summaryEn : doc.summary,
    checklist,
    applyTo: en ? doc.applyToEn : doc.applyTo,
    before: en ? 'Now: not fixed yet' : '지금: 아직 보완하지 않음',
    after: en ? 'On approval: added to your correction list — no auto-submission, no auto-attach' : '승인하면 "보완·제출 목록"에 담김 — 자동 제출·자동 첨부 없음',
    note,
    verify: en ? 'Pre-submit check — seal, attachments, fee receipt, validity' : '제출 전 확인 — 날인 · 첨부 · 수수료 영수증 · 유효기간',
    tentative,
  };
}

// ───────────────────────────── 규칙 매칭 ─────────────────────────────

export function ruleMatches(rule, finding, scenarioId) {
  const s = rule.scope || {};
  if (s.scenarioId && s.scenarioId !== scenarioId) return false;
  if (s.reasonType && s.reasonType !== finding.reasonType) return false;
  if (s.grayClass && s.grayClass !== (finding.grayClass || null)) return false;
  if (s.docId && s.docId !== finding.docId) return false;
  if (s.quoteSq && squeeze(finding.quote || '') !== s.quoteSq) return false;
  return true;
}

// ───────────────────────────── 메인 ─────────────────────────────

export function analyzeFiling(input, opts = {}) {
  const lang = opts.lang === 'en' ? 'en' : 'ko';
  const en = lang === 'en';
  const started = now();
  const src = input || {};
  const id = src.id || 'adhoc';
  const title = en ? (src.titleEn || src.title || '') : (src.title || '');
  const rules = (opts.rules || []).filter((r) => r && r.status !== 'blocked');
  const trace = [];
  let seq = 0;
  const step = (tool, label, detail, data, ms) => {
    trace.push({ seq: ++seq, tool, label, detail, data, ms: round(ms || 0) });
  };

  // 1) 신청자 프로필·서류 정규화
  const t = now();
  const applicant = normalizeApplicant(src.applicant || {});
  const documents = (Array.isArray(src.documents) ? src.documents : []).map(normalizeDocument);
  const sc = { id, title, applicant, documents, mustFlag: src.mustFlag || [], lang };
  const profileLabel = en ? (applicant.labelEn || applicant.label) : applicant.label;
  {
    const kinds = {};
    documents.forEach((d) => { kinds[d.docType] = (kinds[d.docType] || 0) + 1; });
    step('normalize_filing', en ? 'Normalize the applicant profile & documents' : '신청자 프로필·서류 정규화',
      en
        ? `${profileLabel} · ${applicant.filingTypeEn} · ${applicant.bizName} / ${applicant.ceo} / ${applicant.bizNo} · area ${applicant.area}㎡ · ${documents.length} documents`
        : `${profileLabel} · ${applicant.filingType} · ${applicant.bizName} / ${applicant.ceo} / ${applicant.bizNo} · 면적 ${applicant.area}㎡ — 서류 ${documents.length}건`,
      {
        applicant: {
          id: applicant.id, label: profileLabel, bizName: applicant.bizName, ceo: applicant.ceo, bizNo: applicant.bizNo,
          address: applicant.address, area: applicant.area, industry: applicant.industry, filingType: applicant.filingType,
          hasSeal: applicant.hasSeal, feeExempt: applicant.feeExempt,
        },
        documents: documents.map((d) => ({ id: d.id, title: en ? d.titleEn : d.title, docType: d.docType, issuer: en ? d.issuerEn : d.issuer, deadlineDays: d.deadlineDays, submitted: d.submitted })),
        byDocType: kinds,
      }, now() - t);
  }

  // 2) 서류 → 기재·요건 파싱
  const requirementsById = {};
  {
    const t2 = now();
    let reqCount = 0;
    const rows = documents.map((d) => {
      const reqs = describeRequirements(d, lang);
      requirementsById[d.id] = reqs;
      reqCount += reqs.length;
      return { docId: d.id, title: en ? d.titleEn : d.title, requirements: reqs };
    });
    step('parse_documents', en ? 'Parse documents into checkable fields' : '서류 → 기재·요건 파싱',
      en
        ? `${documents.length} documents → ${reqCount} checks (identity · address · area · industry · seal · fee · validity · deadline)`
        : `서류 ${documents.length}건 → 검수 항목 ${reqCount}개 (상호 · 대표자 · 사업자번호 · 주소 · 면적 · 업종 · 날인 · 수수료 · 유효기간 · 기한)`,
      { documents: rows, total: reqCount }, now() - t2);
  }

  // 3) 기재 ↔ 프로필 대조
  const signals = documents.map((doc) => deriveSignals(sc, doc));
  {
    const t3 = now();
    const rows = documents.map((d, i) => {
      const s = signals[i];
      const pass = s.checks.filter((c) => c.status === 'pass').length;
      const fail = s.checks.filter((c) => c.status === 'fail').length;
      const unknown = s.checks.filter((c) => c.status === 'unknown').length;
      const tolerance = s.checks.filter((c) => c.status === 'tolerance').length;
      const skip = s.checks.filter((c) => c.status === 'skip').length;
      return {
        docId: d.id, title: en ? d.titleEn : d.title,
        pass, fail, unknown, tolerance, skip,
        checks: s.checks.map((c) => ({ axis: c.axis, status: c.status, detail: en ? c.detailEn : c.detail })),
      };
    });
    const totals = rows.reduce((acc, r) => { acc.pass += r.pass; acc.fail += r.fail; acc.unknown += r.unknown; acc.tolerance += r.tolerance; acc.skip += r.skip; return acc; }, { pass: 0, fail: 0, unknown: 0, tolerance: 0, skip: 0 });
    step('match_profile', en ? 'Match document fields against the profile' : '기재 내용 ↔ 프로필 대조',
      en
        ? `${totals.pass} passed · ${totals.fail} failed · ${totals.unknown} need a check · ${totals.tolerance} within tolerance · ${totals.skip} out of scope — across ${documents.length} documents`
        : `항목 ${totals.pass + totals.fail + totals.unknown + totals.tolerance + totals.skip}개 중 통과 ${totals.pass} · 불일치 ${totals.fail} · 확인 필요 ${totals.unknown} · 허용 오차 ${totals.tolerance} · 검수 범위 밖 ${totals.skip}`,
      { documents: rows, totals }, now() - t3);
  }

  // 4) 조건 시그널 추출
  {
    const t4 = now();
    const rows = documents.map((d, i) => {
      const s = signals[i];
      return {
        docId: d.id, title: en ? d.titleEn : d.title,
        eligible: s.eligible,
        failAxes: s.fails.map((f) => f.axis),
        toleranceAxes: s.tolerances.map((f) => f.axis),
        grayClasses: s.grays.map((g) => g.grayClass),
        quietClasses: s.quies.map((q) => q.quietClass),
        nearExpiry: s.nearExpiry,
        deadlineDays: d.deadlineDays,
        closed: d.deadlineDays < 0,
      };
    });
    const count = (fn) => rows.filter(fn).length;
    step('extract_signals', en ? 'Extract filing signals' : '조건 시그널 추출',
      en
        ? `no issues ${count((r) => r.eligible && !r.grayClasses.length)} · needs review ${count((r) => r.eligible && r.grayClasses.length)} · needs correction ${count((r) => r.failAxes.length)} · out of scope ${count((r) => r.quietClasses.length)} · closing soon ${count((r) => r.eligible && !r.grayClasses.length && r.deadlineDays >= 0 && r.deadlineDays <= 3)} · expiring soon ${count((r) => r.nearExpiry)}`
        : `이상 없음 ${count((r) => r.eligible && !r.grayClasses.length)} · 판단 갈림 후보 ${count((r) => r.eligible && r.grayClasses.length)} · 보완 필요 ${count((r) => r.failAxes.length)} · 검수 범위 밖 ${count((r) => r.quietClasses.length)} · 기한 임박 ${count((r) => r.eligible && !r.grayClasses.length && r.deadlineDays >= 0 && r.deadlineDays <= 3)} · 유효기간 임박 ${count((r) => r.nearExpiry)}`,
      { signals: rows }, now() - t4);
  }

  // 5) 기한 · 유효기간 평가
  {
    const t5 = now();
    const buckets = { urgent: 0, open: 0, closed: 0 };
    for (const d of documents) {
      if (d.deadlineDays < 0) buckets.closed += 1;
      else if (d.deadlineDays <= 3) buckets.urgent += 1;
      else buckets.open += 1;
    }
    const expiringSoon = documents.filter((d, i) => signals[i].nearExpiry).length;
    const expiryCheck = signals.filter((s) => s.grays.some((g) => g.grayClass === 'expiry_check')).length;
    step('assess_deadlines', en ? 'Assess deadline & validity urgency' : '기한·유효기간 임박도 평가',
      en
        ? `closing within 3 days ${buckets.urgent} · open ${buckets.open} · closed ${buckets.closed} · attachment expiring within 30 days ${expiringSoon} · expiry check (7 days) ${expiryCheck}`
        : `기한 임박(D-3 이내) ${buckets.urgent}건 · 여유 ${buckets.open}건 · 기한 지남 ${buckets.closed}건 · 첨부 유효기간 임박(30일 이내) ${expiringSoon}건 · 유효기간 확인(7일 이내) ${expiryCheck}건`,
      {
        buckets,
        deadlines: documents.map((d) => ({ docId: d.id, title: en ? d.titleEn : d.title, deadlineDays: d.deadlineDays, validUntilDays: d.validUntilDays })),
      }, now() - t5);
  }

  // 6) 런북 매칭 → 7) Quiet vs Alert 분류
  const clsByDoc = documents.map((doc, i) => classifyDocument(sc, doc, signals[i], lang));
  const findings = [];
  let findingSeq = 0;
  {
    const t6 = now();
    const hits = [];
    documents.forEach((doc, i) => {
      const cls = clsByDoc[i];
      const s = signals[i];
      const isAlert = cls.disposition === 'alert';
      const path = walkStates(['normalized', 'parsed', 'matched', 'signalized', 'scored', 'triaged', 'policy_checked', isAlert ? 'alert_pending' : 'closed']);
      const pri = priorityOf(sc, doc, s, cls, lang);
      const f = {
        id: `K-${String(++findingSeq).padStart(2, '0')}`,
        docId: doc.id,
        docTitle: en ? doc.titleEn : doc.title,
        docType: doc.docType,
        issuer: en ? doc.issuerEn : doc.issuer,
        filingType: en ? applicant.filingTypeEn : applicant.filingType,
        reasonType: isAlert ? cls.reasonType : null,
        grayClass: isAlert && cls.reasonType === 'gray' ? cls.grayClass : null,
        quietClass: isAlert ? null : cls.quietClass,
        runbookId: cls.runbookId,
        disposition: cls.disposition,
        confidence: cls.confidence,
        hitl: isAlert,
        decision: isAlert ? 'pending' : null,
        ruleId: null,
        quietReason: isAlert ? null : (en ? QUIET_REASONS_EN[cls.quietClass] : QUIET_REASONS[cls.quietClass]) || cls.quietClass,
        title: cls.title,
        detail: cls.detail,
        quote: `${doc.id} @ ${doc.title}`,
        prepare: null,
        priority: pri,
        evidence: {
          applicant: {
            id: applicant.id, label: profileLabel, bizName: applicant.bizName, ceo: applicant.ceo, bizNo: applicant.bizNo,
            address: applicant.address, area: applicant.area, industry: applicant.industry,
            filingType: applicant.filingType, hasSeal: applicant.hasSeal, feeExempt: applicant.feeExempt,
          },
          document: {
            id: doc.id, title: en ? doc.titleEn : doc.title, docType: doc.docType, docTypeEn: doc.docTypeEn,
            issuer: en ? doc.issuerEn : doc.issuer, deadlineDays: doc.deadlineDays, submitted: doc.submitted,
            optional: doc.optional, directOnly: doc.directOnly, notRequired: doc.notRequired, alreadyFiled: doc.alreadyFiled,
            validUntilDays: doc.validUntilDays, seal: doc.seal, fee: doc.fee,
            summary: en ? doc.summaryEn : doc.summary, applyTo: en ? doc.applyToEn : doc.applyTo,
            caution: en ? doc.cautionEn : doc.caution,
            lines: en ? doc.linesEn : doc.lines, checklist: en ? doc.checklistEn : doc.checklist,
          },
          requirements: requirementsById[doc.id] || [],
          checks: s.checks.map((c) => ({ axis: c.axis, status: c.status, detail: en ? c.detailEn : c.detail })),
          signals: {
            eligible: s.eligible,
            failAxes: s.fails.map((x) => x.axis),
            toleranceAxes: s.tolerances.map((x) => x.axis),
            grayClasses: s.grays.map((x) => x.grayClass),
            quietClasses: s.quies.map((x) => x.quietClass),
            nearExpiry: s.nearExpiry,
            deadlineDays: doc.deadlineDays,
          },
        },
        states: path,
        state: path[path.length - 1],
      };
      if (isAlert) f.prepare = buildPrepare(doc, f.reasonType, lang);
      findings.push(f);
      hits.push({ docId: doc.id, ruleId: cls.runbookId, disposition: cls.disposition, reasonType: f.reasonType, quietClass: f.quietClass, grayClass: f.grayClass });
    });
    const rc = {};
    hits.forEach((h) => { rc[h.ruleId] = (rc[h.ruleId] || 0) + 1; });
    step('match_runbook', en ? 'Match runbook rules' : '런북 규칙 매칭',
      en
        ? `${Object.keys(rc).length} of ${RUNBOOK.length} runbook rules hit — ${Object.entries(rc).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none'}`
        : `런북 ${RUNBOOK.length}종 중 ${Object.keys(rc).length}종 적중 — ${Object.entries(rc).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음'}`,
      { hits, runbook: RUNBOOK.map((r) => ({ id: r.id, name: r.name, kind: r.kind })) }, now() - t6);
  }
  {
    const t7 = now();
    const alerts = findings.filter((f) => f.disposition === 'alert');
    const quies = findings.filter((f) => f.disposition === 'quiet');
    const byReason = {};
    alerts.forEach((f) => { byReason[f.reasonType] = (byReason[f.reasonType] || 0) + 1; });
    const byQuiet = {};
    quies.forEach((f) => { byQuiet[f.quietClass] = (byQuiet[f.quietClass] || 0) + 1; });
    step('classify_impact', en ? 'Quiet vs Alert classification' : 'Quiet vs Alert 분류',
      en
        ? `alerts ${alerts.length} (high-confidence ${alerts.filter((f) => f.confidence === 'high').length} · needs review ${alerts.filter((f) => f.reasonType === 'gray').length}) · quiet ${quies.length} (${Object.entries(byQuiet).map(([k, v]) => `${QUIET_LABELS_EN[k] || k} ${v}`).join(' · ') || 'none'})`
        : `알림 후보 ${alerts.length}건(높은 확신 ${alerts.filter((f) => f.confidence === 'high').length} · 판단 갈림 ${alerts.filter((f) => f.reasonType === 'gray').length}) · 조용히 통과 ${quies.length}건(${Object.entries(byQuiet).map(([k, v]) => `${QUIET_LABELS[k] || k} ${v}`).join(' · ') || '없음'})`,
      {
        alerts: alerts.map((f) => ({ id: f.id, docId: f.docId, title: f.docTitle, reasonType: f.reasonType, grayClass: f.grayClass, runbookId: f.runbookId })),
        quiet: quies.map((f) => ({ id: f.id, docId: f.docId, title: f.docTitle, quietClass: f.quietClass, runbookId: f.runbookId })),
        byReason, byQuiet,
      }, now() - t7);
  }

  // 8) 학습 규칙 적용
  {
    const t8 = now();
    const hits = [];
    for (const f of findings) {
      if (f.disposition !== 'alert') continue;
      for (const rule of rules) {
        if (!ruleMatches(rule, f, id)) continue;
        f.disposition = 'quiet';
        f.ruleId = rule.id;
        f.hitl = false;
        f.decision = null;
        f.confidence = null;
        f.quietReason = en ? `Learned rule ${rule.id} — ${rule.reasonText}` : `학습 규칙 ${rule.id} — ${rule.reasonText}`;
        f.state = 'closed';
        f.states = walkStates(['normalized', 'parsed', 'matched', 'signalized', 'scored', 'triaged', 'policy_checked', 'closed']);
        hits.push({ findingId: f.id, docId: f.docId, ruleId: rule.id, reason: rule.reasonText, title: f.docTitle });
        break;
      }
    }
    const quietN = findings.filter((f) => f.disposition === 'quiet').length;
    step('apply_policy', en ? 'Apply learned rules' : '학습 규칙 적용',
      en
        ? `${hits.length} of ${rules.length} active rules applied — quiet ${quietN} · alerts left ${findings.length - quietN}`
        : `활성 규칙 ${rules.length}건 중 적용 ${hits.length}건 — 조용히 ${quietN} · 남은 알림 ${findings.length - quietN}`,
      { activeRules: rules.map((r) => ({ id: r.id, reason: r.reasonText, scope: r.scope })), hits }, now() - t8);
  }

  // 9) HITL 승인 요청 — 보완·제출 카드와 함께 사람에게
  const alerts = findings.filter((f) => f.disposition === 'alert');
  const quies = findings.filter((f) => f.disposition === 'quiet');
  {
    const t9 = now();
    const gray = alerts.filter((f) => f.reasonType === 'gray').length;
    step('escalate_hitl', en ? 'Escalate to human approval (HITL)' : '사람 승인 요청(HITL)',
      alerts.length
        ? (en
          ? `asking for approval on ${alerts.length} document(s) — high-confidence ${alerts.length - gray} · needs review ${gray} · correction cards ${alerts.filter((f) => f.prepare).length}`
          : `보완·제출 승인 요청 ${alerts.length}건 (높은 확신 ${alerts.length - gray} · 판단 갈림 ${gray} · 보완 카드 ${alerts.filter((f) => f.prepare).length})`)
        : (en ? 'Nothing to alert — no document needs action before filing' : '알림 없음 — 접수 전에 손볼 서류가 없습니다'),
      {
        pending: alerts.map((f) => ({
          id: f.id, docId: f.docId, title: f.title, reasonType: f.reasonType, confidence: f.confidence,
          deadline: f.prepare ? f.prepare.deadline : null, prepare: f.prepare,
        })),
        closed: quies.map((f) => ({ id: f.id, docId: f.docId, quietClass: f.quietClass, ruleId: f.ruleId })),
        applyNote: en
          ? 'Nothing is auto-submitted or auto-attached — only after a human approves a card does it go to the correction list'
          : '자동 제출·자동 첨부 없음 — 사람이 "보완·제출 승인"을 누른 서류만 보완·제출 목록에 담긴다',
      }, now() - t9);
  }

  const totalMs = now() - started;
  return {
    version: VERSION,
    lang,
    scenarioId: id,
    title,
    applicant: {
      id: applicant.id, label: profileLabel, bizName: applicant.bizName, ceo: applicant.ceo, bizNo: applicant.bizNo,
      address: applicant.address, area: applicant.area, industry: applicant.industry,
      filingType: applicant.filingType, hasSeal: applicant.hasSeal, feeExempt: applicant.feeExempt,
    },
    findings,
    alerts,
    quies,
    summary: {
      documents: documents.length,
      alerts: alerts.length,
      urgent: alerts.filter((f) => f.reasonType !== 'gray').length,
      gray: alerts.filter((f) => f.reasonType === 'gray').length,
      closed: quies.length,
      rulesApplied: findings.filter((f) => f.ruleId).length,
      cards: alerts.filter((f) => f.prepare).length,
    },
    trace,
    latencyMs: round(totalMs),
  };
}

export { REASON_LABELS, QUIET_LABELS, GRAY_LABELS, GRAY_REASONS };
