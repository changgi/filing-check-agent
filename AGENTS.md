# AGENTS.md — filing-check-agent

서류 검수대(Filing Check Agent). 신청자·사업자 프로필과 행정·인허가·신고 서류 묶음을 대조해 접수 전에 보완할 서류만 근거와 보완 카드로 알리고, 기한 만료·직접 제출·해당 없음·임의 누락·허용 오차·수수료 면제·이미 접수·이상 없음은 이유와 함께 조용히 통과시키며, 경계가 걸리는 서류는 사람에게 묻는다.

## 빠른 명령

```bash
npm test                                          # 단위 시험 79개 (node:test)
node scripts/benchmark.mjs --gate --no-write      # 벤치마크 게이트 6/6 (보고서는 쓰지 않음)
node scripts/benchmark.mjs                        # 벤치마크 7회 반복 → reports/benchmark.json · docs/reports/benchmark.js
python3 scripts/verify_doc_sync.py --gate         # 문서 수치 ↔ 실측 대조
HOST=127.0.0.1 PORT=8787 node server/server.mjs   # 로컬 서버 + 정적 화면(docs/)
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots   # Chromium 48검사
```

## 작업 규칙

- 판단 로직은 `docs/engine/` 안에서만 바꾼다. 브라우저(`docs/app/app.js`)와 서버(`server/server.mjs`)는 같은 엔진을 부른다 — 한쪽에만 로직을 두지 않는다.
- 코퍼스(`docs/data/scenarios.js`)는 `node scripts/build_corpus.mjs` 로만 만든다. 시나리오를 바꾸면 생성기에서 고치고, `node scripts/benchmark.mjs` 로 다시 잰 뒤 `BENCHMARK_REPORT.md` · `README.md` · `docs/PRODUCT.md` 수치를 함께 고치고 `verify_doc_sync.py --gate` 로 확인한다.
- 의존성 0 을 지킨다(Node 20+ 표준 라이브러리, 브라우저 표준 API). 외부 요청·LLM 호출을 추가하지 않는다.
- 새 조용히 통과 규칙(Q1–Q8)·알림 규칙(W1–W3)·판단 갈림(G1)이나 거절 사유를 넣으면 `docs/engine/lexicon.js` · `docs/engine/triage.js` 의 `RUNBOOK` 에 근거를 남기고 단위 시험을 더한다.
- 상태 전이는 `STATE_MACHINE` 표에만 추가한다. 표에 없는 전이는 `walkStates` 가 거부한다.
- 기재 대조는 `deriveSignals` 의 순서(검수 범위 밖 사유: 기한 만료 → 직접 제출 → 해당 없음 → 이미 접수 → 임의 누락 → 수수료 면제 → 제출 여부 → 상호 → 대표자 → 사업자번호 → 주소 → 면적 → 업종 → 날인 → 수수료 → 유효기간)를 지킨다.
- 면적은 허용 오차 ±2% 안이면 조용히(`mismatch`), 2~3%는 판단 갈림(`boundary`), 3% 초과는 보완(`supplement`)이다. 유효기간은 7일 이내 판단 갈림(`expiry_check`), 8~30일 알림(`expiry`), 만료는 보완이다.
- 알림 유형 우선순위: 보완 필요(`supplement`) → 판단 갈림(`gray`) → 기한 임박(`deadline`, D-3 이내) → 첨부 유효기간 임박(`expiry`) → 허용 오차 내 불일치(`mismatch`) → 이상 없음(`clean`).
- 한국어/영어 두 벌 문장을 함께 유지한다(`L(ko, en)` · `*_EN` 라벨). `?lang=en` 에서 한글 비율 5% 미만이어야 한다.
- 커밋 전 `npm test` · `benchmark --gate` · `doc-sync` 를 돌린다. 화면을 고쳤으면 E2E 48검사도 돌린다.

<!-- agentic-repo-standard:start -->
## 원칙 문서와 verify (먼저 읽을 것)

판단이 갈리면 아래 문서가 기준이다. 새 기능 · 버그 수정 전에 읽는다.

- `docs/PRODUCT.md` — 무엇을 왜 만드는가, 하지 않는 것, 성공 지표
- `DESIGN.md` — 색 · 글꼴 · 간격 · 컴포넌트 · 접근성 규칙 (다크/라이트 두 벌)
- `docs/SECURITY.md` — 자산 · 행위자 · 신뢰 경계 · 위협(STRIDE) · 비밀 관리
- `.claude/skills/verify/SKILL.md` — 끝내기 전에 `verify.recipe.json` 대로 **실제로 실행**해 확인한다. 건너뜀은 통과가 아니다.
<!-- agentic-repo-standard:end -->
