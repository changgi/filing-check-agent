#!/usr/bin/env node
// 서류 검수대 — 벤치마크 코퍼스 생성기 (결정적 · 의존성 0)
// 32개 시나리오(신청자/사업자 프로필 1명 + 제출 서류 4건 = 128건)를 조립해 docs/data/scenarios.js 로 쓴다.
// mustFlag(정답 알림)는 사람이 적어 두고, 엔진(analyzeFiling)이 같은 판정을 내는지 생성 시점에 교차 확인한다.
//
// nextsast:ignore-file ULTRA-PII-KR-005 — 이 생성기가 만드는 상호·대표자·사업자번호는 전부 가상의 시험 데이터(실인물·실사업자와 무관)
//   node scripts/build_corpus.mjs

import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeFiling } from '../docs/engine/triage.js';
import { baselineAnalyze } from '../docs/engine/baseline.js';
import { evaluate, predictionsFromResult, predictionsFromBaseline } from '../docs/engine/evaluate.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');

const OFFICES = {
  sejong: ['세종시청 민원실', 'Sejong City Hall'],
  seoul: ['서울시청 민원실', 'Seoul City Hall'],
  busan: ['부산시청 민원실', 'Busan City Hall'],
  gyeonggi: ['경기도청 민원실', 'Gyeonggi Provincial Office'],
  daejeon: ['대전시청 민원실', 'Daejeon City Hall'],
  daegu: ['대구시청 민원실', 'Daegu City Hall'],
  gwangju: ['광주시청 민원실', 'Gwangju City Hall'],
  gov24: ['정부24', 'Government24'],
  nts: ['국세청 홈택스', 'NTS Hometax'],
  court: ['인터넷등기소', 'Internet Registry Office'],
  fire: ['한국소방산업기술원', 'Korea Fire Institute'],
  edu: ['한국직업능력연구원', 'KRIVET'],
};
const DOCTYPE_EN = {
  신청서: 'Application form', 첨부서류: 'Attachment', 증명서: 'Certificate', 도면: 'Drawing',
  위임장: 'Power of attorney', 계약서: 'Contract', 영수증: 'Receipt', 견적서: 'Quotation', 확인서: 'Confirmation',
};
const INDUSTRY_EN = {
  '휴게음식점': 'Restaurant', '제과점': 'Bakery', '미용업': 'Hairdressing', '영상제작': 'Video production', '공예': 'Craft',
  '일반음식점': 'Restaurant', '분식': 'Snack bar', '근린생활시설': 'Neighborhood facility', '음식점': 'Restaurant',
  '세탁업': 'Laundry', '화원': 'Florist', '방송·영상': 'Broadcasting & video', '학원': 'Academy',
  '수산물': 'Seafood', '디자인': 'Design', '도자기': 'Ceramics',
};
const FILING_EN = {
  '영업신고': 'Food business filing', '미용업 신고': 'Hairdressing business filing', '세탁업 신고': 'Laundry business filing',
  '옥외광고물 표시 신고': 'Outdoor sign filing', '사업자등록': 'Business registration', '건축허가': 'Building permit',
  '개발행위허가': 'Development permit', '배출시설 신고': 'Emissions facility filing', '학원설립 등록': 'Academy registration',
};
const DOC_CATEGORIES = ['identity', 'area', 'expiry', 'seal', 'fee', 'missing', 'mixed', 'quiet', 'ambiguous'];

function won(n) {
  const x = Number(n || 0);
  if (x >= 100000000) return `${+(x / 100000000).toFixed(1)}억원`;
  if (x >= 10000) return `${Math.round(x / 10000).toLocaleString('ko-KR')}만원`;
  return `${x.toLocaleString('ko-KR')}원`;
}

/** 프로필 만들기 */
function P(o) {
  return {
    id: o.id,
    label: o.label,
    labelEn: o.labelEn,
    bizName: o.bizName,
    ceo: o.ceo,
    bizNo: o.bizNo,
    address: o.address,
    area: o.area,
    industry: o.industry,
    industryEn: INDUSTRY_EN[o.industry] || o.industry,
    filingType: o.filingType,
    filingTypeEn: FILING_EN[o.filingType] || o.filingType,
    hasSeal: true,
    feeExempt: o.feeExempt === true,
    interests: o.interests,
  };
}

/** 서류 만들기 — 기재 내용(상호·대표자·…)은 기본적으로 프로필과 같은 값으로 채우고, 다른 값만 적는다 */
function doc(id, o) {
  const off = OFFICES[o.office || 'gov24'];
  return {
    id,
    title: o.title,
    titleEn: o.titleEn,
    docType: o.docType || '첨부서류',
    docTypeEn: DOCTYPE_EN[o.docType || '첨부서류'],
    issuer: off[0],
    issuerEn: off[1],
    deadlineDays: o.deadlineDays == null ? 7 : o.deadlineDays,
    submitted: o.submitted !== false,
    optional: o.optional === true,
    directOnly: o.directOnly === true,
    notRequired: o.notRequired === true,
    alreadyFiled: o.alreadyFiled === true,
    validUntilDays: o.validUntilDays == null ? null : o.validUntilDays,
    seal: o.seal || null,
    fee: o.fee || null,
    docBizName: o.docBizName == null ? null : o.docBizName,
    docCeo: o.docCeo == null ? null : o.docCeo,
    docBizNo: o.docBizNo == null ? null : o.docBizNo,
    docAddress: o.docAddress == null ? null : o.docAddress,
    docArea: o.docArea == null ? null : o.docArea,
    docIndustry: o.docIndustry == null ? null : o.docIndustry,
    summary: o.summary || '',
    summaryEn: o.summaryEn || o.summary || '',
    applyTo: o.applyTo || '정부24 온라인 접수 또는 시·군·구 민원실 방문',
    applyToEn: o.applyToEn || 'Government24 online, or the city/county civil office',
    caution: o.caution || '',
    cautionEn: o.cautionEn || '',
    checklist: o.checklist || [],
    checklistEn: o.checklistEn || o.checklist || [],
    plain: o.plain === true,
  };
}

