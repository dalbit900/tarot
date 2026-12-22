/* ═══════════════════════════════════════════════════════════════════════
   🌙 달빛사주방 — 실시간 웹 올인원 (v2) 앱 로직
   · 1단계 타로 3장 → 2단계 정보 입력 → 3단계 입금·캡처 업로드 → 4단계 실시간 검증·결과
   · 백엔드: Google Apps Script 웹 앱 연동 — 인증 정보·키는 프런트에 없음
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ★★★ 여기에 발급받은 Google Apps Script 웹 앱 URL을 붙여넣으세요 ★★★
     예: https://script.google.com/macros/s/AKfycb..../exec
     (비어 있으면 데모 모드로 동작해요. DEPLOY.md 참고) */
  var API_ENDPOINT = "https://script.google.com/macros/s/AKfycbzeACXRWJ9gCyq1p0hw0h3Gb2BZYvTUTPzi3X0KTB_n21rQ9ii5t94fPIDhExLOZOHuuw/exec";
  var API = (window.DALBIT_CONFIG && window.DALBIT_CONFIG.API_ENDPOINT) || API_ENDPOINT;
  var DEMO_MODE = !API;

  var POS = ['과거', '현재', '앞으로'];
  var ACCT_NUM = '1001-9152-6392';
  var PRODUCTS = {
    '1500': { name: '1회 풀이', price: 1500, label: '1회 풀이 · 1,500원' },
    '3000': { name: '3회권 (+1회 무료)', price: 3000, label: '3회권 · 3,000원 (+1회 무료)' }
  };
  /* 웰컴 화면 운세 선택 → 2단계 고민 주제 자동 선택 */
  var FORTUNE_META = {
    '연애운': { ico: '💘' },
    '재물운': { ico: '💰' },
    '진로운': { ico: '🧭' },
    '종합운': { ico: '🌟' },
    '신년운세': { ico: '🌙' },
    '재회운': { ico: '🔮' },
    '궁합': { ico: '💞' },
    '합격·직장운': { ico: '🍀' },
    '오늘의 운세': { ico: '☀️' }
  };
  var DEMO_ORDER_ID = 'DB-DEMO';
  var LS_KEY = 'dalbit_orders_v1';
  var LS_PROGRESS = 'dalbit_progress_v1';
  var LS_RECENT = 'dalbit_recent_v1';
  var LS_PHONE = 'dalbit_phone_v1';
  var LS_VOICE = 'dalbit_voice_v1';
  var LS_INTRO_SEEN = 'dalbit_intro_seen_v1';
  var LS_DEVICE = 'dalbit_device_id_v1';
  /* v7 · 무료 오픈 전환 — 서버 ping(action=ping) 응답으로 결정. 기본 false(유료 UI 유지) */
  var FREE_CONFIG = { mode: false, dailyLimit: 50, todayCount: 0, remaining: null, loaded: false };
  var RECENT_MAX = 10;
  var INTRO_SCENE_MS = 2600;
  var CUSTOM_CONCERN_REPLY = '말씀하신 이야기, 세 장의 카드로 함께 비춰 보겠습니다.';
  var CUSTOM_TOPICS = ['연애운', '재물운', '진로운', '종합운', '궁합', '신년운세', '재회운', '합격·직장운', '오늘의 운세'];
  /* 운세별 꼬마도령 맞춤 반응 대사 (웰컴 말풍선 즉시 교체 + 컷신 브리지) */
  var FORTUNE_REPLY = {
    '연애운': '설레는 인연의 결이 느껴집니다. 카드로 비춰 볼게요.',
    '재물운': '재물의 물길을 찬찬히 따라가 보겠습니다.',
    '진로운': '앞길에 놓인 선택지를 함께 펼쳐 보죠.',
    '종합운': '올해의 전체 결을 한지 위에 엮어 드리겠습니다.',
    '신년운세': '다가오는 새해의 달빛을 먼저 열어 보겠습니다.',
    '재회운': '아직 이어진 실마리가 있는지, 조용히 살펴보겠습니다.',
    '궁합': '두 사람 사이의 결을 살며시 비춰 보겠습니다.',
    '합격·직장운': '가고 싶은 자리의 기운을 함께 살펴보겠습니다.',
    '오늘의 운세': '오늘 하루의 달빛을 조용히 열어 보겠습니다.'
  };
  var REVERSE_RATE = 0.3; // 타로뽑기.py 와 동일: 30% 역방향
  var REDUCE = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* 78장 덱 — downloads/dalbit-saju/타로뽑기.py / 기존 v1 과 순서·이름 100% 일치 */
  var DECK = [{"n":1,"ko":"바보","en":"The Fool","num":"0","suit":"major"},{"n":2,"ko":"마법사","en":"The Magician","num":"I","suit":"major"},{"n":3,"ko":"여교황","en":"The High Priestess","num":"II","suit":"major"},{"n":4,"ko":"여황제","en":"The Empress","num":"III","suit":"major"},{"n":5,"ko":"황제","en":"The Emperor","num":"IV","suit":"major"},{"n":6,"ko":"교황","en":"The Hierophant","num":"V","suit":"major"},{"n":7,"ko":"연인","en":"The Lovers","num":"VI","suit":"major"},{"n":8,"ko":"전차","en":"The Chariot","num":"VII","suit":"major"},{"n":9,"ko":"힘","en":"Strength","num":"VIII","suit":"major"},{"n":10,"ko":"은둔자","en":"The Hermit","num":"IX","suit":"major"},{"n":11,"ko":"운명의 수레바퀴","en":"Wheel of Fortune","num":"X","suit":"major"},{"n":12,"ko":"정의","en":"Justice","num":"XI","suit":"major"},{"n":13,"ko":"매달린 사람","en":"The Hanged Man","num":"XII","suit":"major"},{"n":14,"ko":"죽음","en":"Death","num":"XIII","suit":"major"},{"n":15,"ko":"절제","en":"Temperance","num":"XIV","suit":"major"},{"n":16,"ko":"악마","en":"The Devil","num":"XV","suit":"major"},{"n":17,"ko":"탑","en":"The Tower","num":"XVI","suit":"major"},{"n":18,"ko":"별","en":"The Star","num":"XVII","suit":"major"},{"n":19,"ko":"달","en":"The Moon","num":"XVIII","suit":"major"},{"n":20,"ko":"태양","en":"The Sun","num":"XIX","suit":"major"},{"n":21,"ko":"심판","en":"Judgement","num":"XX","suit":"major"},{"n":22,"ko":"세계","en":"The World","num":"XXI","suit":"major"},{"n":23,"ko":"완드 에이스","en":"Ace of Wands","num":"","suit":"wands"},{"n":24,"ko":"완드 2","en":"2 of Wands","num":"","suit":"wands"},{"n":25,"ko":"완드 3","en":"3 of Wands","num":"","suit":"wands"},{"n":26,"ko":"완드 4","en":"4 of Wands","num":"","suit":"wands"},{"n":27,"ko":"완드 5","en":"5 of Wands","num":"","suit":"wands"},{"n":28,"ko":"완드 6","en":"6 of Wands","num":"","suit":"wands"},{"n":29,"ko":"완드 7","en":"7 of Wands","num":"","suit":"wands"},{"n":30,"ko":"완드 8","en":"8 of Wands","num":"","suit":"wands"},{"n":31,"ko":"완드 9","en":"9 of Wands","num":"","suit":"wands"},{"n":32,"ko":"완드 10","en":"10 of Wands","num":"","suit":"wands"},{"n":33,"ko":"완드 페이지","en":"Page of Wands","num":"","suit":"wands"},{"n":34,"ko":"완드 나이트","en":"Knight of Wands","num":"","suit":"wands"},{"n":35,"ko":"완드 퀸","en":"Queen of Wands","num":"","suit":"wands"},{"n":36,"ko":"완드 킹","en":"King of Wands","num":"","suit":"wands"},{"n":37,"ko":"컵 에이스","en":"Ace of Cups","num":"","suit":"cups"},{"n":38,"ko":"컵 2","en":"2 of Cups","num":"","suit":"cups"},{"n":39,"ko":"컵 3","en":"3 of Cups","num":"","suit":"cups"},{"n":40,"ko":"컵 4","en":"4 of Cups","num":"","suit":"cups"},{"n":41,"ko":"컵 5","en":"5 of Cups","num":"","suit":"cups"},{"n":42,"ko":"컵 6","en":"6 of Cups","num":"","suit":"cups"},{"n":43,"ko":"컵 7","en":"7 of Cups","num":"","suit":"cups"},{"n":44,"ko":"컵 8","en":"8 of Cups","num":"","suit":"cups"},{"n":45,"ko":"컵 9","en":"9 of Cups","num":"","suit":"cups"},{"n":46,"ko":"컵 10","en":"10 of Cups","num":"","suit":"cups"},{"n":47,"ko":"컵 페이지","en":"Page of Cups","num":"","suit":"cups"},{"n":48,"ko":"컵 나이트","en":"Knight of Cups","num":"","suit":"cups"},{"n":49,"ko":"컵 퀸","en":"Queen of Cups","num":"","suit":"cups"},{"n":50,"ko":"컵 킹","en":"King of Cups","num":"","suit":"cups"},{"n":51,"ko":"소드 에이스","en":"Ace of Swords","num":"","suit":"swords"},{"n":52,"ko":"소드 2","en":"2 of Swords","num":"","suit":"swords"},{"n":53,"ko":"소드 3","en":"3 of Swords","num":"","suit":"swords"},{"n":54,"ko":"소드 4","en":"4 of Swords","num":"","suit":"swords"},{"n":55,"ko":"소드 5","en":"5 of Swords","num":"","suit":"swords"},{"n":56,"ko":"소드 6","en":"6 of Swords","num":"","suit":"swords"},{"n":57,"ko":"소드 7","en":"7 of Swords","num":"","suit":"swords"},{"n":58,"ko":"소드 8","en":"8 of Swords","num":"","suit":"swords"},{"n":59,"ko":"소드 9","en":"9 of Swords","num":"","suit":"swords"},{"n":60,"ko":"소드 10","en":"10 of Swords","num":"","suit":"swords"},{"n":61,"ko":"소드 페이지","en":"Page of Swords","num":"","suit":"swords"},{"n":62,"ko":"소드 나이트","en":"Knight of Swords","num":"","suit":"swords"},{"n":63,"ko":"소드 퀸","en":"Queen of Swords","num":"","suit":"swords"},{"n":64,"ko":"소드 킹","en":"King of Swords","num":"","suit":"swords"},{"n":65,"ko":"펜타클 에이스","en":"Ace of Pentacles","num":"","suit":"pentacles"},{"n":66,"ko":"펜타클 2","en":"2 of Pentacles","num":"","suit":"pentacles"},{"n":67,"ko":"펜타클 3","en":"3 of Pentacles","num":"","suit":"pentacles"},{"n":68,"ko":"펜타클 4","en":"4 of Pentacles","num":"","suit":"pentacles"},{"n":69,"ko":"펜타클 5","en":"5 of Pentacles","num":"","suit":"pentacles"},{"n":70,"ko":"펜타클 6","en":"6 of Pentacles","num":"","suit":"pentacles"},{"n":71,"ko":"펜타클 7","en":"7 of Pentacles","num":"","suit":"pentacles"},{"n":72,"ko":"펜타클 8","en":"8 of Pentacles","num":"","suit":"pentacles"},{"n":73,"ko":"펜타클 9","en":"9 of Pentacles","num":"","suit":"pentacles"},{"n":74,"ko":"펜타클 10","en":"10 of Pentacles","num":"","suit":"pentacles"},{"n":75,"ko":"펜타클 페이지","en":"Page of Pentacles","num":"","suit":"pentacles"},{"n":76,"ko":"펜타클 나이트","en":"Knight of Pentacles","num":"","suit":"pentacles"},{"n":77,"ko":"펜타클 퀸","en":"Queen of Pentacles","num":"","suit":"pentacles"},{"n":78,"ko":"펜타클 킹","en":"King of Pentacles","num":"","suit":"pentacles"}];

  var REASON_TEXT = {
    duplicate: '이미 사용된 입금 캡처예요. 새 입금이라면 방금 받은 캡처로 다시 올려주세요.',
    amount_mismatch: '입금 금액이 선택한 상품 금액과 달라요. 금액을 확인한 뒤 다시 올려주세요.',
    account_mismatch: '입금 캡처의 받는 계좌가 달라요. 토스뱅크 1001-9152-6392 로 입금하거나 카카오페이 버튼으로 다시 보내 주세요.',
    name_mismatch: '입금 캡처의 받는 분이 달라요. 받는 분 김*혁 로 보내 주세요.',
    tamper_suspected: '캡처에서 조작이 의심되는 부분이 보여 담당자가 직접 확인할게요.',
    vision_rejected: '입금 캡처를 자동으로 확인하지 못했어요. 담당자가 직접 확인할게요.',
    vision_error: 'AI 입금 확인이 잠시 지연되고 있어요. 담당자가 직접 확인할게요.',
    vision_parse_error: 'AI 입금 확인 결과를 읽지 못했어요. 담당자가 직접 확인할게요.',
    report_failed: '풀이 리포트를 만드는 중 문제가 생겼어요. 담당자가 다시 처리할게요.',
    processing: '아직 입금 확인과 풀이를 진행 중이에요. 잠시 후 다시 조회해 주세요.',
    bad_request: '신청 정보가 올바르지 않아요. 정보를 다시 확인해 주세요.',
    server_error: '서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
    network: '인터넷 연결이 불안정해요. 잠시 후 다시 시도해 주세요.'
  };

  var ERROR_TEXT = {
    bad_request: '신청 정보가 올바르지 않아요. 이전 단계로 돌아가 정보를 다시 확인해 주세요.',
    network: '서버와 통신하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
    server_error: '서버에서 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'
  };

  /* ── DOM ── */
  function $(id) { return document.getElementById(id); }
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var slots = Array.prototype.slice.call(document.querySelectorAll('.slot'));
  var statusEl = $('statusText'), pickedNumsEl = $('pickedNums');
  var toInfoBtn = $('toInfoBtn'), shuffleBtn = $('shuffleBtn'), resetBtn = $('resetBtn');
  var fanScroller = $('fanScroller'), fanTrack = $('fanTrack');
  var toastEl = $('toast');
  var phoneEl = $('phone');
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  /* ── 상태 ── */
  var state = {
    step: 0,
    picks: [],
    info: null,
    saju: null,
    capture: null,
    currentOrder: null,
    pendingOrderId: null,
    busy: false
  };

  function cardSrc(n) { return 'cards/' + (n < 10 ? '0' : '') + n + '.webp'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* ══════════════════════════════════════════════════════════════════════
     v7 · 무료 오픈 체험 — ping 조회 · 익명 기기 ID(localStorage) · 무료 배지
     ══════════════════════════════════════════════════════════════════════ */
  function newDeviceId() {
    var s = '';
    try {
      var a = new Uint8Array(12);
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    } catch (e) {
      s = Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
    return 'dev-' + s;
  }
  function getDeviceId() {
    var id = '';
    try { id = localStorage.getItem(LS_DEVICE) || ''; } catch (e) { /* ignore */ }
    if (!id || !/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
      id = newDeviceId();
      try { localStorage.setItem(LS_DEVICE, id); } catch (e2) { /* ignore */ }
    }
    return id;
  }
  function applyFreeModeUI() {
    var on = !!FREE_CONFIG.mode;
    try { document.body.classList.toggle('free-mode', on); } catch (e) {}
    var badge = $('freeBadge');
    if (badge) {
      badge.hidden = !on;
      var rem = $('freeBadgeRem');
      if (rem) {
        if (on && FREE_CONFIG.remaining !== null) {
          if (FREE_CONFIG.remaining <= 0) rem.textContent = '오늘 무료 자리 마감 · 내일 자정에 다시 열려요';
          else rem.textContent = '오늘 남은 무료 자리 ' + FREE_CONFIG.remaining + ' · 선착순';
          rem.hidden = false;
        } else { rem.hidden = true; }
      }
    }
    var to3 = $('toStep3');
    if (to3) to3.textContent = on ? '🎁 무료로 사주·타로 풀이 열기 →' : '다음 · 입금 안내 보기 →';
    var t2 = document.querySelector('#page2 .topbar-title');
    if (t2) t2.textContent = on ? '2 / 3' : '2 / 4';
    var t4 = document.querySelector('#page4 .topbar-title');
    if (t4) t4.textContent = on ? '3 / 3' : '4 / 4';
  }
  function refreshFreeConfig() {
    if (DEMO_MODE || !API) { applyFreeModeUI(); return Promise.resolve(FREE_CONFIG); }
    var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + 'action=ping&_=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' }).then(function (res) { return res.text(); }).then(function (txt) {
      var d = null;
      try { d = JSON.parse(txt); } catch (e) { /* ignore */ }
      if (d && d.status === 'ok' && typeof d.freeMode === 'boolean') {
        FREE_CONFIG.mode = d.freeMode === true;
        FREE_CONFIG.dailyLimit = Number(d.freeDailyLimit) > 0 ? Number(d.freeDailyLimit) : 50;
        FREE_CONFIG.todayCount = Number(d.freeTodayCount) || 0;
        FREE_CONFIG.remaining = (typeof d.freeRemaining === 'number') ? d.freeRemaining : null;
        FREE_CONFIG.loaded = true;
      }
      applyFreeModeUI();
      return FREE_CONFIG;
    }).catch(function () { applyFreeModeUI(); return FREE_CONFIG; });
  }

  /* ── 꼬마도령 보이스 (GitHub Pages 정적 MP3 · 운영 중 API 비용 0원) ──
     · 기본 켜짐(localStorage 'dalbit_voice_v1') · 자동재생 정책상 첫 사용자 터치/🔊 탭에서 시작
     · 장면(deposit/read/seal) 진입 시 1회 · 겹침 방지(이전 오디오 pause) · 음소거 즉시 정지 ── */
  var voiceToggle = $('voiceToggle');
  var Voice = (function () {
    var FILES = {
      welcome: 'assets/voice/welcome.mp3',
      deposit: 'assets/voice/deposit.mp3',
      read: 'assets/voice/read.mp3',
      seal: 'assets/voice/seal.mp3'
    };
    var els = {};
    Object.keys(FILES).forEach(function (k) {
      var a = new Audio(FILES[k]);
      a.preload = 'auto';
      els[k] = a;
    });
    var mem = null;
    try { mem = localStorage.getItem(LS_VOICE); } catch (e) { /* ignore */ }
    var enabled = mem !== '0';
    var current = null;
    var welcomePlayed = false;
    var playedScenes = {};
    var unlocked = false;

    function save() { try { localStorage.setItem(LS_VOICE, enabled ? '1' : '0'); } catch (e) { /* ignore */ } }
    function paint() {
      if (!voiceToggle) return;
      voiceToggle.classList.toggle('muted', !enabled);
      voiceToggle.setAttribute('aria-pressed', String(enabled));
      voiceToggle.setAttribute('aria-label', enabled ? '소리 끄기(음소거)' : '소리 켜기');
      var ico = $('voiceToggleIco'), txt = $('voiceToggleTxt');
      if (ico) ico.textContent = enabled ? '🔊' : '🔇';
      if (txt) txt.textContent = enabled ? '소리' : '음소거';
    }
    function stopOthers(keep) {
      Object.keys(els).forEach(function (k) {
        if (els[k] !== keep) { try { els[k].pause(); els[k].currentTime = 0; } catch (e) { /* ignore */ } }
      });
    }
    function play(name) {
      var a = els[name];
      if (!a) return false;
      stopOthers(a);
      current = a;
      try {
        a.pause();
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function () { /* 자동재생 차단 시 조용히 대기 */ });
      } catch (e) { /* ignore */ }
      return true;
    }
    function stopAll() {
      Object.keys(els).forEach(function (k) { try { els[k].pause(); } catch (e) { /* ignore */ } });
      current = null;
    }
    function welcome() {
      if (!enabled || welcomePlayed) return;
      welcomePlayed = true;
      unlocked = true;
      play('welcome');
    }
    function scene(name) {
      if (!enabled) return;
      if (playedScenes[name]) return;
      playedScenes[name] = true;
      play(name);
    }
    function resetScenes() { playedScenes = {}; }
    function toggle() {
      enabled = !enabled;
      save();
      paint();
      if (!enabled) { stopAll(); return; }
      if (state.step === 0) welcome();
    }
    function setEnabled(on) {
      on = !!on;
      if (enabled === on) return;
      enabled = on;
      save();
      paint();
      if (!enabled) stopAll();
    }
    function unlockOnce() {
      if (unlocked) return;
      unlocked = true;
      if (state.step === 0) welcome();
    }
    paint();
    return {
      play: play, stopAll: stopAll, welcome: welcome, scene: scene, resetScenes: resetScenes,
      toggle: toggle, setEnabled: setEnabled, unlockOnce: unlockOnce,
      isEnabled: function () { return enabled; },
      getCurrent: function () { return current; },
      hasWelcomePlayed: function () { return welcomePlayed; },
      _els: function () { return els; }
    };
  })();

  /* ── v6 · 첫 진입 사주·타로 소개 오프닝 컷신 (#introStory) ──
     · 기존 scholar-welcome.mp4를 다크 비네팅 배경으로 재활용 (추가 영상 생성 0)
     · Song Myung 금빛 자막 3장면(각 2.6초) · intro.mp3 자동 재생(차단 시 첫 탭) · 건너뛰기 ›
     · localStorage('dalbit_intro_seen_v1')로 재방문 스킵 · ?orderId= / ?phone= 진입 시 완전 생략 ── */
  var introEl = $('introStory');
  var introVideoEl = $('introVideo');
  var introAudio = null;
  (function () {
    try { introAudio = new Audio('assets/voice/intro.mp3'); introAudio.preload = 'auto'; } catch (e) { introAudio = null; }
  })();
  var introState = { active: false, scene: 0, timers: [], pendingResume: false, autoBlocked: false, userPaused: false, shownCount: 0 };

  function introSeen() {
    try { return localStorage.getItem(LS_INTRO_SEEN) === '1'; } catch (e) { return false; }
  }
  function markIntroSeen() {
    try { localStorage.setItem(LS_INTRO_SEEN, '1'); } catch (e) { /* ignore */ }
  }
  function urlSkipIntro() {
    try {
      var params = new URLSearchParams(location.search || '');
      return !!(params.get('orderId') || params.get('order') || params.get('phone'));
    } catch (e) { return false; }
  }
  function shouldShowIntro() { return !introSeen() && !urlSkipIntro(); }

  function paintIntroScene(i) {
    introState.scene = i;
    if (!introEl) return;
    var scenes = introEl.querySelectorAll('.intro-scene');
    Array.prototype.forEach.call(scenes, function (s, k) { s.classList.toggle('on', k === i); });
    var dots = introEl.querySelectorAll('.intro-progress i');
    Array.prototype.forEach.call(dots, function (d, k) {
      d.classList.toggle('on', k === i);
      d.classList.toggle('done', k < i);
    });
  }
  function paintIntroVoiceBtn() {
    var btn = $('introVoiceBtn');
    if (!btn) return;
    var playing = !!(introAudio && !introAudio.paused && !introAudio.ended);
    var enabled = Voice.isEnabled();
    btn.classList.toggle('playing', playing);
    btn.classList.toggle('muted', !enabled);
    btn.setAttribute('aria-pressed', String(playing));
    if (!enabled) btn.textContent = '🔇 음성으로 듣기';
    else if (playing) btn.textContent = '🔊 음성 재생 중';
    else btn.textContent = '🔊 음성으로 듣기';
  }
  function playIntroAudio() {
    if (!introAudio) return;
    try {
      if (introAudio.ended) introAudio.currentTime = 0;
      var p = introAudio.play();
      if (p && p.then) {
        p.then(function () { introState.autoBlocked = false; paintIntroVoiceBtn(); })
         .catch(function () { introState.autoBlocked = true; paintIntroVoiceBtn(); });
      }
    } catch (e) { introState.autoBlocked = true; }
    paintIntroVoiceBtn();
  }
  function startIntroAudioAuto() {
    introState.autoBlocked = false;
    introState.userPaused = false;
    if (!Voice.isEnabled()) { paintIntroVoiceBtn(); return; }
    if (!introAudio) return;
    try { introAudio.pause(); introAudio.currentTime = 0; } catch (e) { /* ignore */ }
    playIntroAudio();
  }
  function toggleIntroVoice() {
    if (!introEl || !introEl.classList.contains('show')) return;
    if (!Voice.isEnabled()) { Voice.setEnabled(true); }
    if (!introAudio) return;
    if (introAudio.paused || introAudio.ended) {
      introState.userPaused = false;
      playIntroAudio();
    } else {
      introState.userPaused = true;
      try { introAudio.pause(); } catch (e) { /* ignore */ }
      paintIntroVoiceBtn();
    }
  }
  if (introAudio) {
    ['play', 'playing', 'pause', 'ended'].forEach(function (ev) {
      try { introAudio.addEventListener(ev, paintIntroVoiceBtn); } catch (e) { /* ignore */ }
    });
  }
  function clearIntroTimers() {
    introState.timers.forEach(function (id) { clearTimeout(id); });
    introState.timers = [];
  }
  function showIntro(opts) {
    opts = opts || {};
    if (!introEl || introState.active) return;
    clearIntroTimers();
    var scrim = $('resumeScrim');
    if (scrim && scrim.classList.contains('show')) hideResumePrompt();
    introState.active = true;
    introState.shownCount++;
    introState.scene = 0;
    introState.autoBlocked = false;
    introState.userPaused = false;
    if (!opts.replay) introState.pendingResume = introState.pendingResume || false;
    introEl.classList.add('show');
    introEl.setAttribute('aria-hidden', 'false');
    document.body.classList.add('intro-open');
    pages.forEach(function (p) { p.classList.remove('active'); });
    clearSpeechTimers();
    paintIntroScene(0);
    try { if (introVideoEl) { introVideoEl.currentTime = 0; var vp = introVideoEl.play(); if (vp && vp.catch) vp.catch(function () {}); } } catch (e) { /* ignore */ }
    startIntroAudioAuto();
    introState.timers.push(setTimeout(function () { if (introState.active) paintIntroScene(1); }, INTRO_SCENE_MS));
    introState.timers.push(setTimeout(function () { if (introState.active) paintIntroScene(2); }, INTRO_SCENE_MS * 2));
    introState.timers.push(setTimeout(function () { introFinishCheck(); }, INTRO_SCENE_MS * 3 + 260));
    introState.timers.push(setTimeout(function () { finishIntro(false); }, INTRO_SCENE_MS * 3 + 4200));
  }
  function introFinishCheck() {
    if (!introState.active) return;
    if (introAudio && !introAudio.paused && !introAudio.ended && !introAudio.error) return; // 내레이션 끝까지 대기
    finishIntro(false);
  }
  if (introAudio) {
    try { introAudio.addEventListener('ended', function () { if (introState.active) introFinishCheck(); }); } catch (e) { /* ignore */ }
  }
  function finishIntro(skipped) {
    if (!introState.active) return;
    introState.active = false;
    clearIntroTimers();
    if (introAudio) { try { introAudio.pause(); introAudio.currentTime = 0; } catch (e) { /* ignore */ } }
    if (introVideoEl) { try { introVideoEl.pause(); } catch (e) { /* ignore */ } }
    introState.autoBlocked = false;
    paintIntroVoiceBtn();
    if (introEl) { introEl.classList.remove('show'); introEl.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('intro-open');
    markIntroSeen();
    goStep(0, { noSave: true });
    if (introState.pendingResume && resumeCandidate) {
      introState.pendingResume = false;
      showResumePrompt(resumeCandidate);
    }
  }
  function replayIntro() {
    if (!introEl || introState.active) return;
    showIntro({ replay: true });
  }
  function startIntroWhenReady() {
    var started = false;
    function go() { if (started || !introEl) return; started = true; showIntro({ replay: false }); }
    if (document.readyState === 'complete') { go(); return; }
    try { window.addEventListener('load', go, { once: true }); } catch (e) { /* ignore */ }
    setTimeout(go, 1600); // 폰트·리소스가 늦게 끝나도 1.6초 뒤 바로 시작
  }

  /* ── 별 배경 + 금빛 등불·향연기 입자 ── */
  (function makeStars() {
    var layer = $('stars');
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 46; i++) {
      var s = document.createElement('span');
      s.className = 'star';
      var size = Math.random() < 0.82 ? 2 : 3;
      s.style.left = (Math.random() * 100).toFixed(2) + '%';
      s.style.top = (Math.random() * 100).toFixed(2) + '%';
      s.style.width = size + 'px';
      s.style.height = size + 'px';
      s.style.opacity = (0.14 + Math.random() * 0.48).toFixed(2);
      s.style.animationDelay = (-Math.random() * 5).toFixed(2) + 's';
      s.style.animationDuration = (2.6 + Math.random() * 3.6).toFixed(2) + 's';
      frag.appendChild(s);
    }
    layer.appendChild(frag);

    var elayer = $('embers');
    if (elayer) {
      var efrag = document.createDocumentFragment();
      for (var j = 0; j < 14; j++) {
        var e = document.createElement('span');
        e.className = 'ember';
        var es = (2 + Math.random() * 2.4).toFixed(1);
        e.style.left = (Math.random() * 100).toFixed(2) + '%';
        e.style.width = es + 'px';
        e.style.height = es + 'px';
        e.style.setProperty('--dx', ((Math.random() * 70) - 35).toFixed(0) + 'px');
        e.style.setProperty('--dur', (16 + Math.random() * 14).toFixed(1) + 's');
        e.style.setProperty('--delay', (-Math.random() * 26).toFixed(1) + 's');
        efrag.appendChild(e);
      }
      elayer.appendChild(efrag);
    }
  })();

  /* ────────── 화면 전환 ────────── */
  function goStep(n, opts) {
    opts = opts || {};
    if (FREE_CONFIG.mode && n === 3) n = 2; /* v7 무료 모드: 결제·캡처 단계 생략 */
    state.step = n;
    hideCutscene();
    pages.forEach(function (p) { p.classList.toggle('active', Number(p.dataset.step) === n); });
    if (n === 0) { renderRecentBanner(); startSpeechTyping(); }
    if (n === 1) renderConcernUI();
    if (n === 2) { renderPickedStrip(2); renderConcernUI(); updatePreview(); }
    if (n === 3) renderStep3();
    if (n <= 3 && !opts.noSave) saveProgress();
    window.scrollTo(0, 0);
  }
  function showState(which) {
    ['loading', 'pending', 'freelimit', 'error', 'result'].forEach(function (k) {
      var el = $('state' + k.charAt(0).toUpperCase() + k.slice(1));
      var on = (k === which);
      el.style.display = on ? '' : 'none';
      if (on) { el.classList.remove('pane-in'); void el.offsetWidth; el.classList.add('pane-in'); }
    });
  }
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, ms || 2200);
  }

  /* ══════════════════════════════════════════════════════════════════════
     localStorage — 진행 상태 자동 저장 · 최근 본 결과(최대 10건) · 전화번호 기억
     ══════════════════════════════════════════════════════════════════════ */
  var restoring = false;
  var resumeCandidate = null;

  function digitsOnly(s) { return String(s === null || s === undefined ? '' : s).replace(/\D+/g, ''); }
  function formatPhone(raw) {
    var d = digitsOnly(raw).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7, 11);
  }
  function maskPhone(raw) {
    var d = digitsOnly(raw);
    if (!d) return '';
    if (d.length >= 11) return d.slice(0, 3) + '-****-' + d.slice(7, 11);
    if (d.length >= 7) return d.slice(0, 3) + '-***-' + d.slice(6);
    return formatPhone(d);
  }
  function safeGet(key, fallback) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function safeRemove(key) { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } }
  function savedPhone() {
    var v = safeGet(LS_PHONE, '');
    return typeof v === 'string' ? digitsOnly(v) : '';
  }

  function collectProgress() {
    if (typeof readRawInfo !== 'function' || !birthEl) return null;
    var info = readRawInfo();
    var picks = state.picks.map(function (p) { return { n: p.n, rev: !!p.rev }; });
    var hasInfo = !!(info.nickname || info.birth || info.gender || info.topic || info.question || info.time);
    if (!picks.length && !hasInfo) return null;
    var step = state.step;
    if (step < 1) step = 1;
    if (step >= 4) step = 3;
    if (step === 3 && !(picks.length === 3 && info.birth)) step = picks.length === 3 ? 2 : 1;
    if (step === 2 && picks.length < 3) step = 1;
    return { picks: picks, info: info, step: step, savedAt: Date.now() };
  }
  function saveProgress() {
    if (restoring) return;
    var p = collectProgress();
    if (!p) { safeRemove(LS_PROGRESS); return; }
    safeSet(LS_PROGRESS, p);
  }
  function clearProgress() { safeRemove(LS_PROGRESS); }
  function loadProgress() {
    var p = safeGet(LS_PROGRESS, null);
    if (!p || !Array.isArray(p.picks)) return null;
    var picks = [], seen = {};
    p.picks.forEach(function (x) {
      var n = Number(x && x.n);
      if (n >= 1 && n <= 78 && !seen[n] && picks.length < 3) { seen[n] = true; picks.push({ n: n, rev: !!(x && x.rev) }); }
    });
    p.picks = picks;
    var f = (p.info && typeof p.info === 'object') ? p.info : {};
    var hasInfo = !!(f.nickname || f.birth || f.gender || f.topic || f.question || f.time);
    if (!picks.length && !hasInfo) return null;
    p.info = f;
    p.step = Number(p.step) === 3 && picks.length === 3 && f.birth ? 3 : (Number(p.step) >= 2 && picks.length === 3 ? 2 : 1);
    return p;
  }

  /* 최근 본 결과 (최대 10건) */
  function loadRecent() {
    var arr = safeGet(LS_RECENT, []);
    if (!Array.isArray(arr)) return [];
    return arr.filter(function (e) { return e && e.orderId && e.order && e.order.report && e.order.saju; });
  }
  function saveRecent(arr) {
    var list = arr.slice(0, RECENT_MAX);
    var ok = safeSet(LS_RECENT, list);
    while (!ok && list.length > 1) {
      list = list.slice(0, Math.max(1, Math.ceil(list.length / 2)));
      ok = safeSet(LS_RECENT, list);
    }
    return ok;
  }
  function addRecent(order, phone) {
    if (!order || !order.orderId || !order.report || !order.saju) return;
    var arr = loadRecent();
    var prev = null;
    arr = arr.filter(function (e) { if (e.orderId === order.orderId) { prev = e; return false; } return true; });
    var ph = digitsOnly(phone);
    if (!ph && prev && prev.phone) ph = digitsOnly(prev.phone);
    if (!ph) ph = savedPhone();
    arr.unshift({ orderId: order.orderId, ts: Date.now(), phone: ph, order: order });
    saveRecent(arr);
    renderRecentBanner();
  }
  function renderRecentBanner() {
    var btn = $('recentResumeBtn');
    if (!btn) return;
    var arr = loadRecent();
    if (!arr.length) { btn.hidden = true; return; }
    $('recentOrderId').textContent = arr[0].orderId;
    btn.hidden = false;
    btn.setAttribute('aria-label', '최근 본 풀이 ' + arr[0].orderId + ' 바로 이어보기');
  }
  function openRecentLatest() {
    var arr = loadRecent();
    if (!arr.length) return;
    var o = arr[0].order;
    renderResult(o);
    toast('최근 본 풀이 ' + o.orderId + ' 를 다시 열었어요');
  }

  function showResumePrompt(p) {
    resumeCandidate = p;
    var detail = $('resumeDetail');
    var picks = (p.picks || []).length;
    var f = p.info || {};
    var txt;
    if (picks === 3 && f.birth) txt = '뽑으신 카드 3장과 입력하신 정보가 그대로 남아 있어요.\n이어서 보시겠어요?'.replace('\n', '<br>');
    else if (picks === 3) txt = '뽑으신 카드 3장이 그대로 남아 있어요.<br>이어서 보시겠어요?';
    else if (picks > 0) txt = '뽑으신 카드 ' + picks + '장이 그대로 남아 있어요.<br>이어서 보시겠어요?';
    else txt = '입력하시던 정보가 그대로 남아 있어요.<br>이어서 보시겠어요?';
    if (detail) detail.innerHTML = txt;
    var scrim = $('resumeScrim');
    if (!scrim) return;
    scrim.classList.add('show');
    scrim.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function hideResumePrompt() {
    var scrim = $('resumeScrim');
    if (!scrim) return;
    scrim.classList.remove('show');
    scrim.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  function applyProgress(p) {
    if (!p) return;
    restoring = true;
    state.picks = (p.picks || []).map(function (x) { return { n: x.n, rev: !!x.rev }; });
    slots.forEach(function (s, i) {
      s.classList.remove('filled', 'revealed', 'rev');
      s.removeAttribute('aria-label');
      var front = s.querySelector('.slot-front');
      if (front) front.innerHTML = '';
      var pk = state.picks[i];
      if (pk) {
        s.classList.add('filled');
        if (pk.rev) s.classList.add('rev');
        renderFront(front, pk.n);
        s.setAttribute('aria-label', POS[i] + ' 자리: No.' + pk.n);
      }
    });
    cards.forEach(function (c) {
      c.classList.remove('picked', 'picking', 'launched');
      var n = Number(c.dataset.n);
      for (var i = 0; i < state.picks.length; i++) { if (state.picks[i].n === n) { c.classList.add('picked'); break; } }
    });
    updateUI();
    requestAnimationFrame(function () { state.picks.forEach(function (_, i) { if (slots[i]) slots[i].classList.add('revealed'); }); });

    var f = p.info || {};
    nicknameEl.value = f.nickname || '';
    birthEl.value = f.birth || '';
    phoneEl.value = f.phone ? formatPhone(f.phone) : (savedPhone() ? formatPhone(savedPhone()) : '');
    setTimeUnknown(!f.time);
    if (f.time) birthTimeEl.value = f.time;
    setCalendar(f.calendar === 'lunar' ? 'lunar' : 'solar');
    if (f.calendar === 'lunar' && f.leap) { leapEl.checked = true; leapLbl.classList.add('on'); }
    setGender(f.gender || '');
    var customTxt = typeof f.customConcern === 'string' ? f.customConcern.trim() : '';
    if (customTxt) setTopic(customTxt, { custom: true, baseTopic: f.topic || '', autoQuestion: false });
    else setTopic(f.topic || '');
    var prod = String(f.product) === '3000' ? '3000' : '1500';
    setProduct(prod);
    var radio = document.querySelector('input[name="product"][value="' + prod + '"]');
    if (radio) radio.checked = true;
    questionEl.value = f.question || '';
    formState.autoQuestion = (customTxt && (f.question || '').trim() === customTxt) ? customTxt : '';
    updatePreview();

    var target = p.step || 1;
    if (state.picks.length < 3) target = 1;
    if (target === 3) {
      var info = readRawInfo();
      var saju = info.birth ? tryComputeSaju(info) : null;
      if (saju) { state.info = info; state.saju = saju; } else { target = 2; state.info = null; state.saju = null; }
    }
    restoring = false;
    goStep(target);
    saveProgress();
    toast('이전 진행 내역을 이어서 열었어요');
  }

  /* ══════════════════════════════════════════════════════════════════════
     1단계 — 타로 3장 부채 뽑기 (기존 v1 애니메이션 유지)
     ══════════════════════════════════════════════════════════════════════ */
  var FAN = { cardW: 84, cardH: 144, spacing: 44, padX: 32, top: 32, maxAng: 24, tiltRange: 210, maxDrop: 20 };
  var order = [], cards = [], baseCx = [], cardAng = [];
  var spreadTimer = null, dealing = false, picking = false, gen = 0, tiltRaf = null;
  var igFallbackTimer = null;

  function shuffledOrder() {
    var a = [];
    for (var i = 0; i < 78; i++) a.push(i + 1);
    for (var j = a.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = a[j]; a[j] = a[k]; a[k] = tmp;
    }
    return a;
  }
  function trackWidth() { return FAN.padX * 2 + 77 * FAN.spacing + FAN.cardW; }

  function buildDeck() {
    fanTrack.innerHTML = '';
    fanTrack.style.width = trackWidth() + 'px';
    var frag = document.createDocumentFragment();
    cards = []; baseCx = []; cardAng = [];
    order.forEach(function (n, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fcard';
      btn.dataset.n = String(n);
      btn.dataset.idx = String(i);
      btn.style.left = (FAN.padX + i * FAN.spacing) + 'px';
      btn.style.top = FAN.top + 'px';
      btn.style.width = FAN.cardW + 'px';
      btn.style.height = FAN.cardH + 'px';
      btn.setAttribute('aria-label', '카드 뽑기 (' + (i + 1) + '번째 자리)');
      btn.innerHTML = '<span class="fcard-inner"><span class="card-back" aria-hidden="true"><svg viewBox="0 0 60 60"><use href="#moonMark"/></svg></span></span>';
      btn.addEventListener('click', function () { pickCard(btn); });
      frag.appendChild(btn);
      cards.push(btn);
      baseCx.push(FAN.padX + i * FAN.spacing + FAN.cardW / 2);
      cardAng.push(0);
    });
    fanTrack.appendChild(frag);
  }

  function applyFanTilt() {
    var vw = fanScroller.clientWidth || 390;
    var mid = fanScroller.scrollLeft + vw / 2;
    for (var i = 0; i < cards.length; i++) {
      var d = baseCx[i] - mid;
      var ad = Math.abs(d);
      var c = d / FAN.tiltRange;
      if (c > 1) c = 1; else if (c < -1) c = -1;
      var ang = c * FAN.maxAng;
      var drop = c * c * FAN.maxDrop;
      var z = Math.max(20, 500 - Math.round(Math.min(ad, 420)));
      cards[i].style.transform = 'translate3d(0,' + drop.toFixed(2) + 'px,0) rotate(' + ang.toFixed(2) + 'deg)';
      cards[i].style.zIndex = String(z);
      cardAng[i] = ang;
    }
  }

  function spreadDeck() {
    clearTimeout(spreadTimer);
    dealing = true;
    fanScroller.classList.add('dealing');
    var vw = fanScroller.clientWidth || 390;
    var tw = trackWidth();
    var centerScroll = Math.max(0, (tw - vw) / 2);
    fanScroller.scrollLeft = centerScroll;
    applyFanTilt();
    var finals = cards.map(function (c) { return c.style.transform; });
    var finalZ = cards.map(function (c) { return c.style.zIndex; });
    if (REDUCE) { dealing = false; fanScroller.classList.remove('dealing'); return; }
    var stackCx = centerScroll + vw / 2;
    var stackDy = 34;
    cards.forEach(function (c, i) {
      var dx = stackCx - baseCx[i];
      var jx = ((i * 7) % 5 - 2) * 0.7;
      var jy = ((i * 13) % 5 - 2) * 0.5;
      var rot = ((i * 11) % 7 - 3) * 1.2;
      c.style.transition = 'none';
      c.style.transform = 'translate3d(' + (dx + jx).toFixed(1) + 'px,' + (stackDy + jy).toFixed(1) + 'px,0) rotate(' + rot + 'deg) scale(.93)';
      c.style.zIndex = String(finalZ[i]);
    });
    void fanScroller.offsetWidth;
    var total = 760, stagger = 260;
    cards.forEach(function (c, i) {
      var dist = Math.abs(i - 38.5) / 38.5;
      var delay = Math.round(dist * stagger);
      c.style.transition = 'transform ' + total + 'ms cubic-bezier(.16,.84,.24,1) ' + delay + 'ms';
      c.style.transform = finals[i];
    });
    spreadTimer = setTimeout(function () {
      dealing = false;
      fanScroller.classList.remove('dealing');
      cards.forEach(function (c) { c.style.transition = ''; });
      applyFanTilt();
    }, total + stagger + 80);
  }

  function renderFront(el, n) {
    el.innerHTML = '<img class="sf-art" src="' + cardSrc(n) + '" alt="타로 카드 No.' + n + '" draggable="false">' +
      '<span class="sf-num">No.' + n + '</span>';
  }

  function pickCard(btn) {
    if (picking || dealing) return;
    if (state.picks.length >= 3) return;
    if (btn.classList.contains('picked') || btn.classList.contains('picking')) return;
    var n = Number(btn.dataset.n);
    if (!DECK[n - 1]) return;
    var rev = Math.random() < REVERSE_RATE;
    var idx = state.picks.length;
    var ang = cardAng[Number(btn.dataset.idx)] || 0;
    var slot = slots[idx];
    var myGen = gen;
    state.picks.push({ n: n, rev: rev });
    picking = true;
    btn.classList.add('picking');

    function finish() {
      if (myGen !== gen) return;
      btn.classList.add('picked');
      slot.classList.add('filled');
      slot.classList.toggle('rev', rev);
      renderFront(slot.querySelector('.slot-front'), n);
      slot.setAttribute('aria-label', POS[idx] + ' 자리: No.' + n);
      updateUI();
      saveProgress();
      picking = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { slot.classList.add('revealed'); }); });
      if (state.picks.length === 3) {
        toInfoBtn.classList.remove('ready');
        void toInfoBtn.offsetWidth;
        setTimeout(function () {
          if (myGen !== gen) return;
          toInfoBtn.classList.add('ready');
          toInfoBtn.focus({ preventScroll: true });
        }, 950);
      }
    }
    if (REDUCE) { finish(); return; }
    setTimeout(function () {
      if (myGen !== gen) return;
      var inner = btn.querySelector('.fcard-inner');
      var sr = inner.getBoundingClientRect();
      var dr = slot.querySelector('.slot-card').getBoundingClientRect();
      var w0 = FAN.cardW * 1.07, h0 = FAN.cardH * 1.07;
      var cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2;
      var tx = (dr.left + dr.width / 2) - cx;
      var ty = (dr.top + dr.height / 2) - cy;
      var sx = dr.width / w0, sy = dr.height / h0;
      var fly = document.createElement('div');
      fly.className = 'fly-card';
      fly.style.left = (cx - w0 / 2) + 'px';
      fly.style.top = (cy - h0 / 2) + 'px';
      fly.style.width = w0 + 'px';
      fly.style.height = h0 + 'px';
      fly.style.transform = 'rotate(' + ang.toFixed(2) + 'deg)';
      fly.innerHTML = '<span class="card-back" aria-hidden="true"><svg viewBox="0 0 60 60"><use href="#moonMark"/></svg></span>';
      document.body.appendChild(fly);
      btn.classList.add('launched');
      var mx = tx * 0.55, my = ty * 0.52 - 16;
      var anim;
      try {
        anim = fly.animate([
          { transform: 'translate(0px,0px) rotate(' + ang.toFixed(2) + 'deg) scale(1)' },
          { transform: 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px) rotate(' + (ang * 0.45).toFixed(2) + 'deg) scale(1.08)', offset: 0.55 },
          { transform: 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) rotate(0deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')' }
        ], { duration: 560, easing: 'cubic-bezier(.32,.6,.24,1)', fill: 'forwards' });
      } catch (e) { fly.remove(); finish(); return; }
      anim.onfinish = function () { fly.remove(); finish(); };
      anim.oncancel = function () { fly.remove(); finish(); };
    }, 190);
  }

  function updateUI() {
    var c = state.picks.length;
    if (c === 0) {
      statusEl.classList.remove('done');
      statusEl.innerHTML = '자, 마음이 끌리는 카드 세 장도 한 번 골라 보셔요. <span class="cnt">0 / 3</span>';
    } else if (c < 3) {
      statusEl.classList.remove('done');
      statusEl.innerHTML = '좋아요, <b>' + POS[c - 1] + '</b> 카드 확인 완료! 이어서 다음 카드를 골라 보셔요 <span class="cnt">' + c + ' / 3</span>';
    } else {
      statusEl.classList.add('done');
      statusEl.innerHTML = '좋아요, 이제 이야기를 적어 주셔요 <span class="cnt">3 / 3</span>';
    }
    pickedNumsEl.innerHTML = '';
    if (c > 0) {
      pickedNumsEl.classList.add('show');
      var label = document.createElement('span');
      label.className = 'pn-label';
      label.textContent = '선택 번호';
      pickedNumsEl.appendChild(label);
      state.picks.forEach(function (p, i) {
        var chip = document.createElement('span');
        chip.className = 'num-chip';
        chip.textContent = p.n;
        chip.title = POS[i];
        pickedNumsEl.appendChild(chip);
      });
    } else {
      pickedNumsEl.classList.remove('show');
    }
    if (c === 3) {
      toInfoBtn.disabled = false;
      toInfoBtn.classList.add('ready');
      toInfoBtn.textContent = '이 카드로 정보 입력하러 가기 →';
      toInfoBtn.setAttribute('aria-label', '정보 입력하러 가기');
    } else {
      toInfoBtn.disabled = true;
      toInfoBtn.classList.remove('ready');
      toInfoBtn.textContent = '카드를 3장 뽑아주세요 (' + c + ' / 3)';
    }
  }

  function resetDeck(opts) {
    opts = opts || {};
    clearTimeout(spreadTimer);
    gen++;
    document.querySelectorAll('.fly-card').forEach(function (f) { f.remove(); });
    state.picks = [];
    picking = false;
    slots.forEach(function (s) {
      s.classList.remove('filled', 'revealed', 'rev');
      s.removeAttribute('aria-label');
      s.querySelector('.slot-front').innerHTML = '';
    });
    order = shuffledOrder();
    buildDeck();
    updateUI();
    saveProgress();
    if (opts.scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
    spreadDeck();
    if (opts.toast) toast(opts.toast);
  }

  function renderPickedStrip(which) {
    var host = which === 2 ? $('pickedStrip2') : $('pickedStrip3');
    if (!host) return;
    host.innerHTML = state.picks.map(function (p, i) {
      return '<div class="ps-card">' +
        '<span class="ps-pos">' + POS[i] + '</span>' +
        '<span class="ps-art"><img src="' + cardSrc(p.n) + '" alt="타로 카드 No.' + p.n + '" draggable="false">' +
        '<span class="ps-no">No.' + p.n + '</span></span>' +
        '</div>';
    }).join('');
  }

  /* ══════════════════════════════════════════════════════════════════════
     2단계 — 정보 입력 & 실시간 사주 미리보기
     ══════════════════════════════════════════════════════════════════════ */
  var nicknameEl = $('nickname'), birthEl = $('birth'), birthTimeEl = $('birthTime');
  var timeUnknownEl = $('timeUnknown'), timeUnknownLbl = $('timeUnknownLbl');
  var calSolarBtn = $('calSolar'), calLunarBtn = $('calLunar');
  var leapRow = $('leapRow'), leapEl = $('leap'), leapLbl = $('leapLbl');
  var genderSeg = $('genderSeg'), topicGrid = $('topicGrid'), questionEl = $('question');
  var fortuneGrid = $('fortuneGrid');
  var customConcernBox = $('customConcernBox'), customConcernInput = $('customConcernInput');
  var customConcernBtn = $('customConcernBtn'), customConcernMsg = $('customConcernMsg');

  /* 웰컴 화면 — 꼬마도령 말풍선 타이핑 · 운세 선택 */
  var fortuneBusy = false;
  var speechTimers = [];
  function fortuneIco(t) { return (FORTUNE_META[t] && FORTUNE_META[t].ico) || '🔮'; }
  function customBaseTopic(text) {
    var s = String(text || '');
    if (/궁합|두 사람|짝꿍|인연의 결/.test(s)) return '궁합';
    if (/재회|전남친|전여친|헤어|이별|다시 만|[ ]?만날 수/.test(s)) return '재회운';
    if (/시험|공부|합격|입시|수능|자격증|취업|이직|직장|회사|사업|창업|승진|면접|진학|유학/.test(s)) return '합격·직장운';
    if (/연애|사랑|썸|고백|결혼|배우자|커플|남자친구|여자친구|이성|인연/.test(s)) return '연애운';
    if (/돈|재물|금전|투자|월급|수입|부업|로또|주식|코인|빚|대출/.test(s)) return '재물운';
    if (/진로|앞날|방향|미래|선택|목표|꿈/.test(s)) return '진로운';
    if (/신년|새해|한 해|내년|올해/.test(s)) return '신년운세';
    if (/오늘|하루/.test(s)) return '오늘의 운세';
    return '종합운';
  }
  function concernSummary(t) {
    var s = String(t || '').replace(/\s+/g, ' ').trim();
    return s.length > 26 ? s.slice(0, 26) + '…' : s;
  }
  function renderConcernUI() {
    var t = formState.topic || '';
    var custom = formState.custom || '';
    if (fortuneGrid) {
      Array.prototype.forEach.call(fortuneGrid.querySelectorAll('.fortune-btn'), function (b) {
        var on = !custom && b.dataset.topic === t;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    var bar = $('step1ConcernBar'), badge = $('step1ConcernBadge');
    if (bar && badge) {
      if (custom) {
        badge.innerHTML = '<span class="cb-ico" aria-hidden="true">✍️</span><span class="cb-label">' + esc(custom) + '</span>';
        badge.setAttribute('title', custom);
        bar.hidden = false;
      } else if (t) {
        badge.innerHTML = '<span class="cb-ico" aria-hidden="true">' + fortuneIco(t) + '</span><span class="cb-label">' + esc(t) + '</span>';
        badge.removeAttribute('title');
        bar.hidden = false;
      } else {
        bar.hidden = true;
      }
    }
    var picked = $('concernPicked');
    if (picked) {
      if (custom) {
        picked.innerHTML = '✍️ 직접 쓰신 고민 · <b>' + esc(custom) + '</b>' + (t ? ' <span class="cp-base">(' + esc(t) + ' 흐름으로 풀이)</span>' : '');
        picked.hidden = false;
      } else if (t) {
        picked.innerHTML = '✨ 웰컴에서 고른 고민 · <span aria-hidden="true">' + fortuneIco(t) + '</span> <b>' + esc(t) + '</b>';
        picked.hidden = false;
      } else {
        picked.hidden = true;
      }
    }
  }
  function showCustomMessage(msg) {
    if (!customConcernMsg) return;
    customConcernMsg.textContent = msg || '';
    customConcernMsg.hidden = !msg;
  }
  function submitCustomConcern() {
    if (fortuneBusy) return;
    var raw = customConcernInput ? String(customConcernInput.value || '').replace(/\s+/g, ' ').trim() : '';
    if (!raw) {
      showCustomMessage('어떤 고민인지 한 줄 적어 주세요.');
      if (customConcernInput) customConcernInput.classList.add('invalid');
      if (customConcernBox) {
        customConcernBox.classList.remove('shake');
        void customConcernBox.offsetWidth;
        customConcernBox.classList.add('shake');
      }
      try { if (customConcernInput) customConcernInput.focus(); } catch (e) { /* ignore */ }
      return;
    }
    if (raw.length > 120) raw = raw.slice(0, 120);
    showCustomMessage('');
    if (customConcernInput) { customConcernInput.classList.remove('invalid'); customConcernInput.value = raw; }
    if (customConcernBox) customConcernBox.classList.remove('shake');
    fortuneBusy = true;
    setTopic(raw, { custom: true });
    Voice.unlockOnce();
    speechReaction(raw, { custom: true });
    showCutscene(raw, { custom: true });
    setTimeout(function () {
      hideCutscene();
      fortuneBusy = false;
      goStep(1);
    }, REDUCE ? 120 : CUTSCENE_MS);
  }
  /* ── 운세 선택 컷신 브리지 (비주얼노벨 전환) + 도령 맞춤 반응 대사 ── */
  var CUTSCENE_MS = 1000;
  function speechReaction(topic, opts) {
    opts = opts || {};
    var line = $('speechLine1'), l2 = $('speechLine2');
    if (!line || !l2) return;
    clearSpeechTimers();
    line.classList.remove('typing'); l2.classList.remove('typing');
    line.textContent = opts.custom ? CUSTOM_CONCERN_REPLY : (FORTUNE_REPLY[topic] || ('말씀하신 ' + topic + '의 결을 비춰 볼게요.'));
    l2.textContent = '';
    var bub = $('welcomeSpeech');
    if (bub) {
      bub.classList.remove('reacting'); void bub.offsetWidth; bub.classList.add('reacting');
      bub.setAttribute('aria-label', line.textContent);
    }
  }
  function showCutscene(topic, opts) {
    opts = opts || {};
    var c = $('cutscene'); if (!c) return;
    var lineEl = $('cutsceneLine'), kick = $('cutsceneKicker'), subEl = $('cutsceneSub');
    if (lineEl) lineEl.textContent = opts.custom ? CUSTOM_CONCERN_REPLY : (FORTUNE_REPLY[topic] || ('말씀하신 ' + topic + '의 결을 비춰 볼게요.'));
    if (kick) kick.textContent = opts.custom ? '✍️ 직접 고민 · 月下 辭說房' : (topic + ' · 月下 辭說房');
    if (subEl) {
      if (opts.custom) {
        subEl.textContent = '“' + concernSummary(topic) + '”';
        subEl.hidden = false;
      } else {
        subEl.textContent = '';
        subEl.hidden = true;
      }
    }
    c.classList.add('show'); c.setAttribute('aria-hidden', 'false');
    var st = document.querySelector('.doryeong-stage');
    if (st) st.classList.add('reacting');
  }
  function hideCutscene() {
    var c = $('cutscene'); if (!c) return;
    c.classList.remove('show'); c.setAttribute('aria-hidden', 'true');
    var st = document.querySelector('.doryeong-stage');
    if (st) st.classList.remove('reacting');
  }
  function chooseFortune(topic, btn) {
    if (fortuneBusy || !topic) return;
    fortuneBusy = true;
    setTopic(topic);
    renderConcernUI();
    if (btn) {
      btn.classList.remove('chosen');
      void btn.offsetWidth;
      btn.classList.add('chosen');
    }
    Voice.unlockOnce();
    speechReaction(topic);
    showCutscene(topic);
    setTimeout(function () {
      hideCutscene();
      if (btn) btn.classList.remove('chosen');
      fortuneBusy = false;
      goStep(1);
    }, REDUCE ? 120 : CUTSCENE_MS);
  }
  function clearSpeechTimers() {
    speechTimers.forEach(function (id) { clearTimeout(id); });
    speechTimers = [];
  }
  function typeSpeechLine(el, text, speed, done) {
    var i = 0;
    el.textContent = '';
    el.classList.add('typing');
    (function tick() {
      if (i <= text.length) {
        el.textContent = text.slice(0, i);
        i++;
        speechTimers.push(setTimeout(tick, speed));
      } else {
        el.classList.remove('typing');
        if (done) done();
      }
    })();
  }
  function startSpeechTyping() {
    clearSpeechTimers();
    var l1 = $('speechLine1'), l2 = $('speechLine2');
    if (!l1 || !l2) return;
    var bub = $('welcomeSpeech');
    if (bub) bub.classList.remove('reacting');
    l1.classList.remove('typing');
    l2.textContent = ''; l2.classList.remove('typing');
    var t1 = '어서 오세요, 달빛사주방입니다.';
    var t2 = '오늘은 어떤 마음을 비춰 볼까요?';
    if (REDUCE) { l1.textContent = t1; l2.textContent = t2; l1.classList.remove('typing'); return; }
    typeSpeechLine(l1, t1, 21, function () {
      speechTimers.push(setTimeout(function () { typeSpeechLine(l2, t2, 23); }, 140));
    });
  }
  var sajuPreviewEl = $('sajuPreview'), pvDayEl = $('pvDay'), pvGridEl = $('pvGrid'), pvFootEl = $('pvFoot');
  var formState = { calendar: 'solar', gender: '', topic: '', custom: '', autoQuestion: '', product: '1500' };

  function setCalendar(cal) {
    formState.calendar = cal;
    calSolarBtn.classList.toggle('on', cal === 'solar');
    calLunarBtn.classList.toggle('on', cal === 'lunar');
    calSolarBtn.setAttribute('aria-pressed', String(cal === 'solar'));
    calLunarBtn.setAttribute('aria-pressed', String(cal === 'lunar'));
    leapRow.classList.toggle('show', cal === 'lunar');
    if (cal !== 'lunar') { leapEl.checked = false; leapLbl.classList.remove('on'); }
    schedulePreview();
  }
  function setGender(g) {
    formState.gender = g;
    Array.prototype.forEach.call(genderSeg.querySelectorAll('button'), function (b) {
      var on = b.dataset.gender === g;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    schedulePreview();
  }
  function setTopic(t, opts) {
    opts = opts || {};
    if (opts.custom) {
      var raw = String(t || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      formState.custom = raw;
      formState.topic = (opts.baseTopic && CUSTOM_TOPICS.indexOf(opts.baseTopic) >= 0) ? opts.baseTopic : customBaseTopic(raw);
      if (opts.autoQuestion !== false && questionEl && raw) {
        questionEl.value = raw;
        questionEl.classList.remove('invalid');
        formState.autoQuestion = raw;
      }
    } else {
      if (formState.autoQuestion && questionEl && questionEl.value.trim() === formState.autoQuestion) {
        questionEl.value = '';
      }
      formState.custom = '';
      formState.autoQuestion = '';
      formState.topic = t || '';
    }
    Array.prototype.forEach.call(topicGrid.querySelectorAll('.topic-chip'), function (b) {
      b.classList.toggle('on', b.dataset.topic === formState.topic);
    });
    renderConcernUI();
    schedulePreview();
  }
  function setProduct(v) {
    formState.product = String(v);
    $('prod1500').classList.toggle('on', formState.product === '1500');
    $('prod3000').classList.toggle('on', formState.product === '3000');
  }
  function setTimeUnknown(on) {
    timeUnknownEl.checked = on;
    timeUnknownLbl.classList.toggle('on', on);
    birthTimeEl.disabled = on;
    if (on) birthTimeEl.value = '';
    schedulePreview();
  }

  var previewTimer = null;
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(function () { updatePreview(); saveProgress(); }, 90);
  }

  function readRawInfo() {
    var birth = birthEl.value || '';
    var time = timeUnknownEl.checked ? null : (birthTimeEl.value || null);
    return {
      nickname: (nicknameEl.value || '').trim().replace(/^@+/, ''),
      birth: birth,
      calendar: formState.calendar,
      leap: formState.calendar === 'lunar' && leapEl.checked,
      time: time,
      gender: formState.gender,
      topic: formState.topic,
      customConcern: formState.custom || '',
      question: (questionEl.value || '').trim(),
      product: formState.product,
      phone: phoneEl ? (phoneEl.value || '').trim() : ''
    };
  }

  function tryComputeSaju(info) {
    if (!info.birth) return null;
    try {
      return Saju.computeSaju({
        birth: info.birth, calendar: info.calendar, leap: info.leap,
        time: info.time, gender: info.gender, topic: info.topic, nickname: info.nickname
      });
    } catch (e) { return null; }
  }

  function updatePreview() {
    var info = readRawInfo();
    var d = tryComputeSaju(info);
    if (!d) { sajuPreviewEl.classList.remove('show'); return; }
    sajuPreviewEl.classList.add('show');
    pvDayEl.innerHTML = '일간 <b>' + d.day_han + d.day_kr + ' ' + d.day_oh + '</b> · ' + d.strength;
    pvGridEl.style.gridTemplateColumns = 'repeat(' + d.ncol + ', minmax(0,1fr))';
    pvGridEl.innerHTML = d.pillars.slice().reverse().map(function (p) {
      var cls = p.label === '일주' ? ' day' : '';
      return '<div class="pv-cell' + cls + '">' +
        '<div class="pv-lab">' + p.label + '</div>' +
        '<div class="pv-han">' + p.stem_han + '</div>' +
        '<div class="pv-ss">' + p.stem_ss + '</div>' +
        '<div class="pv-han" style="font-size:17px;margin-top:3px;">' + p.branch_han + '</div>' +
        '<div class="pv-ss">' + p.branch_ss + '</div>' +
        '<span class="pv-oh ' + p.branch_oh + '">' + p.branch_oh + '</span>' +
        '</div>';
    }).join('');
    var ohTxt = ['목', '화', '토', '금', '수'].map(function (o) { return o + ' ' + d.oh_count[o]; }).join(' · ');
    var lackTxt = d.lacking.length ? d.lacking.join('·') + ' 부족' : '오행 고루 균형';
    pvFootEl.innerHTML = '<span class="pv-tag">오행 <b>' + ohTxt + '</b></span>' +
      '<span class="pv-tag">' + d.footnote + '</span>' +
      '<span class="pv-tag">' + lackTxt + '</span>';
  }

  function markInvalid(el, on) {
    if (el && el.classList) el.classList.toggle('invalid', !!on);
  }
  function flagCard(el, on) {
    var card = el && el.closest ? el.closest('.form-card') : null;
    if (card) card.classList.toggle('attention', !!on);
  }

  function validateInfo() {
    var info = readRawInfo();
    markInvalid(birthEl, false); flagCard(birthEl, false);
    markInvalid(birthTimeEl, false); flagCard(birthTimeEl, false);
    markInvalid(phoneEl, false); flagCard(phoneEl, false);
    var phoneD = digitsOnly(info.phone);
    if (phoneD && phoneD.length !== 10 && phoneD.length !== 11) {
      markInvalid(phoneEl, true); flagCard(phoneEl, true);
      toast('휴대폰 번호를 정확히 입력해 주세요 (010-0000-0000)'); phoneEl.focus(); return null;
    }
    if (!info.birth) {
      markInvalid(birthEl, true); flagCard(birthEl, true);
      toast('생년월일을 입력해 주세요'); birthEl.focus(); return null;
    }
    var today = new Date();
    var todayStr = today.getFullYear() + '-' + pad2(today.getMonth() + 1) + '-' + pad2(today.getDate());
    if (info.birth < '1900-01-01' || info.birth > todayStr) {
      markInvalid(birthEl, true); flagCard(birthEl, true);
      toast('생년월일을 다시 확인해 주세요'); birthEl.focus(); return null;
    }
    if (!timeUnknownEl.checked && !info.time) {
      markInvalid(birthTimeEl, true); flagCard(birthTimeEl, true);
      toast("태어난 시간을 입력하거나 '시간 모름'을 체크해 주세요"); birthTimeEl.focus(); return null;
    }
    var saju = tryComputeSaju(info);
    if (!saju) {
      markInvalid(birthEl, true); flagCard(birthEl, true);
      toast(info.calendar === 'lunar' ? '음력 날짜/윤달을 확인해 주세요' : '생년월일을 다시 확인해 주세요');
      birthEl.focus(); return null;
    }
    if (!info.gender) {
      genderSeg.closest('.form-card').classList.add('attention');
      genderSeg.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('성별을 선택해 주세요'); return null;
    }
    genderSeg.closest('.form-card').classList.remove('attention');
    if (!info.topic) {
      topicGrid.closest('.form-card').classList.add('attention');
      topicGrid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('고민 주제를 하나 골라주세요'); return null;
    }
    topicGrid.closest('.form-card').classList.remove('attention');
    if (info.customConcern && !info.question) {
      info.question = info.customConcern;
      questionEl.value = info.customConcern;
      formState.autoQuestion = info.customConcern;
    }
    if (info.question.length > 200) info.question = info.question.slice(0, 200);
    if (phoneD.length >= 10) safeSet(LS_PHONE, phoneD);
    state.info = info;
    state.saju = saju;
    saveProgress();
    return info;
  }

  /* ══════════════════════════════════════════════════════════════════════
     3단계 — 입금 & 캡처 업로드
     ══════════════════════════════════════════════════════════════════════ */
  var uploadZone = $('uploadZone'), captureInput = $('captureInput'), uploadChoose = $('uploadChoose');
  var capPreview = $('capPreview'), capImg = $('capImg'), capMeta = $('capMeta'), capChange = $('capChange');
  var submitBtn = $('submitBtn');

  function renderStep3() {
    $('demoNotice').classList.toggle('show', DEMO_MODE);
    renderPickedStrip(3);
    if (!state.info || !state.saju) return;
    var info = state.info, saju = state.saju;
    var calTxt = (info.calendar === 'lunar' ? ('음력 ' + info.birth + (info.leap ? ' (윤달)' : '')) : ('양력 ' + info.birth));
    var chips = [];
    if (info.nickname) chips.push('<span class="sum-chip">호칭 <b>@' + esc(info.nickname) + '</b></span>');
    var renderPhone = digitsOnly(info.phone || '');
    if (renderPhone.length >= 10) chips.push('<span class="sum-chip">연락처 <b>' + esc(maskPhone(renderPhone)) + '</b></span>');
    chips.push('<span class="sum-chip">' + calTxt + '</span>');
    chips.push('<span class="sum-chip">시간 <b>' + (info.time ? info.time : '모름') + '</b></span>');
    chips.push('<span class="sum-chip">' + (info.gender || '-') + '</span>');
    chips.push('<span class="sum-chip gold">고민 · <b>' + esc(info.customConcern || info.topic) + '</b></span>');
    chips.push('<span class="sum-chip">일간 <b>' + saju.day_han + saju.day_kr + ' ' + saju.day_oh + '</b></span>');
    $('sumInfo').innerHTML = chips.join('');
    var pd = PRODUCTS[info.product] || PRODUCTS['1500'];
    var priceTxt = pd.price.toLocaleString('ko-KR');
    $('amountLabel').textContent = pd.label;
    $('amountValue').textContent = priceTxt + '원';
    $('kakaoPayLabel').textContent = '💛 카카오페이로 ' + priceTxt + '원 바로 보내기';
    $('kakaoPayBtn').setAttribute('aria-label', '카카오페이로 ' + priceTxt + '원 바로 보내기');
    submitBtn.disabled = !state.capture;
  }

  function loadImageFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ img: img, w: img.naturalWidth, h: img.naturalHeight, revoke: function () { URL.revokeObjectURL(url); } }); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 불러오지 못했어요')); };
      img.src = url;
    });
  }

  /* 캡처 이미지 → 최대 900px 이하 JPEG 자동 압축 */
  function compressCapture(file) {
    return loadImageFile(file).then(function (res) {
      var w = res.w, h = res.h;
      var maxDim = 900;
      if (w > maxDim || h > maxDim) {
        var s = maxDim / Math.max(w, h);
        w = Math.max(1, Math.round(w * s));
        h = Math.max(1, Math.round(h * s));
      }
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(res.img, 0, 0, w, h);
      res.revoke();
      var q = 0.86;
      var dataUrl = cv.toDataURL('image/jpeg', q);
      while (dataUrl.length > 1500 * 1024 && q > 0.48) {
        q -= 0.08;
        dataUrl = cv.toDataURL('image/jpeg', q);
      }
      return { dataUrl: dataUrl, w: w, h: h, kb: Math.round(dataUrl.length * 0.75 / 1024) };
    });
  }

  function applyCapture(cap) {
    state.capture = cap;
    capImg.src = cap.dataUrl;
    capMeta.innerHTML = '<b>✓ 준비됐어요</b> · ' + cap.w + '×' + cap.h + ' · ' + cap.kb + 'KB';
    uploadZone.classList.add('has');
    submitBtn.disabled = false;
  }

  function clearCapture() {
    state.capture = null;
    captureInput.value = '';
    capImg.removeAttribute('src');
    uploadZone.classList.remove('has');
    submitBtn.disabled = true;
  }

  function handleCaptureFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0 && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) {
      toast('이미지 파일만 올려주세요'); return;
    }
    toast('캡처를 압축하고 있어요…', 1200);
    compressCapture(file).then(function (cap) {
      applyCapture(cap);
      toast('✓ 캡처 준비 완료! 버튼을 눌러 입금 확인을 시작하세요');
    }).catch(function () {
      toast('사진을 불러오지 못했어요. 화면 캡처(JPG/PNG)로 다시 시도해 주세요', 3000);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════
     4단계 — 제출 · 로딩 · 결과
     ══════════════════════════════════════════════════════════════════════ */
  /* 점술가의 몰입형 로딩 — 천천히 페이드인/아웃하는 내레이션 (약 3.6초 간격) */
  var ORACLE_LINES = [
    '청사초롱 밝혀 입금 쪽지를 살피고 있어요…',
    '태어난 해와 달, 날을 한지에 펼칩니다…',
    '오행의 빈자리와 십성의 결을 짚어 봅니다…',
    '세 장의 카드가 품은 속뜻을 읽고 있어요…',
    '2026~2027년의 길목에 조언을 적습니다…',
    '마지막 매듭을 짓고, 곧 문을 열어 드릴게요…'
  ];
  var ORACLE_INTERVAL = 3600;
  /* v7 무료 모드: 입금 확인 장면(deposit) 없이 read → seal 컷신으로 */
  var ORACLE_LINES_FREE = ['청사초롱 밝혀 세 장의 카드와 사주의 결을 펼칩니다…'].concat(ORACLE_LINES.slice(1));
  function oracleLines() { return FREE_CONFIG.mode ? ORACLE_LINES_FREE : ORACLE_LINES; }
  var oracleTimer = null, oracleSwapTimer = null, oracleIdx = 0;

  function paintOracleDots(i) {
    var dots = document.querySelectorAll('#oracleDots i');
    for (var k = 0; k < dots.length; k++) dots[k].classList.toggle('on', k === i);
  }
  /* 6단계 내레이션에 맞춰 도령 장면 전환: 1=입금 쪽지 확인 / 2~5=부채·수정구·타로 읽기 / 6=낙관 吉 */
  var oracleSceneSeen = null;
  function paintOracleScene(i) {
    var stage = $('oracleStage');
    if (!stage) return;
    var lines = oracleLines();
    var scene;
    if (FREE_CONFIG.mode) scene = (i >= lines.length - 1) ? 'seal' : 'read';
    else scene = i === 0 ? 'deposit' : (i >= lines.length - 1 ? 'seal' : 'read');
    stage.setAttribute('data-scene', scene);
    if (scene !== oracleSceneSeen) {
      oracleSceneSeen = scene;
      Voice.scene(scene);
    }
  }
  function showOracleLine(i, instant) {
    var el = $('oracleLine');
    if (!el) return;
    var lines = oracleLines();
    var idx = ((i % lines.length) + lines.length) % lines.length;
    oracleIdx = idx;
    clearTimeout(oracleSwapTimer);
    if (instant || REDUCE) { el.textContent = lines[idx]; el.classList.remove('fade'); paintOracleDots(idx); paintOracleScene(idx); return; }
    el.classList.add('fade');
    oracleSwapTimer = setTimeout(function () {
      el.textContent = lines[oracleIdx];
      paintOracleDots(oracleIdx);
      paintOracleScene(oracleIdx);
      el.classList.remove('fade');
    }, 420);
  }
  function startLoadingSim() {
    stopLoadingSim();
    Voice.resetScenes();
    oracleSceneSeen = null;
    showOracleLine(0, true);
    oracleTimer = setInterval(function () {
      showOracleLine(oracleIdx + 1, false);
    }, ORACLE_INTERVAL);
  }
  function stopLoadingSim() {
    if (oracleTimer) clearInterval(oracleTimer);
    clearTimeout(oracleSwapTimer);
    oracleTimer = null; oracleSwapTimer = null;
  }
  function finishLoadingSim() { stopLoadingSim(); }

  function cardObjectsFromPicks() {
    return state.picks.map(function (p, i) {
      var d = DECK[p.n - 1];
      return { pos: POS[i], n: p.n, ko: d.ko, en: d.en, rev: !!p.rev, orientation: p.rev ? '역방향' : '정방향' };
    });
  }

  /* 백엔드로 보낼 사주 데이터 (표시에 필요한 필드 전체) */
  function sajuPayload(s) {
    return {
      title: s.title, handle: s.handle, date_label: s.date_label, gender: s.gender, topic: s.topic,
      time_label: s.time_label, has_time: s.has_time, pillars: s.pillars, ncol: s.ncol,
      oh_count: s.oh_count, oh_pct: s.oh_pct, maxc: s.maxc, minc: s.minc, strong: s.strong, lacking: s.lacking,
      total_chars: s.total_chars, strength: s.strength, sipsung: s.sipsung, sipsung_total: s.sipsung_total,
      sipsung_top: s.sipsung_top, day_han: s.day_han, day_kr: s.day_kr, day_oh: s.day_oh, day_image: s.day_image,
      day_info: s.day_info, gauges: s.gauges, tip: s.tip, flow_line: s.flow_line, footnote: s.footnote,
      key_line: s.key_line, sub_line: s.sub_line
    };
  }

  function apiPost(payload) {
    return fetch(API, {
      method: 'POST',
      redirect: 'follow',
      cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data;
        try { data = JSON.parse(txt); }
        catch (e) { throw new Error('서버 응답을 읽지 못했어요'); }
        if (!res.ok && !data) throw new Error('서버 응답 오류');
        return data;
      });
    });
  }

  function apiLookup(orderId) {
    var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + 'action=lookup&orderId=' + encodeURIComponent(orderId) + '&_=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' }).then(function (res) {
      return res.text().then(function (txt) { return JSON.parse(txt); });
    });
  }

  /* v7 · 기존 결과 바로 보기 (무료 1일 1회 안내에서 호출) */
  function openResultById(orderId) {
    if (!orderId) return;
    var id = normalizeOrderId(orderId) || orderId;
    openLookup(id, 'order');
    lookupInput.value = id;
    doLookup();
  }

  /* v7 · 무료 체험 한도 안내 (free_limit_user / free_limit_daily) */
  function showFreeLimit(kind, res) {
    var isUser = kind === 'user';
    state.pendingOrderId = isUser && res && res.orderId ? String(res.orderId) : null;
    $('flKicker').textContent = isUser ? '오늘의 무료 풀이 완료' : '오늘의 무료 자리 마감';
    $('flTitle').textContent = isUser ? '오늘의 무료 풀이를 이미 받으셨어요!' : '오늘 무료 풀이 자리가 모두 찼어요';
    $('flText').innerHTML = esc((res && res.message) || (isUser ? '오늘의 무료 풀이를 이미 받으셨어요! 내일 다시 들러 주세요 🌙' : '오늘 무료 풀이 자리가 모두 찼어요. 내일 자정에 다시 열립니다 🌙')) +
      (isUser && state.pendingOrderId ? '<br>오늘 받은 풀이는 아래 버튼으로 바로 다시 볼 수 있어요.' : '');
    $('flOpen').hidden = !(isUser && state.pendingOrderId);
    showState('freelimit');
    window.scrollTo(0, 0);
  }

  function submitOrder() {
    if (state.busy) return;
    var freeOn = !!FREE_CONFIG.mode;
    if (!state.info || !state.saju || (!freeOn && !state.capture)) { toast(freeOn ? '입력하신 정보를 다시 확인해 주세요' : '입금 캡처를 먼저 올려주세요'); return; }
    state.busy = true;
    state.pendingOrderId = null;
    showState('loading');
    goStep(4);
    startLoadingSim();

    if (DEMO_MODE) {
      setTimeout(function () {
        state.busy = false;
        finishLoadingSim();
        setTimeout(function () { showDemoResult(); }, 380);
      }, 6000);
      return;
    }

    var phoneDigits = digitsOnly(state.info.phone || '');
    var payload = {
      action: 'submit',
      deviceId: getDeviceId(),
      picks: state.picks.map(function (p) { return p.n; }),
      cards: state.picks.map(function (p) { return { n: p.n, rev: !!p.rev }; }),
      info: {
        nickname: state.info.nickname,
        birth: state.info.birth,
        calendar: state.info.calendar,
        leap: state.info.leap,
        time: state.info.time,
        gender: state.info.gender,
        topic: state.info.topic,
        question: state.info.question,
        phone: phoneDigits
      },
      phone: phoneDigits,
      product: freeOn ? 0 : Number(state.info.product),
      saju: sajuPayload(state.saju)
    };
    if (state.capture && state.capture.dataUrl) payload.image = state.capture.dataUrl;

    apiPost(payload).then(function (res) {
      state.busy = false;
      finishLoadingSim();
      if (res && res.status === 'completed') {
        setTimeout(function () {
          try { renderResult({ orderId: res.orderId, cards: res.cards, saju: res.saju || state.saju, report: res.report, demo: false }); }
          catch (e) { showError('결과를 표시하는 중 문제가 생겼어요: ' + e.message); }
        }, 380);
      } else if (res && res.reason === 'free_limit_user') {
        setTimeout(function () { showFreeLimit('user', res); }, 380);
      } else if (res && res.reason === 'free_limit_daily') {
        setTimeout(function () { showFreeLimit('daily', res); }, 380);
      } else if (res && res.status === 'pending_review') {
        if (freeOn) {
          setTimeout(function () { showError('풀이를 만드는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.'); }, 380);
        } else {
          setTimeout(function () { showPending(res.orderId, res.reason, res.detail); }, 380);
        }
      } else {
        showError((res && res.message) || ERROR_TEXT[res && res.reason] || '서버 응답이 올바르지 않아요. 잠시 후 다시 시도해 주세요.');
      }
    }).catch(function () {
      state.busy = false;
      stopLoadingSim();
      showError(ERROR_TEXT.network);
    });
  }

  function showPending(orderId, reason, detail) {
    state.pendingOrderId = orderId || '';
    $('pendOrder').textContent = orderId || 'DB-????';
    $('pendReason').innerHTML = '접수는 잘 되었지만 <b>입금이 아직 자동 확인되지 않았어요.</b> 이미 보내셨다면 다시 입금하지 말고 잠시 기다려 주세요.<br>담당 점술가가 직접 내역을 살핀 뒤, 주문번호로 이어서 풀이를 열어 드립니다.';
    $('pendReasonBox').innerHTML = '<b style="color:#F5C76B;">사유 · ' + esc(REASON_TEXT[reason] || '담당자 확인 필요') + '</b>' +
      (detail ? '<br>세부 · ' + esc(String(detail).slice(0, 200)) : '') +
      '<br>주문번호를 꼭 저장해 두세요. 확인이 끝나면 <b style="color:#F7E3B0;">다시 보기</b>에서 이 주문번호로 결과를 볼 수 있어요.';
    showState('pending');
    window.scrollTo(0, 0);
  }

  function showError(msg) {
    $('errText').textContent = msg || ERROR_TEXT.server_error;
    showState('error');
    window.scrollTo(0, 0);
  }

  /* ── 데모 리포트 (API_ENDPOINT 미연결 시 화면 검증용) ── */
  function demoQuarterText(year, q, s, info) {
    var topic = info.topic;
    var strength = s.strength;
    var day = s.day_han + s.day_kr;
    var base = {
      1: ['새해의 기운이 트이며 ' + topic + '의 첫 방향을 잡기 좋은 시기예요.', '아이디어가 먼저 떠오르니 작은 계획부터 적어보세요.'],
      2: ['관계와 일 사이의 균형을 시험하는 달이 많아요.', '말보다 행동으로 신뢰를 쌓으면 기회가 따라와요.'],
      3: ['성장과 확장의 에너지가 강해지는 분기예요.', '새로운 제안이나 인연이 들어오면 열린 마음으로 살펴보세요.'],
      4: ['한 해를 정리하고 내실을 다지는 시기예요.', '무리한 확장보다 마무리와 점검이 유리해요.']
    }[q];
    var yTxt = year === '2026' ? '2026년' : '2027년';
    var extra = strength === '신강' ? '기운이 강한 편이라 밀어붙이면 성과가 나요.' : (strength === '신약' ? '체력과 마음의 여유를 챙기며 무리하지 않는 것이 좋아요.' : '균형 잡힌 판단으로 속도를 조절해 보세요.');
    return yTxt + ' ' + q + '분기 흐름: ' + base[0] + ' ' + day + '(' + s.day_image + ') 일간에게는 ' + base[1] + ' ' + extra;
  }

  function buildDemoReport(saju, cards, info) {
    var nick = info.nickname || '신청자';
    var addressee = '@' + nick + '님';
    var topic = info.topic || '종합운';
    var di = saju.day_info;
    var topSip = '비겁';
    var topCnt = -1;
    Object.keys(saju.sipsung).forEach(function (k) { if (saju.sipsung[k] > topCnt) { topCnt = saju.sipsung[k]; topSip = k; } });
    var strongTxt = saju.strong.join('·');
    var lackTxt = saju.lacking.length ? saju.lacking.join('·') + ' 기운이 비어 있어요' : '오행이 두루 균형을 이루고 있어요';
    var pillarsTxt = saju.pillars.slice().reverse().map(function (p) { return p.label + ' ' + p.stem_han + p.branch_han + '(' + p.stem_ss + '/' + p.branch_ss + ')'; }).join(', ');
    var cardNames = cards.map(function (c) { return c.pos + ' ' + c.ko + ' ' + c.orientation; }).join(', ');

    var quarters = [];
    ['2026', '2027'].forEach(function (y) {
      for (var q = 1; q <= 4; q++) {
        var months = { 1: '1~3월', 2: '4~6월', 3: '7~9월', 4: '10~12월' }[q];
        quarters.push({ period: y + ' ' + q + '분기 (' + months + ')', text: demoQuarterText(y, q, saju, info) });
      }
    });

    var tarotTexts = cards.map(function (c, i) {
      var ori = c.rev ? '역방향' : '정방향';
      var base = c.rev
        ? '카드가 역방향으로 나와 지금은 흐름이 안쪽으로 모이는 시기예요. 서두르기보다 멈춰서 원인을 살피면 오히려 방향이 선명해져요.'
        : '카드가 정방향으로 나와 흐름이 바깥으로 뻗어 나가는 시기예요. 마음이 향하는 쪽으로 한 발 내디디면 주변의 도움도 함께 따라와요.';
      return c.pos + ' 자리의 ' + c.ko + ' 카드는 ' + ori + '이에요. ' + topic + '에 대입해 보면 ' + base +
        ' 이 카드는 ' + di.title.replace(' · ', ' ') + ' 기질의 ' + addressee + '에게 ' + (i === 1 ? '지금 가장 필요한 선택의 기준' : (i === 0 ? '지나온 경험에서 얻은 교훈' : '앞으로 열릴 가능성')) +
        '을 상징해요. 이 흐름을 놓치지 않으려면 최근 마음에 걸렸던 순간 하나를 떠올려 보세요. 그 순간이 이 카드가 말하는 핵심 단서예요. 데모 미리보기 문장이지만 실제 풀이에서도 같은 위치 기준으로 읽어요.';
    });

    return {
      greeting: addressee + ', 달빛사주방에 오신 걸 환영해요. 지금은 데모 미리보기로 ' + topic + '의 흐름을 먼저 보여드려요.',
      headline: addressee + ', ' + di.title.split(' · ')[0] + '의 기운으로 ' + topic + '을 풀어낼 시기예요',
      one_liner: '일간 ' + saju.day_han + saju.day_oh + '(' + saju.day_image + ') 중심의 원국에서 ' + strongTxt + ' 기운이 가장 강하고 ' + lackTxt + '. 타로 3장은 ' + cardNames + '의 흐름을 보여줘요.',
      saju: {
        overview: '사주 원국은 ' + pillarsTxt + '로 이루어져 있어요. 일간은 ' + saju.day_han + saju.day_kr + saju.day_oh + '이고 ' + saju.strength + ' 판정이 나왔어요. 십성은 ' + topSip + '이 ' + topCnt + '개로 가장 두드러지고, 오행은 ' + Object.keys(saju.oh_count).map(function (o) { return o + ' ' + saju.oh_count[o]; }).join('·') + '의 분포를 보여요. ' + di.nature + ' ' + topic + '을 볼 때는 ' + topSip + '의 장점을 살리고 부족한 기운을 일상에서 채워주는 것이 핵심이에요.',
        match: '잘 맞는 상대는 ' + addressee + '의 ' + saju.day_oh + ' 기운을 부드럽게 받쳐주는 사람이에요. 말보다 행동으로 신뢰를 보여주고, ' + addressee + '이 흥분할 때 차분히 리듬을 맞춰주는 타입이 오래 곁에 남아요. 표현이 담백하지만 함께 있으면 마음이 놓이는 사람이 좋은 인연이에요.',
        avoid: '피할 타입은 약속을 가볍게 넘기거나 감정의 변화가 지나치게 큰 사람이에요. ' + addressee + '의 ' + di.title.split(' · ')[1] + ' 기질을 이해하지 않고 몰아붙이는 상대는 에너지를 크게 소모시켜요. 처음부터 모든 것을 걸기보다 작은 약속이 지켜지는지 천천히 확인해 보세요.'
      },
      flow: {
        summary: '2026년과 2027년은 ' + topic + '의 방향을 다시 정하고, 그 선택을 현실로 옮기는 흐름이에요. 상반기에는 기반을 다지고 하반기에는 결과를 확인하는 리듬이 이어져요.',
        quarters: quarters
      },
      tarot: {
        cards: cards.map(function (c, i) { return { pos: c.pos, name: c.ko, orientation: c.orientation, text: tarotTexts[i] }; }),
        story: '과거의 ' + cards[0].ko + ' 카드에서 출발해 현재의 ' + cards[1].ko + ' 카드를 지나 앞으로의 ' + cards[2].ko + ' 카드로 이어지는 흐름이에요. 세 장을 나란히 놓고 보면, 이미 경험한 일에서 답의 실마리를 얻고 지금의 선택을 다듬어 앞날의 가능성을 키우는 이야기가 보여요. ' + topic + '에선 겉으로 드러난 결과보다 그 사이의 과정에서 마음이 어디로 움직였는지가 중요해요.',
        other_mind: '상대방의 마음은 겉으로 보이는 것보다 조심스러워요. 먼저 다가오기를 기다리기보다 짧고 구체적인 말 한마디를 건네면 마음의 문이 조금씩 열려요. 상대도 ' + addressee + '의 반응을 살피고 있으니, 기대를 숨기지 말고 솔직하게 표현해 보세요.'
      },
      actions: {
        do: [
          '이번 주 안에 ' + topic + '과 관련해 30분 안에 끝낼 수 있는 작은 행동 하나를 정해 실행하기',
          '부족한 ' + (saju.lacking.length ? saju.lacking.join('·') : saju.tip.first_oh) + ' 기운을 채우는 행운 색·숫자·습관을 일상에 하나씩 붙이기',
          '감정이 크게 올라온 순간에는 바로 답하지 말고 하루 뒤에 결정하기'
        ],
        avoid: [
          '충동적으로 큰돈을 쓰거나 즉흥적으로 약속을 바꾸는 일',
          '상대의 말 한마디에 모든 것을 단정 지어 해석하는 일',
          '피곤한 날 밤늦게까지 생각을 굴리며 스스로를 몰아세우는 일'
        ],
        tip: '달빛사주방 풀이의 핵심은 거창한 결심보다 매일의 작은 반복이에요. 아침에 ' + saju.tip.short + '을 떠올리고, 잠들기 전 오늘 지켜낸 것 한 가지를 적어보세요. 한 달이면 흐름이 눈에 보이기 시작해요.'
      }
    };
  }

  function saveDemoOrder(order) {
    try {
      var map = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      map[order.orderId] = order;
      localStorage.setItem(LS_KEY, JSON.stringify(map));
    } catch (e) { /* ignore */ }
  }
  function loadDemoOrder(orderId) {
    try {
      var map = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
      return map[orderId] || null;
    } catch (e) { return null; }
  }

  function showDemoResult() {
    var saju = state.saju;
    var cards = cardObjectsFromPicks();
    var report = buildDemoReport(saju, cards, state.info);
    var ord = { orderId: DEMO_ORDER_ID, cards: cards, saju: saju, report: report, demo: true, ts: Date.now() };
    saveDemoOrder(ord);
    renderResult(ord);
  }

  /* ── 결과 렌더 ── */
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }

  /* ══════════════════════════════════════════════════════════════════════
     v7.2 · 실제 주문 검증형 별점 후기 (가짜·더미 0개 · 공개 시 마스킹 닉네임만)
     · #stateResult : orderId(+phone) 로 바로 등록 (1주문 1회 · localStorage 중복 폼 숨김)
     · #stepWelcome : 휴대폰 번호로 COMPLETED 주문 확인 후 등록 (토글 폼)
     · GET ?action=reviews → { count, avgRating, totalCompleted, reviews[] }
     · 모든 후기 텍스트는 textContent 로만 렌더 (XSS 방지)
     ══════════════════════════════════════════════════════════════════════ */
  var LS_REVIEWS = 'dalbit_reviews_v1';
  var REVIEW_STAR_WORDS = { 1: '많이 아쉬웠어요', 2: '조금 아쉬웠어요', 3: '괜찮았어요', 4: '좋았어요', 5: '정말 최고였어요 🌙' };
  var reviewState = { rating: 0, busy: false, reviewsLoaded: false, reviewsData: null };
  var welcomeReviewState = { rating: 0, busy: false };

  var reviewCard = $('reviewCard'), rvStars = $('rvStars'), rvStarsLabel = $('rvStarsLabel');
  var rvComment = $('rvComment'), rvCommentCount = $('rvCommentCount'), rvNick = $('rvNick');
  var reviewMsg = $('reviewMsg'), reviewSubmit = $('reviewSubmit'), reviewFormBody = $('reviewFormBody');
  var reviewThanks = $('reviewThanks'), reviewThanksText = $('reviewThanksText');
  var welcomeReviewToggle = $('welcomeReviewToggle'), welcomeReviewForm = $('welcomeReviewForm');
  var wvPhone = $('wvPhone'), wvStars = $('wvStars'), wvStarsLabel = $('wvStarsLabel');
  var wvComment = $('wvComment'), wvCommentCount = $('wvCommentCount'), wvNick = $('wvNick');
  var wvReviewMsg = $('wvReviewMsg'), wvReviewSubmit = $('wvReviewSubmit');
  var welcomeReviewThanks = $('welcomeReviewThanks'), welcomeReviewThanksText = $('welcomeReviewThanksText');

  function reviewRecords() {
    try { return JSON.parse(localStorage.getItem(LS_REVIEWS) || '{}') || {}; } catch (e) { return {}; }
  }
  function savedReviewRecord(orderId) {
    var map = reviewRecords();
    return map[String(orderId || '').toUpperCase()] || null;
  }
  function saveReviewRecord(orderId, rec) {
    try {
      var map = reviewRecords();
      map[String(orderId || '').toUpperCase()] = rec;
      localStorage.setItem(LS_REVIEWS, JSON.stringify(map));
    } catch (e) { /* ignore */ }
  }
  function reviewStarWord(rating) {
    return rating ? (REVIEW_STAR_WORDS[rating] || '') : '별을 눌러 점수를 골라 주세요';
  }
  function setStarButtons(box, rating) {
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.rv-star'), function (b) {
      var n = Number(b.dataset.star) || 0;
      b.classList.toggle('on', n <= rating && rating > 0);
      b.setAttribute('aria-checked', n === rating ? 'true' : 'false');
    });
  }
  function bindStars(box, onPick) {
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('.rv-star'), function (b) {
      b.addEventListener('click', function () { onPick(Number(b.dataset.star) || 0); });
    });
  }
  function bindReviewCommentCounter(inp, cnt) {
    if (!inp || !cnt) return;
    inp.addEventListener('input', function () { cnt.textContent = inp.value.length + ' / 200'; });
  }

  /* ── 첫 화면(웰컴) 후기란 ── */
  function renderReviewItem(r) {
    var item = el('article', 'wv-item');
    var top = el('div', 'wv-item-top');
    top.appendChild(el('span', 'wv-who', String((r && r.displayName) || '@달**')));
    if (r && r.topic) top.appendChild(el('span', 'wv-topic', String(r.topic)));
    var rating = Math.max(1, Math.min(5, Math.round(Number(r && r.rating) || 0)));
    var stars = el('span', 'wv-stars');
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', '별점 5점 중 ' + rating + '점');
    for (var i = 1; i <= 5; i++) {
      var s = document.createElement('span');
      s.textContent = '★';
      s.setAttribute('aria-hidden', 'true');
      if (i > rating) s.className = 'off';
      stars.appendChild(s);
    }
    top.appendChild(stars);
    if (r && r.date) top.appendChild(el('span', 'wv-date', String(r.date)));
    item.appendChild(top);
    item.appendChild(el('p', 'wv-comment', String((r && r.comment) || '')));
    return item;
  }
  function welcomeReviewsEmpty(list, text) {
    if (!list) return;
    list.innerHTML = '';
    var box = el('div', 'wv-empty');
    var ico = el('span', 'wv-empty-ico', '✦');
    ico.setAttribute('aria-hidden', 'true');
    box.appendChild(ico);
    box.appendChild(el('p', null, text));
    list.appendChild(box);
  }
  function renderWelcomeReviews(data) {
    var list = $('welcomeReviewsList');
    if (!list) return;
    var count = data && typeof data.count === 'number' ? data.count : 0;
    var total = data && typeof data.totalCompleted === 'number' ? data.totalCompleted : 0;
    var avg = data && typeof data.avgRating === 'number' ? data.avgRating : 0;
    var reviews = (data && Array.isArray(data.reviews)) ? data.reviews : [];

    /* 🌙 현재까지 사주 본 분 · 총 N명 — 주문 시트의 실제 COMPLETED 수 (정직한 실제 값) */
    var totalEl = $('welcomeReviewsTotal'), totalNum = $('welcomeReviewsTotalNum');
    if (totalEl && totalNum) {
      totalNum.textContent = String(Math.max(0, Math.round(total)));
      totalEl.hidden = !(total > 0);
    }
    var badge = $('welcomeReviewsBadge');
    if (badge) {
      if (count > 0) {
        var avgEl = $('welcomeReviewsAvg'), cntEl = $('welcomeReviewsCount');
        if (avgEl) avgEl.textContent = Number(avg).toFixed(1);
        if (cntEl) cntEl.textContent = String(count);
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
    }

    if (!reviews.length) {
      welcomeReviewsEmpty(list, '아직 남겨진 후기가 없어요 — 첫 번째 후기의 주인공이 되어 주세요 🌙');
      return;
    }
    list.innerHTML = '';
    reviews.slice(0, 6).forEach(function (r) { list.appendChild(renderReviewItem(r)); });
  }
  function refreshReviews(force) {
    var list = $('welcomeReviewsList');
    if (DEMO_MODE || !API) {
      welcomeReviewsEmpty(list, '아직 남겨진 후기가 없어요 — 첫 번째 후기의 주인공이 되어 주세요 🌙');
      return Promise.resolve(null);
    }
    if (reviewState.reviewsLoaded && !force) return Promise.resolve(reviewState.reviewsData);
    var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + 'action=reviews&_=' + Date.now();
    return fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' })
      .then(function (res) { return res.text(); })
      .then(function (txt) {
        var data = null;
        try { data = JSON.parse(txt); } catch (e) { data = null; }
        if (!data || data.status !== 'ok') throw new Error('bad_reviews_response');
        reviewState.reviewsLoaded = true;
        reviewState.reviewsData = data;
        renderWelcomeReviews(data);
        return data;
      })
      .catch(function () {
        if (list) welcomeReviewsEmpty(list, '후기를 잠시 불러오지 못했어요. 잠시 후 다시 확인해 주세요.');
        return null;
      });
  }

  /* ── 결과 화면 후기 폼 (orderId + phone) ── */
  function setResultStars(n) {
    reviewState.rating = n;
    setStarButtons(rvStars, n);
    if (rvStarsLabel) rvStarsLabel.textContent = reviewStarWord(n);
  }
  function showReviewMsg(msg) {
    if (!reviewMsg) return;
    reviewMsg.textContent = msg || '';
    reviewMsg.hidden = !msg;
  }
  function showReviewThanks(rating) {
    if (!reviewFormBody || !reviewThanks) return;
    reviewFormBody.hidden = true;
    reviewThanks.hidden = false;
    var r = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    if (reviewThanksText) {
      var stars = '';
      for (var i = 1; i <= 5; i++) stars += i <= r ? '★' : '☆';
      reviewThanksText.textContent = (r ? (stars + ' ' + r + '점 · ') : '') + '소중한 후기 감사합니다 🌙';
    }
  }
  function initReviewCard(order) {
    if (!reviewCard) return;
    showReviewMsg('');
    var oid = order && order.orderId ? String(order.orderId).toUpperCase() : '';
    var valid = !!(order && !order.demo && !DEMO_MODE && /^DB-[A-Z0-9]{4}$/.test(oid));
    if (!valid) { reviewCard.hidden = true; return; }
    reviewCard.hidden = false;
    var rec = savedReviewRecord(oid);
    if (rec) { showReviewThanks(rec.rating); return; }
    if (reviewFormBody) reviewFormBody.hidden = false;
    if (reviewThanks) reviewThanks.hidden = true;
    reviewState.rating = 0;
    setStarButtons(rvStars, 0);
    if (rvStarsLabel) rvStarsLabel.textContent = reviewStarWord(0);
    if (rvComment) rvComment.value = '';
    if (rvCommentCount) rvCommentCount.textContent = '0 / 200';
    if (rvNick) rvNick.value = '';
    if (reviewSubmit) { reviewSubmit.disabled = false; reviewSubmit.textContent = '후기 남기기'; }
  }
  function submitReview() {
    if (!reviewCard || reviewCard.hidden || reviewState.busy) return;
    var order = state.currentOrder;
    if (!order || !order.orderId) return;
    var oid = String(order.orderId).toUpperCase();
    var rating = reviewState.rating;
    var comment = (rvComment && rvComment.value ? rvComment.value : '').trim();
    var nickname = rvNick && rvNick.value ? rvNick.value.trim() : '';
    showReviewMsg('');
    if (!rating) { showReviewMsg('별점을 먼저 눌러 주세요 ⭐'); toast('별점을 먼저 눌러 주세요 ⭐'); return; }
    if (comment.length < 5) { showReviewMsg('한 줄평은 5자 이상 적어 주세요.'); try { rvComment.focus(); } catch (e) {} return; }
    if (comment.length > 200) { showReviewMsg('한 줄평은 200자 이하로 적어 주세요.'); return; }
    var phoneDigits = digitsOnly((state.info && state.info.phone) || savedPhone() || '');
    var payload = { action: 'submitReview', orderId: oid, rating: rating, comment: comment };
    if (nickname) payload.nickname = nickname;
    if (phoneDigits.length === 10 || phoneDigits.length === 11) payload.phone = phoneDigits;

    reviewState.busy = true;
    if (reviewSubmit) { reviewSubmit.disabled = true; reviewSubmit.textContent = '후기 등록 중…'; }
    apiPost(payload).then(function (res) {
      reviewState.busy = false;
      if (res && res.ok === true) {
        saveReviewRecord(oid, { rating: rating, reviewId: res.reviewId || '', ts: Date.now() });
        showReviewThanks(rating);
        toast('소중한 후기가 등록되었어요. 감사합니다 🌙', 3200);
        refreshReviews(true);
        return;
      }
      if (res && res.reason === 'review_submitted') {
        saveReviewRecord(oid, { rating: rating, ts: Date.now() });
        showReviewThanks(rating);
        toast('이미 후기를 남기셨어요. 감사합니다 🌙', 3200);
        refreshReviews(true);
        return;
      }
      if (reviewSubmit) { reviewSubmit.disabled = false; reviewSubmit.textContent = '후기 남기기'; }
      showReviewMsg((res && res.message) || '후기를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }).catch(function () {
      reviewState.busy = false;
      if (reviewSubmit) { reviewSubmit.disabled = false; reviewSubmit.textContent = '후기 남기기'; }
      showReviewMsg('인터넷 연결을 확인하고 다시 시도해 주세요.');
    });
  }

  /* ── 첫 화면 후기 남기기 폼 (휴대폰 번호로 COMPLETED 주문 확인) ── */
  function setWelcomeStars(n) {
    welcomeReviewState.rating = n;
    setStarButtons(wvStars, n);
    if (wvStarsLabel) wvStarsLabel.textContent = reviewStarWord(n);
  }
  function showWelcomeReviewMsg(msg) {
    if (!wvReviewMsg) return;
    wvReviewMsg.textContent = msg || '';
    wvReviewMsg.hidden = !msg;
  }
  function toggleWelcomeReviewForm(open) {
    if (!welcomeReviewForm || !welcomeReviewToggle) return;
    var isOpen = (typeof open === 'boolean') ? open : welcomeReviewForm.hidden;
    welcomeReviewForm.hidden = !isOpen;
    welcomeReviewToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (isOpen) {
      if (welcomeReviewThanks) welcomeReviewThanks.hidden = true;
      showWelcomeReviewMsg('');
      if (wvPhone && !wvPhone.value && savedPhone()) wvPhone.value = formatPhone(savedPhone());
      try { if (wvPhone) wvPhone.focus(); } catch (e) {}
    }
  }
  function submitWelcomeReview() {
    if (welcomeReviewState.busy) return;
    var digits = digitsOnly(wvPhone ? wvPhone.value : '');
    var rating = welcomeReviewState.rating;
    var comment = (wvComment ? wvComment.value : '').trim();
    var nickname = wvNick ? wvNick.value.trim() : '';
    showWelcomeReviewMsg('');
    if (digits.length !== 10 && digits.length !== 11) {
      showWelcomeReviewMsg('휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)');
      try { wvPhone.focus(); } catch (e) {}
      return;
    }
    if (!rating) { showWelcomeReviewMsg('별점을 먼저 눌러 주세요 ⭐'); return; }
    if (comment.length < 5) { showWelcomeReviewMsg('한 줄평은 5자 이상 적어 주세요.'); try { wvComment.focus(); } catch (e) {} return; }
    if (comment.length > 200) { showWelcomeReviewMsg('한 줄평은 200자 이하로 적어 주세요.'); return; }
    var payload = { action: 'submitReview', phone: digits, rating: rating, comment: comment };
    if (nickname) payload.nickname = nickname;

    welcomeReviewState.busy = true;
    if (wvReviewSubmit) { wvReviewSubmit.disabled = true; wvReviewSubmit.textContent = '후기 등록 중…'; }
    apiPost(payload).then(function (res) {
      welcomeReviewState.busy = false;
      if (wvReviewSubmit) { wvReviewSubmit.disabled = false; wvReviewSubmit.textContent = '후기 등록하기'; }
      if (res && res.ok === true) {
        safeSet(LS_PHONE, digits);
        if (welcomeReviewThanksText) welcomeReviewThanksText.textContent = '⭐ ' + rating + '점으로 후기를 남겨 주셨어요. 정말 고마워요 🌙';
        if (welcomeReviewForm) welcomeReviewForm.hidden = true;
        if (welcomeReviewToggle) welcomeReviewToggle.setAttribute('aria-expanded', 'false');
        if (welcomeReviewThanks) welcomeReviewThanks.hidden = false;
        toast('소중한 후기가 등록되었어요. 감사합니다 🌙', 3200);
        refreshReviews(true);
        return;
      }
      showWelcomeReviewMsg((res && res.message) || '후기를 등록하지 못했어요. 잠시 후 다시 시도해 주세요.');
    }).catch(function () {
      welcomeReviewState.busy = false;
      if (wvReviewSubmit) { wvReviewSubmit.disabled = false; wvReviewSubmit.textContent = '후기 등록하기'; }
      showWelcomeReviewMsg('인터넷 연결을 확인하고 다시 시도해 주세요.');
    });
  }

  function renderResult(order) {
    if (!order || !order.report || !order.saju) throw new Error('결과 데이터가 비어 있어요');
    state.currentOrder = order;
    state.pendingOrderId = null;
    var report = order.report;
    var saju = order.saju;
    var cards = order.cards || [];

    $('demoBanner').classList.toggle('show', !!order.demo);
    if (order.demo) {
      $('demoBanner').innerHTML = FREE_CONFIG.mode
        ? '<b>데모 미리보기</b> — 지금은 실시간 풀이 서버(API_ENDPOINT)가 연결되지 않아 샘플 리포트를 보여드려요. 서버 연결 후에는 이 자리에서 실제 AI 풀이가 열려요.'
        : '<b>데모 미리보기</b> — 지금은 실시간 풀이 서버(API_ENDPOINT)가 연결되지 않아 실제 입금 확인 없이 샘플 리포트를 보여드려요. 서버 연결 후에는 이 자리에서 실제 AI 풀이가 열려요.';
    }
    $('orderIdText').textContent = order.orderId || 'DB-????';
    $('resGreet').textContent = report.greeting || '';
    $('resHeadline').textContent = report.headline || '';
    $('resOne').textContent = report.one_liner || '';

    /* 카드 3장 공개 (3D 플립) */
    var rc = $('resCards');
    rc.innerHTML = cards.map(function (c) {
      return '<div class="rc-card" data-i="' + c.n + '">' +
        '<div class="rc-inner">' +
          '<div class="rc-face rc-back" aria-hidden="true"><svg viewBox="0 0 60 60"><use href="#moonMark"/></svg></div>' +
          '<div class="rc-face rc-front' + (c.rev ? ' rev' : '') + '">' +
            '<img src="' + cardSrc(c.n) + '" alt="' + esc(c.ko) + '" draggable="false">' +
            '<span class="rc-no">No.' + c.n + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="rc-meta">' +
          '<span class="rc-pos">' + esc(c.pos) + '</span>' +
          '<span class="rc-name">' + esc(c.ko) + '</span>' +
          '<span class="rc-ori ' + (c.rev ? 'rev' : 'up') + '">' + (c.rev ? '역방향' : '정방향') + '</span>' +
        '</div>' +
      '</div>';
    }).join('');
    var rcCards = rc.querySelectorAll('.rc-card');
    rcCards.forEach(function (cardEl, i) {
      setTimeout(function () { cardEl.classList.add('show'); }, REDUCE ? 0 : 220 + i * 260);
    });

    /* 사주 요약표 Canvas 실시간 렌더 */
    try {
      SajuCard.render($('sajuCanvas'), saju);
      $('scbSub').textContent = '1080 × 1920 · 저장용';
    } catch (e) {
      $('scbSub').textContent = '카드 렌더 오류';
    }

    renderReport(report, saju, cards);
    initReviewCard(order);
    showState('result');
    if (state.step !== 4) goStep(4);
    try {
      addRecent({ orderId: order.orderId || 'DB-????', cards: cards, saju: saju, report: report, demo: !!order.demo },
        (state.info && state.info.phone) || savedPhone());
    } catch (e) { /* 저장 실패해도 결과 표시는 계속 */ }
    clearProgress();
    var backBtn = $('backToStep3from4');
    if (backBtn) backBtn.textContent = FREE_CONFIG.mode ? ((state.info && state.picks.length === 3) ? '← 정보' : '← 홈') : ((state.info && state.picks.length === 3) ? '← 입금' : '← 홈');
    window.scrollTo(0, 0);
  }

  function miniSajuHtml(saju) {
    var out = '<div class="mini-saju" style="grid-template-columns:repeat(' + saju.ncol + ',minmax(0,1fr))">';
    saju.pillars.slice().reverse().forEach(function (p) {
      var day = p.label === '일주' ? ' day' : '';
      out += '<div class="ms-cell' + day + '">' +
        '<div class="ms-lab">' + esc(p.label) + '</div>' +
        '<div class="ms-han">' + esc(p.stem_han) + '</div>' +
        '<div class="ms-ss">' + esc(p.stem_ss) + '</div>' +
        '<div class="ms-han" style="font-size:16px;margin-top:2px;">' + esc(p.branch_han) + '</div>' +
        '<div class="ms-ss">' + esc(p.branch_ss) + '</div>' +
        '<div class="ms-oh ' + esc(p.branch_oh) + '">' + esc(p.branch_oh) + '</div>' +
        '</div>';
    });
    out += '</div>';
    out += '<div class="mini-oh">';
    var ohColors = { '목': 'rgba(74,222,128,.92)', '화': 'rgba(248,113,113,.92)', '토': 'rgba(250,204,21,.92)', '금': 'rgba(226,232,240,.92)', '수': 'rgba(96,165,250,.92)' };
    ['목', '화', '토', '금', '수'].forEach(function (o) {
      var cnt = saju.oh_count[o], pct = saju.oh_pct[o];
      var w = Math.max(6, Math.round(cnt / Math.max(1, saju.maxc) * 100));
      out += '<div class="moh-row"><span class="moh-lab">' + o + '</span>' +
        '<span class="moh-track"><span class="moh-fill" style="width:' + (cnt > 0 ? w : 0) + '%;background:' + ohColors[o] + ';"></span></span>' +
        '<span class="moh-val">' + cnt + '개 · ' + pct + '%</span></div>';
    });
    out += '</div>';
    return out;
  }

  function renderReport(report, saju, cards) {
    var root = $('reportRoot');
    root.innerHTML = '';

    /* ① 사주 원국 · 십성 · 오행 */
    var c1 = el('div', 'rpt-card');
    var h1 = el('div', 'rpt-head');
    h1.appendChild(el('span', 'rpt-num', '1'));
    h1.appendChild(el('span', 'rpt-title', '사주 원국 · 십성 · 오행'));
    h1.appendChild(el('span', 'rpt-sub', '일간 ' + saju.day_han + saju.day_kr + ' ' + saju.day_oh + ' · ' + saju.strength));
    c1.appendChild(h1);
    var mini = document.createElement('div');
    mini.innerHTML = miniSajuHtml(saju);
    while (mini.firstChild) c1.appendChild(mini.firstChild);
    if (report.saju) {
      c1.appendChild(el('div', 'rpt-subhead', '종합 해석'));
      c1.appendChild(el('p', 'rpt-p', report.saju.overview || ''));
      c1.appendChild(el('div', 'rpt-subhead', '잘 맞는 상대'));
      c1.appendChild(el('p', 'rpt-p', report.saju.match || ''));
      c1.appendChild(el('div', 'rpt-subhead coral', '피할 타입'));
      c1.appendChild(el('p', 'rpt-p', report.saju.avoid || ''));
    }
    root.appendChild(c1);

    /* ② 2026~2027 분기·월별 흐름 */
    var c2 = el('div', 'rpt-card');
    var h2 = el('div', 'rpt-head');
    h2.appendChild(el('span', 'rpt-num', '2'));
    h2.appendChild(el('span', 'rpt-title', '2026~2027 분기·월별 흐름'));
    h2.appendChild(el('span', 'rpt-sub', '타이밍 한눈에'));
    c2.appendChild(h2);
    if (report.flow) {
      if (report.flow.summary) c2.appendChild(el('div', 'flow-summary', report.flow.summary));
      var qs = Array.isArray(report.flow.quarters) ? report.flow.quarters : [];
      var lastYear = '';
      qs.forEach(function (q) {
        var period = String(q.period || '');
        var ym = /^(\d{4})/.exec(period);
        var yr = ym ? ym[1] : '';
        if (yr && yr !== lastYear) {
          lastYear = yr;
          c2.appendChild(el('div', 'flow-year-label', yr + '년 흐름'));
        }
        var item = el('div', 'flow-item');
        var per = el('div', 'fi-period');
        per.appendChild(el('i'));
        per.appendChild(document.createTextNode(period));
        item.appendChild(per);
        item.appendChild(el('div', 'fi-text', q.text || ''));
        c2.appendChild(item);
      });
    }
    root.appendChild(c2);

    /* ③ 타로 3장 정밀 해석 */
    var c3 = el('div', 'rpt-card');
    var h3 = el('div', 'rpt-head');
    h3.appendChild(el('span', 'rpt-num', '3'));
    h3.appendChild(el('span', 'rpt-title', '타로 3장 정밀 해석'));
    h3.appendChild(el('span', 'rpt-sub', '과거 · 현재 · 앞으로'));
    c3.appendChild(h3);
    var rcList = (report.tarot && Array.isArray(report.tarot.cards)) ? report.tarot.cards : [];
    cards.forEach(function (c, i) {
      var t = rcList[i] || {};
      var item = el('div', 'tarot-item');
      var art = el('div', 'ti-art' + (c.rev ? ' rev' : ''));
      var img = document.createElement('img');
      img.src = cardSrc(c.n);
      img.alt = c.ko;
      img.draggable = false;
      art.appendChild(img);
      item.appendChild(art);
      var body = el('div', 'ti-body');
      var top = el('div', 'ti-top');
      top.appendChild(el('span', 'ti-pos', c.pos));
      top.appendChild(el('span', 'ti-name', c.ko));
      top.appendChild(el('span', 'ti-ori ' + (c.rev ? 'rev' : 'up'), c.rev ? '역방향' : '정방향'));
      body.appendChild(top);
      body.appendChild(el('p', 'ti-text', t.text || ''));
      item.appendChild(body);
      c3.appendChild(item);
    });
    if (report.tarot) {
      c3.appendChild(el('div', 'rpt-subhead', '3장 연결 스토리'));
      c3.appendChild(el('p', 'rpt-p', report.tarot.story || ''));
      c3.appendChild(el('div', 'rpt-subhead', '상대방 심리'));
      c3.appendChild(el('p', 'rpt-p', report.tarot.other_mind || ''));
    }
    root.appendChild(c3);

    /* ④ 실전 액션 플랜 */
    var c4 = el('div', 'rpt-card');
    var h4 = el('div', 'rpt-head');
    h4.appendChild(el('span', 'rpt-num', '4'));
    h4.appendChild(el('span', 'rpt-title', '실전 액션 플랜'));
    h4.appendChild(el('span', 'rpt-sub', saju.topic ? ('고민 · ' + saju.topic) : '지금부터 할 수 있는 것'));
    c4.appendChild(h4);
    if (report.actions) {
      [['do', '✅ 할 것 3', 'do'], ['avoid', '🚫 피할 것 3', 'avoid']].forEach(function (spec) {
        var col = el('div', 'act-col ' + spec[2]);
        col.appendChild(el('h4', null, spec[1]));
        var ol = document.createElement('ol');
        (report.actions[spec[0]] || []).slice(0, 3).forEach(function (line) { ol.appendChild(el('li', null, line)); });
        col.appendChild(ol);
        c4.appendChild(col);
      });
      var tip = el('div', 'act-tip');
      tip.appendChild(el('h4', null, '💡 행동 팁'));
      tip.appendChild(el('p', null, report.actions.tip || ''));
      c4.appendChild(tip);
    }
    root.appendChild(c4);
  }

  /* ── 이미지 저장 / 공유 ── */
  function canvasFileName() {
    var id = state.currentOrder ? state.currentOrder.orderId : 'card';
    return '달빛사주방_사주요약표_' + id + '.jpg';
  }
  function saveCardImage() {
    var cv = $('sajuCanvas');
    SajuCard.toJpegBlob(cv, 350 * 1024).then(function (res) {
      var url = URL.createObjectURL(res.blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = canvasFileName();
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast('사주 요약표 저장 완료 (' + Math.round(res.size / 1024) + 'KB · 1080×1920)');
      $('scbNote').textContent = '저장이 안 됐다면 아래 「공유 / 길게 눌러 저장」을 눌러 이미지를 길게 눌러 저장해 주세요.';
    }).catch(function () { toast('이미지 저장에 실패했어요. 잠시 후 다시 시도해 주세요'); });
  }
  function shareCardImage() {
    var cv = $('sajuCanvas');
    SajuCard.toJpegBlob(cv, 350 * 1024).then(function (res) {
      var name = canvasFileName();
      try {
        var file = new File([res.blob], name, { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: '🌙 달빛사주방 사주 요약표', text: '달빛사주방 · 나의 사주 요약표' })
            .catch(function () { fallbackOpenBlob(res.blob); });
          return;
        }
      } catch (e) { /* fallthrough */ }
      fallbackOpenBlob(res.blob);
    });
  }
  function fallbackOpenBlob(blob) {
    var url = URL.createObjectURL(blob);
    var w = window.open(url, '_blank');
    if (!w) {
      var a = document.createElement('a');
      a.href = url; a.download = canvasFileName(); a.click();
    } else {
      toast('이미지를 길게 눌러서 저장해 주세요', 2600);
    }
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }

  /* ── 지난 풀이 다시 보기 (주문번호 / 휴대폰 번호) ── */
  var lookupScrim = $('lookupScrim'), lookupInput = $('lookupInput'), lookupMsg = $('lookupMsg'), lookupResult = $('lookupResult');
  var lookupPhoneInput = $('lookupPhoneInput');
  var tabOrderBtn = $('tabOrder'), tabPhoneBtn = $('tabPhone');
  var paneOrder = $('lookupPaneOrder'), panePhone = $('lookupPanePhone');
  var lookupTab = 'order';

  function setLookupTab(tab, keepResult) {
    lookupTab = tab === 'phone' ? 'phone' : 'order';
    var isPhone = lookupTab === 'phone';
    tabOrderBtn.classList.toggle('on', !isPhone); tabOrderBtn.setAttribute('aria-selected', String(!isPhone));
    tabPhoneBtn.classList.toggle('on', isPhone); tabPhoneBtn.setAttribute('aria-selected', String(isPhone));
    paneOrder.style.display = isPhone ? 'none' : '';
    panePhone.style.display = isPhone ? '' : 'none';
    if (!keepResult) {
      lookupMsg.textContent = '';
      lookupResult.classList.remove('show');
      lookupResult.innerHTML = '';
    }
  }

  function openLookup(prefill, tab) {
    lookupResult.classList.remove('show');
    lookupResult.innerHTML = '';
    lookupMsg.textContent = '';
    lookupInput.value = prefill || '';
    lookupPhoneInput.value = formatPhone((state.info && state.info.phone) || savedPhone() || '');
    var isPhone = tab === 'phone';
    setLookupTab(isPhone ? 'phone' : 'order', true);
    lookupScrim.classList.add('show');
    lookupScrim.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { (isPhone ? lookupPhoneInput : lookupInput).focus(); } catch (e) {} }, 320);
  }
  function closeLookup() {
    lookupScrim.classList.remove('show');
    lookupScrim.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lookupInput.blur();
    if (lookupPhoneInput) lookupPhoneInput.blur();
  }
  function normalizeOrderId(raw) {
    var v = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (/^[A-Z0-9]{4}$/.test(v)) v = 'DB-' + v;
    return v;
  }

  function doLookup() {
    var id = normalizeOrderId(lookupInput.value);
    lookupInput.value = id;
    lookupResult.classList.remove('show');
    lookupResult.innerHTML = '';
    lookupMsg.textContent = '';
    if (!/^DB-[A-Z0-9]{4}$/.test(id)) {
      lookupMsg.textContent = '주문번호는 DB-XXXX 형식이에요. (예: DB-4821)';
      return;
    }
    lookupMsg.textContent = '조회 중…';
    if (DEMO_MODE) {
      var demoOrd = id === DEMO_ORDER_ID ? loadDemoOrder(id) : null;
      if (!demoOrd) { var rec = loadRecent().filter(function (e) { return e.orderId === id; })[0]; if (rec) demoOrd = rec.order; }
      if (demoOrd) {
        lookupMsg.textContent = '';
        openOrderFromLookup(demoOrd);
      } else {
        lookupMsg.textContent = '주문번호를 찾을 수 없어요. 데모 모드에서는 이 브라우저에서 만든 주문만 조회돼요.';
      }
      return;
    }
    apiLookup(id).then(function (res) {
      if (res && res.status === 'completed') {
        lookupMsg.textContent = '';
        openOrderFromLookup({ orderId: res.orderId, cards: res.cards, saju: res.saju, report: res.report, demo: false });
      } else if (res && res.status === 'pending_review') {
        lookupMsg.textContent = '';
        lookupResult.innerHTML = '<div class="lr-box"><div class="lr-title">아직 입금 확인 중이에요 · ' + esc(id) + '</div>' +
          '<div class="lr-text">' + esc(REASON_TEXT[res.reason] || '담당자가 직접 확인하고 있어요. 보통 5분 안에 처리돼요.') + '<br>잠시 후 다시 조회해 주세요.</div></div>';
        lookupResult.classList.add('show');
      } else if (res && res.status === 'not_found') {
        var cached = loadRecent().filter(function (e) { return e.orderId === id; })[0];
        if (cached) { lookupMsg.textContent = ''; openOrderFromLookup(cached.order); }
        else lookupMsg.textContent = '주문번호를 찾을 수 없어요. 번호를 다시 확인해 주세요.';
      } else {
        lookupMsg.textContent = '조회에 실패했어요. 잠시 후 다시 시도해 주세요.';
      }
    }).catch(function () {
      var cached2 = loadRecent().filter(function (e) { return e.orderId === id; })[0];
      if (cached2) { lookupMsg.textContent = ''; openOrderFromLookup(cached2.order); }
      else lookupMsg.textContent = '인터넷 연결을 확인하고 다시 시도해 주세요.';
    });
  }

  /* 이 기기에 저장된(최근 본) 같은 번호의 풀이 */
  function localOrdersForPhone(digits) {
    var out = [], seen = {};
    loadRecent().forEach(function (e) {
      if (seen[e.orderId]) return;
      if (e.phone && e.phone === digits && e.order && e.order.report) {
        seen[e.orderId] = true;
        out.push({
          orderId: e.orderId, ts: e.ts || 0, createdAt: '', status: 'completed',
          concern: (e.order.saju && e.order.saju.topic) || '', product: '', nickname: '',
          order: e.order, local: true
        });
      }
    });
    return out;
  }

  function renderPhoneOrders(list, source, localMap) {
    list.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var html = '<div class="lr-list-title">휴대폰 번호로 찾은 풀이 · ' + list.length + '건' + (source === 'local' ? ' · 이 기기에 저장됨' : '') + '</div>';
    list.forEach(function (o) {
      var id = String(o.orderId || '').toUpperCase();
      var st = String(o.status || 'completed');
      var isDone = st === 'completed' || st === 'COMPLETED';
      var isProc = st === 'processing' || st === 'PROCESSING';
      var label = isDone ? '완료' : (isProc ? '확인 중' : '확인 보류');
      var meta = [];
      if (o.createdAt) meta.push(String(o.createdAt).slice(0, 16));
      if (o.concern) meta.push(o.concern);
      if (o.product) meta.push(o.product);
      if (o.nickname) meta.push('@' + o.nickname);
      var title = o.nickname ? ('@' + o.nickname + '님의 풀이') : (o.concern ? (o.concern + ' 풀이') : '달빛사주방 풀이');
      html += '<button type="button" class="lr-order" data-order="' + esc(id) + '">' +
        '<span class="lro-id">' + esc(id) + '</span>' +
        '<span class="lro-body"><span class="lro-name">' + esc(title) + '</span>' +
        '<span class="lro-meta">' + esc(meta.join(' · ') || (isDone ? '풀이 완료' : '입금 확인 중')) + '</span></span>' +
        '<span class="lro-state ' + (isDone ? 'done' : 'wait') + '">' + label + '</span>' +
        '<span class="lro-arr" aria-hidden="true">›</span></button>';
    });
    lookupResult.innerHTML = html;
    lookupResult.classList.add('show');
    Array.prototype.forEach.call(lookupResult.querySelectorAll('.lr-order'), function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.dataset.order;
        var local = localMap && localMap[id];
        if (local && local.order) { openOrderFromLookup(local.order); return; }
        if (DEMO_MODE) { lookupMsg.textContent = '이 기기에 저장된 풀이만 열 수 있어요.'; return; }
        lookupMsg.textContent = '풀이를 불러오는 중…';
        apiLookup(id).then(function (res) {
          if (res && res.status === 'completed') {
            lookupMsg.textContent = '';
            openOrderFromLookup({ orderId: res.orderId || id, cards: res.cards, saju: res.saju, report: res.report, demo: false });
          } else if (res && res.status === 'pending_review') {
            lookupMsg.textContent = '';
            lookupResult.innerHTML = '<div class="lr-box"><div class="lr-title">아직 입금 확인 중이에요 · ' + esc(id) + '</div>' +
              '<div class="lr-text">' + esc(REASON_TEXT[res.reason] || '담당자가 직접 확인하고 있어요.') + '<br>잠시 후 다시 조회해 주세요.</div></div>';
            lookupResult.classList.add('show');
          } else {
            lookupMsg.textContent = '아직 풀이를 열 수 없어요. 잠시 후 다시 시도해 주세요.';
          }
        }).catch(function () { lookupMsg.textContent = '인터넷 연결을 확인하고 다시 시도해 주세요.'; });
      });
    });
  }

  function doPhoneLookup() {
    var digits = digitsOnly(lookupPhoneInput.value);
    lookupPhoneInput.value = formatPhone(digits);
    lookupResult.classList.remove('show');
    lookupResult.innerHTML = '';
    lookupMsg.textContent = '';
    if (digits.length !== 10 && digits.length !== 11) {
      lookupMsg.textContent = '휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)';
      return;
    }
    var local = localOrdersForPhone(digits);
    var localMap = {};
    local.forEach(function (x) { localMap[x.orderId] = x; });
    if (DEMO_MODE) {
      if (!local.length) { lookupMsg.textContent = '이 번호로 이 기기에 저장된 풀이가 없어요.'; return; }
      renderPhoneOrders(local, 'local', localMap);
      return;
    }
    lookupMsg.textContent = '조회 중…';
    var url = API + (API.indexOf('?') >= 0 ? '&' : '?') + 'action=lookupByPhone&phone=' + encodeURIComponent(digits) + '&_=' + Date.now();
    fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' }).then(function (res) { return res.text(); }).then(function (txt) {
      var data = null;
      try { data = JSON.parse(txt); } catch (e) { data = null; }
      lookupMsg.textContent = '';
      if (!data) {
        if (local.length) renderPhoneOrders(local, 'local', localMap);
        else lookupMsg.textContent = '조회 결과를 읽지 못했어요. 잠시 후 다시 시도해 주세요.';
        return;
      }
      if (data.status === 'ok' && Array.isArray(data.orders)) {
        var merged = [];
        data.orders.forEach(function (o) {
          if (!o || !o.orderId) return;
          var id = String(o.orderId).toUpperCase();
          var l = localMap[id];
          merged.push({
            orderId: id, ts: Date.parse(o.createdAt || '') || (l && l.ts) || 0, createdAt: o.createdAt || '',
            status: o.status || 'completed', concern: o.concern || '', product: o.product || '', nickname: o.nickname || '',
            order: l ? l.order : null, local: !!l
          });
        });
        local.forEach(function (l) { if (!merged.some(function (m) { return m.orderId === l.orderId; })) merged.push(l); });
        if (!merged.length) { lookupMsg.textContent = '이 번호로 찾은 풀이가 없어요.'; return; }
        renderPhoneOrders(merged, 'server', localMap);
      } else if (data.status === 'error' && data.reason === 'bad_request') {
        lookupMsg.textContent = '휴대폰 번호 형식이 올바르지 않아요. (숫자 10~11자리)';
      } else {
        if (local.length) renderPhoneOrders(local, 'local', localMap);
        else lookupMsg.textContent = '조회에 실패했어요. 잠시 후 다시 시도해 주세요.';
      }
    }).catch(function () {
      lookupMsg.textContent = '';
      if (local.length) renderPhoneOrders(local, 'local', localMap);
      else lookupMsg.textContent = '인터넷 연결을 확인하고 다시 시도해 주세요.';
    });
  }

  function openOrderFromLookup(order) {
    closeLookup();
    renderResult(order);
    toast('지난 풀이 ' + (order.orderId || '') + ' 를 다시 열었어요');
  }

  /* ══════════════════════════════════════════════════════════════════════
     이벤트 바인딩
     ══════════════════════════════════════════════════════════════════════ */
  /* 1단계 */
  fanScroller.addEventListener('scroll', function () {
    if (dealing || tiltRaf) return;
    tiltRaf = requestAnimationFrame(function () { tiltRaf = null; applyFanTilt(); });
  }, { passive: true });

  var dragState = null, suppressClick = false;
  fanScroller.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse') return;
    dragState = { x: e.clientX, left: fanScroller.scrollLeft, moved: false };
    fanScroller.classList.add('dragging');
  });
  window.addEventListener('pointermove', function (e) {
    if (!dragState) return;
    var dx = e.clientX - dragState.x;
    if (Math.abs(dx) > 5) dragState.moved = true;
    fanScroller.scrollLeft = dragState.left - dx;
  });
  window.addEventListener('pointerup', function () {
    if (!dragState) return;
    if (dragState.moved) { suppressClick = true; setTimeout(function () { suppressClick = false; }, 80); }
    dragState = null;
    fanScroller.classList.remove('dragging');
  });
  fanScroller.addEventListener('click', function (e) { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  window.addEventListener('resize', function () { if (!dealing && !picking) applyFanTilt(); });

  toInfoBtn.addEventListener('click', function () {
    if (state.picks.length < 3) return;
    goStep(2);
  });
  resetBtn.addEventListener('click', function () { resetDeck({ scroll: true, toast: '카드를 새로 섞었어요' }); });
  shuffleBtn.addEventListener('click', function () { resetDeck({ scroll: false, toast: '카드를 다시 섞었어요' }); });
  $('backToStep1').addEventListener('click', function () { goStep(1); });
  $('openLookupFromStep1').addEventListener('click', function () { openLookup(''); });
  /* 0단계 웰컴 — 운세 선택 · 다시 고르기 · 하단 보조 버튼 */
  Array.prototype.forEach.call(document.querySelectorAll('#fortuneGrid .fortune-btn'), function (b) {
    b.addEventListener('click', function () { chooseFortune(b.dataset.topic, b); });
  });
  /* 보이스 토글 + 첫 사용자 터치 시 웰컴 인사 보이스 자연스럽게 1회 재생 */
  if (voiceToggle) voiceToggle.addEventListener('click', function () { Voice.toggle(); });
  document.addEventListener('click', function (e) {
    if (introState.active) return;
    if (e.target && e.target.closest && e.target.closest('#voiceToggle')) return;
    if (state.step === 0) Voice.unlockOnce();
  }, true);
  /* v6 · 오프닝 컷신 — 건너뛰기 · 음성 버튼 · 첫 탭 재생 · 이야기 다시 보기 */
  if (introEl) {
    introEl.addEventListener('click', function (e) {
      if (!introState.active) return;
      if (e.target && e.target.closest && (e.target.closest('#introSkip') || e.target.closest('#introVoiceBtn'))) return;
      if (introState.autoBlocked && Voice.isEnabled() && introAudio && introAudio.paused && !introState.userPaused) {
        introState.autoBlocked = false;
        playIntroAudio();
      }
    }, true);
  }
  if ($('introSkip')) $('introSkip').addEventListener('click', function (e) { e.stopPropagation(); finishIntro(true); });
  if ($('introVoiceBtn')) $('introVoiceBtn').addEventListener('click', function (e) { e.stopPropagation(); toggleIntroVoice(); });
  if ($('introReplayBtn')) $('introReplayBtn').addEventListener('click', function () { replayIntro(); });
  /* v6 · 직접 고민 입력 */
  if (customConcernBtn) customConcernBtn.addEventListener('click', submitCustomConcern);
  if (customConcernInput) {
    customConcernInput.addEventListener('input', function () {
      customConcernInput.classList.remove('invalid');
      showCustomMessage('');
    });
    customConcernInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitCustomConcern(); }
    });
  }
  $('backToWelcome').addEventListener('click', function () { goStep(0); });
  $('welcomePhoneLookup').addEventListener('click', function () { openLookup('', 'phone'); });
  $('welcomeOrderLookup').addEventListener('click', function () { openLookup('', 'order'); });
  /* v7.2 · 별점 후기 폼 이벤트 (결과 화면 + 웰컴 토글 폼) */
  bindStars(rvStars, setResultStars);
  bindStars(wvStars, setWelcomeStars);
  bindReviewCommentCounter(rvComment, rvCommentCount);
  bindReviewCommentCounter(wvComment, wvCommentCount);
  if (reviewSubmit) reviewSubmit.addEventListener('click', submitReview);
  if (welcomeReviewToggle) welcomeReviewToggle.addEventListener('click', function () { toggleWelcomeReviewForm(); });
  if (wvReviewSubmit) wvReviewSubmit.addEventListener('click', submitWelcomeReview);
  if (wvPhone) {
    wvPhone.addEventListener('input', function () {
      var d = digitsOnly(wvPhone.value).slice(0, 11);
      wvPhone.value = formatPhone(d);
      wvPhone.classList.remove('invalid');
    });
    wvPhone.addEventListener('blur', function () {
      var d = digitsOnly(wvPhone.value).slice(0, 11);
      wvPhone.value = formatPhone(d);
      if (d.length >= 10) safeSet(LS_PHONE, d);
    });
  }
  if ($('recentResumeBtn')) $('recentResumeBtn').addEventListener('click', openRecentLatest);
  if ($('resumeContinue')) $('resumeContinue').addEventListener('click', function () {
    hideResumePrompt();
    var p = resumeCandidate; resumeCandidate = null;
    if (p) applyProgress(p);
  });
  if ($('resumeDiscard')) $('resumeDiscard').addEventListener('click', function () {
    hideResumePrompt();
    resumeCandidate = null;
    restartAll();
    toast('카드를 새로 뽑아볼게요');
  });

  /* 2단계 */
  calSolarBtn.addEventListener('click', function () { setCalendar('solar'); });
  calLunarBtn.addEventListener('click', function () { setCalendar('lunar'); });
  leapEl.addEventListener('change', function () { leapLbl.classList.toggle('on', leapEl.checked); schedulePreview(); });
  timeUnknownEl.addEventListener('change', function () { setTimeUnknown(timeUnknownEl.checked); });
  Array.prototype.forEach.call(genderSeg.querySelectorAll('button'), function (b) {
    b.addEventListener('click', function () { setGender(b.dataset.gender); });
  });
  Array.prototype.forEach.call(topicGrid.querySelectorAll('.topic-chip'), function (b) {
    b.addEventListener('click', function () { setTopic(b.dataset.topic); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="product"]'), function (r) {
    r.addEventListener('change', function () { if (r.checked) { setProduct(r.value); saveProgress(); } });
  });
  [nicknameEl, birthEl, birthTimeEl, questionEl].forEach(function (inp) {
    inp.addEventListener('input', schedulePreview);
    inp.addEventListener('change', function () { inp.classList.remove('invalid'); flagCard(inp, false); schedulePreview(); });
  });
  if (phoneEl) {
    phoneEl.addEventListener('input', function () {
      var d = digitsOnly(phoneEl.value).slice(0, 11);
      phoneEl.value = formatPhone(d);
      phoneEl.classList.remove('invalid'); flagCard(phoneEl, false);
      if (d.length >= 10) safeSet(LS_PHONE, d);
      clearTimeout(phoneEl._t);
      phoneEl._t = setTimeout(saveProgress, 150);
    });
    phoneEl.addEventListener('blur', function () {
      var d = digitsOnly(phoneEl.value).slice(0, 11);
      phoneEl.value = formatPhone(d);
      if (d.length >= 10) safeSet(LS_PHONE, d);
    });
  }
  $('toStep3').addEventListener('click', function () {
    if (!validateInfo()) return;
    if (FREE_CONFIG.mode) submitOrder(); /* v7 무료 모드: 3단계(결제·캡처) 생략 → 곧바로 도령 풀이 */
    else goStep(3);
  });
  $('flOpen').addEventListener('click', function () { if (state.pendingOrderId) openResultById(state.pendingOrderId); });
  $('flBack').addEventListener('click', function () { restartAll(); });
  $('backToStep2').addEventListener('click', function () { goStep(2); });

  /* 3단계 */
  $('acctCopy').addEventListener('click', function () {
    copyText(ACCT_NUM).then(function (ok) {
      var lbl = $('acctCopyLabel');
      if (ok) {
        lbl.textContent = '복사됨 ✓'; lbl.classList.add('done');
        toast('계좌번호 복사됨! ' + (PRODUCTS[formState.product] || PRODUCTS['1500']).price.toLocaleString('ko-KR') + '원 입금 후 캡처를 올려주세요', 2600);
        setTimeout(function () { lbl.textContent = '복사'; lbl.classList.remove('done'); }, 1800);
      } else {
        toast('계좌번호: ' + ACCT_NUM + ' — 길게 눌러 복사해 주세요', 2600);
      }
    });
  });
  uploadChoose.addEventListener('click', function (e) { e.stopPropagation(); captureInput.click(); });
  uploadZone.addEventListener('click', function (e) {
    if (e.target === uploadZone) captureInput.click();
  });
  capChange.addEventListener('click', function (e) { e.stopPropagation(); captureInput.click(); });
  captureInput.addEventListener('change', function () {
    if (captureInput.files && captureInput.files[0]) handleCaptureFile(captureInput.files[0]);
  });
  submitBtn.addEventListener('click', function () { submitOrder(); });
  $('backToStep3from4').addEventListener('click', function () {
    if (state.busy) { toast(FREE_CONFIG.mode ? '풀이를 준비 중이에요. 잠시만 기다려 주세요' : '입금 확인 중이에요. 잠시만 기다려 주세요'); return; }
    stopLoadingSim();
    if (FREE_CONFIG.mode) {
      if (state.info && state.saju && state.picks.length === 3) goStep(2);
      else restartAll();
      return;
    }
    if (state.info && state.saju && state.picks.length === 3) goStep(3);
    else restartAll();
  });

  /* 4단계 */
  $('pendLookup').addEventListener('click', function () { openLookup(state.pendingOrderId || ''); });
  $('pendRestart').addEventListener('click', function () { restartAll(); });
  $('errRetry').addEventListener('click', function () { submitOrder(); });
  $('errRestart').addEventListener('click', function () { restartAll(); });
  $('resultAgain').addEventListener('click', function () { restartAll(); });
  $('orderCopy').addEventListener('click', function () {
    if (!state.currentOrder) return;
    copyText(state.currentOrder.orderId).then(function (ok) {
      toast(ok ? ('주문번호 ' + state.currentOrder.orderId + ' 복사됨! 다시 볼 때 입력하세요') : ('주문번호: ' + state.currentOrder.orderId), 2600);
    });
  });
  $('openLookupFromResult').addEventListener('click', function () { openLookup(state.currentOrder ? state.currentOrder.orderId : ''); });
  $('resultLookup').addEventListener('click', function () { openLookup(state.currentOrder ? state.currentOrder.orderId : ''); });
  $('saveCardBtn').addEventListener('click', saveCardImage);
  $('shareCardBtn').addEventListener('click', shareCardImage);

  /* 조회 모달 */
  $('lookupSubmit').addEventListener('click', doLookup);
  lookupInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doLookup(); } });
  lookupInput.addEventListener('input', function () { lookupMsg.textContent = ''; });
  tabOrderBtn.addEventListener('click', function () { setLookupTab('order'); setTimeout(function () { try { lookupInput.focus(); } catch (e) {} }, 60); });
  tabPhoneBtn.addEventListener('click', function () { setLookupTab('phone'); setTimeout(function () { try { lookupPhoneInput.focus(); } catch (e) {} }, 60); });
  $('lookupPhoneSubmit').addEventListener('click', doPhoneLookup);
  lookupPhoneInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doPhoneLookup(); } });
  lookupPhoneInput.addEventListener('input', function () {
    var d = digitsOnly(lookupPhoneInput.value).slice(0, 11);
    lookupPhoneInput.value = formatPhone(d);
    lookupMsg.textContent = '';
  });
  $('lookupClose').addEventListener('click', closeLookup);
  lookupScrim.addEventListener('click', function (e) { if (e.target === lookupScrim) closeLookup(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lookupScrim.classList.contains('show')) closeLookup(); });

  function restartAll() {
    stopLoadingSim();
    state.info = null; state.saju = null; state.currentOrder = null; state.pendingOrderId = null; state.busy = false;
    clearCapture();
    // 폼 초기화
    nicknameEl.value = ''; birthEl.value = ''; birthTimeEl.value = ''; questionEl.value = '';
    if (phoneEl) { phoneEl.value = savedPhone() ? formatPhone(savedPhone()) : ''; markInvalid(phoneEl, false); flagCard(phoneEl, false); }
    setTimeUnknown(true);
    setCalendar('solar');
    setGender(''); setTopic(''); setProduct('1500');
    if (customConcernInput) customConcernInput.value = '';
    showCustomMessage('');
    if (customConcernBox) customConcernBox.classList.remove('shake');
    document.querySelector('input[name="product"][value="1500"]').checked = true;
    genderSeg.closest('.form-card').classList.remove('attention');
    topicGrid.closest('.form-card').classList.remove('attention');
    sajuPreviewEl.classList.remove('show');
    fortuneBusy = false;
    resetDeck({ scroll: false });
    goStep(0);
  }

  /* ── 클립보드 ── */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      ta.style.fontSize = '16px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, ta.value.length);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  /* ── 시작 ── */
  order = shuffledOrder();
  buildDeck();
  updateUI();
  spreadDeck();
  setProduct('1500');
  refreshFreeConfig(); /* v7 · 무료 오픈 모드 ping 확인 → 배지·버튼·단계 표시 갱신 */
  refreshReviews(); /* v7.2 · 실제 후기·총 이용자 수 불러오기 (후기 0건이면 정직한 빈 상태) */

  /* 기억해 둔 휴대폰 번호 복원 · 최근 본 풀이 배너 · 이어하기 확인 · v6 첫 진입 오프닝 */
  if (savedPhone() && phoneEl) phoneEl.value = formatPhone(savedPhone());
  if (savedPhone() && wvPhone) wvPhone.value = formatPhone(savedPhone());
  renderConcernUI();
  resumeCandidate = loadProgress();
  var urlHandled = handleUrlEntry();
  if (urlHandled) {
    startSpeechTyping();
    renderRecentBanner();
  } else if (shouldShowIntro()) {
    introState.pendingResume = !!resumeCandidate;
    renderRecentBanner();
    startIntroWhenReady();
  } else {
    startSpeechTyping();
    renderRecentBanner();
    if (resumeCandidate) showResumePrompt(resumeCandidate);
  }

  /* URL 로 바로 복귀: ?orderId=DB-XXXX / ?phone=01012345678 → 웰컴을 건너뛰고 바로 조회·결과로 */
  function handleUrlEntry() {
    var params;
    try { params = new URLSearchParams(location.search || ''); } catch (e) { return false; }
    var oid = params.get('orderId') || params.get('order') || '';
    var ph = params.get('phone') || '';
    if (oid) {
      var id = normalizeOrderId(oid);
      openLookup(id, 'order');
      lookupInput.value = id;
      doLookup();
      return true;
    }
    if (ph) {
      openLookup('', 'phone');
      lookupPhoneInput.value = formatPhone(ph);
      doPhoneLookup();
      return true;
    }
    return false;
  }

  /* 테스트/디버그용 (외부에서 읽지 않음) */
  window.__dalbit = {
    DECK: DECK, POS: POS, FAN: FAN, API_ENDPOINT: API, DEMO_MODE: DEMO_MODE,
    getPicks: function () { return state.picks.slice(); },
    getState: function () { return state; },
    computeSaju: function (info) { return Saju.computeSaju(info); },
    buildDemoReport: buildDemoReport,
    renderResult: renderResult,
    goStep: goStep,
    getProgress: loadProgress,
    getRecent: loadRecent,
    addRecent: addRecent,
    openRecentLatest: openRecentLatest,
    formatPhone: formatPhone,
    applyProgress: applyProgress,
    clearProgress: clearProgress,
    openLookup: openLookup,
    setLookupTab: setLookupTab,
    doPhoneLookup: doPhoneLookup,
    chooseFortune: chooseFortune,
    renderConcernUI: renderConcernUI,
    startSpeechTyping: startSpeechTyping,
    showOracleLine: showOracleLine,
    stopLoadingSim: stopLoadingSim,
    paintOracleScene: paintOracleScene,
    voice: Voice,
    FORTUNE_REPLY: FORTUNE_REPLY,
    submitCustomConcern: submitCustomConcern,
    mapCustomTopic: customBaseTopic,
    freeConfig: FREE_CONFIG,
    refreshFreeConfig: refreshFreeConfig,
    refreshReviews: refreshReviews,
    renderWelcomeReviews: renderWelcomeReviews,
    initReviewCard: initReviewCard,
    submitReview: submitReview,
    submitWelcomeReview: submitWelcomeReview,
    toggleWelcomeReviewForm: toggleWelcomeReviewForm,
    reviewState: reviewState,
    welcomeReviewState: welcomeReviewState,
    getDeviceId: getDeviceId,
    openResultById: openResultById,
    showFreeLimit: showFreeLimit,
    intro: {
      show: showIntro,
      replay: replayIntro,
      skip: function () { finishIntro(true); },
      isActive: function () { return introState.active; },
      getScene: function () { return introState.scene; },
      getShownCount: function () { return introState.shownCount; },
      shouldShow: shouldShowIntro,
      isSeen: introSeen,
      audio: function () { return introAudio; },
      video: function () { return introVideoEl; },
      state: function () { return introState; }
    }
  };
})();
