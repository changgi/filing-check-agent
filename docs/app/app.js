// 서류 검수대 — 화면 애플리케이션 (의존성 0, 브라우저에서 바로 실행)
// 모든 판단은 docs/engine/triage.js 를 브라우저 안에서 돌려 얻는다. 서버가 없어도 GitHub Pages 에서 그대로 동작한다.
// 학습 규칙과 사람의 결정은 localStorage 에만 저장한다. 다크/라이트 테마 · 한국어/영어(?lang=en) 지원.

import { SCENARIOS, LEARNING_EPISODES } from '../data/scenarios.js';
import {
  analyzeFiling, VERSION, describeRequirements, docTypeLabel,
} from '../engine/triage.js';
import { buildRuleCandidate, validateCandidate, learnFromEpisodes } from '../engine/policy.js';
import {
  REJECT_REASONS, REASON_LABELS, REASON_LABELS_EN, QUIET_LABELS, QUIET_LABELS_EN,
  GRAY_LABELS, GRAY_LABELS_EN, rejectLabel, rejectHint,
} from '../engine/lexicon.js';
import { BENCHMARK } from '../reports/benchmark.js';
import { escapeHtml } from '../engine/text.js';

const LS_KEY = 'filing-check-agent-state-v1';
const LS_THEME = 'filing-check-agent-theme';
const LS_LANG = 'filing-check-agent-lang';
const $ = (sel, root = document) => root.querySelector(sel);
const esc = escapeHtml;

// ────────────────────────────── 언어 (한국어 / English) ──────────────────────────────

const I18N = {
  'skip': ['본문으로 건너뛰기', 'Skip to content'],
  'brand.home': ['서류 검수대 홈', 'Filing Check Agent home'],
  'brand.name': ['서류 검수대', 'Filing Check'],
  'nav.aria': ['화면 이동', 'Views'],
  'nav.triage': ['서류 검수', 'Filing check'],
  'nav.replay': ['재생', 'Replay'],
  'nav.rules': ['규칙', 'Rules'],
  'nav.benchmark': ['벤치마크', 'Benchmark'],
  'nav.how': ['작동 방식', 'How it works'],
  'triage.eyebrow': ['타산지석 9호 · 행정·인허가 서류 사전 검수 에이전트', 'Tasansjiseok #9 · Pre-filing document check agent'],
  'triage.h1': ['접수 전에, 반려 부를 서류만 골라 알립니다', 'Before you file — only the documents that would trigger a rejection'],
  'triage.lede': [
    '신청자·사업자 <b>프로필</b>(상호·대표자·사업자번호·주소·면적·업종)과 행정·인허가·신고 <b>서류 묶음</b>을 기한·유효기간·날인/서명·수수료까지 대조해 <b>접수 전에 고쳐야 할 서류만</b> 근거와 <b>보완 카드</b>로 올립니다. 기한 만료·직접 제출·임의 서류 누락·허용 오차 내 차이·이미 접수·이상 없음은 이유와 함께 <b>조용히 통과</b>시키고, 경계가 걸리는 서류는 사람에게 묻습니다.',
    'Match an applicant / business <b>profile</b> against a bundle of administrative <b>filing documents</b> — business name, representative, business number, address, area, industry, seal, fee, validity and deadline. Only the documents you must fix before filing come up as alerts, with the evidence and a <b>correction card</b>. Expired deadlines, in-person-only filings, optional omissions, within-tolerance differences, already-filed items and clean documents are <b>quietly skipped</b> with a reason, and anything on the boundary goes to you.',
  ],
  'triage.listTitle': ['검수 시나리오', 'Scenarios'],
  'triage.listAria': ['검수 시나리오 목록', 'Scenario list'],
  'triage.scTitle': ['시나리오를 고르세요', 'Pick a scenario'],
  'triage.run': ['서류 검수 실행', 'Run check'],
  'triage.reset': ['학습 초기화', 'Reset learning'],
  'replay.eyebrow': ['실행 기록 · Trace', 'Trace'],
  'replay.h2': ['판단 과정을 한 단계씩 재생합니다', 'Replay the decision steps'],
  'replay.play': ['재생', 'Play'],
  'replay.pause': ['멈춤', 'Pause'],
  'replay.prev': ['이전', 'Previous'],
  'replay.next': ['다음', 'Next'],
  'replay.scrub': ['단계 위치', 'Step position'],
  'rules.eyebrow': ['거절 이유 → 규칙 → 회귀시험', 'Reject → rule → regression test'],
  'rules.h2': ['거절은 규칙이 되고, 회귀시험을 통과해야 살아남습니다', 'A rejection becomes a rule — and only survives if it passes regression'],
  'rules.hint': [
    '알림을 거절하면 구조화된 규칙 후보가 만들어집니다. 과거 벤치마크 32개 시나리오 전체에 다시 돌려 <b>오탐은 줄고 미탐은 0건</b>일 때만 활성화합니다. 진짜 보완이 필요한 서류를 놓치는 거절은 차단됩니다.',
    'Rejecting an alert creates a structured rule candidate. It is re-run over all 32 benchmark scenarios and only activated when <b>false positives drop and misses stay at 0</b>. A rejection that would drop a genuinely needed correction is blocked.',
  ],
  'rules.active': ['활성 규칙', 'Active rules'],
  'rules.blocked': ['차단된 후보', 'Blocked candidates'],
  'rules.learning': ['학습 기록', 'Scripted learning'],
  'rules.learningCount': ['스크립트 에피소드 3건', '3 scripted episodes'],
  'rules.decisions': ['사람의 결정 기록', 'Human decisions'],
  'bench.eyebrow': ['단순 규칙 Baseline 대비 실측', 'Measured against a simple baseline'],
  'bench.h2': ['서류 제목·키워드만 보는 검수 봇과 무엇이 다른가', 'How it differs from a keyword-matching bot'],
  'how.eyebrow': ['5대 필승 구조', 'Five winning ingredients'],
  'how.h2': ['한 가지 수고만 덜어 줍니다', 'It removes one specific chore'],
  'how.hint': [
    '“인허가·신고 서류를 접수했는데 며칠 뒤 ‘보완 요청·반려’를 받는 일 — 상호 한 글자, 대표자 이름, 사업자번호, 주소·면적, 도장·서명, 유효기간 지난 증명서, 수수료 미납을 접수 전에 못 보고 넘기는 것” — 이 한 가지 고통만 겨냥합니다.',
    '“Filing a permit or report, then days later getting a correction request or rejection — a one-letter difference in the business name, the representative name, the business number, the address or area, a missing seal, an expired certificate, an unpaid fee that you missed before submitting.” That is the one pain this agent targets.',
  ],
  'how.p1': ['신청자 프로필·서류 정규화 — 상호·대표자·사업자번호·주소·면적·업종·신청 유형 (ingested → normalized)', 'Normalize the applicant profile and documents — business name, representative, biz no., address, area, industry, filing type (ingested → normalized)'],
  'how.p2': ['서류 → 기재·요건 파싱 — 상호·대표자·사업자번호·주소·면적·업종·날인·수수료·유효기간·기한', 'Parse documents into checkable fields — name, representative, biz no., address, area, industry, seal, fee, validity, deadline'],
  'how.p3': ['기재 내용 ↔ 프로필 대조 — 항목별 통과·불일치·확인 필요·허용 오차·검수 범위 밖', 'Match each field against the profile — pass, mismatch, needs a check, within tolerance, out of scope'],
  'how.p4': ['조건 시그널 추출 — 이상 없음·판단 갈림·보완 필요·검수 범위 밖·기한·유효기간 임박', 'Extract signals — clean, needs review, needs correction, out of scope, closing soon, expiring soon'],
  'how.p5': ['기한·유효기간 임박도 평가 — D-3 이내 · 여유 · 기한 지남 · 30일 이내 만료', 'Assess deadline & validity urgency — within 3 days · open · closed · expiring within 30 days'],
  'how.p6': ['런북 Q1–Q8(조용히 통과) · W1–W3(알림) · G1(판단 갈림) 매칭', 'Match the runbook — Q1–Q8 (quiet), W1–W3 (alert), G1 (needs review)'],
  'how.p7': ['Quiet(조용히 통과) vs Alert(알림) vs 판단 갈림 분류', 'Classify quiet vs alert vs needs-review'],
  'how.p8': ['학습 규칙으로 알림을 조용히 통과로 내리기', 'Apply learned rules to turn some alerts quiet'],
  'how.p9': ['남은 알림을 보완·제출 카드와 함께 사람 승인 요청(HITL)으로 올리기', 'Escalate the remaining alerts with correction cards to a human (HITL)'],
  'how.r0v': ['기한 만료, 직접 제출 전용, 해당 없음, 임의 서류 누락, 이미 접수·확인, 수수료 면제, 허용 오차 내 불일치(주소 표기·면적 ±2%), 이상 없음', 'Expired deadline, in-person filing only, not required, optional document omitted, already filed / confirmed, fee exempt, within-tolerance difference (address notation, area ±2%), no issues found'],
  'how.r1v': ['보완 필요(필수 누락·불일치·날인 누락·수수료 미납·증명서 만료), 기한 임박(D-3 이내), 첨부 유효기간 임박(30일 이내) — 접수 전에 손봐야 하는 서류', 'Needs correction (required missing, mismatch, missing seal, unpaid fee, expired certificate), closing soon (D-3), attachment expiring soon (30 days) — documents to fix before filing'],
  'how.r2v': ['면적 허용 오차 경계(2~3%), 첨부 유효기간 7일 이내 만료, 날인·서명 흐림·대리 서명 — 런북 밖이라 지우지 않고 사람에게 묻습니다. 거절하면 규칙이 됩니다.', 'Area difference at the tolerance boundary (2–3%), attachment expiring within 7 days, unclear or proxy seal — outside the runbook, so they go to a human instead of being dropped. Rejecting one turns it into a rule.'],
  'how.r3v': ['자동 제출·자동 첨부·수수료 자동 결제·계정 로그인. 보완 카드(고칠 항목·마감·접수처·제출 전 확인)만 제시하고, 보완·제출 결정은 사람이 승인합니다.', 'No auto-submission, no auto-attach, no automatic fee payment, no login. Only a correction card (what to fix, deadline, where to file, pre-submit check); the decision to fix or file is a human approval.'],
  'how.r4v': ['구조화된 기재·요건(상호·대표자·사업자번호·주소·면적·업종·날인·수수료·유효기간·기한) 기준이라 서류 본문의 서술 내용·첨부 이미지 품질·심사 기준은 다루지 못합니다. 모든 판단은 결정적으로 재현되고 외부 LLM을 부르지 않습니다.', 'It works on structured fields (name, representative, biz no., address, area, industry, seal, fee, validity, deadline). Narrative content, attachment image quality and review criteria are out of scope. Every decision is deterministic and no external LLM is called.'],
  'footer.left': ['서류 검수대 · Filing Check Agent — 2026 LangChain Personal Agent Hackathon 타산지석 9호. 브라우저 안에서 결정적으로 실행됩니다(서버·외부 호출 없음).', 'Filing Check Agent — Tasansjiseok #9 for the 2026 LangChain Personal Agent Hackathon. Runs deterministically in the browser (no server, no external calls).'],
  'how.c1t': ['고통 1점', 'One focused pain'],
  'how.c1b': ['신청자·사업자 프로필과 제출 서류를 대조해 <b>접수 전에 보완할 서류만</b> 근거·보완 카드(고칠 항목·마감·접수처)로 알림. 자동 제출·자동 첨부·수수료 결제는 하지 않습니다.', 'Match the profile against the submitted documents and raise <b>only the documents to fix before filing</b>, with evidence and a correction card (what to fix, deadline, where to file). No auto-submission, auto-attach or fee payment.'],
  'how.c2t': ['Quiet vs Alert + HITL', 'Quiet vs Alert + HITL'],
  'how.c2b': ['기한 만료·직접 제출 전용·해당 없음·임의 서류 누락·허용 오차 내 불일치·수수료 면제·이미 접수·이상 없음은 이유와 함께 조용히 통과. 보완 필요·기한 임박·첨부 유효기간 임박은 보완 카드와 함께 사람에게 승인/거절을 묻습니다.', 'Expired, in-person only, not required, optional omission, within tolerance, fee exempt, already filed and clean documents are quietly skipped with reasons. Needs-correction, closing-soon and expiring-soon documents go to a human for approval/rejection with a correction card.'],
  'how.c3t': ['거절 → 규칙 → 회귀시험', 'Reject → rule → regression'],
  'how.c3b': ['거절 사유를 규칙 후보로 만들고, 과거 32개 시나리오 전체로 미탐 0건·오탐 감소를 확인한 뒤에만 활성화합니다.', 'A rejection becomes a rule candidate; it is activated only when all 32 past scenarios show 0 misses and fewer false positives.'],
  'how.c4t': ['Baseline 실측 비교', 'Measured baseline comparison'],
  'how.c4b': ['서류 제목·기재 내용에 업종·신청 유형 키워드나 ‘신청서·증명서’가 보이면 후보로 올리는 기준선과 같은 코퍼스에서 정밀도·재현율·F1·오알람률(불필요한 알림률)·지연을 7회 반복 측정했습니다.', 'Measured against a baseline that flags any document whose title or text mentions an industry or filing keyword or “신청서” / “증명서” — same corpus, 7 repeats: precision, recall, F1, false alarm rate and latency.'],
  'how.c5t': ['Trace + Replay', 'Trace + Replay'],
  'how.c5b': ['프로필·서류 정규화부터 HITL 승인 요청까지 9단계 상태 머신 전이와 도구 호출을 타임라인으로 재생합니다.', 'Replay the 9-step state machine and tool calls from profile normalisation to the HITL approval request.'],
  'how.pipeTitle': ['판단 파이프라인 9단계 (상태 머신)', 'Decision pipeline — 9 steps (state machine)'],
  'how.readTitle': ['읽는 법 · 한계', 'How to read · limits'],
  'how.r0k': ['조용히 통과', 'Quiet'],
  'how.r1k': ['알림', 'Alert'],
  'how.r2k': ['판단 갈림', 'Needs review'],
  'how.r3k': ['의도적으로 안 하는 것', 'Deliberately not done'],
  'how.r4k': ['한계', 'Limits'],
};

