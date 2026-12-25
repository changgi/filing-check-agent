# EVIDENCE — 서류 검수대 (filing-check-agent)

> 2026-12-25 타산지석 9호 · 2026 LangChain Personal Agent Hackathon
> 모든 수치는 실제 실행 결과다 — 재현 명령을 함께 적는다.

## 한눈에

- **제품**: 「서류 검수대 — Filing Check Agent」 — 신청자·사업자 프로필과 행정·인허가·신고 서류 묶음을 대조해 **접수 전에 고쳐야 할 서류만** 근거·보완 카드로 알리고, 기한 만료·직접 제출·허용 오차·이상 없음은 이유와 함께 조용히 통과시키는 서류 사전 검수 에이전트.
- **저장소**: https://github.com/changgi/filing-check-agent (public, MIT) — 로컬 `/workspace/repos/filing-check-agent`
- **라이브**: https://changgi.github.io/filing-check-agent/ (GitHub Pages, source `main` / `docs`)
- **구조**: `docs/engine/{triage,policy,baseline,evaluate,lexicon,text}.js` · `docs/data/scenarios.js` · `docs/app/{app.js,styles.css}` · `docs/index.html` · `server/server.mjs` · `scripts/{build_corpus.mjs,benchmark.mjs,verify_doc_sync.py}` · `tests/`(단위 4파일 + `e2e_ui.py`) · `docs/{PRODUCT,SECURITY,WEEKLY_MAINTENANCE}.md` · `DESIGN.md` · `AGENTS.md`

## 1. 실측 (32개 시나리오 · 서류 128건 · 정답 알림 26건 · 7회 반복)

| 시스템 | 정밀도 | 재현율 | F1 | TP | FP | FN | 오알람률 | 지연 중앙(ms) | p95(ms) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 단순 Baseline (서류 제목·기재 키워드 매칭) | 0.140 | 0.615 | 0.229 | 16 | 98 | 10 | 86.0% | 0.00 | 0.01 |
| 에이전트 · 기본 규칙 | 0.839 | 1.000 | 0.912 | 26 | 5 | 0 | 16.1% | 0.06 | 0.21 |
| **에이전트 · 학습 규칙 후** | **0.963** | **1.000** | **0.981** | **26** | **1** | **0** | **3.7%** | **0.07** | **0.20** |

- 원시 결과: `reports/benchmark.json` · `docs/reports/benchmark.js` · 상세: `BENCHMARK_REPORT.md`
- 거절 → 규칙 → 회귀시험 3건: R-1 활성(면적 경계, 오탐 5→3) · R-2 활성(날인 확인, 오탐 3→1) · R-3 **차단**(F13 A1 거절 → 미탐 1). 화면 E2E 흐름: F21 A3(유효기간 확인) 거절 → R-4 활성(오탐 1→0) · F13 A1 거절 → R-5 차단(미탐 1).
- 코퍼스: 분류 9종(identity 3 · area 3 · expiry 3 · seal 4 · fee 3 · missing 4 · mixed 3 · quiet 5 · ambiguous 4) · 서류 유형(신청서 31 · 첨부서류 27 · 도면 22 · 계약서 21 · 증명서 14 · 확인서 7 · 견적서 3 · 위임장 3) · 정답 유형(supplement 21 · expiry 3 · deadline 2) · 조용히 통과 97 · 판단 갈림 5(면적 경계 2 · 날인 확인 2 · 유효기간 확인 1)

## 2. 표준 · 품질