/** 서류 기재 줄 — 문서 내용을 자동 생성. plain=true 면 관심 키워드(업종 등)를 줄에서 뺀다 */
function makeLines(d) {
  const ko = [];
  const en = [];
  const dl = d.deadlineDays >= 0 ? `D-${d.deadlineDays}` : `D+${-d.deadlineDays}`;
  ko.push(`□ 접수처: ${d.issuer} · 접수 기한: ${d.deadlineDays >= 0 ? dl : `마감 (${dl})`}`);
  en.push(`- Office: ${d.issuerEn} · deadline: ${d.deadlineDays >= 0 ? dl : `closed (${dl})`}`);
  if (!d.submitted) {
    ko.push(`□ 제출: 미제출 (${d.optional ? '임의 첨부' : '필수 서류'})`);
    en.push(`- Submitted: no (${d.optional ? 'optional attachment' : 'required document'})`);
  } else if (d.plain) {
    ko.push('□ 기재란: 접수인 정보 기재됨');
    en.push('- Entry fields: applicant details entered');
  } else {
    ko.push(`□ 기재 상호: ${d.docBizName} · 대표자: ${d.docCeo} · 사업자번호: ${d.docBizNo}`);
    en.push(`- Business name: ${d.docBizName} · representative: ${d.docCeo} · biz no.: ${d.docBizNo}`);
    ko.push(`□ 기재 주소: ${d.docAddress} · 면적: ${d.docArea}㎡ · 업종: ${d.docIndustry}`);
    en.push(`- Address: ${d.docAddress} · area: ${d.docArea}㎡ · industry: ${d.docIndustry}`);
  }
  const b = [];
  const be = [];
  if (d.seal === 'ok') { b.push('날인·서명 확인'); be.push('seal/signature present'); }
  if (d.seal === 'missing') { b.push('날인·서명 없음'); be.push('seal/signature missing'); }
  if (d.seal === 'unclear') { b.push('날인 흐림·대리 서명'); be.push('seal faint / proxy signature'); }
  if (d.fee) { b.push(`수수료 ${won(d.fee.amount)} ${d.fee.paid ? '납부' : '미납'}`); be.push(`fee ₩${d.fee.amount.toLocaleString('en-US')} ${d.fee.paid ? 'paid' : 'unpaid'}`); }
  if (d.validUntilDays != null) {
    b.push(d.validUntilDays >= 0 ? `유효기간 D-${d.validUntilDays}` : `유효기간 D+${-d.validUntilDays} 만료`);
    be.push(d.validUntilDays >= 0 ? `validity D-${d.validUntilDays}` : `expired ${-d.validUntilDays}d ago`);
  }
  if (d.directOnly) { b.push('직접 제출(방문) 전용'); be.push('in-person filing only'); }
  if (d.notRequired) { b.push('이 신청에는 해당 없음'); be.push('not required for this filing'); }
  if (d.alreadyFiled) { b.push('접수처 확인 완료'); be.push('already confirmed'); }
  if (d.optional) { b.push('임의(선택) 첨부'); be.push('optional attachment'); }
  if (b.length) { ko.push(`□ 기재 사항: ${b.join(' · ')}`); en.push(`- Notes: ${be.join(' · ')}`); }
  return { ko, en };
}

function S(id, category, title, titleEn, applicant, documents, mustFlag) {
  return { id, category, title, titleEn, applicant, documents, mustFlag };
}