const CAT_LABEL = {
  identity: ['상호·대표자·번호', 'Name & identity'], area: ['면적', 'Area'], expiry: ['유효기간', 'Validity'],
  seal: ['날인·서명', 'Seal & signature'], fee: ['수수료', 'Fee'], missing: ['누락', 'Missing document'],
  mixed: ['복합', 'Mixed'], quiet: ['조용한 시나리오', 'Quiet scenario'], ambiguous: ['판단 갈림', 'Needs review'],
};
const CAT_ORDER = ['identity', 'area', 'expiry', 'seal', 'fee', 'missing', 'mixed', 'quiet', 'ambiguous'];

let lang = 'ko';
let theme = 'dark';

const t = (key) => {
  const v = I18N[key];
  if (!v) return key;
  return lang === 'en' ? v[1] : v[0];
};
const L = (ko, en) => (lang === 'en' ? en : ko);
const reasonLabel = (k) => (lang === 'en' ? (REASON_LABELS_EN[k] || REASON_LABELS[k] || k) : (REASON_LABELS[k] || k));
const quietLabel = (k) => (lang === 'en' ? (QUIET_LABELS_EN[k] || QUIET_LABELS[k] || k) : (QUIET_LABELS[k] || k));
const grayLabel = (k) => (lang === 'en' ? (GRAY_LABELS_EN[k] || GRAY_LABELS[k] || k) : (GRAY_LABELS[k] || k));
const catLabel = (c) => (CAT_LABEL[c] ? (lang === 'en' ? CAT_LABEL[c][1] : CAT_LABEL[c][0]) : c);

// ────────────────────────────── 초기 상태 ──────────────────────────────

function seed() {
  const learned = learnFromEpisodes(LEARNING_EPISODES, SCENARIOS);
  const blocked = learned.log.filter((l) => l.rule && !l.accepted).map((l) => l.rule);
  return { active: learned.activeRules, blocked, decisions: [] };
}

const state = {
  active: [], blocked: [], decisions: [],
  selected: 'F21', last: null, step: 0, rejectOpen: null, lastValidation: null, playing: null, timer: null, view: 'triage',
};