| 항목 | 결과 | 명령 |
| --- | --- | --- |
| `agentic-repo-standard` lint | **100.0 / 100** · PASS (RS-1~RS-10) | `python3 <툴킷>/skills/agentic-repo-standard/scripts/repo_standard.py lint --project . --json .verify/lint.json --md .verify/lint.md` |
| `agentic-repo-standard` run | **PASS** (checks 7/7 · 기동 236 ms / 한도 1500 · `ci_p90_minutes` N/A) | `… repo_standard.py run --project . --out .verify` |
| 단위 시험 | **79 / 79** (`node:test` · triage 38 · baseline 15 · policy 14 · server 12) | `npm test` |
| 벤치마크 게이트 | **6 / 6 PASS** | `node scripts/benchmark.mjs --gate --no-write` |
| 문서 수치 대조 | **55 / 55** (어긋남 0) | `python3 scripts/verify_doc_sync.py --gate` |
| 화면 E2E (로컬 Chromium) | **48 / 48** — `docs/screenshots/e2e-results.json` | `python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots` |
| AI 티 정적 스캔 (`slop_scan.py`) | 파일 11 · **fail 0 · warn 0 · info 0** | `python3 …/scripts/slop_scan.py check --path docs --gate` |
| `audit_ui_craft.py` (로컬) | **100.0 A+** · core 6/6 · extended 9/9 · release gate ok (failed 0 · warned 0) — `docs/ui-craft-local.json` | `python3 …/scripts/audit_ui_craft.py --url http://127.0.0.1:8787/ --json docs/ui-craft-local.json --gate` |
| verify 리포트 | `docs/verify-report.json` · `docs/verify-report.md` | `.verify/` |

## 3. 도메인 구현 요약

- **기재 대조(`deriveSignals`)**: 검수 범위 밖 사유(기한 만료 → 직접 제출 → 해당 없음 → 이미 접수 → 임의 누락 → 수수료 면제) → 제출 여부 → 상호(법인 표기·띄어쓰기 무시) → 대표자 → 사업자등록번호 → 주소(포함 관계면 표기 차이 허용) → 면적(±2% 허용, 2~3% 경계, 3% 초과 보완) → 업종 → 날인·서명 → 수수료 → 첨부 유효기간(7일 이내 확인 갈림, 8~30일 알림, 만료 보완).
- **알림 W1–W3**: 보완 필요 `supplement`(필수 누락·불일치·날인 누락·수수료 미납·증명서 만료) · 기한 임박 `deadline`(D-3 이내) · 첨부 유효기간 임박 `expiry`(30일 이내). 알림마다 **보완·제출 카드**(마감·고칠 항목 체크리스트·접수처·지금→승인 후·제출 전 확인)가 붙는다.
- **조용히 통과 Q1–Q8**: 기한 만료 `expired` · 직접 제출 전용 `direct_only` · 해당 없음 `not_required` · 임의 서류 누락 `missing` · 이미 접수·확인 `already_filed` · 수수료 면제 `fee_exempt` · 허용 오차 내 불일치 `mismatch` · 이상 없음 `clean`.
- **판단 갈림 G1**: 면적 경계 `boundary` · 유효기간 확인 `expiry_check` · 날인 확인 `seal_check` · 수수료 감면 확인 `fee_check` · 미분류.
- **상태 머신 12상태 · 9단계 trace**: `normalize_filing → parse_documents → match_profile → extract_signals → assess_deadlines → match_runbook → classify_impact → apply_policy → escalate_hitl`.
- **HITL**: 알림은 승인(보완·제출 목록에 담김 — 자동 제출·자동 첨부·수수료 결제 없음) 또는 거절(사유 → 규칙 후보 → 32개 시나리오 회귀시험 → 활성/차단).
- **한국어/영어**: `?lang=en` 또는 상단 `EN` 버튼 — 화면·서류·요건·알림 문장이 영어로 바뀐다(한글 비율 0.0360 < 0.05). **다크/라이트** 테마 토글(`data-theme`).

## 4. 증빙 파일

