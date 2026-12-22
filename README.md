# 🌙 달빛사주방 — 실시간 웹 올인원 (v7.2 · 실제 주문 검증형 별점 후기 + v7 무료 오픈 체험 모드 + v6 오프닝 스토리·직접 고민 입력·실사 도령 영상·보이스·컷신)

> 이 폴더는 `dalbit900/tarot` GitHub Pages로 올리는 프런트엔드입니다.
> 백엔드와 배포 안내는 `downloads/dalbit-saju/apps-script/` 에만 두세요. (이 저장소에 올리지 않습니다)

## v7.2 · 실제 주문 검증형 별점 후기 (100% 실제 COMPLETED 주문만 · 가짜·더미 0개)
- **첫 화면(`#stepWelcome`) 하단 — `🌙 다녀가신 분들의 이야기` 금박 카드**: `GET ?action=reviews`로 공개 후기를 불러옵니다.
  - 상단 금박 배지 **`🌙 현재까지 사주 본 분 · 총 N명`** — 서버가 `주문` 시트에서 센 실제 `COMPLETED` 주문 수(`totalCompleted`, 부풀리기·가짜 금지). 후기가 0건이어도 실제 이용자 수를 정직하게 보여 줍니다.
  - 평균 별점·총 후기 건수 배지(`★ 4.9 · 후기 7건`, 후기 0건이면 숨김) + 최근 후기 **최대 6개** 슬림 리스트(마스킹 닉네임 · 운세 카테고리 · 별점 · 한 줄평 · `YYYY.MM.DD`).
  - 후기가 0건이면 **`아직 남겨진 후기가 없어요 — 첫 번째 후기의 주인공이 되어 주세요 🌙`** 정직한 빈 상태. (가짜·예시 후기 0개)
  - **`후기 남기기` 토글 폼**: **휴대폰 번호**(필수, 10~11자리 자동 하이픈) + 별점 1~5 + 한 줄평(5~200자) + 닉네임(선택) → `POST { action:'submitReview', phone, rating, comment, nickname? }`. 서버가 `주문` 시트 22번째 열(`연락처(전화번호)`)에서 그 번호의 **COMPLETED 주문**을 찾아(최근 주문 중 아직 후기가 없는 주문) 등록합니다. 완료 내역이 없으면 **`풀이 완료 내역이 확인되는 번호만 후기를 남길 수 있어요!`** 안내.
- **풀이 결과(`#stateResult`) 하단 — `⭐ 이번 풀이, 어떠셨나요?` 금박 카드**: 별 1~5 터치 + 한 줄평(5~200자) + 닉네임(선택) + **`후기 남기기`** 버튼 → `POST { action:'submitReview', orderId, phone?, rating, comment, nickname? }` 즉시 전송(1주문 1회 · 완료된 주문만). 등록되면 **감사 배지**로 바뀌고 같은 `orderId`는 `localStorage('dalbit_reviews_v1')`로 중복 폼을 숨깁니다.
- **개인정보 보호**: 공개 `reviews` 응답은 `{ displayName(앞 1글자+`**`), topic, rating, comment, date }` 5필드만 — 전화번호·`orderId`·실명·생년월일 절대 비노출. `submitReview` 응답은 `{ ok:true, reviewId }`만 반환.
- **XSS 방지**: 모든 후기·오류 문구는 `textContent` 로만 렌더링(HTML 주입 불가).