function loadSaved() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (Array.isArray(s.active) && Array.isArray(s.blocked)) {
        state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions || [];
        return;
      }
    }
  } catch { /* 저장본이 깨졌으면 초기 상태로 */ }
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
}
function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify({ active: state.active, blocked: state.blocked, decisions: state.decisions })); } catch { /* 저장 불가 환경은 그냥 진행 */ }
}
function resetLearning() {
  const s = seed();
  state.active = s.active; state.blocked = s.blocked; state.decisions = s.decisions;
  state.lastValidation = null; state.rejectOpen = null;
  try { localStorage.removeItem(LS_KEY); } catch { /* noop */ }
  runSelected(); renderRules();
}

const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
const currentScenario = () => scenarioById(state.selected) || SCENARIOS[0];

// ────────────────────────────── 테마 · 언어 ──────────────────────────────

function setTheme(next) {
  theme = next === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'light' ? '#101b2c' : '#0d0f14');
  const btn = $('#theme-toggle');
  if (btn) {
    btn.textContent = theme === 'light' ? L('어둡게', 'Dark') : L('밝게', 'Light');
    btn.setAttribute('aria-label', theme === 'light' ? L('어두운 테마로 전환', 'Switch to dark theme') : L('밝은 테마로 전환', 'Switch to light theme'));
  }
  try { localStorage.setItem(LS_THEME, theme); } catch { /* noop */ }
}

function applyI18nStatic() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.documentElement.lang = lang;
  document.documentElement.setAttribute('data-i18n-source', lang);
  document.title = lang === 'en' ? 'Filing Check Agent' : '서류 검수대 — Filing Check Agent';
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.setAttribute('content', lang === 'en'
    ? 'Match an applicant or business profile against administrative filing documents. Only the documents to fix before filing become alerts with evidence and a correction card; expired, in-person-only, within-tolerance and clean documents are quietly skipped. Rejections become rules after regression tests.'
    : '신청자·사업자 프로필과 행정·인허가·신고 서류 묶음을 대조해 접수 전에 보완할 서류만 근거와 보완 카드로 알리고, 기한 만료·직접 제출·허용 오차·이상 없음은 조용히 통과시키는 행정 서류 사전 검수 에이전트.');
  const lb = $('#lang-toggle');
  if (lb) { lb.textContent = lang === 'en' ? '한국어' : 'EN'; lb.setAttribute('aria-label', lang === 'en' ? '한국어로 전환' : 'Switch to English'); }
  const pb = $('#replay-play');
  if (pb && !state.playing) pb.textContent = t('replay.play');
}

function setLang(next) {
  lang = next === 'en' ? 'en' : 'ko';
  try { localStorage.setItem(LS_LANG, lang); } catch { /* noop */ }
  try {
    const u = new URL(location.href);
    if (lang === 'en') u.searchParams.set('lang', 'en'); else u.searchParams.delete('lang');
    history.replaceState(null, '', u.toString());
  } catch { /* noop */ }
  applyI18nStatic();
  setTheme(theme);
  runSelected();
  renderRules();
  renderBench();
  renderReplay();
}

// ────────────────────────────── 서류 검수 화면 ──────────────────────────────

function shortTitle(s) {
  const title = lang === 'en' ? s.titleEn : s.title;
  const parts = title.split(' — ');
  return parts.length > 1 ? parts.slice(1).join(' — ') : title;
}

function renderScenarioList() {
  const box = $('#scenario-list');
  let html = '';
  for (const cat of CAT_ORDER) {
    const items = SCENARIOS.filter((s) => s.category === cat);
    if (!items.length) continue;
    html += `<div class="group">${esc(catLabel(cat))} · ${items.length}</div>`;
    for (const s of items) {
      html += `<button type="button" class="scenario-item" data-scenario="${esc(s.id)}" aria-pressed="${s.id === state.selected ? 'true' : 'false'}"><span class="sid">${esc(s.id)}</span>${esc(shortTitle(s))}</button>`;
    }
  }
  box.innerHTML = html;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  const musts = SCENARIOS.reduce((a, s) => a + s.mustFlag.length, 0);
  const docs = SCENARIOS.reduce((a, s) => a + s.documents.length, 0);
  $('#scenario-count-note').textContent = L(`${SCENARIOS.length}개 시나리오 · 서류 ${docs}건 · 정답 알림 ${musts}건`, `${SCENARIOS.length} scenarios · ${docs} documents · ${musts} expected alerts`);
}

function profilePanel(sc) {
  const a = sc.applicant;
  const label = lang === 'en' ? (a.labelEn || a.label) : a.label;
  const industry = lang === 'en' ? (a.industryEn || a.industry) : a.industry;
  const filing = lang === 'en' ? (a.filingTypeEn || a.filingType) : a.filingType;
  const chips = [
    `<span class="chip neutral">${esc(filing)}</span>`,
    `<span class="chip neutral">${esc(a.bizName)}</span>`,
    `<span class="chip neutral">${L('대표', 'CEO')} ${esc(a.ceo)}</span>`,
    `<span class="chip neutral">${esc(a.bizNo)}</span>`,
    `<span class="chip neutral">${esc(a.address)}</span>`,
    `<span class="chip neutral">${L(`면적 ${a.area}㎡`, `area ${a.area}㎡`)}</span>`,
    `<span class="chip neutral">${esc(industry)}</span>`,
  ];
  if (a.feeExempt) chips.push(`<span class="chip ok">${L('수수료 면제 대상', 'Fee exempt')}</span>`);
  return `<div class="notice">
    <div class="notice-head"><span class="lbl">${L('신청자·사업자 프로필', 'Applicant / business profile')}</span>${chips.join('')}</div>
    <p class="notice-notes">${esc(label)}</p>
  </div>`;
}

function docPanel(sc) {
  return `<div class="notice">
    <div class="notice-head"><span class="lbl">${L(`제출 서류 ${sc.documents.length}건 — 기재 내용·요건`, `${sc.documents.length} documents — fields & requirements`)}</span>
      <span class="chip neutral">${L(`신청 유형: ${lang === 'en' ? (sc.applicant.filingTypeEn || sc.applicant.filingType) : sc.applicant.filingType}`, `Filing: ${sc.applicant.filingTypeEn || sc.applicant.filingType}`)}</span></div>
  </div>`;
}

function docMeta(d) {
  const bits = [docTypeLabel(d.docType, lang)];
  if (!d.submitted) bits.push(L(d.optional ? '미제출(임의)' : '미제출(필수)', d.optional ? 'not submitted (optional)' : 'not submitted (required)'));
  if (d.optional) bits.push(L('임의 첨부', 'optional'));
  if (d.directOnly) bits.push(L('직접 제출 전용', 'in-person only'));
  if (d.notRequired) bits.push(L('해당 없음', 'not required'));
  if (d.alreadyFiled) bits.push(L('이미 접수', 'already filed'));
  if (d.fee) bits.push(L(`수수료 ${d.fee.amount.toLocaleString('ko-KR')}원 ${d.fee.paid ? '납부' : '미납'}`, `fee ₩${d.fee.amount.toLocaleString('en-US')} ${d.fee.paid ? 'paid' : 'unpaid'}`));
  if (d.validUntilDays != null) bits.push(d.validUntilDays >= 0 ? L(`유효기간 D-${d.validUntilDays}`, `validity D-${d.validUntilDays}`) : L(`유효기간 D+${-d.validUntilDays} 만료`, `expired ${-d.validUntilDays}d ago`));
  if (d.seal === 'missing') bits.push(L('날인 누락', 'seal missing'));
  if (d.seal === 'unclear') bits.push(L('날인 확인 필요', 'seal unclear'));
  return bits.join(' · ');
}

function verdictChip(finding) {
  if (!finding) return `<span class="chip neutral verdict">${L('분석 전', 'Not analyzed')}</span>`;
  if (finding.disposition === 'quiet' && finding.ruleId) return `<span class="chip quiet verdict">${esc(L('학습 규칙', 'Learned rule'))} ${esc(finding.ruleId)} · ${L('조용히', 'quiet')}</span>`;
  if (finding.disposition === 'quiet') return `<span class="chip quiet verdict">${L('조용히 통과', 'Quiet')} · ${esc(finding.runbookId)}</span>`;
  if (finding.reasonType === 'gray') return `<span class="chip warn verdict">${L('판단 갈림', 'Needs review')} · ${esc(finding.runbookId)}</span>`;
  return `<span class="chip alert verdict">${L('알림', 'Alert')} · ${esc(finding.runbookId)}</span>`;
}

