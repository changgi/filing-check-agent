# 서류 검수대 — Filing Check Agent

> 신청자·사업자 프로필과 행정·인허가·신고 **서류 묶음**을 대조해 **접수 전에 고쳐야 할 서류만** 근거와 보완 카드로 알리고, 기한 만료·직접 제출·허용 오차·이상 없음은 이유와 함께 조용히 통과시키는 서류 사전 검수 에이전트.
> 2026 LangChain Personal Agent Hackathon **타산지석 9호** — 모티브: Herpdesk (나설 때 vs 조용히 있을 때 · 거절 이유 → 규칙화 → 과거 케이스 회귀 테스트 · Baseline 대비 실측).

- 라이브: https://changgi.github.io/filing-check-agent/
- 저장소: https://github.com/changgi/filing-check-agent

## 한눈에

- **타깃 1점 고통**: 인허가·신고 서류를 접수한 뒤 “보완 요청·반려” 통지를 받는 일. 상호 한 글자, 대표자 성명, 사업자등록번호, 주소·면적, 도장·서명, 유효기간 지난 증명서, 수수료 미납을 접수 전에 미처 못 보고 넘기는 것.
- **Quiet vs Alert + HITL**: 보완 필요·기한 임박(D-3)·첨부 유효기간 임박(30일)만 알림. 기한 만료·직접 제출 전용·해당 없음·임의 서류 누락·이미 접수·수수료 면제·허용 오차 내 불일치(주소 표기·면적 ±2%)·이상 없음은 조용히 통과. 경계가 걸리는 서류(면적 2~3% · 유효기간 7일 이내 · 날인 흐림)는 판단 갈림으로 사람에게. 보완·제출 결정은 사람 승인 — 자동 제출·자동 첨부·수수료 결제 없음.
- **거절 → 규칙 → 회귀시험**: 알림을 거절하면 규칙 후보가 되고, 과거 32개 시나리오 전체에 다시 돌려 **오탐은 줄고 미탐은 0건**일 때만 활성화. 정답 알림을 놓치는 거절은 차단.
- **실측 (32개 시나리오 · 서류 128건 · 정답 알림 26건 · 7회 반복)**:

| 시스템 | 정밀도 | 재현율 | F1 | 오알람률 |
| --- | ---: | ---: | ---: | ---: |
| 단순 Baseline (서류 제목·기재 키워드 매칭) | 0.140 | 0.615 | 0.229 | 86.0% |
| 에이전트 · 기본 규칙 | 0.839 | 1.000 | 0.912 | 16.1% |
| **에이전트 · 학습 규칙 후** | **0.963** | **1.000** | **0.981** | **3.7%** |

자세한 수치·회차별 반복·시나리오별 오탐/미탐은 [`BENCHMARK_REPORT.md`](BENCHMARK_REPORT.md), 증빙 모음은 [`EVIDENCE.md`](EVIDENCE.md).

## 화면

`docs/index.html` — GitHub Pages 정적 웹(브라우저 안에서 결정적으로 실행, 서버·외부 호출 없음). 다크/라이트 테마, 한국어/영어(`?lang=en` 또는 상단 `EN` 버튼), 375px 좁은 화면 대응.

- **서류 검수**: 시나리오 32개(각 신청자/사업자 프로필 1명 + 제출 서류 4건) 중 하나를 골라 실행 → 알림(보완·제출 카드: 고칠 항목·마감·접수처·제출 전 확인·지금→승인 후) / 판단 갈림 / 조용히 통과(사유)를 한눈에. 알림은 **타당 · 보완·제출 승인** 또는 **거절…**(사유 선택 → 회귀시험 결과 표시).
- **재생**: 9단계 상태 머신 trace 타임라인과 단계별 데이터(JSON) 재생.
- **규칙**: 활성 규칙 / 차단된 후보 / 스크립트 학습 기록 3건 / 사람의 결정 기록.
- **벤치마크**: 세 시스템 비교표·F1 막대·회차별 반복·시나리오별 FP/FN·거절 학습 표.
- **작동 방식**: 5대 필승 구조, 9단계 파이프라인, 읽는 법·한계.

## 구조