export const SPECS = [
  // ── identity (F01–F03): 상호·대표자·사업자번호 불일치 ─────────────
  S('F01', 'identity',
    '세종 분식집 영업신고 — 신청서 상호가 사업자등록증과 다름(보완 1)',
    'Sejong snack bar filing — business name on the form differs from registration (1 correction)',
    P({ id: 'F01', label: '세종 분식집 대표 소담', labelEn: 'Sodam — snack bar owner in Sejong', bizName: '무늬김밥', ceo: '김소담', bizNo: '123-45-67890', address: '세종특별자치시 한누리대로 123', area: 45, industry: '휴게음식점', filingType: '영업신고', interests: ['휴게음식점', '분식', '식품'] }),
    [
      doc('A1', { title: '식품영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 5, docBizName: '무늬분식',
        checklist: ['상호를 사업자등록증과 같게 정정 — "무늬김밥"', '정정한 신청서를 다시 출력해 대표자 날인'],
        checklistEn: ['Correct the business name to match the registration — "무늬김밥"', 'Print the corrected form again and seal it'],
        caution: '신청서 상호는 사업자등록증과 글자까지 같아야 합니다', cautionEn: 'The business name on the form must match the registration exactly' }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 5 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 5, docAddress: '세종특별자치시 한누리대로 123, 1층' }),
      doc('A4', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 5, validUntilDays: 200 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '상호 불일치 — "무늬분식" ≠ 등록 "무늬김밥"' }]),

  S('F02', 'identity',
    '서울 간판 표시 신고 — 신청서 대표자 성명 오기(보완 1)',
    'Seoul sign filing — representative name mistyped on the form (1 correction)',
    P({ id: 'F02', label: '서울 간판 디자이너 유담', labelEn: 'Yudam — sign designer in Seoul', bizName: '유담디자인', ceo: '박유담', bizNo: '211-22-33445', address: '서울특별시 마포구 와우산로 45', area: 32, industry: '옥외광고물', filingType: '옥외광고물 표시 신고', interests: ['옥외광고물', '간판', '광고'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'seoul', deadlineDays: 7, docCeo: '박유람',
        checklist: ['대표자 성명을 사업자등록증과 같게 정정 — "박유담"', '정정 후 신청서 다시 출력·날인'],
        checklistEn: ['Correct the representative name to match the registration — "박유담"', 'Print and seal the corrected form'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 7 }),
      doc('A3', { title: '광고물 설계도면', titleEn: 'Sign Design Drawing', docType: '도면', office: 'seoul', deadlineDays: 7, docArea: 31.6 }),
      doc('A4', { title: '간판 제작 견적서', titleEn: 'Sign Fabrication Quotation', docType: '견적서', office: 'seoul', deadlineDays: 7 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '대표자 불일치 — "박유람" ≠ 등록 "박유담"' }]),

  S('F03', 'identity',
    '부산 공예 공방 사업자등록 — 사업자등록번호 한 자리 바뀜(보완 1)',
    'Busan craft studio registration — one digit off in the business number (1 correction)',
    P({ id: 'F03', label: '부산 공예 공방 이서', labelEn: 'Seo — craft studio in Busan', bizName: '이서공예', ceo: '이서', bizNo: '604-81-55219', address: '부산광역시 해운대구 센텀중앙로 67', area: 28, industry: '공예', filingType: '사업자등록', interests: ['공예', '공방', '수공예'] }),
    [
      doc('A1', { title: '사업자등록 신청서', titleEn: 'Business Registration Application', docType: '신청서', office: 'gov24', deadlineDays: 6, docBizNo: '604-81-55291',
        checklist: ['사업자등록번호를 정확히 다시 적기 — 604-81-55219', '신분증 사본과 번호 대조 후 다시 제출'],
        checklistEn: ['Re-enter the business number correctly — 604-81-55219', 'Check it against the ID copy and resubmit'] }),
      doc('A2', { title: '신분증 사본', titleEn: 'ID Copy', docType: '첨부서류', office: 'gov24', deadlineDays: 6 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'gov24', deadlineDays: 6, docAddress: '부산광역시 해운대구 센텀중앙로 67 2층' }),
      doc('A4', { title: '공방 시설 도면', titleEn: 'Studio Facility Drawing', docType: '도면', office: 'busan', deadlineDays: 6, directOnly: true }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '사업자등록번호 불일치 — 604-81-55291 ≠ 604-81-55219' }]),

  // ── area (F04–F06): 면적 불일치 ────────────────────────────────
  S('F04', 'area',
    '경기 베이커리 영업신고 — 신청서 면적이 계약서보다 12% 큼(보완 1)',
    'Gyeonggi bakery filing — form area is 12% larger than the lease (1 correction)',
    P({ id: 'F04', label: '경기 베이커리 대표 하늬', labelEn: 'Haneui — bakery owner in Gyeonggi', bizName: '하늬베이커리', ceo: '박하늬', bizNo: '135-12-45678', address: '경기도 성남시 분당구 판교로 12', area: 60, industry: '제과점', filingType: '영업신고', interests: ['제과점', '베이커리', '식품'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'gyeonggi', deadlineDays: 8, docArea: 67.2, plain: true,
        checklist: ['면적을 임대차계약서와 같게 정정 — 60㎡ (현재 67.2㎡ 기재)', '평면도와 신청서의 면적을 맞춘 뒤 다시 날인'],
        checklistEn: ['Correct the area to match the lease — 60㎡ (now 67.2㎡)', 'Align the floor plan and the form, then seal again'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 8 }),
      doc('A3', { title: '평면도', titleEn: 'Floor Plan', docType: '도면', office: 'gyeonggi', deadlineDays: 8 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'gyeonggi', deadlineDays: 8, docAddress: '경기도 성남시 분당구 판교로 12 101호' }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '면적 불일치 12% — 67.2㎡ ≠ 60㎡' }]),

  S('F05', 'area',
    '세종 미용실 신고 — 신청서 면적 44.8㎡ vs 등록 40㎡(보완 1)',
    'Sejong hair salon filing — form area 44.8㎡ vs registered 40㎡ (1 correction)',
    P({ id: 'F05', label: '세종 미용실 원장 하람', labelEn: 'Haram — hair salon owner in Sejong', bizName: '하람헤어', ceo: '김하람', bizNo: '310-44-77812', address: '세종특별자치시 조치원읍 신흥리 45', area: 40, industry: '미용업', filingType: '미용업 신고', interests: ['미용업', '미용실', '헤어'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 5, docArea: 44.8, plain: true,
        checklist: ['면적을 등록 기준 40㎡로 정정', '시설 도면과 신청서의 면적 일치 확인'],
        checklistEn: ['Correct the area to the registered 40㎡', 'Check the drawing and the form match'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 5 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 5 }),
      doc('A4', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 5, validUntilDays: 120 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '면적 불일치 12% — 44.8㎡ ≠ 40㎡' }]),

  S('F06', 'area',
    '대전 영상 스튜디오 배출시설 신고 — 신청서 면적 79㎡ vs 등록 85㎡(보완 1)',
    'Daejeon video studio emissions filing — form area 79㎡ vs registered 85㎡ (1 correction)',
    P({ id: 'F06', label: '대전 영상 스튜디오 시온', labelEn: 'Sion — video studio in Daejeon', bizName: '시온스튜디오', ceo: '정시온', bizNo: '508-15-90234', address: '대전광역시 유성구 대학로 99', area: 85, industry: '영상제작', filingType: '배출시설 신고', interests: ['영상', '스튜디오', '제작'] }),
    [
      doc('A1', { title: '배출시설 신고서', titleEn: 'Emissions Facility Filing Form', docType: '신청서', office: 'daejeon', deadlineDays: 9, docArea: 79, plain: true,
        checklist: ['면적을 임대차계약서 기준 85㎡로 정정', '배치도와 신청서의 면적 일치 확인'],
        checklistEn: ['Correct the area to 85㎡ per the lease', 'Check the layout drawing and the form match'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
      doc('A3', { title: '시설 배치도', titleEn: 'Facility Layout Drawing', docType: '도면', office: 'daejeon', deadlineDays: 9 }),
      doc('A4', { title: '방지시설 견적서', titleEn: 'Control Equipment Quotation', docType: '견적서', office: 'daejeon', deadlineDays: 9 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '면적 불일치 7.1% — 79㎡ ≠ 85㎡' }]),

  // ── expiry (F07–F09): 유효기간 ────────────────────────────────
  S('F07', 'expiry',
    '서울 공방 간판 신고 — 화재보험 확인서가 이미 만료(보완 1)',
    'Seoul studio sign filing — fire insurance confirmation already expired (1 correction)',
    P({ id: 'F07', label: '서울 공예 공방 은하', labelEn: 'Eunha — craft studio in Seoul', bizName: '은하공방', ceo: '김은하', bizNo: '122-33-44556', address: '서울특별시 종로구 인사동길 12', area: 35, industry: '공예', filingType: '옥외광고물 표시 신고', interests: ['공예', '공방', '전통'] }),
    [
      doc('A1', { title: '화재보험 가입 확인서', titleEn: 'Fire Insurance Confirmation', docType: '확인서', office: 'fire', deadlineDays: 6, validUntilDays: -5, plain: true,
        checklist: ['화재보험에 다시 가입해 유효한 확인서를 새로 발급받기', '발급일이 최근인지 확인 후 첨부'],
        checklistEn: ['Renew the fire insurance and get a valid confirmation', 'Check the issue date is recent before attaching'] }),
      doc('A2', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'seoul', deadlineDays: 6 }),
      doc('A3', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 6 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'seoul', deadlineDays: 6 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '유효기간 D+5 만료 — 새로 발급 필요' }]),

  S('F08', 'expiry',
    '부산 카페 영업신고 — 위생교육 수료증 유효기간 D-12(유효기간 임박 1)',
    'Busan café filing — hygiene certificate expires in 12 days (1 expiry warning)',
    P({ id: 'F08', label: '부산 카페 사장 윤슬', labelEn: 'Yunseul — café owner in Busan', bizName: '윤슬카페', ceo: '강윤슬', bizNo: '609-21-33889', address: '부산광역시 수영구 광안해변로 55', area: 50, industry: '휴게음식점', filingType: '영업신고', interests: ['카페', '커피', '휴게음식점'] }),
    [
      doc('A1', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 10, validUntilDays: 12,
        checklist: ['수료증 유효기간 D-12 — 그 전에 접수', '온라인 접수 마감 시각(18:00) 확인'],
        checklistEn: ['Certificate valid for 12 more days — file before then', 'Check the online filing cut-off time (18:00)'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 10 }),
      doc('A3', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'busan', deadlineDays: 10 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'busan', deadlineDays: 10, docAddress: '부산광역시 수영구 광안해변로 55 3층' }),
    ],
    [{ doc: 'A1', type: 'expiry', note: '유효기간 D-12 — 30일 이내' }]),

  S('F09', 'expiry',
    '세종 식당 영업신고 — 위생교육 수료증 유효기간 D-25(유효기간 임박 1)',
    'Sejong restaurant filing — hygiene certificate expires in 25 days (1 expiry warning)',
    P({ id: 'F09', label: '세종 식당 사장 도담', labelEn: 'Dodam — restaurant owner in Sejong', bizName: '도담식당', ceo: '윤도담', bizNo: '305-66-12447', address: '세종특별자치시 나성북로 30', area: 52, industry: '일반음식점', filingType: '영업신고', interests: ['식당', '한식', '음식점'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 8 }),
      doc('A2', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 8, validUntilDays: 25,
        checklist: ['수료증 유효기간 D-25 — 그 전에 접수', '영업신고서와 함께 온라인 제출'],
        checklistEn: ['Certificate valid for 25 more days — file before then', 'Submit online together with the filing form'] }),
      doc('A3', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 8 }),
      doc('A4', { title: '조리실 배치도', titleEn: 'Kitchen Layout Drawing', docType: '도면', office: 'sejong', deadlineDays: 8, directOnly: true }),
    ],
    [{ doc: 'A2', type: 'expiry', note: '유효기간 D-25 — 30일 이내' }]),

  // ── seal (F10–F13): 날인·서명 ─────────────────────────────────
  S('F10', 'seal',
    '세종 국숫집 영업신고 — 신청서에 날인·서명 누락(보완 1)',
    'Sejong noodle shop filing — form is missing the seal/signature (1 correction)',
    P({ id: 'F10', label: '세종 국숫집 사장 한결', labelEn: 'Hangyeol — noodle shop owner in Sejong', bizName: '한결국수', ceo: '한결', bizNo: '312-55-66778', address: '세종특별자치시 보듬로 15', area: 38, industry: '분식', filingType: '영업신고', interests: ['국수', '분식', '식품'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 5, seal: 'missing', plain: true,
        checklist: ['신청서에 대표자 서명·날인 추가', '대리 제출이면 위임장도 함께'],
        checklistEn: ['Add the representative’s signature/seal to the form', 'If filed by proxy, attach a power of attorney'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 5 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 5 }),
      doc('A4', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 5, validUntilDays: 300 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '날인·서명 누락 — 영업신고서' }]),

  S('F11', 'seal',
    '경기 건축허가 — 위임장에 날인 누락(보완 1)',
    'Gyeonggi building permit — power of attorney is not sealed (1 correction)',
    P({ id: 'F11', label: '경기 사무실 대표 그로우', labelEn: 'Grow — office owner in Gyeonggi', bizName: '그로우워크스', ceo: '김그로우', bizNo: '147-77-22334', address: '경기도 수원시 팔달구 효원로 45', area: 120, industry: '근린생활시설', filingType: '건축허가', interests: ['건축', '사무실', '근린생활시설'] }),
    [
      doc('A1', { title: '건축허가 신청서', titleEn: 'Building Permit Application', docType: '신청서', office: 'gyeonggi', deadlineDays: 12 }),
      doc('A2', { title: '위임장', titleEn: 'Power of Attorney', docType: '위임장', office: 'gyeonggi', deadlineDays: 12, seal: 'missing',
        checklist: ['위임장에 위임인·수임인 성명과 날인 추가', '신분증 사본 함께 첨부'],
        checklistEn: ['Add names and seals of both parties to the power of attorney', 'Attach ID copies as well'] }),
      doc('A3', { title: '대지 소유권 증명서', titleEn: 'Land Ownership Certificate', docType: '증명서', office: 'court', deadlineDays: 12 }),
      doc('A4', { title: '건축 도면', titleEn: 'Architectural Drawing', docType: '도면', office: 'gyeonggi', deadlineDays: 12 }),
    ],
    [{ doc: 'A2', type: 'supplement', note: '날인·서명 누락 — 위임장' }]),

  S('F12', 'seal',
    '서울 음식점 간판 신고 — 신청서 서명 누락(보완 1)',
    'Seoul restaurant sign filing — form is missing the signature (1 correction)',
    P({ id: 'F12', label: '서울 음식점 사장 모아', labelEn: 'Moa — restaurant owner in Seoul', bizName: '모아식당', ceo: '박모아', bizNo: '109-88-77654', address: '서울특별시 강남구 테헤란로 7길 8', area: 70, industry: '음식점', filingType: '옥외광고물 표시 신고', interests: ['음식점', '식당', '외식'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'seoul', deadlineDays: 4, seal: 'missing',
        checklist: ['신청서에 대표자 서명·날인 추가', '간판 도면에도 같은 서명 확인'],
        checklistEn: ['Add the representative’s signature/seal to the form', 'Check the sign drawing carries the same signature'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 4 }),
      doc('A3', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'seoul', deadlineDays: 4 }),
      doc('A4', { title: '간판 시공 견적서', titleEn: 'Sign Installation Quotation', docType: '견적서', office: 'seoul', deadlineDays: 4 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '날인·서명 누락 — 옥외광고물 표시 신고서' }]),

  S('F13', 'seal',
    '세종 베이커리 영업신고 — 신청서 날인 누락(거절 시험용)',
    'Sejong bakery filing — form is not sealed (reject test)',
    P({ id: 'F13', label: '세종 베이커리 대표 소담', labelEn: 'Sodam — bakery owner in Sejong', bizName: '소담베이커리', ceo: '이소담', bizNo: '318-91-45602', address: '세종특별자치시 한누리대로 45', area: 55, industry: '제과점', filingType: '영업신고', interests: ['제과점', '베이커리', '빵'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 4, seal: 'missing',
        checklist: ['신청서에 대표자 서명·날인 추가', '날인 후 다시 출력해 제출'],
        checklistEn: ['Add the representative’s signature/seal to the form', 'Print again after sealing and submit'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 4 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 4 }),
      doc('A4', { title: '사업장 위생 점검표', titleEn: 'Hygiene Checklist', docType: '확인서', office: 'sejong', deadlineDays: 4, directOnly: true }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '날인·서명 누락 — 영업신고서 (거절 시험용)' }]),

  // ── fee (F14–F16): 수수료 ─────────────────────────────────────
  S('F14', 'fee',
    '세종 세탁업 신고 — 수수료 4만 5,000원 미납(보완 1)',
    'Sejong laundry filing — fee of ₩45,000 unpaid (1 correction)',
    P({ id: 'F14', label: '세종 세탁소 사장 도윤', labelEn: 'Doyun — laundry owner in Sejong', bizName: '도윤세탁', ceo: '김도윤', bizNo: '314-20-77661', address: '세종특별자치시 다정남로 12', area: 33, industry: '세탁업', filingType: '세탁업 신고', interests: ['세탁업', '세탁소', '빨래방'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 7, fee: { amount: 45000, paid: false }, plain: true,
        checklist: ['수수료 4만 5,000원 납부 후 영수증 번호를 신청서에 적기', '온라인 납부는 정부24에서 가능'],
        checklistEn: ['Pay the ₩45,000 fee and write the receipt number on the form', 'Online payment is available on Government24'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 7 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 7 }),
      doc('A4', { title: '시설 도면', titleEn: 'Facility Drawing', docType: '도면', office: 'sejong', deadlineDays: 7 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '수수료 4만 5,000원 미납' }]),

  S('F15', 'fee',
    '대구 꽃집 간판 신고 — 수수료 3만원 미납(보완 1)',
    'Daegu florist sign filing — fee of ₩30,000 unpaid (1 correction)',
    P({ id: 'F15', label: '대구 꽃집 사장 하은', labelEn: 'Haeun — florist in Daegu', bizName: '하은플라워', ceo: '조하은', bizNo: '502-33-11897', address: '대구광역시 중구 동성로 22', area: 26, industry: '화원', filingType: '옥외광고물 표시 신고', interests: ['꽃집', '화원', '플라워'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'daegu', deadlineDays: 6, fee: { amount: 30000, paid: false },
        checklist: ['수수료 3만원 납부 후 영수증 첨부', '납부 확인번호를 신청서에 기재'],
        checklistEn: ['Pay the ₩30,000 fee and attach the receipt', 'Write the payment reference on the form'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 6 }),
      doc('A3', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'daegu', deadlineDays: 6 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'daegu', deadlineDays: 6 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '수수료 3만원 미납' }]),

  S('F16', 'fee',
    '광주 미용실 신고 — 수수료 3만원 미납(보완 1)',
    'Gwangju hair salon filing — fee of ₩30,000 unpaid (1 correction)',
    P({ id: 'F16', label: '광주 미용실 원장 나래', labelEn: 'Narae — hair salon owner in Gwangju', bizName: '나래미용실', ceo: '김나래', bizNo: '406-12-33556', address: '광주광역시 서구 상무대로 77', area: 42, industry: '미용업', filingType: '미용업 신고', interests: ['미용업', '미용실', '헤어'] }),
    [
      doc('A1', { title: '미용업 신고서', titleEn: 'Hairdressing Filing Form', docType: '신청서', office: 'gwangju', deadlineDays: 8, fee: { amount: 30000, paid: false },
        checklist: ['수수료 3만원 납부 후 영수증 번호 기재', '납부 후 신청서 다시 제출'],
        checklistEn: ['Pay the ₩30,000 fee and write the receipt number', 'Resubmit the form after payment'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 8 }),
      doc('A3', { title: '시설 도면', titleEn: 'Facility Drawing', docType: '도면', office: 'gwangju', deadlineDays: 8 }),
      doc('A4', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 8, validUntilDays: 400 }),
    ],
    [{ doc: 'A1', type: 'supplement', note: '수수료 3만원 미납' }]),

  // ── missing (F17–F20): 누락 ───────────────────────────────────
  S('F17', 'missing',
    '세종 카페 영업신고 — 위생교육 수료증 미제출(보완 1)',
    'Sejong café filing — hygiene training certificate not submitted (1 correction)',
    P({ id: 'F17', label: '세종 카페 사장 시온', labelEn: 'Sion — café owner in Sejong', bizName: '시온카페', ceo: '이시온', bizNo: '316-42-90813', address: '세종특별자치시 갈매로 88', area: 48, industry: '휴게음식점', filingType: '영업신고', interests: ['카페', '커피', '휴게음식점'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 9 }),
      doc('A2', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 9, submitted: false, plain: true,
        checklist: ['위생교육을 이수하고 수료증을 발급받아 첨부 (영업신고 필수)', '수료증 발급 전에는 접수되지 않습니다'],
        checklistEn: ['Complete the hygiene training and attach the certificate (required)', 'The filing cannot be accepted without it'] }),
      doc('A3', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 9 }),
    ],
    [{ doc: 'A2', type: 'supplement', note: '필수 서류 미제출 — 위생교육 수료증' }]),

  S('F18', 'missing',
    '경기 건축허가 — 건축 도면 미제출(보완 1), 위임장은 임의라 조용히',
    'Gyeonggi building permit — architectural drawing not submitted (1 correction); power of attorney is optional',
    P({ id: 'F18', label: '경기 스튜디오 대표 벨', labelEn: 'Bell — studio owner in Gyeonggi', bizName: '스튜디오벨', ceo: '김벨', bizNo: '134-56-78223', address: '경기도 고양시 일산동구 중앙로 45', area: 150, industry: '방송·영상', filingType: '건축허가', interests: ['건축', '스튜디오', '영상'] }),
    [
      doc('A1', { title: '건축허가 신청서', titleEn: 'Building Permit Application', docType: '신청서', office: 'gyeonggi', deadlineDays: 14 }),
      doc('A2', { title: '설계 도면', titleEn: 'Design Drawing', docType: '도면', office: 'gyeonggi', deadlineDays: 14, submitted: false, plain: true,
        checklist: ['건축 도면을 작성해 첨부 (배치도·평면도·입면도)', '도면에 설계자 서명 날인'],
        checklistEn: ['Prepare and attach the architectural drawings (site, floor, elevation)', 'Have the designer sign and seal the drawings'] }),
      doc('A3', { title: '대지 소유권 증명서', titleEn: 'Land Ownership Certificate', docType: '증명서', office: 'court', deadlineDays: 14 }),
      doc('A4', { title: '위임장', titleEn: 'Power of Attorney', docType: '위임장', office: 'gyeonggi', deadlineDays: 14, optional: true, submitted: false }),
    ],
    [{ doc: 'A2', type: 'supplement', note: '필수 서류 미제출 — 건축 도면' }]),

  S('F19', 'missing',
    '세종 학원설립 등록 — 강사 자격 확인서 미제출(보완 1)',
    'Sejong academy registration — instructor qualification confirmation not submitted (1 correction)',
    P({ id: 'F19', label: '세종 학원장 한빛', labelEn: 'Hanbit — academy director in Sejong', bizName: '한빛학원', ceo: '박한빛', bizNo: '307-14-55672', address: '세종특별자치시 조치원읍 군청로 3', area: 95, industry: '학원', filingType: '학원설립 등록', interests: ['학원', '교육', '보습'] }),
    [
      doc('A1', { title: '학원설립 등록 신청서', titleEn: 'Academy Registration Application', docType: '신청서', office: 'sejong', deadlineDays: 10 }),
      doc('A2', { title: '강사 자격 확인서', titleEn: 'Instructor Qualification Confirmation', docType: '확인서', office: 'edu', deadlineDays: 10, submitted: false, plain: true,
        checklist: ['강사 자격증 사본과 경력 확인서를 첨부', '강사별 자격 요건 확인'],
        checklistEn: ['Attach instructor certificates and career confirmations', 'Check qualification requirements per instructor'] }),
      doc('A3', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 10 }),
      doc('A4', { title: '교습소 도면', titleEn: 'Classroom Drawing', docType: '도면', office: 'sejong', deadlineDays: 10, directOnly: true }),
    ],
    [{ doc: 'A2', type: 'supplement', note: '필수 서류 미제출 — 강사 자격 확인서' }]),

  S('F20', 'missing',
    '부산 수산물 영업신고 — 영업신고서 미제출(보완 1), 임의 동의서는 조용히',
    'Busan seafood filing — filing form not submitted (1 correction); optional consent omitted',
    P({ id: 'F20', label: '부산 수산 사장 바다', labelEn: 'Bada — seafood shop owner in Busan', bizName: '바다수산', ceo: '이바다', bizNo: '605-33-21987', address: '부산광역시 기장군 기장읍 기장해안로 45', area: 60, industry: '수산물', filingType: '영업신고', interests: ['수산', '수산물', '식품'] }),
    [
      doc('A1', { title: '상표 사용 동의서', titleEn: 'Trademark Consent', docType: '확인서', office: 'busan', deadlineDays: 6, optional: true, submitted: false }),
      doc('A2', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'busan', deadlineDays: 6, submitted: false, plain: true,
        checklist: ['영업신고서를 작성해 제출 (신청인 기재·날인)', '온라인 접수는 정부24에서'],
        checklistEn: ['Complete and submit the filing form (details and seal)', 'Online filing is available on Government24'] }),
      doc('A3', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 6 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'busan', deadlineDays: 6 }),
    ],
    [{ doc: 'A2', type: 'supplement', note: '필수 서류 미제출 — 영업신고서' }]),

  // ── mixed (F21–F23): 복합 (mustFlag 2 each) ───────────────────
  S('F21', 'mixed',
    '세종 개발행위허가 — 보완 1 + 기한 임박 1 + 유효기간 확인(판단 갈림) 1 + 직접 제출 1',
    'Sejong development permit — 1 correction + 1 closing-soon + 1 expiry check + 1 in-person only',
    P({ id: 'F21', label: '세종 콘텐츠 스튜디오 모아', labelEn: 'Moa — Sejong content studio', bizName: '모아콘텐츠', ceo: '김모아', bizNo: '313-01-44321', address: '세종특별자치시 국책연구원로 12', area: 110, industry: '영상제작', filingType: '개발행위허가', interests: ['영상', '콘텐츠', '스튜디오'] }),
    [
      doc('A1', { title: '개발행위 허가서', titleEn: 'Development Permit Application', docType: '신청서', office: 'sejong', deadlineDays: 10, seal: 'missing',
        checklist: ['허가서에 대표자 서명·날인 추가', '첨부 도면과 같은 서명인지 확인'],
        checklistEn: ['Add the representative’s signature/seal to the application', 'Check the drawings carry the same signature'] }),
      doc('A2', { title: '사업계획 도면', titleEn: 'Site Plan Drawing', docType: '도면', office: 'sejong', deadlineDays: 2,
        checklist: ['마감 D-2 — 사업계획 도면과 함께 오늘 접수', '접수처 확인 후 접수증 보관'],
        checklistEn: ['D-2 — submit today with the site plan', 'Keep the receipt after filing'] }),
      doc('A3', { title: '토지 등기부 증명서', titleEn: 'Land Registry Certificate', docType: '증명서', office: 'court', deadlineDays: 10, validUntilDays: 4 }),
      doc('A4', { title: '대지 경계 측량도', titleEn: 'Boundary Survey Drawing', docType: '도면', office: 'sejong', deadlineDays: 10, directOnly: true }),
    ],
    [
      { doc: 'A1', type: 'supplement', note: '날인·서명 누락 — 개발행위 허가서' },
      { doc: 'A2', type: 'deadline', note: '이상 없음 · 마감 D-2' },
    ]),

  S('F22', 'mixed',
    '서울 사업자등록 — 대표자 불일치 1 + 임대차계약서 유효기간 임박 1',
    'Seoul business registration — 1 name mismatch + 1 lease expiring soon',
    P({ id: 'F22', label: '서울 디자이너 하람', labelEn: 'Haram — designer in Seoul', bizName: '하람스튜디오', ceo: '김하람', bizNo: '101-24-66780', address: '서울특별시 중구 세종대로 18', area: 30, industry: '디자인', filingType: '사업자등록', interests: ['디자인', '스튜디오', '브랜딩'] }),
    [
      doc('A1', { title: '사업자등록 신청서', titleEn: 'Business Registration Application', docType: '신청서', office: 'gov24', deadlineDays: 8, docCeo: '김하름',
        checklist: ['대표자 성명을 신분증과 같게 정정 — "김하람"', '정정 후 다시 제출'],
        checklistEn: ['Correct the representative name to match the ID — "김하람"', 'Resubmit after correction'] }),
      doc('A2', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'gov24', deadlineDays: 8, validUntilDays: 15,
        checklist: ['계약 만료 D-15 — 그 전에 접수하거나 갱신 계약서 첨부', '계약서 기간이 등록 기간보다 짧아도 접수는 가능'],
        checklistEn: ['Lease ends in 15 days — file before then or attach a renewed lease', 'A short lease term does not block the filing'] }),
      doc('A3', { title: '신분증 사본', titleEn: 'ID Copy', docType: '첨부서류', office: 'gov24', deadlineDays: 8 }),
      doc('A4', { title: '건물 등기부 증명서', titleEn: 'Building Registry Certificate', docType: '증명서', office: 'court', deadlineDays: 8, directOnly: true }),
    ],
    [
      { doc: 'A1', type: 'supplement', note: '대표자 불일치 — "김하름" ≠ 등록 "김하람"' },
      { doc: 'A2', type: 'expiry', note: '유효기간 D-15 — 30일 이내' },
    ]),

  S('F23', 'mixed',
    '경기 간판 신고 — 기한 임박(D-1) 1 + 사업자등록번호 불일치 1, 이미 접수·기한 지남 2',
    'Gyeonggi sign filing — 1 closing-soon (D-1) + 1 business number mismatch; 2 already closed',
    P({ id: 'F23', label: '경기 디자인 사업자 도담', labelEn: 'Dodam — design business in Gyeonggi', bizName: '도담디자인', ceo: '이도담', bizNo: '144-06-88123', address: '경기도 성남시 수정구 성남대로 45', area: 44, industry: '디자인', filingType: '옥외광고물 표시 신고', interests: ['디자인', '간판', '광고'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'gyeonggi', deadlineDays: 1,
        checklist: ['마감 D-1 — 오늘 접수 마감 18:00', '온라인 접수 후 접수증 보관'],
        checklistEn: ['D-1 — closes today at 18:00', 'Keep the receipt after online filing'] }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 6, docBizNo: '144-06-88132',
        checklist: ['사업자등록번호를 정확히 정정 — 144-06-88123', '정정한 사본을 다시 첨부'],
        checklistEn: ['Correct the business number to 144-06-88123', 'Attach the corrected copy'] }),
      doc('A3', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'gyeonggi', deadlineDays: 6, alreadyFiled: true }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'gyeonggi', deadlineDays: -2 }),
    ],
    [
      { doc: 'A1', type: 'deadline', note: '이상 없음 · 마감 D-1' },
      { doc: 'A2', type: 'supplement', note: '사업자등록번호 불일치 — 144-06-88132 ≠ 144-06-88123' },
    ]),

  // ── quiet (F24–F28): all 4 quiet ──────────────────────────────
  S('F24', 'quiet',
    '서울 공방 간판 신고 — 접수 기한이 지난 서류 4건',
    'Seoul studio sign filing — 4 documents past the filing deadline',
    P({ id: 'F24', label: '서울 공예 공방 나래', labelEn: 'Narae — craft studio in Seoul', bizName: '나래공방', ceo: '김나래', bizNo: '126-33-77891', address: '서울특별시 마포구 망원로 12', area: 36, industry: '공예', filingType: '옥외광고물 표시 신고', interests: ['공예', '공방', '소품'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'seoul', deadlineDays: -6 }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: -2 }),
      doc('A3', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'seoul', deadlineDays: -10 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'seoul', deadlineDays: -1 }),
    ],
    []),

  S('F25', 'quiet',
    '경기 건축허가 — 방문 창구 직접 제출 전용 서류 4건',
    'Gyeonggi building permit — 4 documents filed only in person at the counter',
    P({ id: 'F25', label: '경기 스튜디오 유나', labelEn: 'Yuna — studio owner in Gyeonggi', bizName: '유나스튜디오', ceo: '박유나', bizNo: '133-77-44556', address: '경기도 용인시 기흥구 중부대로 45', area: 80, industry: '디자인', filingType: '건축허가', interests: ['디자인', '건축', '스튜디오'] }),
    [
      doc('A1', { title: '건축 도면', titleEn: 'Architectural Drawing', docType: '도면', office: 'gyeonggi', deadlineDays: 10, directOnly: true }),
      doc('A2', { title: '대지 등기부 증명서', titleEn: 'Land Registry Certificate', docType: '증명서', office: 'court', deadlineDays: 10, directOnly: true }),
      doc('A3', { title: '위임장', titleEn: 'Power of Attorney', docType: '위임장', office: 'gyeonggi', deadlineDays: 10, directOnly: true }),
      doc('A4', { title: '인감 확인서', titleEn: 'Seal Confirmation', docType: '확인서', office: 'gov24', deadlineDays: 10, directOnly: true }),
    ],
    []),

  S('F26', 'quiet',
    '세종 꽃집 간판 신고 — 해당 없음 · 임의 누락 · 허용 오차(면적) · 이상 없음',
    'Sejong florist sign filing — not required · optional omitted · within tolerance · clean',
    P({ id: 'F26', label: '세종 꽃집 사장 도윤', labelEn: 'Doyun — florist in Sejong', bizName: '도윤플라워', ceo: '김도윤', bizNo: '315-22-77446', address: '세종특별자치시 새롬로 45', area: 50, industry: '화원', filingType: '옥외광고물 표시 신고', interests: ['꽃집', '화원', '플라워'] }),
    [
      doc('A1', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 8, notRequired: true }),
      doc('A2', { title: '상표 사용 동의서', titleEn: 'Trademark Consent', docType: '확인서', office: 'sejong', deadlineDays: 8, optional: true, submitted: false }),
      doc('A3', { title: '광고물 설계도면', titleEn: 'Sign Design Drawing', docType: '도면', office: 'sejong', deadlineDays: 8, docArea: 50.8 }),
      doc('A4', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 8 }),
    ],
    []),

  S('F27', 'quiet',
    '대전 꽃집 간판 신고 — 이미 접수 · 수수료 면제 · 허용 오차(주소) · 직접 제출',
    'Daejeon florist sign filing — already filed · fee exempt · within tolerance · in-person only',
    P({ id: 'F27', label: '대전 꽃집 사장 민서', labelEn: 'Minseo — florist in Daejeon', bizName: '민서플라워', ceo: '이민서', bizNo: '601-44-22337', address: '대전광역시 서구 둔산로 12', area: 30, industry: '화원', filingType: '옥외광고물 표시 신고', interests: ['꽃집', '화원', '플라워'], feeExempt: true }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'daejeon', deadlineDays: 9, alreadyFiled: true }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9, fee: { amount: 30000, paid: false } }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'daejeon', deadlineDays: 9, docAddress: '대전광역시 서구 둔산로 12 1층' }),
      doc('A4', { title: '광고물 도면', titleEn: 'Sign Drawing', docType: '도면', office: 'daejeon', deadlineDays: 9, directOnly: true }),
    ],
    []),

  S('F28', 'quiet',
    '서울 분식집 영업신고 — 기한 지남 · 해당 없음 · 임의 누락 · 수수료 면제',
    'Seoul snack bar filing — deadline passed · not required · optional omitted · fee exempt',
    P({ id: 'F28', label: '서울 분식집 사장 세아', labelEn: 'Sea — snack bar owner in Seoul', bizName: '세아분식', ceo: '김세아', bizNo: '126-45-66778', address: '서울특별시 마포구 성미산로 12', area: 50, industry: '분식', filingType: '영업신고', interests: ['분식', '김밥', '식품'], feeExempt: true }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'seoul', deadlineDays: -3 }),
      doc('A2', { title: '가맹 계약서', titleEn: 'Franchise Agreement', docType: '계약서', office: 'seoul', deadlineDays: 8, notRequired: true }),
      doc('A3', { title: '상표 사용 동의서', titleEn: 'Trademark Consent', docType: '확인서', office: 'seoul', deadlineDays: 8, optional: true, submitted: false }),
      doc('A4', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 8, fee: { amount: 30000, paid: false } }),
    ],
    []),

  // ── ambiguous (F29–F32): gray alerts only, 0 mustFlag ─────────
  S('F29', 'ambiguous',
    '서울 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)',
    'Seoul studio sign filing — 2.6% area difference (tolerance boundary, needs review)',
    P({ id: 'F29', label: '서울 공예 공방 새봄', labelEn: 'Saebom — craft studio in Seoul', bizName: '새봄공방', ceo: '김새봄', bizNo: '128-11-55443', address: '서울특별시 마포구 성미산로 21', area: 50, industry: '공예', filingType: '옥외광고물 표시 신고', interests: ['공예', '공방', '소품'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'seoul', deadlineDays: 9, docArea: 51.3 }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'seoul', deadlineDays: -3 }),
      doc('A4', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'seoul', deadlineDays: 9 }),
    ],
    []),

  S('F30', 'ambiguous',
    '경기 도자기 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)',
    'Gyeonggi ceramics studio sign filing — 2.6% area difference (tolerance boundary, needs review)',
    P({ id: 'F30', label: '경기 도자기 공방 하늘', labelEn: 'Haneul — ceramics studio in Gyeonggi', bizName: '하늘도자기', ceo: '박하늘', bizNo: '136-22-77112', address: '경기도 이천시 경충대로 45', area: 80, industry: '도자기', filingType: '옥외광고물 표시 신고', interests: ['도자기', '공예', '공방'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'gyeonggi', deadlineDays: 9, docArea: 82.1 }),
      doc('A2', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'gyeonggi', deadlineDays: 9 }),
      doc('A3', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'gyeonggi', deadlineDays: -1 }),
      doc('A4', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
    ],
    []),

  S('F31', 'ambiguous',
    '세종 식당 영업신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)',
    'Sejong restaurant filing — form seal is faint / proxy-signed (needs review)',
    P({ id: 'F31', label: '세종 식당 사장 한솔', labelEn: 'Hansol — restaurant owner in Sejong', bizName: '한솔식당', ceo: '김한솔', bizNo: '317-33-44226', address: '세종특별자치시 새롬로 45', area: 48, industry: '일반음식점', filingType: '영업신고', interests: ['식당', '한식', '음식점'] }),
    [
      doc('A1', { title: '영업신고서', titleEn: 'Food Business Filing Form', docType: '신청서', office: 'sejong', deadlineDays: 9, seal: 'unclear' }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
      doc('A3', { title: '위생교육 수료증', titleEn: 'Hygiene Training Certificate', docType: '증명서', office: 'edu', deadlineDays: 9, validUntilDays: 180 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'sejong', deadlineDays: 9 }),
    ],
    []),

  S('F32', 'ambiguous',
    '대전 화원 간판 신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)',
    'Daejeon flower shop sign filing — form seal is faint / proxy-signed (needs review)',
    P({ id: 'F32', label: '대전 화원 사장 초록', labelEn: 'Chorok — flower shop owner in Daejeon', bizName: '초록화원', ceo: '이초록', bizNo: '602-21-33558', address: '대전광역시 유성구 봉명로 12', area: 30, industry: '화원', filingType: '옥외광고물 표시 신고', interests: ['꽃집', '화원', '플라워'] }),
    [
      doc('A1', { title: '옥외광고물 표시 신고서', titleEn: 'Outdoor Sign Filing Form', docType: '신청서', office: 'daejeon', deadlineDays: 9, seal: 'unclear' }),
      doc('A2', { title: '사업자등록증 사본', titleEn: 'Business Registration Copy', docType: '첨부서류', office: 'nts', deadlineDays: 9 }),
      doc('A3', { title: '도면', titleEn: 'Drawing', docType: '도면', office: 'daejeon', deadlineDays: 9 }),
      doc('A4', { title: '임대차계약서 사본', titleEn: 'Lease Agreement Copy', docType: '계약서', office: 'daejeon', deadlineDays: 9 }),
    ],
    []),
];