## v7 · 무료 오픈 체험 모드 (1일 1회 · 정식 오픈 전)
- 앱이 로드되면 `GET ?action=ping`으로 서버의 무료 모드를 확인합니다(`freeMode`, `freeDailyLimit`, `freeTodayCount`, `freeRemaining`). **`freeMode: true`일 때만** 아래 무료 UI가 켜지고, `false`(유료 복귀)면 기존 결제·캡처 화면이 100% 그대로 동작합니다.
- 웰컴 상단 **금박 배지**: `🎁 정식 오픈 전 · 1일 1회 무료 체험 중` + ping이 준 남은 자리를 조용히 표시(`오늘 남은 무료 자리 N · 선착순` / 자리 마감 시 `오늘 무료 자리 마감 · 내일 자정에 다시 열려요`).
- **익명 기기 ID** `localStorage('dalbit_device_id_v1')` (`dev-` + 24 hex) — 서버에 `deviceId`로 함께 전송해 같은 기기의 1일 1회 중복을 차단합니다.
- **무료 동선**: 오프닝 → 웰컴 → 1단계(타로 3장) → 2단계(상품 선택 숨김 · 버튼 **`🎁 무료로 사주·타로 풀이 열기 →`**) → **3단계(결제·캡처) 생략** → 4단계 도령 컷신(`read → seal`, 입금 확인 장면 건너뛰기) → 즉시 결과 리포트.
- `free_limit_user` 응답 → **「오늘의 무료 풀이를 이미 받으셨어요!」** + `오늘 받은 풀이 바로 보기 →` 버튼(기존 결과 `openResultById(orderId)` 조회) / `free_limit_daily` 응답 → **「오늘 무료 풀이 자리가 모두 찼어요. 내일 자정에 다시 열립니다!」**.
- 제출 payload에 `deviceId`가 추가되고, 무료 모드에서는 `product: 0`·`image` 생략으로 전송합니다.

## 흐름
-1. **첫 진입 사주·타로 소개 오프닝 (`#introStory`)** — 기존 `assets/scholar/scholar-welcome.mp4`를 다크 비네팅 배경으로 재활용한 3장면(사주(四柱) → 타로(Tarot) → 달빛사주방, 각 2.6초, Song Myung 금빛 자막) + `assets/voice/intro.mp3`(약 10.5초, `ko-kr-assistant-5` 64kbps mono 24kHz) · 우측 하단 「건너뛰기 ›」 · 하단 「🔊 음성으로 듣기」(`dalbit_voice_v1` 존중, 자동재생 차단 시 첫 탭 재생) · `localStorage('dalbit_intro_seen_v1')`로 재방문 스킵(웰컴의 작은 「↻ 이야기 다시 보기」로 재시청) · `?orderId=` / `?phone=` URL이면 완전 생략.
0. **꼬마도령 웰컴 인트로 (`#stepWelcome`)** — K-드라마 사극 화보급 **실사 AI 도령 영상 3종**(`assets/scholar/scholar-*.mp4`, `autoplay muted loop playsinline` + WebP 포스터, radial 비네팅 마스크 · 5.5s 부유). 말풍선 인사(타이핑 0.5~1.2초).
   - **우측 상단 🔊 소리/🔇 음소거 토글** — `localStorage('dalbit_voice_v1')` 기억(기본 켜짐). 자동재생 정책상 첫 화면은 조용히 대기 → 첫 사용자 터치/🔊 탭에 `welcome.mp3` 1회 재생(중복 X). 음소거 즉시 `pause()` + 이후 모든 장면 조용. **운영 중 API 비용 0원**의 정적 MP3 4개(`welcome/deposit/read/seal`, 64kbps mono 24kHz, 28~46KB).
   - **운세 선택 2열×3행**(💘 연애운 · 💰 재물운 · 🧭 진로운 · 🌟 종합운 · 🌙 신년운세 · 🔮 재회운)에서 1탭 → 즉시 말풍선이 **운세별 도령 맞춤 반응 대사**로 교체 + 도령 클로즈업(`scale(1.06)`) + **비주얼노벨 컷신 브리지 오버레이**(Song Myung 서체, 약 1.0초, 어두운 먹빛·금빛 커튼) → `#page1` 타로 테이블 페이드인. 모든 단계 전환은 0.45~0.6s opacity+translateY 디졸브(`prefers-reduced-motion` 존중).
   - **직접 고민 입력칸**(운세 그리드 바로 아래) — placeholder 「다른 고민이 있으신가요? (궁합·시험·이사·이직·건강·사업 등)」(`maxlength=120`) + 「이 고민으로 시작하기 →」 · 빈칸이면 부드러운 안내 + shake · 제출 시 「말씀하신 이야기, 세 장의 카드로 함께 비춰 보겠습니다.」 컷신(서브라벨에 입력 고민 요약) → `#page1` 배지 `✍️ ...` → `#page2` `#concern`에 주제 칩 매핑 + 상세 질문칸 100% 자동 입력(서버가 허용하는 9개 주제 중 흐름에 맞는 주제로 매핑하고 입력 고민은 `question`으로 전달).
   - 1단계 타로 테이블 상단 안내 줄: 「자, 마음이 끌리는 카드 세 장도 한 번 골라 보셔요.」 → 3장을 다 고르면 「좋아요, 이제 이야기를 적어 주셔요」로 버튼·배지가 자연스럽게 전환.
   하단 보조 버튼 **「📱 휴대폰 번호로 지난 풀이 보기」**(휴대폰 탭으로 모달 즉시 오픈, 저장된 번호 자동 채움) · **「🔎 주문번호로 찾기」**. 최근 본 풀이가 있으면 웰컴 상단에 **「✨ 최근 본 풀이 이어보기 (DB-XXXX)」** 금박 배너. `?orderId=DB-XXXX` / `?phone=010...` URL로 오면 웰컴을 건너뛰고 바로 결과·조회.