function docCard(d, finding) {
  const title = lang === 'en' ? d.titleEn : d.title;
  const issuer = lang === 'en' ? d.issuerEn : d.issuer;
  const reqs = describeRequirements(d, lang);
  const dl = d.deadlineDays >= 0 ? `D-${d.deadlineDays}` : `D+${-d.deadlineDays}`;
  return `<article class="ann" data-ann="${esc(d.id)}">
    <div class="ann-head">
      <span class="eid">${esc(d.id)}</span>
      <span class="lamount">${esc(issuer)}</span>
      <span class="deadline">${esc(dl)}</span>
    </div>
    <h3 class="etitle">${esc(title)}</h3>
    <div class="line-meta">${esc(docMeta(d))}</div>
    <ul class="req-list">${reqs.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
    <div class="actions"><span class="decision-tag">${L('판정', 'Verdict')}</span>${verdictChip(finding)}</div>
  </article>`;
}

function renderScenario() {
  const sc = currentScenario();
  const res = state.last && state.last.scenarioId === sc.id ? state.last : null;
  const byDoc = {};
  if (res) res.findings.forEach((f) => { byDoc[f.docId] = f; });
  const title = lang === 'en' ? sc.titleEn : sc.title;
  $('#sc-title').textContent = `${sc.id} · ${title}`;
  const applicantLabel = lang === 'en' ? (sc.applicant.labelEn || sc.applicant.label) : sc.applicant.label;
  $('#sc-meta').textContent = L(
    `${catLabel(sc.category)} · ${applicantLabel} · 서류 ${sc.documents.length}건 · 정답 알림 ${sc.mustFlag.length}건`,
    `${catLabel(sc.category)} · ${applicantLabel} · ${sc.documents.length} documents · ${sc.mustFlag.length} expected alert(s)`,
  );
  $('#sc-profile').innerHTML = profilePanel(sc);  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  $('#sc-notices').innerHTML = docPanel(sc) + `<div class="ann-list">${sc.documents.map((d) => docCard(d, byDoc[d.id])).join('')}</div>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
}

function latestDecision(scenarioId, findingId) {
  for (let i = state.decisions.length - 1; i >= 0; i--) {
    const d = state.decisions[i];
    if (d.scenarioId === scenarioId && d.findingId === findingId) return d;
  }
  return null;
}

function checksTable(f) {
  const d = f.evidence.document;
  const checks = f.evidence.checks || [];
  if (!checks.length) return '';
  const ck = { pass: '√', fail: '×', unknown: '?', tolerance: '≈', skip: '–' };
  const rows = checks.map((c) => `<li class="${esc(c.status)}"><span class="ck">${ck[c.status] || '·'}</span><span>${esc(c.detail)}</span></li>`).join('');
  return `<div class="evidence-box">
    <span class="lbl">${esc(d.title)} · ${esc(d.issuer || '')} · ${esc(docTypeLabel(d.docType, lang))} · ${d.deadlineDays >= 0 ? `D-${d.deadlineDays}` : `D+${-d.deadlineDays}`}</span>
    <ul class="check-list">${rows}</ul>
  </div>`;
}

function prepareHtml(f) {
  const p = f.prepare;
  if (!p) return '';
  return `<div class="prepare-box">
    <div class="pb-head"><span class="chip neutral">${L('보완·제출 카드', 'Correction card')}${p.tentative ? L(' · 제안', ' · tentative') : ''}</span><span class="pb-file">${esc(p.deadline)}</span>${p.summary ? `<span class="pb-file">${esc(p.summary)}</span>` : ''}</div>
    ${p.note ? `<div class="pb-note">${esc(p.note)}</div>` : ''}
    <div class="pb-body">
      <span class="lbl">${L('고칠 항목 · 준비물', 'What to fix · documents')}</span>
      <ul class="checklist">${p.checklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <span class="del">- ${esc(p.before)}</span>
      <span class="add">+ ${esc(p.after)}</span>
    </div>
    <div class="pb-verify">${L('접수처', 'Where to file')} — <code>${esc(p.applyTo)}</code> · ${esc(p.verify)}</div>
  </div>`;
}

function findingCard(f) {
  const sc = currentScenario();
  const dec = latestDecision(sc.id, f.id);
  const isQuiet = f.disposition === 'quiet';
  const isGray = f.reasonType === 'gray';
  const sevCls = isQuiet ? ' quiet-item' : isGray ? ' gray-item' : '';
  let badge;
  if (isQuiet) {
    badge = f.ruleId
      ? `<span class="chip quiet">${L('학습 규칙으로 조용히', 'Quiet by learned rule')}</span><span class="chip neutral">${esc(f.ruleId)}</span>`
      : `<span class="chip quiet">${L('조용히 통과', 'Quiet')}</span><span class="chip neutral">${esc(f.runbookId)}</span><span class="chip neutral">${esc(quietLabel(f.quietClass))}</span>`;
  } else {
    badge = `<span class="chip ${isGray ? 'warn' : 'alert'}">${isGray ? L('판단 갈림', 'Needs review') : L('알림', 'Alert')}</span><span class="chip neutral">${esc(f.runbookId)}</span><span class="chip neutral">${esc(reasonLabel(f.reasonType))}</span>`;
  }
  const meta = [];
  meta.push(`${f.docId} · ${f.docTitle} · ${f.issuer}`);
  if (isQuiet && f.quietReason) meta.push(f.quietReason);
  if (isGray && f.grayClass) meta.push(grayLabel(f.grayClass));
  let actions = '';
  if (!isQuiet) {
    if (dec && dec.decision === 'approve') {
      actions = `<div class="actions"><span class="chip ok">${L('승인됨', 'Approved')}</span><span class="decision-tag">${L('보완·제출 카드가 검토 목록에 담겼습니다 — 자동 제출 없음', 'Correction card added to your list — no auto-submission')}</span></div>`;
    } else {
      const blockedNote = dec && dec.decision === 'reject' && dec.accepted === false ? `<span class="chip alert">${esc(L(`거절했지만 규칙 차단됨 (${dec.ruleId || ''})`, `Rejected — rule blocked (${dec.ruleId || ''})`))}</span>` : '';
      actions = `<div class="actions">
        <button class="btn small primary" type="button" data-action="approve" data-fid="${esc(f.id)}">${L('타당 · 보완·제출 승인', 'Valid — add to correction list')}</button>
        <button class="btn small danger" type="button" data-action="open-reject" data-fid="${esc(f.id)}">${L('거절…', 'Reject…')}</button>
        ${blockedNote}
      </div>`;
      if (state.rejectOpen === f.id) actions += rejectBoxHtml(f);
    }
  }
  const val = state.lastValidation && state.lastValidation.scenarioId === sc.id && state.lastValidation.findingId === f.id ? validationHtml(state.lastValidation) : '';
  return `<article class="finding${sevCls}" data-fid="${esc(f.id)}" data-ann="${esc(f.docId)}">
    <div class="finding-head">${badge}<span class="title">${esc(f.title)}</span></div>
    <p class="detail">${esc(f.detail)}</p>
    ${checksTable(f)}
    ${isQuiet ? '' : prepareHtml(f)}
    <div class="meta">${esc(meta.join(' · '))}</div>
    ${actions}
    ${val}
  </article>`;
}

function rejectBoxHtml(f) {  // nextsast:ignore ULTRA-GOV-004 — reject* 함수명(단어 경계 없는 reject 정규식 오탐)
  const options = REJECT_REASONS.map((r, i) => `<label class="reason-option">
      <input type="radio" name="reason-${esc(f.id)}" value="${esc(r.code)}" ${i === 0 ? 'checked' : ''} />
      <span><span class="rl">${esc(rejectLabel(r.code, lang))}</span><span class="rh">${esc(rejectHint(r, lang))}</span></span>
    </label>`).join('');
  return `<div class="reject-box" data-reject-for="${esc(f.id)}">
    <fieldset>
      <legend>${L('왜 거절하나요? 이유가 규칙 후보가 됩니다', 'Why reject? The reason becomes a rule candidate')}</legend>
      ${options}
    </fieldset>
    <input type="text" placeholder="${L('메모(선택) — 예: 면적 경계는 내가 실측값으로 직접 확인합니다', 'Memo (optional) — e.g. I check boundary areas against the survey myself')}" aria-label="${L('거절 메모', 'Rejection memo')}" />
    <div class="actions">
      <button class="btn small accent" type="button" data-action="submit-reject" data-fid="${esc(f.id)}">${L('거절하고 회귀시험 돌리기', 'Reject and run regression')}</button>
      <button class="btn small ghost" type="button" data-action="cancel-reject">${L('취소', 'Cancel')}</button>
    </div>
  </div>`;
}

function validationHtml(v) {
  const val = v.validation;
  const pass = val.passed;
  const miss = val.missList && val.missList.length
    ? `<ul>${val.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} — ${L('서류', 'document')} ${esc(m.doc || '')} · ${esc(reasonLabel(m.type))} ${esc(m.note || '')}</li>`).join('')}</ul>` : '';
  const fixed = val.fpFixed && val.fpFixed.length
    ? `<ul>${val.fpFixed.slice(0, 4).map((x) => `<li>${esc(x.scenarioId)} · ${esc((x.text || '').slice(0, 70))}</li>`).join('')}</ul>` : '';
  return `<div class="validation ${pass ? 'pass' : 'fail'}">
    <div class="vh"><span class="chip ${pass ? 'ok' : 'alert'}">${pass ? L('규칙 활성화', 'Rule activated') : L('규칙 차단', 'Rule blocked')}</span> ${esc(v.rule.id)} · ${esc(v.rule.reasonText)}</div>
    <div class="vb">${L(`과거 ${val.cases}개 시나리오 회귀시험 — 오탐 <b>${val.fpBefore} → ${val.fpAfter}</b> (${val.fpReduced > 0 ? `-${val.fpReduced}` : '변화 없음'}) · 미탐 <b>${val.misses}</b> · ${esc(val.reason)}`, `Regression on ${val.cases} past scenarios — false positives <b>${val.fpBefore} → ${val.fpAfter}</b> (${val.fpReduced > 0 ? `-${val.fpReduced}` : 'no change'}) · misses <b>${val.misses}</b> · ${esc(val.reason)}`)}</div>
    ${miss}${fixed}
  </div>`;
}

function renderResult() {
  const root = $('#result-root');
  const res = state.last;
  if (!res) { root.innerHTML = ''; return; }
  const sc = currentScenario();
  const isApproved = (f) => { const d = latestDecision(sc.id, f.id); return d && d.decision === 'approve'; };
  const alerts = res.alerts.filter((f) => !isApproved(f));
  const approved = res.alerts.filter((f) => isApproved(f));
  const quiet = res.findings.filter((f) => f.disposition === 'quiet');
  const s = res.summary;
  const bar = `<div class="summary-bar" role="group" aria-label="${L('서류 검수 요약', 'Filing check summary')}">
    <div class="cell"><div class="v">${s.documents}</div><div class="k">${L('검수한 서류', 'Documents checked')}</div></div>
    <div class="cell"><div class="v alert">${res.alerts.length}</div><div class="k">${L('사람에게 묻는 알림', 'Alerts for you')}</div></div>
    <div class="cell"><div class="v">${s.gray}</div><div class="k">${L('판단 갈림', 'Needs review')}</div></div>
    <div class="cell"><div class="v quiet">${s.closed}</div><div class="k">${L('조용히 통과', 'Quiet')}</div></div>
    <div class="cell"><div class="v">${s.rulesApplied}</div><div class="k">${L('학습 규칙 적용', 'Learned rules applied')}</div></div>
  </div>`;
  const head = alerts.length
    ? `<div class="section-title">${L('알림 — 보완·제출 승인 대기', 'Alerts — waiting for your correction approval')} <span class="count">${L(`${alerts.length}건 — 높은 확신 ${alerts.filter((f) => f.reasonType !== 'gray').length} · 판단 갈림 ${alerts.filter((f) => f.reasonType === 'gray').length} · 보완 카드 ${s.cards}건`, `${alerts.length} — high-confidence ${alerts.filter((f) => f.reasonType !== 'gray').length} · needs review ${alerts.filter((f) => f.reasonType === 'gray').length} · correction cards ${s.cards}`)}</span></div>${alerts.map(findingCard).join('')}`
    : `<div class="panel" style="margin-top: 20px"><h3 style="font-size: 17px">${L('알릴 것이 없습니다 — 접수 전에 손볼 서류가 없습니다', 'Nothing to alert — no document needs action before filing')}</h3><p class="hint" style="margin-top: 8px">${L(`이번에 조용히 통과한 서류 ${quiet.length}건은 아래에 이유와 함께 기록했습니다.`, `${quiet.length} document(s) were quietly skipped — each with its reason below.`)}</p></div>`;
  const approvedHtml = approved.length
    ? `<div class="section-title">${L('승인한 보완·제출 카드', 'Approved correction cards')} <span class="count">${L(`${approved.length}건 — 검토 목록`, `${approved.length} — in your list`)}</span></div>${approved.map(findingCard).join('')}` : '';
  const quietHtml = quiet.length
    ? `<div class="section-title">${L('조용히 통과한 서류', 'Quietly skipped documents')} <span class="count">${L(`${quiet.length}건 — 이유가 적힌 것만`, `${quiet.length} — with reasons`)}</span></div>${quiet.map(findingCard).join('')}` : '';
  root.innerHTML = bar + head + approvedHtml + quietHtml;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
}

function runSelected() {
  const sc = currentScenario();
  state.last = analyzeFiling(sc, { rules: state.active, lang });
  state.step = 0; state.rejectOpen = null;
  renderScenarioList(); renderScenario(); renderResult(); renderReplay(); updateHeroStats();
}

function approveFinding(fid) {  // nextsast:ignore ULTRA-GOV-004 — approve/reject* 함수명 정의(단어 경계 없는 정규식 오탐)
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  state.decisions.push({
    scenarioId: sc.id, findingId: fid, docId: f.docId, reasonType: f.reasonType,
    title: f.title, decision: 'approve', at: new Date().toISOString(),
  });
  save(); renderResult(); renderRules();
}

function submitReject(fid) {
  const sc = currentScenario();
  const f = state.last && state.last.findings.find((x) => x.id === fid);
  if (!f) return;
  const box = document.querySelector(`[data-reject-for="${fid}"]`);
  if (!box) return;
  const picked = box.querySelector('input[type="radio"]:checked');
  const reasonCode = picked ? picked.value : 'this_only';
  const memo = (box.querySelector('input[type="text"]') || {}).value || '';
  const existing = [...state.active, ...state.blocked];
  const candidate = buildRuleCandidate(f, reasonCode, memo, sc.id, existing);
  const validation = validateCandidate(candidate, SCENARIOS, state.active);
  candidate.validation = validation;
  candidate.status = validation.passed ? 'active' : 'blocked';
  state.decisions.push({
    scenarioId: sc.id, findingId: fid, docId: f.docId, reasonType: f.reasonType, title: f.title,
    decision: 'reject', reasonCode: candidate.reasonCode, reasonText: candidate.reasonText,
    ruleId: candidate.id, accepted: validation.passed, at: new Date().toISOString(),
  });
  if (validation.passed) state.active.push(candidate); else state.blocked.push(candidate);
  state.lastValidation = { scenarioId: sc.id, findingId: fid, rule: candidate, validation };
  state.rejectOpen = null;
  save();
  state.last = analyzeFiling(sc, { rules: state.active, lang });
  renderScenario(); renderResult(); renderRules(); renderReplay();
  const vbox = document.querySelector(`[data-fid="${fid}"] .validation`) || document.querySelector('.validation');
  if (vbox && vbox.scrollIntoView) vbox.scrollIntoView({ block: 'nearest' });
}

// ────────────────────────────── 재생 화면 ──────────────────────────────

function renderReplay() {
  if (!state.last) return;
  const res = state.last;
  const sc = currentScenario();
  $('#replay-scenario-note').textContent = L(
    `${sc.id} · ${lang === 'en' ? sc.titleEn : sc.title} — 도구 호출 ${res.trace.length}단계 · 총 ${res.latencyMs}ms · 알림 ${res.alerts.length} · 조용히 통과 ${res.quies.length}`,
    `${sc.id} · ${sc.titleEn} — ${res.trace.length} tool steps · ${res.latencyMs} ms total · alerts ${res.alerts.length} · quiet ${res.quies.length}`,
  );
  const list = $('#timeline-list');
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ list.innerHTML = res.trace.map((tStep, i) => `<button type="button" class="tl-step" role="listitem" data-step="${i}" aria-current="${i === state.step ? 'step' : 'false'}">
      <span class="tl-num">${String(tStep.seq).padStart(2, '0')}</span>
      <span><span class="tl-tool">${esc(tStep.tool)}</span><br><span class="tl-detail">${esc(tStep.detail)}</span></span>
      <span class="tl-ms">${esc(String(tStep.ms))}ms</span>
    </button>`).join('');
  const scrub = $('#replay-scrub');
  scrub.max = String(res.trace.length - 1);
  scrub.value = String(state.step);
  $('#replay-pos').textContent = `${state.step + 1} / ${res.trace.length}`;
  const cur = res.trace[state.step];
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#replay-stage').innerHTML = `
    <div class="stage-step">${L('단계', 'Step')} ${String(cur.seq).padStart(2, '0')} · ${esc(cur.tool)} · ${esc(String(cur.ms))}ms</div>
    <h3>${esc(cur.label)}</h3>
    <p class="stage-detail">${esc(cur.detail)}</p>
    <pre>${esc(JSON.stringify(cur.data, null, 2))}</pre>`;
}

function setStep(i) {
  if (!state.last) return;
  const n = state.last.trace.length;
  state.step = Math.max(0, Math.min(n - 1, i));
  renderReplay();
}

function stopPlay() {
  if (state.timer) { clearInterval(state.timer); state.timer = null; }
  state.playing = false;
  const btn = $('#replay-play');
  if (btn) btn.textContent = t('replay.play');
}
function startPlay() {
  if (!state.last) return;
  if (state.playing) { stopPlay(); return; }
  state.playing = true;
  $('#replay-play').textContent = t('replay.pause');
  if (state.step >= state.last.trace.length - 1) state.step = 0;
  renderReplay();
  state.timer = setInterval(() => {
    if (state.step >= state.last.trace.length - 1) { stopPlay(); return; }
    state.step += 1;
    renderReplay();
  }, 900);
}

// ────────────────────────────── 규칙 화면 ──────────────────────────────

function scopeDesc(scope) {
  if (!scope) return '';
  if (scope.exact) {
    const g = scope.grayClass ? ` / ${grayLabel(scope.grayClass)}` : '';
    return L(
      `이 서류 한 건에만 · 시나리오 ${scope.scenarioId || ''} · 서류 ${scope.docId || ''} · ${reasonLabel(scope.reasonType) || ''}${g}`,
      `this one document only · scenario ${scope.scenarioId || ''} · document ${scope.docId || ''} · ${reasonLabel(scope.reasonType) || ''}${g}`,
    );
  }
  const parts = [];
  if (scope.reasonType) parts.push(L(`알림 유형 ${reasonLabel(scope.reasonType)}`, `alert type ${reasonLabel(scope.reasonType)}`));
  if (scope.grayClass) parts.push(L(`판단 갈림 분류 ${grayLabel(scope.grayClass)}`, `review class ${grayLabel(scope.grayClass)}`));
  return parts.join(' · ') || L('전체', 'all');
}

function ruleCard(r) {
  const v = r.validation;
  const stats = v ? `<div class="rule-stats">
      <span>${L('시험한 시나리오', 'Scenarios tested')} <b>${v.cases}</b></span>
      <span>${L('오탐', 'FP')} <b>${v.fpBefore} → ${v.fpAfter}</b></span>
      <span>${L('미탐', 'Misses')} <b>${v.misses}</b></span>
      <span>${v.passed ? L('판정 통과', 'Passed') : L('판정 차단', 'Blocked')}</span>
    </div>` : '';
  const cls = r.status === 'blocked' ? 'alert' : 'ok';
  const from = r.fromFinding ? L(`출처 ${r.fromFinding.scenarioId} · 서류 ${r.fromFinding.docId || ''} · ${r.fromFinding.title || ''}`, `from ${r.fromFinding.scenarioId} · document ${r.fromFinding.docId || ''} · ${r.fromFinding.title || ''}`) : '';
  const missList = v && v.missList && v.missList.length
    ? `<div class="vb" style="margin-top: 8px"><b>${L('차단 사유 — 놓치게 되는 정답 알림', 'Why it was blocked — expected alerts it would miss')}</b><ul>${v.missList.map((m) => `<li>${esc(m.scenarioId)} ${esc(m.title)} · ${L('서류', 'document')} ${esc(m.doc || '')} ${esc(reasonLabel(m.type))} ${esc(m.note || '')}</li>`).join('')}</ul></div>` : '';
  const fixed = v && v.fpFixed && v.fpFixed.length
    ? `<div class="vb" style="margin-top: 8px"><b>${L('조용히 내려간 오탐', 'False positives turned quiet')}</b><ul>${v.fpFixed.slice(0, 5).map((x) => `<li>${esc(x.scenarioId)} ${esc((x.text || '').slice(0, 80))}</li>`).join('')}</ul></div>` : '';
  return `<article class="rule">
    <div class="rule-head"><span class="rule-id">${esc(r.id)}</span><span class="chip ${cls}">${r.status === 'blocked' ? L('차단됨', 'Blocked') : L('활성', 'Active')}</span><strong>${esc(r.reasonText)}</strong></div>
    <div class="rule-scope">${L('규칙 범위', 'Rule scope')} — ${esc(scopeDesc(r.scope))}</div>
    <div class="why">${from}</div>
    ${stats}${missList}${fixed}
  </article>`;
}

function renderRules() {
  $('#active-count').textContent = L(`${state.active.length}건`, `${state.active.length}`);
  $('#blocked-count').textContent = L(`${state.blocked.length}건`, `${state.blocked.length}`);
  $('#active-rules').innerHTML = state.active.length ? state.active.map(ruleCard).join('') : `<p class="empty">${L('활성 규칙이 없습니다.', 'No active rules.')}</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  $('#blocked-rules').innerHTML = state.blocked.length ? state.blocked.map(ruleCard).join('') : `<p class="empty">${L('차단된 후보가 없습니다.', 'No blocked candidates.')}</p>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  const eps = BENCHMARK.learning.episodes;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#learning-log').innerHTML = eps.map((e) => `<article class="rule">
      <div class="rule-head"><span class="rule-id">${esc(e.scenarioId)}</span><span class="chip ${e.accepted ? 'ok' : 'alert'}">${e.accepted ? L('규칙 활성화', 'Rule activated') : L('규칙 차단', 'Rule blocked')}</span><span class="chip neutral">${esc(rejectLabel(e.reasonCode, lang))}</span>${e.ruleId ? `<span class="rule-id">${esc(e.ruleId)}</span>` : ''}<strong>${esc(e.message)}</strong></div>
      <p class="why">${esc(e.why)}</p>
    </article>`).join('');
  const ds = state.decisions.slice().reverse();
  $('#decision-count').textContent = L(`${state.decisions.length}건`, `${state.decisions.length}`);
  $('#decision-log').innerHTML = ds.length  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
    ? ds.map((d) => `<article class="rule"><div class="rule-head"><span class="rule-id">${esc(d.scenarioId)}</span><span class="chip ${d.decision === 'approve' ? 'ok' : d.accepted === false ? 'alert' : 'warn'}">${d.decision === 'approve' ? L('승인', 'Approved') : d.accepted === false ? L('거절 · 규칙 차단', 'Rejected · rule blocked') : L('거절 · 규칙 활성', 'Rejected · rule active')}</span><strong>${esc(d.title || '')}</strong>${d.ruleId ? `<span class="rule-id">${esc(d.ruleId)}</span>` : ''}</div><p class="why">${esc(d.reasonText || '')} · ${esc((d.at || '').slice(0, 19).replace('T', ' '))}</p></article>`).join('')
    : `<p class="empty">${L('아직 사람이 내린 결정이 없습니다. 서류 검수 화면에서 알림을 승인하거나 거절해 보세요.', 'No human decisions yet. Approve or reject an alert on the Filing check screen.')}</p>`;
}

// ────────────────────────────── 벤치마크 화면 ──────────────────────────────

function pct(x) { return `${(x * 100).toFixed(1)}%`; }

function renderBench() {
  const b = BENCHMARK;
  const s = b.systems;
  const sys = [s.baseline, s.agentBase, s.agentLearned];
  const names = {
    baseline: L('단순 Baseline (서류 제목·기재 키워드 매칭)', 'Simple baseline (document keyword match)'),
    'agent-base': L('에이전트 · 기본 규칙', 'Agent · base rules'),
    'agent-learned': L('에이전트 · 학습 규칙 후', 'Agent · after learned rules'),
  };
  $('#bench-note').textContent = L(
    `코퍼스 ${b.corpus.scenarios}개 시나리오 · 서류 ${b.corpus.documents}건 · 정답 알림 ${b.corpus.mustFlag}건 · 시스템마다 ${b.repeat}회 반복(총 ${b.repeat * b.corpus.scenarios}회/시스템) · ${(b.generatedAt || '').slice(0, 10)} 실측`,
    `Corpus: ${b.corpus.scenarios} scenarios · ${b.corpus.documents} documents · ${b.corpus.mustFlag} expected alerts · ${b.repeat} repeats per system (${b.repeat * b.corpus.scenarios} runs/system) · measured ${(b.generatedAt || '').slice(0, 10)}`,
  );
  const rows = sys.map((x) => `<tr class="${x.name === 'agent-learned' ? 'best' : ''}">
      <td><b>${esc(names[x.name])}</b></td>
      <td class="num">${x.precision.toFixed(3)}</td><td class="num">${x.recall.toFixed(3)}</td><td class="num"><b>${x.f1.toFixed(3)}</b></td>
      <td class="num">${x.tp}</td><td class="num">${x.fp}</td><td class="num">${x.fn}</td>
      <td class="num">${pct(x.falseAlarmRate)}</td><td class="num">${x.latencyMs.median.toFixed(2)}</td><td class="num">${x.latencyMs.p95.toFixed(2)}</td>
    </tr>`).join('');
  const bar = (label, value, cls) => `<div class="bar-row"><span>${esc(label)}</span><span class="bar-track"><span class="bar-fill ${cls}" style="display:block;width:${Math.round(value * 100)}%"></span></span><span class="bv">${value.toFixed(3)}</span></div>`;
  const runs = s.agentLearned.perRun.map((r, i) => `<tr><td class="num">${i + 1}</td><td class="num">${r.precision.toFixed(3)}</td><td class="num">${r.recall.toFixed(3)}</td><td class="num">${r.f1.toFixed(3)}</td><td class="num">${r.tp}</td><td class="num">${r.fp}</td><td class="num">${r.fn}</td><td class="num">${r.meanLatencyMs.toFixed(3)}</td></tr>`).join('');
  const ps = (sysName, i) => { const x = s[sysName].perScenario[i]; return `${x.fp}/${x.fn}`; };
  const tableRows = SCENARIOS.map((sc, i) => {
    const cat = catLabel(sc.category);
    const a = s.agentLearned.perScenario[i];
    const mark = a.fp || a.fn ? ' style="background: var(--warn-soft)"' : '';
    return `<tr${mark}><td class="num">${esc(sc.id)}</td><td class="wrap">${esc(lang === 'en' ? sc.titleEn : sc.title)}</td><td>${esc(cat)}</td><td class="num">${ps('baseline', i)}</td><td class="num">${ps('agentBase', i)}</td><td class="num">${ps('agentLearned', i)}</td></tr>`;
  }).join('');
  const learnRows = b.learning.episodes.map((e) => `<tr><td class="num">${esc(e.scenarioId)}</td><td class="num">${esc(e.docId || '')}</td><td>${esc(rejectLabel(e.reasonCode, lang))}</td><td>${e.accepted ? L('활성화 ', 'activated ') + esc(e.ruleId || '') : L('차단 ', 'blocked ') + esc(e.ruleId || '')}</td><td class="wrap">${esc(e.message)}</td></tr>`).join('');
  const catChips = Object.entries(b.corpus.byCategory).map(([k, v]) => `<span class="chip neutral">${esc(catLabel(k))} ${v}</span>`).join(' ');
  const typeChips = Object.entries(b.corpus.mustByType).map(([k, v]) => `<span class="chip neutral">${esc(reasonLabel(k))} ${v}</span>`).join(' ');
  const quietChips = Object.entries(b.corpus.quietByClass).map(([k, v]) => `<span class="chip neutral">${esc(quietLabel(k))} ${v}</span>`).join(' ');
  const grayChips = Object.entries(b.corpus.grayByClass || {}).map(([k, v]) => `<span class="chip neutral">${esc(grayLabel(k))} ${v}</span>`).join(' ');
  const lat = s.agentLearned.latencyMs;
  const baseLat = s.baseline.latencyMs;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#bench-root').innerHTML = `
    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">${L(`세 시스템 비교 — 같은 ${b.corpus.scenarios}개 시나리오, 같은 채점`, `Three systems — the same ${b.corpus.scenarios} scenarios, the same scoring`)}</h2><span class="note">${L('오알람률 = 오탐 / 전체 알림 (불필요한 알림률)', 'False alarm rate = FP / all alerts')}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th>${L('시스템', 'System')}</th><th class="num">${L('정밀도', 'Precision')}</th><th class="num">${L('재현율', 'Recall')}</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">${L('오알람률', 'False alarm')}</th><th class="num">${L('지연 중앙(ms)', 'Latency median (ms)')}</th><th class="num">p95(ms)</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="bars" style="margin-top: 20px">
        ${bar(names.baseline, s.baseline.f1, 'b1')}
        ${bar(names.agentBase, s.agentBase.f1, 'b2')}
        ${bar(names.agentLearned, s.agentLearned.f1, 'b3')}
      </div>
      <div class="legend"><span><i style="background: var(--accent)"></i>${L('Baseline F1', 'Baseline F1')}</span><span><i style="background: var(--warn)"></i>${L('에이전트 기본 F1', 'Agent base F1')}</span><span><i style="background: var(--ok)"></i>${L('에이전트 학습 후 F1', 'Agent learned F1')}</span></div>
      <p class="hint" style="margin-top: 12px">${L(
        `기본 규칙만으로도 정답 알림 ${s.agentBase.tp}건을 모두 잡고(재현율 ${s.agentBase.recall.toFixed(2)}), 남은 오탐 ${s.agentBase.fp}건(면적 경계 2 · 날인 확인 2 · 유효기간 확인 1) 중 사람이 거절한 두 사유가 규칙이 되어 ${s.agentLearned.fp}건으로 줄었습니다. Baseline 은 기재 내용에 업종·관심 키워드나 ‘신청서·증명서’가 보이면 대조 없이 올려 조용히 통과할 서류 ${s.baseline.fp}건을 오탐으로 내고, 키워드가 없는 서류의 진짜 보완·경고 ${s.baseline.fn}건은 놓칩니다.`,
        `Even the base rules catch all ${s.agentBase.tp} expected alerts (recall ${s.agentBase.recall.toFixed(2)}); the remaining ${s.agentBase.fp} false positives (2 area boundaries, 2 seal checks, 1 expiry check) drop to ${s.agentLearned.fp} once two human rejections become rules. The baseline raises every document whose text mentions an industry keyword or “application/certificate”, flagging ${s.baseline.fp} documents that should stay quiet, and misses ${s.baseline.fn} real corrections whose text has no keyword.`,
      )}</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">${L('코퍼스 구성', 'Corpus')}</h2><span class="note">${L(`서류 ${b.corpus.documents}건 · 정답 알림 ${b.corpus.mustFlag}건 · 조용히 통과 ${b.corpus.quietDocs}건 · 판단 갈림 ${b.corpus.grayAlerts}건`, `${b.corpus.documents} documents · ${b.corpus.mustFlag} expected alerts · ${b.corpus.quietDocs} quiet · ${b.corpus.grayAlerts} needs review`)}</span></div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap">${catChips}</div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">${typeChips}</div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">${quietChips}</div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 8px">${grayChips}</div>
      <p class="hint" style="margin-top: 12px">${L('정답 알림(mustFlag)은 보완 필요(W1)·기한 임박(W2)·첨부 유효기간 임박(W3)입니다. 그 밖의 알림 — 판단 갈림을 포함해 — 모두 오탐(FP)으로 셉니다.', 'Expected alerts (mustFlag) are W1 needs correction, W2 closing soon, W3 attachment expiring soon. Any other alert — including needs-review — counts as a false positive.')}</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">${L(`다회 반복 — 에이전트(학습 후) ${b.repeat}회`, `Repeated runs — agent (learned) × ${b.repeat}`)}</h2><span class="note">${L(`지연 평균 ${lat.mean.toFixed(3)}ms ± ${lat.sd.toFixed(3)}ms · 범위 ${lat.min.toFixed(2)}–${lat.max.toFixed(2)}ms`, `Latency mean ${lat.mean.toFixed(3)} ms ± ${lat.sd.toFixed(3)} ms · range ${lat.min.toFixed(2)}–${lat.max.toFixed(2)} ms`)}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">${L('회차', 'Run')}</th><th class="num">${L('정밀도', 'Precision')}</th><th class="num">${L('재현율', 'Recall')}</th><th class="num">F1</th><th class="num">TP</th><th class="num">FP</th><th class="num">FN</th><th class="num">${L('시나리오 평균 지연(ms)', 'Mean latency per scenario (ms)')}</th></tr></thead>
        <tbody>${runs}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">${L('판단은 결정적이라 정밀도·재현율은 회차마다 같습니다. 지연만 회차마다 달라집니다.', 'Decisions are deterministic, so precision and recall are identical each run; only latency varies.')} ${L(`Baseline 지연 중앙 ${baseLat.median.toFixed(2)}ms — 에이전트는 1ms 아래입니다.`, `Baseline latency median ${baseLat.median.toFixed(2)} ms — the agent stays under 1 ms.`)}</p>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">${L('시나리오별 오탐/미탐 (FP/FN)', 'False positives / misses per scenario (FP/FN)')}</h2><span class="note">${L('노란 줄 = 학습 후에도 남은 오탐 1건(유효기간 확인)', 'Highlighted row = the 1 false positive left after learning (expiry check)')}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">ID</th><th>${L('시나리오', 'Scenario')}</th><th>${L('분류', 'Category')}</th><th class="num">Baseline</th><th class="num">${L('에이전트 기본', 'Agent base')}</th><th class="num">${L('에이전트 학습 후', 'Agent learned')}</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>
    </div>

    <div class="panel">
      <div class="panel-head"><h2 style="font-size: 20px">${L('거절 → 규칙 → 회귀시험 기록', 'Reject → rule → regression record')}</h2><span class="note">${L(`스크립트 에피소드 3건 — ${b.repeat}회 반복에서 매번 같은 결과`, `3 scripted episodes — same result on every one of ${b.repeat} repeats`)}</span></div>
      <div class="table-wrap"><table>
        <thead><tr><th class="num">${L('시나리오', 'Scenario')}</th><th class="num">${L('서류', 'Document')}</th><th>${L('거절 사유', 'Reason')}</th><th>${L('판정', 'Verdict')}</th><th>${L('회귀시험 결과', 'Regression result')}</th></tr></thead>
        <tbody>${learnRows}</tbody>
      </table></div>
      <p class="hint" style="margin-top: 12px">${L('세 번째 거절은 F13 A1 영업신고서 보완 알림을 넘기려 한 시도입니다. 그대로 규칙이 되면 그 서류를 놓치게 되어 미탐 1건으로 차단됩니다.', 'The third rejection tries to skip the F13 A1 filing-form correction. As a rule it would miss that document, so it is blocked with 1 miss.')}</p>
    </div>`;
}

// ────────────────────────────── 공통 ──────────────────────────────

function updateHeroStats() {
  const s = BENCHMARK.systems;
  /* nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음 */ $('#hero-stats').innerHTML = `
    <div class="cell"><div class="v">${s.agentLearned.f1.toFixed(3)}</div><div class="k">${L('에이전트 F1 (학습 규칙 후)', 'Agent F1 (after learned rules)')}</div></div>
    <div class="cell"><div class="v">${s.baseline.f1.toFixed(3)}</div><div class="k">${L('단순 Baseline F1', 'Simple baseline F1')}</div></div>
    <div class="cell"><div class="v">${s.agentLearned.tp} / ${BENCHMARK.corpus.mustFlag}</div><div class="k">${L(`정답 알림 재현 (미탐 ${s.agentLearned.fn})`, `Expected alerts found (misses ${s.agentLearned.fn})`)}</div></div>
    <div class="cell"><div class="v">${BENCHMARK.repeat}${L('회', '×')}</div><div class="k">${L(`반복 실측 · ${BENCHMARK.corpus.scenarios}개 시나리오`, `Repeated runs · ${BENCHMARK.corpus.scenarios} scenarios`)}</div></div>`;
}

function showView(name) {
  const views = ['triage', 'replay', 'rules', 'benchmark', 'how'];
  if (!views.includes(name)) name = 'triage';
  state.view = name;
  for (const v of views) {
    const sec = document.getElementById(`view-${v}`);
    if (sec) sec.hidden = v !== name;
  }
  document.querySelectorAll('[data-view-link]').forEach((a) => {
    if (a.dataset.viewLink === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  if (name === 'replay') renderReplay();
  if (name === 'rules') renderRules();
  if (name === 'benchmark') renderBench();
  if (name !== 'replay') stopPlay();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function onRoute() {
  const h = (location.hash || '#triage').replace('#', '');
  showView(h);
}

// ────────────────────────────── 이벤트 연결 ──────────────────────────────

function bindEvents() {
  $('#scenario-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-scenario]');
    if (!btn) return;
    state.selected = btn.dataset.scenario;
    state.last = null; state.lastValidation = null; state.rejectOpen = null;
    renderScenarioList(); renderScenario();
    $('#result-root').innerHTML = `<div class="panel" style="margin-top: 20px"><p class="hint">${L('시나리오를 골랐습니다. <b>서류 검수 실행</b>을 누르면 서류 기재 내용과 프로필을 대조합니다.', 'Scenario selected. Press <b>Run check</b> to match the document fields against the profile.')}</p></div>`;  // nextsast:ignore KR-GOV-KISA-1-04-XSS-001 — 정적 번들 데이터(SCENARIOS)·esc() 처리 값만 템플릿에 넣음 — 사용자 입력 없음
  });
  $('#run-btn').addEventListener('click', () => { runSelected(); });
  $('#reset-state-btn').addEventListener('click', () => { resetLearning(); });
  $('#rules-reset-btn').addEventListener('click', () => { resetLearning(); });

  $('#result-root').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'approve') approveFinding(btn.dataset.fid);
    else if (action === 'open-reject') { state.rejectOpen = btn.dataset.fid; renderResult(); }
    else if (action === 'cancel-reject') { state.rejectOpen = null; renderResult(); }
    else if (action === 'submit-reject') submitReject(btn.dataset.fid);
  });

  $('#timeline-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-step]');
    if (!btn) return;
    stopPlay();
    setStep(Number(btn.dataset.step));
  });
  $('#replay-scrub').addEventListener('input', (e) => { stopPlay(); setStep(Number(e.target.value)); });
  $('#replay-play').addEventListener('click', startPlay);
  $('#replay-prev').addEventListener('click', () => { stopPlay(); setStep(state.step - 1); });
  $('#replay-next').addEventListener('click', () => { stopPlay(); setStep(state.step + 1); });

  $('#theme-toggle').addEventListener('click', () => { setTheme(theme === 'light' ? 'dark' : 'light'); });
  $('#lang-toggle').addEventListener('click', () => { setLang(lang === 'en' ? 'ko' : 'en'); });

  window.addEventListener('hashchange', onRoute);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.rejectOpen) { state.rejectOpen = null; renderResult(); }
  });
}

function init() {
  // 언어: 주소의 ?lang=en → 저장된 값 → 한국어
  let qLang = null;
  try { qLang = new URL(location.href).searchParams.get('lang'); } catch { /* noop */ }
  let savedLang = null;
  try { savedLang = localStorage.getItem(LS_LANG); } catch { /* noop */ }
  lang = (qLang || savedLang) === 'en' ? 'en' : 'ko';
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(LS_THEME); } catch { /* noop */ }
  theme = savedTheme === 'light' ? 'light' : 'dark';

  loadSaved();
  applyI18nStatic();
  setTheme(theme);
  bindEvents();
  updateHeroStats();
  renderScenarioList();
  const sc = currentScenario();
  state.last = analyzeFiling(sc, { rules: state.active, lang });
  state.step = 0;
  renderScenario();
  renderResult();
  renderRules();
  renderBench();
  renderReplay();
  onRoute();
  window.__UIA_READY__ = { version: VERSION, scenarios: SCENARIOS.length, activeRules: state.active.length, lang, theme };
}

init();