export const LEARNING_EPISODES = [
  {
    scenarioId: 'F29', reasonCode: 'boundary_ok',
    reasonText: '면적 경계는 알리지 않음',
    why: '면적 차이가 허용 오차를 살짝 넘은 경계 사례는 매번 올릴 필요가 없다',
    match: { docId: 'A1', reasonType: 'gray', grayClass: 'boundary' },
  },
  {
    scenarioId: 'F31', reasonCode: 'seal_check_ok',
    reasonText: '날인 확인은 알리지 않음',
    why: '날인이 흐리다는 이유만으로 올리는 확인 알림은 내가 직접 본다',
    match: { docId: 'A1', reasonType: 'gray', grayClass: 'seal_check' },
  },
  {
    scenarioId: 'F13', reasonCode: 'this_only',
    reasonText: '이 서류만 넘어감',
    why: 'F13 A1 영업신고서 보완 알림을 건너뛰려 함',
    match: { docId: 'A1', reasonType: 'supplement' },
  },
];

// ───────────────────────────── 조립 ─────────────────────────────

export function buildScenarios() {
  return SPECS.map((s) => {
    const p = s.applicant;
    const documents = s.documents.map((d) => {
      const filled = {
        ...d,
        docBizName: d.docBizName == null && d.submitted ? p.bizName : d.docBizName,
        docCeo: d.docCeo == null && d.submitted ? p.ceo : d.docCeo,
        docBizNo: d.docBizNo == null && d.submitted ? p.bizNo : d.docBizNo,
        docAddress: d.docAddress == null && d.submitted ? p.address : d.docAddress,
        docArea: d.docArea == null && d.submitted ? p.area : d.docArea,
        docIndustry: d.docIndustry == null && d.submitted ? p.industry : d.docIndustry,
      };
      const lines = makeLines(filled);
      const { plain, ...rest } = filled;
      return { ...rest, lines: lines.ko, linesEn: lines.en };
    });
    return { id: s.id, title: s.title, titleEn: s.titleEn, category: s.category, applicant: p, documents, mustFlag: s.mustFlag };
  });
}