1. **타로 뽑기** — 78장 부채꼴에서 3장 선택 (No.N 배지 · 이름/방향은 결과 공개 전까지 숨김).
   벨벳 타로 테이블 매트 위 금박 테두리 카드.
2. **정보 입력** — 닉네임(선택) · **휴대폰 번호(선택·권장, `010-xxxx-xxxx` 자동 하이픈, `localStorage` 기억)** · 생년월일 · 시간(모름 체크) · 양력/음력(+윤달) · 성별 · 고민 주제(웰컴 선택값 자동 반영, `#concern`) + 상세 질문 · 상품(1회 1,500원 / 3회권 3,000원 +1회 무료). 입력 즉시 사주 원국 실시간 미리보기.
3. **입금 & 캡처 업로드** — 토스뱅크 1001-9152-6392 (예금주 김*혁) 원탭 복사 **또는** 💛 카카오페이 송금 버튼(`https://qr.kakaopay.com/FHK5gZbmd`) + 입금 캡처 사진(최대 900px JPEG 자동 압축) 미리보기.
4. **실시간 검증 & 결과** — 실사 도령 **장면 영상 3종**(`scholar-deposit.mp4` / `scholar-reading.mp4` / `scholar-welcome.mp4`)이 천간·지지 회전 링 위에서 **0.7s 크로스페이드**로 전환되며 6단계 내레이션과 연동 — 1단계 `data-scene="deposit"`(돋보기로 입금 쪽지 확인) → 2~5단계 `read`(부채·수정구·한지·타로 3장) → 6단계 `seal`(따뜻한 미소 + 붉은 낙관 吉 도장). 장면 진입 시 `deposit.mp3` / `read.mp3` / `seal.mp3` 1회 재생(이전 오디오 `pause()` — 겹침 방지). → 타로 3장 공개 · 1080×1920 사주 요약표 Canvas 카드(이미지 저장) · 섹션별 풀 리포트 · 주문번호(DB-XXXX) · 주문번호/휴대폰 번호로 다시 보기.
   - **보류(pending_review)·오류 화면**: `scholar-welcome.webp`를 작게 재활용한 미니 도령(추가 생성 0, 일관성 100%) + 차분한 안내 + 주문번호 + 「다시 확인하기」.
   - **자동 저장·이어하기**: 진행 상태(뽑은 카드·입력 정보·단계)를 `localStorage`에 저장 → 나갔다 들어오거나 새로고침하면 「읽던 자리가 남아 있어요 — 이어서 보기 / 처음부터 뽑기」 선택. 최근 본 결과는 최대 10건 저장(중복 제거).

