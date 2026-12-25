export const BENCHMARK = {
  "generatedAt": "2026-12-25T13:24:14.960Z",
  "corpus": {
    "scenarios": 32,
    "mustFlag": 26,
    "documents": 128,
    "quietDocs": 97,
    "grayAlerts": 5,
    "byCategory": {
      "identity": 3,
      "area": 3,
      "expiry": 3,
      "seal": 4,
      "fee": 3,
      "missing": 4,
      "mixed": 3,
      "quiet": 5,
      "ambiguous": 4
    },
    "byDocType": {
      "신청서": 31,
      "첨부서류": 27,
      "계약서": 21,
      "증명서": 14,
      "도면": 22,
      "견적서": 3,
      "확인서": 7,
      "위임장": 3
    },
    "mustByType": {
      "supplement": 21,
      "expiry": 3,
      "deadline": 2
    },
    "quietByClass": {
      "clean": 61,
      "mismatch": 7,
      "direct_only": 11,
      "missing": 4,
      "already_filed": 2,
      "expired": 8,
      "not_required": 2,
      "fee_exempt": 2
    },
    "grayByClass": {
      "expiry_check": 1,
      "boundary": 2,
      "seal_check": 2
    }
  },
  "repeat": 7,
  "systems": {
    "baseline": {
      "name": "baseline",
      "runs": 7,
      "scenarios": 32,
      "mustFlag": 26,
      "tp": 16,
      "fp": 98,
      "fn": 10,
      "precision": 0.14,
      "recall": 0.615,
      "f1": 0.229,
      "falseAlarmRate": 0.86,
      "falseAlarmPerScenario": 3.063,
      "scenariosWithFalseAlarm": 32,
      "latencyMs": {
        "n": 224,
        "mean": 0.004,
        "sd": 0.016,
        "min": 0,
        "median": 0,
        "p95": 0.01,
        "max": 0.17
      },
      "precisionRange": [
        0.14,
        0.14
      ],
      "recallRange": [
        0.615,
        0.615
      ],
      "f1Range": [
        0.229,
        0.229
      ],
      "perRun": [
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0.017
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0.003
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0.002
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0.006
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0.001
        },
        {
          "tp": 16,
          "fp": 98,
          "fn": 10,
          "precision": 0.14,
          "recall": 0.615,
          "f1": 0.229,
          "meanLatencyMs": 0
        }
      ],
      "perScenario": [
        {
          "id": "F01",
          "title": "세종 분식집 영업신고 — 신청서 상호가 사업자등록증과 다름(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"휴게음식점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"휴게음식점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "위생교육 수료증 — 기재 내용에 \"휴게음식점\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F02",
          "title": "서울 간판 표시 신고 — 신청서 대표자 성명 오기(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"옥외광고물\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "광고물 설계도면 — 기재 내용에 \"옥외광고물\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "간판 제작 견적서 — 기재 내용에 \"옥외광고물\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F03",
          "title": "부산 공예 공방 사업자등록 — 사업자등록번호 한 자리 바뀜(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "신분증 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "공방 시설 도면 — 기재 내용에 \"공예\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F04",
          "title": "경기 베이커리 영업신고 — 신청서 면적이 계약서보다 12% 큼(보완 1)",
          "category": "area",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"제과점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "평면도 — 기재 내용에 \"제과점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"제과점\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "면적 불일치 12% — 67.2㎡ ≠ 60㎡"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F05",
          "title": "세종 미용실 신고 — 신청서 면적 44.8㎡ vs 등록 40㎡(보완 1)",
          "category": "area",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"미용업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"미용업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "위생교육 수료증 — 기재 내용에 \"미용업\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "면적 불일치 12% — 44.8㎡ ≠ 40㎡"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F06",
          "title": "대전 영상 스튜디오 배출시설 신고 — 신청서 면적 79㎡ vs 등록 85㎡(보완 1)",
          "category": "area",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"영상\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "시설 배치도 — 기재 내용에 \"영상\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "방지시설 견적서 — 기재 내용에 \"영상\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "면적 불일치 7.1% — 79㎡ ≠ 85㎡"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F07",
          "title": "서울 공방 간판 신고 — 화재보험 확인서가 이미 만료(보완 1)",
          "category": "expiry",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "사업자등록증 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"공예\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "유효기간 D+5 만료 — 새로 발급 필요"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F08",
          "title": "부산 카페 영업신고 — 위생교육 수료증 유효기간 D-12(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"카페\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "영업신고서 — 기재 내용에 \"카페\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"카페\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F09",
          "title": "세종 식당 영업신고 — 위생교육 수료증 유효기간 D-25(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "영업신고서 — 기재 내용에 \"식당\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "사업자등록증 사본 — 기재 내용에 \"식당\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "조리실 배치도 — 기재 내용에 \"식당\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F10",
          "title": "세종 국숫집 영업신고 — 신청서에 날인·서명 누락(보완 1)",
          "category": "seal",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"국수\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"국수\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "위생교육 수료증 — 기재 내용에 \"국수\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "날인·서명 누락 — 영업신고서"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F11",
          "title": "경기 건축허가 — 위임장에 날인 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "건축허가 신청서 — 기재 내용에 \"신청서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "대지 소유권 증명서 — 기재 내용에 \"증명서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "건축 도면 — 기재 내용에 \"건축\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F12",
          "title": "서울 음식점 간판 신고 — 신청서 서명 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"음식점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "도면 — 기재 내용에 \"음식점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "간판 시공 견적서 — 기재 내용에 \"음식점\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F13",
          "title": "세종 베이커리 영업신고 — 신청서 날인 누락(거절 시험용)",
          "category": "seal",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"제과점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"제과점\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "사업장 위생 점검표 — 기재 내용에 \"제과점\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F14",
          "title": "세종 세탁업 신고 — 수수료 4만 5,000원 미납(보완 1)",
          "category": "fee",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"세탁업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"세탁업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "시설 도면 — 기재 내용에 \"세탁업\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A1",
              "type": "supplement",
              "note": "수수료 4만 5,000원 미납"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F15",
          "title": "대구 꽃집 간판 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "도면 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"화원\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F16",
          "title": "광주 미용실 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"미용업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "시설 도면 — 기재 내용에 \"미용업\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "위생교육 수료증 — 기재 내용에 \"미용업\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F17",
          "title": "세종 카페 영업신고 — 위생교육 수료증 미제출(보완 1)",
          "category": "missing",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "영업신고서 — 기재 내용에 \"카페\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "사업자등록증 사본 — 기재 내용에 \"카페\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"카페\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A2",
              "type": "supplement",
              "note": "필수 서류 미제출 — 위생교육 수료증"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F18",
          "title": "경기 건축허가 — 건축 도면 미제출(보완 1), 위임장은 임의라 조용히",
          "category": "missing",
          "tp": 0,
          "fp": 2,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "건축허가 신청서 — 기재 내용에 \"신청서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "대지 소유권 증명서 — 기재 내용에 \"증명서\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A2",
              "type": "supplement",
              "note": "필수 서류 미제출 — 건축 도면"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F19",
          "title": "세종 학원설립 등록 — 강사 자격 확인서 미제출(보완 1)",
          "category": "missing",
          "tp": 0,
          "fp": 3,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "학원설립 등록 신청서 — 기재 내용에 \"신청서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "사업자등록증 사본 — 기재 내용에 \"학원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "교습소 도면 — 기재 내용에 \"학원\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A2",
              "type": "supplement",
              "note": "필수 서류 미제출 — 강사 자격 확인서"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F20",
          "title": "부산 수산물 영업신고 — 영업신고서 미제출(보완 1), 임의 동의서는 조용히",
          "category": "missing",
          "tp": 0,
          "fp": 2,
          "fn": 1,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "사업자등록증 사본 — 기재 내용에 \"수산\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"수산\" 가 보임"
            }
          ],
          "misses": [
            {
              "doc": "A2",
              "type": "supplement",
              "note": "필수 서류 미제출 — 영업신고서"
            }
          ],
          "latencyMs": 0
        },
        {
          "id": "F21",
          "title": "세종 개발행위허가 — 보완 1 + 기한 임박 1 + 유효기간 확인(판단 갈림) 1 + 직접 제출 1",
          "category": "mixed",
          "tp": 2,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "토지 등기부 증명서 — 기재 내용에 \"증명서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "대지 경계 측량도 — 기재 내용에 \"영상\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F22",
          "title": "서울 사업자등록 — 대표자 불일치 1 + 임대차계약서 유효기간 임박 1",
          "category": "mixed",
          "tp": 2,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "신분증 사본 — 기재 내용에 \"디자인\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "건물 등기부 증명서 — 기재 내용에 \"증명서\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F23",
          "title": "경기 간판 신고 — 기한 임박(D-1) 1 + 사업자등록번호 불일치 1, 이미 접수·기한 지남 2",
          "category": "mixed",
          "tp": 2,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "도면 — 기재 내용에 \"디자인\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"디자인\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F24",
          "title": "서울 공방 간판 신고 — 접수 기한이 지난 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "도면 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"공예\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F25",
          "title": "경기 건축허가 — 방문 창구 직접 제출 전용 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "건축 도면 — 기재 내용에 \"디자인\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "대지 등기부 증명서 — 기재 내용에 \"증명서\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "위임장 — 기재 내용에 \"디자인\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "인감 확인서 — 기재 내용에 \"디자인\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F26",
          "title": "세종 꽃집 간판 신고 — 해당 없음 · 임의 누락 · 허용 오차(면적) · 이상 없음",
          "category": "quiet",
          "tp": 0,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "위생교육 수료증 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "광고물 설계도면 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"화원\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F27",
          "title": "대전 꽃집 간판 신고 — 이미 접수 · 수수료 면제 · 허용 오차(주소) · 직접 제출",
          "category": "quiet",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "광고물 도면 — 기재 내용에 \"화원\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "F28",
          "title": "서울 분식집 영업신고 — 기한 지남 · 해당 없음 · 임의 누락 · 수수료 면제",
          "category": "quiet",
          "tp": 0,
          "fp": 3,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "영업신고서 — 기재 내용에 \"분식\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "가맹 계약서 — 기재 내용에 \"분식\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "사업자등록증 사본 — 기재 내용에 \"분식\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F29",
          "title": "서울 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"공예\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "도면 — 기재 내용에 \"공예\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F30",
          "title": "경기 도자기 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"도자기\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "도면 — 기재 내용에 \"도자기\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "임대차계약서 사본 — 기재 내용에 \"도자기\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "사업자등록증 사본 — 기재 내용에 \"도자기\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F31",
          "title": "세종 식당 영업신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "영업신고서 — 기재 내용에 \"식당\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"식당\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "위생교육 수료증 — 기재 내용에 \"식당\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"식당\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        },
        {
          "id": "F32",
          "title": "대전 화원 간판 신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "any",
              "grayClass": null,
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A2",
              "text": "사업자등록증 사본 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A3",
              "text": "도면 — 기재 내용에 \"화원\" 가 보임"
            },
            {
              "type": "any",
              "grayClass": null,
              "docId": "A4",
              "text": "임대차계약서 사본 — 기재 내용에 \"화원\" 가 보임"
            }
          ],
          "misses": [],
          "latencyMs": 0
        }
      ]
    },
    "agentBase": {
      "name": "agent-base",
      "runs": 7,
      "scenarios": 32,
      "mustFlag": 26,
      "tp": 26,
      "fp": 5,
      "fn": 0,
      "precision": 0.839,
      "recall": 1,
      "f1": 0.912,
      "falseAlarmRate": 0.161,
      "falseAlarmPerScenario": 0.156,
      "scenariosWithFalseAlarm": 5,
      "latencyMs": {
        "n": 224,
        "mean": 0.095,
        "sd": 0.111,
        "min": 0.05,
        "median": 0.06,
        "p95": 0.21,
        "max": 1.52
      },
      "precisionRange": [
        0.839,
        0.839
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.912,
        0.912
      ],
      "perRun": [
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.093
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.088
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.083
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.098
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.133
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.078
        },
        {
          "tp": 26,
          "fp": 5,
          "fn": 0,
          "precision": 0.839,
          "recall": 1,
          "f1": 0.912,
          "meanLatencyMs": 0.093
        }
      ],
      "perScenario": [
        {
          "id": "F01",
          "title": "세종 분식집 영업신고 — 신청서 상호가 사업자등록증과 다름(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.23
        },
        {
          "id": "F02",
          "title": "서울 간판 표시 신고 — 신청서 대표자 성명 오기(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "F03",
          "title": "부산 공예 공방 사업자등록 — 사업자등록번호 한 자리 바뀜(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F04",
          "title": "경기 베이커리 영업신고 — 신청서 면적이 계약서보다 12% 큼(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "F05",
          "title": "세종 미용실 신고 — 신청서 면적 44.8㎡ vs 등록 40㎡(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.12
        },
        {
          "id": "F06",
          "title": "대전 영상 스튜디오 배출시설 신고 — 신청서 면적 79㎡ vs 등록 85㎡(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "F07",
          "title": "서울 공방 간판 신고 — 화재보험 확인서가 이미 만료(보완 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "F08",
          "title": "부산 카페 영업신고 — 위생교육 수료증 유효기간 D-12(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F09",
          "title": "세종 식당 영업신고 — 위생교육 수료증 유효기간 D-25(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F10",
          "title": "세종 국숫집 영업신고 — 신청서에 날인·서명 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F11",
          "title": "경기 건축허가 — 위임장에 날인 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F12",
          "title": "서울 음식점 간판 신고 — 신청서 서명 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F13",
          "title": "세종 베이커리 영업신고 — 신청서 날인 누락(거절 시험용)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F14",
          "title": "세종 세탁업 신고 — 수수료 4만 5,000원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.19
        },
        {
          "id": "F15",
          "title": "대구 꽃집 간판 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "F16",
          "title": "광주 미용실 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "F17",
          "title": "세종 카페 영업신고 — 위생교육 수료증 미제출(보완 1)",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F18",
          "title": "경기 건축허가 — 건축 도면 미제출(보완 1), 위임장은 임의라 조용히",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "F19",
          "title": "세종 학원설립 등록 — 강사 자격 확인서 미제출(보완 1)",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F20",
          "title": "부산 수산물 영업신고 — 영업신고서 미제출(보완 1), 임의 동의서는 조용히",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "F21",
          "title": "세종 개발행위허가 — 보완 1 + 기한 임박 1 + 유효기간 확인(판단 갈림) 1 + 직접 제출 1",
          "category": "mixed",
          "tp": 2,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "expiry_check",
              "docId": "A3",
              "text": "토지 등기부 증명서 — 첨부 유효기간 7일 이내 만료 — 확인 필요 토지 등기부 증명서 토지 등기부 증명서 — 유효기간 D-4 — 7일 이내 만료 · 확인 필요"
            }
          ],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F22",
          "title": "서울 사업자등록 — 대표자 불일치 1 + 임대차계약서 유효기간 임박 1",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F23",
          "title": "경기 간판 신고 — 기한 임박(D-1) 1 + 사업자등록번호 불일치 1, 이미 접수·기한 지남 2",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F24",
          "title": "서울 공방 간판 신고 — 접수 기한이 지난 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.22
        },
        {
          "id": "F25",
          "title": "경기 건축허가 — 방문 창구 직접 제출 전용 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F26",
          "title": "세종 꽃집 간판 신고 — 해당 없음 · 임의 누락 · 허용 오차(면적) · 이상 없음",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F27",
          "title": "대전 꽃집 간판 신고 — 이미 접수 · 수수료 면제 · 허용 오차(주소) · 직접 제출",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.16
        },
        {
          "id": "F28",
          "title": "서울 분식집 영업신고 — 기한 지남 · 해당 없음 · 임의 누락 · 수수료 면제",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.19
        },
        {
          "id": "F29",
          "title": "서울 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "boundary",
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 면적 허용 오차 경계(2~3%) — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 면적 차이 2.6% — 허용 오차 경계(2~3%) · 확인 필요 (서류 51.3㎡ / 등록 "
            }
          ],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "F30",
          "title": "경기 도자기 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "boundary",
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 면적 허용 오차 경계(2~3%) — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 면적 차이 2.6% — 허용 오차 경계(2~3%) · 확인 필요 (서류 82.1㎡ / 등록 "
            }
          ],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F31",
          "title": "세종 식당 영업신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "seal_check",
              "docId": "A1",
              "text": "영업신고서 — 날인·서명이 흐리거나 대리 서명 — 확인 필요 영업신고서 영업신고서 — 날인·서명 확인 필요 — \"영업신고서\" 의 날인이 흐리거나 대리 서명입니다"
            }
          ],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F32",
          "title": "대전 화원 간판 신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "seal_check",
              "docId": "A1",
              "text": "옥외광고물 표시 신고서 — 날인·서명이 흐리거나 대리 서명 — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 날인·서명 확인 필요 — \"옥외광고물 표시 신고서\" 의 날인이 흐리거나 대리 서명입니다"
            }
          ],
          "misses": [],
          "latencyMs": 0.06
        }
      ]
    },
    "agentLearned": {
      "name": "agent-learned",
      "runs": 7,
      "scenarios": 32,
      "mustFlag": 26,
      "tp": 26,
      "fp": 1,
      "fn": 0,
      "precision": 0.963,
      "recall": 1,
      "f1": 0.981,
      "falseAlarmRate": 0.037,
      "falseAlarmPerScenario": 0.031,
      "scenariosWithFalseAlarm": 1,
      "latencyMs": {
        "n": 224,
        "mean": 0.09,
        "sd": 0.054,
        "min": 0.05,
        "median": 0.07,
        "p95": 0.2,
        "max": 0.37
      },
      "precisionRange": [
        0.963,
        0.963
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.981,
        0.981
      ],
      "perRun": [
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.099
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.095
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.086
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.088
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.091
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.083
        },
        {
          "tp": 26,
          "fp": 1,
          "fn": 0,
          "precision": 0.963,
          "recall": 1,
          "f1": 0.981,
          "meanLatencyMs": 0.086
        }
      ],
      "perScenario": [
        {
          "id": "F01",
          "title": "세종 분식집 영업신고 — 신청서 상호가 사업자등록증과 다름(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F02",
          "title": "서울 간판 표시 신고 — 신청서 대표자 성명 오기(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "F03",
          "title": "부산 공예 공방 사업자등록 — 사업자등록번호 한 자리 바뀜(보완 1)",
          "category": "identity",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "F04",
          "title": "경기 베이커리 영업신고 — 신청서 면적이 계약서보다 12% 큼(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F05",
          "title": "세종 미용실 신고 — 신청서 면적 44.8㎡ vs 등록 40㎡(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F06",
          "title": "대전 영상 스튜디오 배출시설 신고 — 신청서 면적 79㎡ vs 등록 85㎡(보완 1)",
          "category": "area",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F07",
          "title": "서울 공방 간판 신고 — 화재보험 확인서가 이미 만료(보완 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F08",
          "title": "부산 카페 영업신고 — 위생교육 수료증 유효기간 D-12(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F09",
          "title": "세종 식당 영업신고 — 위생교육 수료증 유효기간 D-25(유효기간 임박 1)",
          "category": "expiry",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F10",
          "title": "세종 국숫집 영업신고 — 신청서에 날인·서명 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F11",
          "title": "경기 건축허가 — 위임장에 날인 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F12",
          "title": "서울 음식점 간판 신고 — 신청서 서명 누락(보완 1)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F13",
          "title": "세종 베이커리 영업신고 — 신청서 날인 누락(거절 시험용)",
          "category": "seal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F14",
          "title": "세종 세탁업 신고 — 수수료 4만 5,000원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.16
        },
        {
          "id": "F15",
          "title": "대구 꽃집 간판 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "F16",
          "title": "광주 미용실 신고 — 수수료 3만원 미납(보완 1)",
          "category": "fee",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "F17",
          "title": "세종 카페 영업신고 — 위생교육 수료증 미제출(보완 1)",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F18",
          "title": "경기 건축허가 — 건축 도면 미제출(보완 1), 위임장은 임의라 조용히",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "F19",
          "title": "세종 학원설립 등록 — 강사 자격 확인서 미제출(보완 1)",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F20",
          "title": "부산 수산물 영업신고 — 영업신고서 미제출(보완 1), 임의 동의서는 조용히",
          "category": "missing",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "F21",
          "title": "세종 개발행위허가 — 보완 1 + 기한 임박 1 + 유효기간 확인(판단 갈림) 1 + 직접 제출 1",
          "category": "mixed",
          "tp": 2,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "gray",
              "grayClass": "expiry_check",
              "docId": "A3",
              "text": "토지 등기부 증명서 — 첨부 유효기간 7일 이내 만료 — 확인 필요 토지 등기부 증명서 토지 등기부 증명서 — 유효기간 D-4 — 7일 이내 만료 · 확인 필요"
            }
          ],
          "misses": [],
          "latencyMs": 0.25
        },
        {
          "id": "F22",
          "title": "서울 사업자등록 — 대표자 불일치 1 + 임대차계약서 유효기간 임박 1",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "F23",
          "title": "경기 간판 신고 — 기한 임박(D-1) 1 + 사업자등록번호 불일치 1, 이미 접수·기한 지남 2",
          "category": "mixed",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F24",
          "title": "서울 공방 간판 신고 — 접수 기한이 지난 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F25",
          "title": "경기 건축허가 — 방문 창구 직접 제출 전용 서류 4건",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F26",
          "title": "세종 꽃집 간판 신고 — 해당 없음 · 임의 누락 · 허용 오차(면적) · 이상 없음",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F27",
          "title": "대전 꽃집 간판 신고 — 이미 접수 · 수수료 면제 · 허용 오차(주소) · 직접 제출",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.22
        },
        {
          "id": "F28",
          "title": "서울 분식집 영업신고 — 기한 지남 · 해당 없음 · 임의 누락 · 수수료 면제",
          "category": "quiet",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.15
        },
        {
          "id": "F29",
          "title": "서울 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "F30",
          "title": "경기 도자기 공방 간판 신고 — 면적 차이 2.6% (허용 오차 경계, 판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F31",
          "title": "세종 식당 영업신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "F32",
          "title": "대전 화원 간판 신고 — 신청서 날인이 흐림·대리 서명 (판단 갈림)",
          "category": "ambiguous",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        }
      ]
    }
  },
  "learning": {
    "episodes": [
      {
        "scenarioId": "F29",
        "docId": "A1",
        "reasonCode": "boundary_ok",
        "why": "면적 차이가 허용 오차를 살짝 넘은 경계 사례는 매번 올릴 필요가 없다",
        "accepted": true,
        "message": "오탐 2건 감소 · 미탐 0건",
        "ruleId": "R-1",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 26,
          "fpBefore": 5,
          "fnBefore": 0,
          "tpAfter": 26,
          "fpAfter": 3,
          "fnAfter": 0,
          "fpReduced": 2,
          "fpFixed": [
            {
              "scenarioId": "F29",
              "type": "gray",
              "grayClass": "boundary",
              "text": "옥외광고물 표시 신고서 — 면적 허용 오차 경계(2~3%) — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 면적 차이 2.6% — 허용 오차 경계"
            },
            {
              "scenarioId": "F30",
              "type": "gray",
              "grayClass": "boundary",
              "text": "옥외광고물 표시 신고서 — 면적 허용 오차 경계(2~3%) — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 면적 차이 2.6% — 허용 오차 경계"
            }
          ],
          "missList": [],
          "reason": "오탐 2건 감소 · 미탐 0건",
          "cases": 32
        }
      },
      {
        "scenarioId": "F31",
        "docId": "A1",
        "reasonCode": "seal_check_ok",
        "why": "날인이 흐리다는 이유만으로 올리는 확인 알림은 내가 직접 본다",
        "accepted": true,
        "message": "오탐 2건 감소 · 미탐 0건",
        "ruleId": "R-2",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 26,
          "fpBefore": 3,
          "fnBefore": 0,
          "tpAfter": 26,
          "fpAfter": 1,
          "fnAfter": 0,
          "fpReduced": 2,
          "fpFixed": [
            {
              "scenarioId": "F31",
              "type": "gray",
              "grayClass": "seal_check",
              "text": "영업신고서 — 날인·서명이 흐리거나 대리 서명 — 확인 필요 영업신고서 영업신고서 — 날인·서명 확인 필요 — \"영업신고서\" 의 날인이 흐리거나 대리 서명입니다"
            },
            {
              "scenarioId": "F32",
              "type": "gray",
              "grayClass": "seal_check",
              "text": "옥외광고물 표시 신고서 — 날인·서명이 흐리거나 대리 서명 — 확인 필요 옥외광고물 표시 신고서 옥외광고물 표시 신고서 — 날인·서명 확인 필요 — \"옥외광고물 "
            }
          ],
          "missList": [],
          "reason": "오탐 2건 감소 · 미탐 0건",
          "cases": 32
        }
      },
      {
        "scenarioId": "F13",
        "docId": "A1",
        "reasonCode": "this_only",
        "why": "F13 A1 영업신고서 보완 알림을 건너뛰려 함",
        "accepted": false,
        "message": "미탐 1건 발생 — 규칙 차단",
        "ruleId": "R-3",
        "validation": {
          "passed": false,
          "misses": 1,
          "tpBefore": 26,
          "fpBefore": 1,
          "fnBefore": 0,
          "tpAfter": 25,
          "fpAfter": 1,
          "fnAfter": 1,
          "fpReduced": 0,
          "fpFixed": [],
          "missList": [
            {
              "scenarioId": "F13",
              "title": "세종 베이커리 영업신고 — 신청서 날인 누락(거절 시험용)",
              "doc": "A1",
              "type": "supplement",
              "note": "날인·서명 누락 — 영업신고서 (거절 시험용)"
            }
          ],
          "reason": "미탐 1건 발생 — 규칙 차단",
          "cases": 32
        }
      }
    ],
    "activeRules": [
      {
        "id": "R-1",
        "reasonCode": "boundary_ok",
        "reasonText": "면적 경계는 알리지 않음",
        "scope": {
          "reasonType": "gray",
          "grayClass": "boundary"
        }
      },
      {
        "id": "R-2",
        "reasonCode": "seal_check_ok",
        "reasonText": "날인 확인은 알리지 않음",
        "scope": {
          "reasonType": "gray",
          "grayClass": "seal_check"
        }
      }
    ]
  }
};