```
docs/                       GitHub Pages 사이트 (Pages source: main / docs)
  index.html                화면 (단일 h1 · 테마 · i18n)
  app/app.js, styles.css    화면 애플리케이션 · 디자인 토큰(다크/라이트)
  engine/triage.js          서류 검수 핵심 — 기재 파싱·대조·분류·9단계 trace·보완 카드
  engine/baseline.js        단순 키워드 매칭 Baseline
  engine/policy.js          거절 → 규칙 → 과거 시나리오 회귀시험 → 활성화/차단
  engine/evaluate.js        Precision/Recall/F1/오알람률
  engine/lexicon.js         알림 유형·조용히 통과 사유·판단 갈림 분류·거절 사유 (한/영)
  engine/text.js            정규화·숫자·법인표기·금액·HTML 이스케이프
  data/scenarios.js         벤치마크 코퍼스 (scripts/build_corpus.mjs 자동 생성)
  reports/benchmark.js      브라우저용 벤치마크 사본
  PRODUCT.md · SECURITY.md · WEEKLY_MAINTENANCE.md · screenshots/
scripts/
  build_corpus.mjs          결정적 코퍼스 생성기 (mustFlag ↔ 엔진 교차 확인)
  benchmark.mjs             벤치마크 7회 반복 · --gate 6검사 · reports/benchmark.json
  verify_doc_sync.py        문서 수치 ↔ 실측 대조
server/server.mjs           로컬 서버(정적 + /api/health·scenarios·analyze·compare·decide·rules·reset)
tests/                      단위 시험 79개 (node:test) · e2e_ui.py (Chromium 48검사)
.claude/skills/verify/      verify 스킬 + verify.recipe.json (agentic-repo-standard)
```

## 빠른 명령

```bash
npm test                                          # 단위 시험 79개
node scripts/build_corpus.mjs                     # 코퍼스 재생성 (docs/data/scenarios.js)
node scripts/benchmark.mjs                        # 벤치마크 7회 반복 → reports/benchmark.json · docs/reports/benchmark.js
node scripts/benchmark.mjs --gate --no-write      # 게이트 6/6 (보고서는 쓰지 않음)
python3 scripts/verify_doc_sync.py --gate         # 문서 수치 ↔ 실측 대조
HOST=127.0.0.1 PORT=8787 node server/server.mjs   # 로컬 서버 + 정적 화면
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots
```

## 도메인 규칙 요약

**알림 (W1–W3)** — 접수 전에 손봐야 하는 서류: `supplement` 보완 필요(필수 누락·불일치·날인 누락·수수료 미납·증명서 만료) · `deadline` 기한 임박(D-3 이내) · `expiry` 첨부 유효기간 임박(30일 이내).

**조용히 통과 (Q1–Q8)** — 기한 만료(`expired`) · 직접 제출 전용(`direct_only`) · 해당 없음(`not_required`) · 임의 서류 누락(`missing`) · 이미 접수·확인(`already_filed`) · 수수료 면제(`fee_exempt`) · 허용 오차 내 불일치(`mismatch`: 주소 표기·면적 ±2%) · 이상 없음(`clean`).

**판단 갈림 (G1)** — `boundary` 면적 허용 오차 경계(2~3%) · `expiry_check` 첨부 유효기간 7일 이내 만료 · `seal_check` 날인·서명 흐림·대리 서명 · `fee_check` 수수료 감면·면제 대상 확인 · `unclassified`.

**거절 사유** — 면적 경계는 알리지 않음 · 날인 확인은 알리지 않음 · 유효기간 임박 확인은 알리지 않음 · 이 유형의 판단 갈림은 알리지 않음 · 이 서류만 넘어감.

## 경계

- 자동 제출·자동 첨부·수수료 자동 결제·계정 로그인은 하지 않는다. 보완 카드(고칠 항목·마감·접수처·제출 전 확인)만 제시하고 보완·제출 결정은 사람이 승인한다.
- 구조화된 기재·요건(상호·대표자·사업자번호·주소·면적·업종·날인·수수료·유효기간·기한) 기준이라 서류 본문의 서술 내용·첨부 이미지 품질·심사 기준은 다루지 못한다.
- 모든 판단은 결정적이며 외부 LLM·네트워크를 부르지 않는다(의존성 0, Node 20+ 표준 라이브러리 · 브라우저 표준 API).

## 라이선스

MIT — [`LICENSE`](LICENSE)