## 파일
| 파일 | 내용 |
|---|---|
| `index.html` | 0~4단계 화면 마크업 + 실사 도령 `<video>`(웰컴·로딩 3장면) · 보이스 토글 · 컷신 오버레이 · 보류/오류 미니(깊은 밤하늘 × 금박 #E8C56E/#F5C76B × 한지 질감, 모바일 390×844 최적화) |
| `css/style.css` | 디자인 아이덴티티·컴포넌트·실사 도령 영상 비네팅 마스크/부유 모션·장면 크로스페이드(`data-scene`)·보이스 토글·컷신 전환 스타일 (Google Fonts: Song Myung · Gowun Batang · Noto Serif KR) |
| `js/saju.js` | 사주(만세력) 계산 — `사주계산.py`/`make_saju_card.py` 로직 이식 + 음력 변환(1000~2050) |
| `js/sajucard.js` | 사주 요약표 1080×1920 Canvas 렌더러 (`make_saju_card.py` 디자인 이식) |
| `js/app.js` | 0~4단계 흐름·운세 선택 컷신/맞춤 반응·말풍선 타이핑·보이스 제어(Voice)·입금 캡처 압축·API 연동·데모 모드·로딩 내레이션/장면 전환·localStorage 저장/복원·주문번호/휴대폰 조회·URL 복귀 |
| `assets/scholar/scholar-welcome/deposit/reading.mp4` | 실사 도령 모션 루프 3종 (3초 · 무음 · 540×960 · 174~262KB) + 포스터 `scholar-*.webp` (600px·q86·37~57KB) |
| `assets/voice/intro.mp3` | v6 오프닝 보이스 (`ko-kr-assistant-5` · 64kbps mono 24kHz · 약 10.5초 · 85KB) |
| `assets/voice/welcome/deposit/read/seal.mp3` | 꼬마도령 보이스 4종 (`ko-kr-assistant-5` · 64kbps mono 24kHz · 28~46KB) |
| `cards/01.webp ~ 78.webp` | Rider–Waite 타로 원화 78장 |

## 저장 · 다시 보기 (localStorage)
| 키 | 내용 |
|---|---|
| `dalbit_progress_v1` | 진행 중인 단계·뽑은 카드 3장·입력 정보 (나갔다 들어와도 이어하기) |
| `dalbit_recent_v1` | 최근 본 결과 최대 10건 (`orderId`, 시각, 휴대폰 번호, 결과 전체) |
| `dalbit_phone_v1` | 마지막으로 입력한 휴대폰 번호 (다음 방문 시 자동 채움) |
| `dalbit_orders_v1` | 데모 모드 결과 (기존 유지) |
| `dalbit_voice_v1` | 보이스 켜짐/음소거 (`1`/`0`, 기본 켜짐) |
| `dalbit_intro_seen_v1` | v6 첫 진입 오프닝 시청/건너뛰기 완료 (`1`이면 재방문 시 생략) |
| `dalbit_device_id_v1` | v7 익명 기기 ID (`dev-…`, 1일 1회 무료 중복 차단용) |
| `dalbit_reviews_v1` | v7.2 후기 등록 기록 (`{ [orderId]: { rating, reviewId?, ts } }` — 같은 주문 중복 폼 숨김) |

- **다시 보기 모달 탭 2개**: `주문번호로 찾기` (기존) / `휴대폰 번호로 찾기` (`?action=lookupByPhone&phone=010xxxxxxxx` + 이 기기에 저장된 내역 병합 표시 — 서버 배포 전에도 로컬 내역으로 즉시 동작).
- 개인정보(전화번호)는 결과 다시 보기 용도로만 사용됩니다.

## API 연결
`js/app.js` 맨 위:

```js
var API_ENDPOINT = "";   // ← Google Apps Script 웹 앱 URL을 여기에 붙여넣기
```

- 비어 있으면 **데모 모드** (실제 검증 없이 샘플 리포트)로 모든 화면이 동작합니다.
- 연결 후에는 같은 화면에서 실제 입금 확인 + AI 리포트가 열립니다.
- 프런트에는 어떤 API 키·계좌 실명도 넣지 않습니다. 계좌 표시는 `1001-9152-6392 (예금주 김*혁)` 뿐입니다.
- 입금은 토스뱅크 계좌이체와 카카오페이 송금을 모두 지원합니다(백엔드가 카카오페이 송금 완료 캡처도 자동 판독).
- 제출 payload에는 `phone`(숫자 10~11자리 정규화)이 포함됩니다.

## 배포 전 체크
- 백엔드 파일(`apps-script/` 등)이 이 폴더에 없는지 확인
- `js/app.js` 의 `API_ENDPOINT` 에 `/exec` 로 끝나는 웹 앱 URL이 들어갔는지 확인
- `GET {API}?action=reviews` → `{ status:'ok', count, avgRating, totalCompleted, reviews:[{displayName, topic, rating, comment, date}] }` (v7.2)
- `POST {API}` `{ action:'submitReview', orderId | phone, rating, comment, nickname? }` → `{ ok:true, reviewId }` (v7.2)
- 업로드 대상: `index.html`, `css/`, `js/`, `cards/`, `assets/`(scholar·voice), `README.md`
