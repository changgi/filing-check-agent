// 서류 검수대 — 어휘 사전 (알림 유형 · 조용히 통과 사유 · 판단 갈림 분류 · 거절 사유)
// "조용히 통과" 와 "알림" 을 가르는 근거가 되는 이름표. 한국어·영어 두 벌.

/** 알림 유형 — 접수 전에 사람이 손봐야 하는 이유 */
export const REASON_LABELS = {
  supplement: '보완 필요',
  deadline: '기한 임박(D-3 이내)',
  expiry: '첨부 유효기간 임박(30일 이내)',
  gray: '판단 갈림',
};
export const REASON_LABELS_EN = {
  supplement: 'Needs correction',
  deadline: 'Closing soon (D-3)',
  expiry: 'Attachment expires soon (30 days)',
  gray: 'Needs review',
};

/** 조용히 통과시키는 이유 */
export const QUIET_LABELS = {
  expired: '기한 만료',
  direct_only: '직접 제출 전용',
  not_required: '해당 없음',
  missing: '임의 서류 누락',
  already_filed: '이미 접수·확인',
  fee_exempt: '수수료 면제 대상',
  mismatch: '허용 오차 내 불일치',
  clean: '검수 이상 없음',
};
export const QUIET_LABELS_EN = {
  expired: 'Deadline passed',
  direct_only: 'In-person filing only',
  not_required: 'Not required',
  missing: 'Optional document omitted',
  already_filed: 'Already filed / confirmed',
  fee_exempt: 'Fee exempt',
  mismatch: 'Within tolerance',
  clean: 'No issues found',
};

export const QUIET_REASONS = {
  expired: '접수 기한이 지나 지금은 접수할 수 없습니다',
  direct_only: '방문·창구 직접 제출 전용 서류라 온라인 사전 검수 대상이 아닙니다',
  not_required: '이 신청 유형에는 요구되지 않는 서류입니다',
  missing: '임의(선택) 첨부 서류가 빠졌지만 반려 사유가 아닙니다',
  already_filed: '접수처에서 이미 확인·수리된 서류입니다',
  fee_exempt: '수수료 면제·감면 대상이라 미납이 문제가 되지 않습니다',
  mismatch: '허용 오차(표기 차이·반올림) 안의 차이라 반려 사유가 아닙니다',
  clean: '기재 내용·날인·수수료·유효기간이 모두 맞습니다 — 그대로 제출할 수 있습니다',
};
export const QUIET_REASONS_EN = {
  expired: 'The filing deadline has passed — you can no longer submit',
  direct_only: 'This document must be filed in person at the counter, so it is outside online pre-check',
  not_required: 'This document is not required for this filing type',
  missing: 'An optional attachment is missing, but it is not grounds for rejection',
  already_filed: 'The agency has already received and confirmed this document',
  fee_exempt: 'You are exempt from the fee, so the unpaid fee is not a problem',
  mismatch: 'The difference is within tolerance (notation / rounding) — not grounds for rejection',
  clean: 'Details, seal, fee and validity all check out — ready to submit as is',
};

/** 판단이 갈리는 알림의 분류 */
export const GRAY_LABELS = {
  boundary: '면적 허용 오차 경계(2~3%) — 확인 필요',
  expiry_check: '첨부 유효기간 7일 이내 만료 — 확인 필요',
  seal_check: '날인·서명이 흐리거나 대리 서명 — 확인 필요',
  fee_check: '수수료 감면·면제 대상 여부 확인 필요',
  unclassified: '미분류 판단 갈림',
};
export const GRAY_LABELS_EN = {
  boundary: 'Area difference near tolerance (2–3%) — check',
  expiry_check: 'Attachment expires within 7 days — check',
  seal_check: 'Seal or signature is unclear / signed by proxy — check',
  fee_check: 'Check whether the fee is reduced or exempt',
  unclassified: 'Unclassified judgment call',
};