- `BENCHMARK_REPORT.md` — 채점 정의 · 세 시스템 비교 · 회차별 반복 · 시나리오별 FP/FN · 게이트
- `reports/benchmark.json` · `docs/reports/benchmark.js` — 원시 벤치마크
- `docs/screenshots/` — 01-triage-desktop · 02-hitl-approved · 03-reject-reasons · 04-rule-activated · 05-rule-blocked · 06-replay · 07-rules · 08-benchmark · 09-how · 10-triage-390 · 11-triage-light · 12-triage-en · og-cover.png (1200×630) · `e2e-results.json` · `e2e-results-live.json`
- `docs/ui-craft-local.json` · `docs/ui-craft-live.json`
- `docs/verify-report.json` · `docs/verify-report.md` · `.verify/lint.json` · `.verify/lint.md`
- `.claude/skills/verify/{SKILL.md,verify.recipe.json}` — verify 스킬과 레시피
- `docs/PRODUCT.md` · `DESIGN.md` · `docs/SECURITY.md` · `docs/WEEKLY_MAINTENANCE.md` · `AGENTS.md`

## 5. 배포 (CI · Pages · 라이브)

- **CI**: `.github/workflows/ci.yml` — run [`51793653674`](https://github.com/changgi/filing-check-agent/actions/runs/51793653674) (커밋 `33b807d` `Add CI workflow`) **success** · 잡 `10초`(13:38:46→13:38:56 UTC) · 구문 검사 → `npm test`(79) → 벤치마크 게이트 → 문서 수치 대조 → 서버 health·화면 200 확인 모두 success. 워크플로 커밋은 GitHub App 권한으로 push 할 수 없어 웹 편집기로 `main` 에 커밋했고, 로컬 사본은 `ci/github-workflows/ci.yml` 과 글자까지 같다.
- **Pages**: `main` / `docs` (Deploy from a branch) — Pages build `51793532288` (`30e3fd8`) · `51793651339` (`33b807d`) **success** → https://changgi.github.io/filing-check-agent/ **HTTP 200** (16,527 B) · `/app/app.js` 200 · `/reports/benchmark.js` 200 · `/data/scenarios.js` 200.
- **라이브 E2E**: `docs/screenshots/e2e-results-live.json` — **48 / 48** (같은 Chromium, GitHub Pages 대상: 승인·거절 활성/차단·재생·테마 전환·영어 전환·375px·390px).
- **라이브 ui-craft**: `docs/ui-craft-live.json` — **100.0 A+** · strict pass · release gate 5/5 pass (failed 0 · warned 0) — `mob_390_live` 390px 넘침 0px · `en_switch_live` ko=0.934 → en=0.032.
- **커밋 이력**: `30e3fd8` v1.0.0(53파일, 워크플로 제외) → `33b807d` Add CI workflow(웹 편집기, 63줄) → 증빙 통합 커밋(이 문서·라이브 결과)
- **백업**: Google Drive `peacle` → [`2026_타산지석9호_filing-check-agent_20261225`](https://drive.google.com/drive/folders/1N6c68I4D43hIqVHQI_zzQfSXNzevDsy_) (폴더 `1N6c68I4D43hIqVHQI_zzQfSXNzevDsy_`, 12파일 — 소스 zip · BENCHMARK_REPORT.md · EVIDENCE.md · README.md · benchmark.json · 스크린샷 7장) · `deliverables/hackathon-10-projects-20261225/filing-check-agent_20261225.zip`

## 6. 재현 명령

```bash
npm test                                        # 단위 시험 79개
node scripts/build_corpus.mjs                   # 코퍼스 재생성 (mustFlag ↔ 엔진 교차 확인)
node scripts/benchmark.mjs --gate --no-write    # 벤치마크 게이트 6/6
node scripts/benchmark.mjs                      # 7회 반복 → reports/benchmark.json · docs/reports/benchmark.js
python3 scripts/verify_doc_sync.py --gate       # 문서 수치 ↔ 실측 대조 55/55
HOST=127.0.0.1 PORT=8787 node server/server.mjs
python3 tests/e2e_ui.py --base http://127.0.0.1:8787 --shots docs/screenshots   # 48검사
python3 /workspace/ui-craft-harness/scripts/audit_ui_craft.py --url http://127.0.0.1:8787/ --gate
python3 /workspace/ui-craft-harness/scripts/slop_scan.py check --path docs --gate
```
