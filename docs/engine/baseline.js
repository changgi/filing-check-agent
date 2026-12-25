// 단순 키워드 매칭 Baseline — "서류 제목·기재 내용에 내 업종·신청 유형 관심 키워드나 '신청서'·'증명서' 가 보이면 보완 필요 후보로 올린다"
// 흔한 첫 검수 봇이다. 상호·대표자·사업자번호·주소·면적 불일치와 유효기간·날인·수수료·허용 오차·기한을 보지 않아
// 조용히 통과해도 될 서류를 후보로 올리고(오탐), 관심 키워드가 없는 서류의 진짜 보완·경고는 놓친다(미탐).

const now = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

const GENERIC_KEYWORDS = ['신청서', '증명서'];

/** 내 관심 키워드 + '신청서'·'증명서' — Baseline 이 찾는 문자열 */
export function baselineKeywords(sc) {
  const p = (sc && sc.applicant) || {};
  const keys = new Set(GENERIC_KEYWORDS);
  for (const w of (p.interests || [])) {
    const k = String(w || '').trim().toLowerCase();
    if (k) keys.add(k);
  }
  return [...keys];
}

/** 서류 제목 + 기재 내용 줄을 합친 텍스트 */
export function baselineText(doc) {
  return [doc.title || '', ...(doc.lines || [])].join(' ').toLowerCase();
}

export function baselineAnalyze(sc) {
  const t0 = now();
  const keys = baselineKeywords(sc);
  const flags = [];
  for (const doc of (sc && sc.documents) || []) {
    const text = baselineText(doc);
    const hit = keys.find((k) => k && text.includes(k));
    if (hit) {
      flags.push({
        docId: doc.id,
        reason: 'keyword_hit',
        keyword: hit,
        text: `${doc.title} — 기재 내용에 "${hit}" 가 보임`,
      });
    }
  }
  const t1 = now();
  return { flags, keywords: keys.length, latencyMs: Math.round((t1 - t0) * 100) / 100 };
}