export const GRAY_REASONS = {
  boundary: '면적 차이가 허용 오차(2%)를 살짝 넘었습니다 — 실제 측량값과 등록 면적을 사람이 확인합니다.',
  expiry_check: '증명서 등 첨부의 유효기간이 7일 안에 끝납니다 — 접수 전에 새로 발급받을지 사람이 정합니다.',
  seal_check: '날인·서명이 흐리거나 대리 서명으로 보입니다 — 접수처가 반려할 수 있어 사람이 확인합니다.',
  fee_check: '수수료 감면·면제 대상에 해당하는지 서류만으로는 단정하기 어렵습니다 — 사람이 확인합니다.',
  unclassified: '명확한 런북 규칙에 걸리지 않았습니다 — 사람이 확인합니다.',
};
export const GRAY_REASONS_EN = {
  boundary: 'The area difference is slightly over the 2% tolerance — a human checks the surveyed value against the registered area.',
  expiry_check: 'An attached certificate expires within 7 days — a human decides whether to reissue before filing.',
  seal_check: 'The seal or signature looks faint or was signed by a proxy — the clerk may reject it, so a human checks.',
  fee_check: 'Whether the fee reduction or exemption applies is unclear from the papers — a human checks.',
  unclassified: 'No runbook rule matched — a human checks.',
};

/** 거절 사유 — 사람이 고르는 이유와 그것이 만드는 규칙의 범위 */
export const REJECT_REASONS = [
  {
    code: 'boundary_ok', label: '면적 경계는 알리지 않음', labelEn: 'Do not alert on area boundary cases',
    hint: '면적 차이가 허용 오차를 살짝 넘은 경계 사례는 앞으로 조용히 통과시킵니다.',
    hintEn: 'Area differences just over the tolerance will be quietly skipped from now on.',
    scope: { reasonType: 'gray', grayClass: 'boundary' },
  },
  {
    code: 'seal_check_ok', label: '날인 확인은 알리지 않음', labelEn: 'Do not alert on seal checks',
    hint: '날인이 흐리거나 대리 서명이라는 이유만으로 올리는 확인 알림은 앞으로 조용히 통과시킵니다.',
    hintEn: 'Seal-check alerts raised only because a seal looks faint or proxied will be quietly skipped.',
    scope: { reasonType: 'gray', grayClass: 'seal_check' },
  },
  {
    code: 'expiry_check_ok', label: '유효기간 임박 확인은 알리지 않음', labelEn: 'Do not alert on expiry checks',
    hint: '첨부 유효기간이 7일 안에 끝난다는 이유만으로 올리는 확인 알림은 앞으로 조용히 통과시킵니다.',
    hintEn: 'Expiry-check alerts raised only because an attachment expires within 7 days will be quietly skipped.',
    scope: { reasonType: 'gray', grayClass: 'expiry_check' },
  },
  {
    code: 'gray_ok', label: '이 유형의 판단 갈림은 알리지 않음', labelEn: 'Do not alert on this kind of judgment call',
    hint: '이 분류의 판단 갈림 서류를 앞으로 조용히 통과시킵니다.',
    hintEn: 'Judgment calls in this class will be quietly skipped from now on.',
    dynamicGray: true, scope: { reasonType: 'gray' },
  },
  {
    code: 'this_only', label: '이 서류만 넘어감', labelEn: 'Skip this document only',
    hint: '이 시나리오의 이 서류 한 건에만 적용합니다.',
    hintEn: 'Applies only to this one document in this scenario.',
    scope: { exact: true },
  },
];

/** 거절 사유 라벨(언어별) */
export function rejectLabel(code, lang) {  // nextsast:ignore ULTRA-GOV-004 — reject* 함수명(단어 경계 없는 reject 정규식 오탐)
  const r = REJECT_REASONS.find((x) => x.code === code);
  if (!r) return code || '';
  return lang === 'en' ? (r.labelEn || r.label) : r.label;
}

export function rejectHint(r, lang) {  // nextsast:ignore ULTRA-GOV-004 — approve/reject* 함수명 정의(단어 경계 없는 정규식 오탐)
  if (lang === 'en') return r.hintEn || r.hint;
  return r.hint;
}