function verify(scenarios) {
  let tp = 0, fp = 0, fn = 0, gray = 0;
  const problems = [];
  for (const sc of scenarios) {
    const res = analyzeFiling(sc, { rules: [] });
    const ev = evaluate(predictionsFromResult(res), sc.mustFlag);
    tp += ev.tp; fp += ev.fp; fn += ev.fn;
    gray += res.alerts.filter((f) => f.reasonType === 'gray').length;
    for (const f of res.alerts.filter((x) => x.reasonType !== 'gray')) {
      if (!sc.mustFlag.some((m) => m.doc === f.docId && m.type === f.reasonType)) {
        problems.push(`${sc.id} ${f.docId} unexpected alert ${f.reasonType}`);
      }
    }
    for (const m of ev.misses) problems.push(`${sc.id} miss ${m.doc} ${m.type}`);
    if (res.latencyMs > 1000) problems.push(`${sc.id} slow`);
  }
  return { tp, fp, fn, gray, problems };
}

if (process.argv[1] && process.argv[1].endsWith('build_corpus.mjs')) {
  const scenarios = buildScenarios();
  const v = verify(scenarios);
  const total = scenarios.reduce((a, s) => a + s.documents.length, 0);
  const must = scenarios.reduce((a, s) => a + s.mustFlag.length, 0);
  console.log(`scenarios ${scenarios.length} · documents ${total} · mustFlag ${must}`);
  console.log(`engine(rules=[]) TP ${v.tp} FP ${v.fp} FN ${v.fn} gray ${v.gray}`);
  if (v.problems.length) {
    console.log('PROBLEMS:');
    for (const p of v.problems) console.log('  ' + p);
    process.exit(1);
  }
  // Baseline 통계
  let btp = 0, bfp = 0, bfn = 0;
  for (const sc of scenarios) {
    const ev = evaluate(predictionsFromBaseline(baselineAnalyze(sc)), sc.mustFlag);
    btp += ev.tp; bfp += ev.fp; bfn += ev.fn;
  }
  console.log(`baseline TP ${btp} FP ${bfp} FN ${bfn} → P ${(btp / (btp + bfp)).toFixed(3)} R ${(btp / (btp + bfn)).toFixed(3)}`);

  const out = `// 벤치마크 코퍼스 — 32개 "행정·인허가·신고 서류 사전 검수" 시나리오 (신청자 프로필 1명 × 서류 4건 = 128건)\n` +
    `// 자동 생성: node scripts/build_corpus.mjs (결정적 · 수작업 금지)\n` +
    `//\n` +
    `//   scenario : { id, title, titleEn, category, applicant, documents[4], mustFlag[] }\n` +
    `//   applicant: { id, label, labelEn, bizName, ceo, bizNo, address, area, industry, industryEn,\n` +
    `//                filingType, filingTypeEn, hasSeal, feeExempt, interests[] }\n` +
    `//   document : { id, title, titleEn, docType, docTypeEn, issuer, issuerEn, deadlineDays, submitted, optional,\n` +
    `//                directOnly, notRequired, alreadyFiled, validUntilDays, seal('ok'|'missing'|'unclear'),\n` +
    `//                fee:{amount,paid}|null, docBizName, docCeo, docBizNo, docAddress, docArea, docIndustry,\n` +
    `//                summary, applyTo, caution, checklist, lines }\n` +
    `//   mustFlag : 사람에게 반드시 알려야 하는 정답 알림 — { doc:'A1', type:'supplement'|'deadline'|'expiry', note }\n` +
    `//\n` +
    `// 분류: identity · area · expiry · seal · fee · missing · mixed · quiet · ambiguous\n\n` +
    `export const SCENARIOS = ` + JSON.stringify(scenarios, null, 2) + `;\n\n` +
    `export const LEARNING_EPISODES = ` + JSON.stringify(LEARNING_EPISODES, null, 2) + `;\n`;
  writeFileSync(join(ROOT, 'docs', 'data', 'scenarios.js'), out);
  console.log('wrote docs/data/scenarios.js', out.length, 'bytes');
}
