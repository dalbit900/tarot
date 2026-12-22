/* ═══════════════════════════════════════════════════════════════════════
   🌙 달빛사주방 — 사주(만세력) 계산기 (브라우저용, 크레딧 0)
   · 사주계산.py / make_saju_card.py 의 계산 로직을 100% 그대로 JS로 이식
   · 검증 벡터: 2004-09-12 양력 남(시간 모름) → 甲申 癸酉 甲午
   · 절기(월 경계)는 날짜 단위 근사식(±1일) / 일주는 자정 기준
   · 음력→양력: KoreanLunarCalendar 데이터(1000~2050) 이식
   ═══════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  var GAN = '甲乙丙丁戊己庚辛壬癸';
  var GAN_KR = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var GAN_OH = ['목', '목', '화', '화', '토', '토', '금', '금', '수', '수'];
  var JI = '子丑寅卯辰巳午未申酉戌亥';
  var JI_KR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var JI_OH = ['수', '토', '목', '목', '토', '화', '화', '토', '금', '금', '토', '수'];
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  var OH_ORDER = ['목', '화', '토', '금', '수'];
  var OH_HANJA = { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' };
  var OH_COLOR = {
    '목': [74, 222, 128], '화': [248, 113, 113], '토': [250, 204, 21],
    '금': [226, 232, 240], '수': [96, 165, 250]
  };
  var OH_GEN = { '목': '화', '화': '토', '토': '금', '금': '수', '수': '목' };
  var OH_CTL = { '목': '토', '토': '수', '수': '화', '화': '금', '금': '목' };

  var GAN_IMAGE = {
    '甲': '큰 나무', '乙': '풀·덩굴', '丙': '태양', '丁': '촛불·별빛', '戊': '큰 산',
    '己': '밭·정원', '庚': '바위·칼', '辛': '보석·이슬', '壬': '바다·큰 강', '癸': '이슬비·샘물'
  };
  var BRANCH_MAIN = {
    '子': '癸', '丑': '己', '寅': '甲', '卯': '乙', '辰': '戊', '巳': '丙',
    '午': '丁', '未': '己', '申': '庚', '酉': '辛', '戌': '戊', '亥': '壬'
  };

  var SIPSUNG_GROUPS = [
    ['비겁', '자아·주관·경쟁심'],
    ['식상', '표현·재능·활동력'],
    ['재성', '현실·재물·결과'],
    ['관성', '책임·규율·직업'],
    ['인성', '학습·수용·보호']
  ];
  var SIPSUNG_OF = {
    '비견': '비겁', '겁재': '비겁',
    '식신': '식상', '상관': '식상',
    '편재': '재성', '정재': '재성',
    '편관': '관성', '정관': '관성',
    '편인': '인성', '정인': '인성'
  };

  var STRENGTH_STYLE = {
    '신강': { hanja: '身强', color: [253, 230, 138], desc: '일간 기운 왕성 · 밀어붙이는 힘' },
    '중화': { hanja: '中和', color: [110, 231, 183], desc: '기운 균형 · 유연하게 조절' },
    '신약': { hanja: '身弱', color: [251, 146, 60], desc: '일간 기운 약함 · 보완과 휴식' }
  };

  var DAY_STEM_TABLE = {
    '甲': {
      title: '갑목 · 큰 나무',
      nature: '하늘을 향해 곧게 뻗는 큰 나무. 원칙과 방향이 분명하고 리더십·책임감이 강해요.',
      strengths: ['추진력·결단이 빠름', '맡은 일 끝까지 책임'],
      cautions: ['고집이 세고 융통성 부족', '혼자 다 짊어지다 지침']
    },
    '乙': {
      title: '을목 · 풀·덩굴',
      nature: '유연하게 휘어지며 어디서든 뿌리내리는 풀과 덩굴. 부드럽고 섬세하며 적응력이 뛰어나요.',
      strengths: ['눈치·공감이 빠름', '끈질긴 생존력·적응력'],
      cautions: ['눈치 보다 속마음 숨김', '우유부단·의존 경향']
    },
    '丙': {
      title: '병화 · 태양',
      nature: '만물을 비추는 태양. 밝고 솔직하며 존재감과 표현력이 크고 뒤끝이 없어요.',
      strengths: ['열정·활력으로 주변을 이끎', '솔직해 신뢰가 빠름'],
      cautions: ['감정 기복·충동적', '씀씀이가 크고 금방 식음']
    },
    '丁': {
      title: '정화 · 촛불·별빛',
      nature: '어둠을 밝히는 촛불과 별빛. 섬세하고 따뜻하며 사람의 마음을 깊이 읽는 통찰이 있어요.',
      strengths: ['직관·통찰이 날카로움', '한번 마음을 주면 깊고 오래감'],
      cautions: ['생각이 많아 잠 못 듦', '예민해 감정에 쉽게 지침']
    },
    '戊': {
      title: '무토 · 큰 산',
      nature: '묵직한 큰 산처럼 듬직하고 포용력이 커요. 좀처럼 흔들리지 않아 신뢰를 줘요.',
      strengths: ['포용력·중재 능력', '책임감·안정감'],
      cautions: ['변화가 두려워 멈춤', '고집·무뚝뚝한 표현']
    },
    '己': {
      title: '기토 · 밭·정원',
      nature: '만물을 키우는 밭흙. 현실적이고 배려 깊으며 꼼꼼하게 챙기는 살림꾼 기질이에요.',
      strengths: ['실무·알뜰함·꼼꼼함', '주변을 잘 챙기는 배려'],
      cautions: ['남 일처럼 챙기다 지침', '걱정이 많고 속을 안 드러냄']
    },
    '庚': {
      title: '경금 · 바위·칼',
      nature: '단단한 바위와 벼린 칼처럼 강한 결단력과 추진력, 의리를 가져요.',
      strengths: ['결단·추진력이 빠름', '의리 있고 솔직함'],
      cautions: ['독선적·날카로운 표현', '조급해지면 밀어붙임']
    },
    '辛': {
      title: '신금 · 보석·이슬',
      nature: '세련된 보석과 맑은 이슬. 미적 감각과 자존심이 강하고 깔끔한 완성도를 추구해요.',
      strengths: ['세련된 감각·전문성', '섬세하고 꼼꼼함'],
      cautions: ['눈이 높고 완벽을 요구함', '신경 쓰다 예민해짐']
    },
    '壬': {
      title: '임수 · 바다·큰 강',
      nature: '넓은 바다처럼 스케일이 크고 유연해요. 흐름을 읽는 지혜와 포용력이 있어요.',
      strengths: ['큰 흐름을 읽는 지혜', '유연한 적응력·포용'],
      cautions: ['구속을 답답해함', '생각이 많아 밤이 길어짐']
    },
    '癸': {
      title: '계수 · 이슬비·샘물',
      nature: '조용히 스며드는 이슬비와 샘물. 감수성과 공감이 깊고 끈기가 있어요.',
      strengths: ['공감·감수성이 깊음', '조용히 꾸준히 해냄'],
      cautions: ['감정에 잠겨 나오기 힘듦', '표현이 적어 오해받기 쉬움']
    }
  };

  var OH_TIP = {
    '목': { color: '청색·녹색', num: '3 · 8', dir: '동쪽', habit: '아침 산책과 새 시작 하나 정하기', short: '성장·시작' },
    '화': { color: '빨강·주황', num: '2 · 7', dir: '남쪽', habit: '햇볕 쬐고 마음을 말로 표현하기', short: '표현·열정' },
    '토': { color: '황토·노랑', num: '5 · 0', dir: '중앙·남서', habit: '규칙적인 식사·기상 시간 하나 정하기', short: '안정·중심' },
    '금': { color: '흰색·은색', num: '4 · 9', dir: '서쪽', habit: '정리 정돈하고 미룬 결정 하나 끝내기', short: '결단·정리' },
    '수': { color: '검정·파랑', num: '1 · 6', dir: '북쪽', habit: '물 충분히 마시고 일기로 감정 풀기', short: '지혜·흐름' }
  };

  var FLOW_WORDS = {
    '비겁': ['자립·주도', '동료·확장'],
    '식상': ['표현·재능', '결실·명성'],
    '재성': ['재물·기회', '성과·수확'],
    '관성': ['책임·도약', '안정·승진'],
    '인성': ['배움·수용', '자격·성장']
  };

  /* ── 절기 근사식 상수 ───────────────────────────────────────────────
     21세기(2001~2099)·20세기(~2000) 공통식: day = int(yy*0.2422 + C) - int((yy-1)/4)
     (사주계산.py 의 21세기 상수를 그대로 쓰고, 2000년 이하만 20세기 상수 적용) */
  var TERMS_21 = {
    '소한': [1, 5.4055], '입춘': [2, 3.87], '경칩': [3, 5.63], '청명': [4, 4.81],
    '입하': [5, 5.52], '망종': [6, 5.678], '소서': [7, 7.108], '입추': [8, 7.5],
    '백로': [9, 7.646], '한로': [10, 8.318], '입동': [11, 7.438], '대설': [12, 7.18]
  };
  var TERMS_20 = {
    '소한': [1, 6.11], '입춘': [2, 4.6295], '경칩': [3, 6.3826], '청명': [4, 5.59],
    '입하': [5, 6.318], '망종': [6, 6.5], '소서': [7, 7.928], '입추': [8, 8.35],
    '백로': [9, 8.44], '한로': [10, 9.098], '입동': [11, 8.218], '대설': [12, 7.9]
  };
  var TERM_ORDER = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];
  var BRANCH_BY_TERM = {
    '소한': 1, '입춘': 2, '경칩': 3, '청명': 4, '입하': 5, '망종': 6,
    '소서': 7, '입추': 8, '백로': 9, '한로': 10, '입동': 11, '대설': 0
  };

  /* ── 음력 데이터 (KoreanLunarCalendar, 1000~2050) ─────────────────── */
  var LUNAR_BASE_YEAR = 1000;
  var LUNAR_DATA = [
    0x82c60a57, 0x82fec52b, 0x82c40d2a, 0x82c60d55, 0xc30095ad, 0x82c4056a, 0x82c6096d, 0x830054dd, 0xc2c404ad, 0x82c40a4d,
    0x83002e4d, 0x82c40b26, 0xc300ab56, 0x82c60ad5, 0x82c4035a, 0x8300697a, 0xc2c6095b, 0x82c4049b, 0x83004a9b, 0x82c40a4b,
    0xc301caa5, 0x82c406aa, 0x82c60ad5, 0x830092dd, 0xc2c402b5, 0x82c60957, 0x82fe54ae, 0x82c60c97, 0xc2c4064b, 0x82ff254a,
    0x82c60da9, 0x8300a6b6, 0xc2c6066d, 0x82c4026e, 0x8301692e, 0x82c4092e, 0xc2c40c96, 0x83004d95, 0x82c40d4a, 0x8300cd69,
    0xc2c40b58, 0x82c80d6b, 0x8301926b, 0x82c4025d, 0xc2c4092b, 0x83005aab, 0x82c40a95, 0x82c40b4a, 0xc3021eab, 0x82c402d5,
    0x8301b55a, 0x82c604bb, 0xc2c4025b, 0x83007537, 0x82c4052b, 0x82c40695, 0xc3003755, 0x82c406aa, 0x8303cab5, 0x82c40275,
    0xc2c404b6, 0x83008a5e, 0x82c40a56, 0x82c40d26, 0xc3005ea6, 0x82c60d55, 0x82c405aa, 0x83001d6a, 0xc2c6096d, 0x8300b4af,
    0x82c4049d, 0x82c40a4d, 0xc3007d2d, 0x82c40aa6, 0x82c60b55, 0x830045d5, 0xc2c4035a, 0x82c6095d, 0x83011173, 0x82c4045b,
    0xc3009a4f, 0x82c4064b, 0x82c40aa5, 0x83006b69, 0xc2c606b5, 0x82c402da, 0x83002ab6, 0x82c60937, 0xc2fec497, 0x82c60c97,
    0x82c4064b, 0x82fe86aa, 0xc2c60da5, 0x82c405b4, 0x83034a6d, 0x82c402ae, 0xc2c40e61, 0x83002d2e, 0x82c40c96, 0x83009d4d,
    0x82c40d4a, 0x82c60d65, 0x83016595, 0x82c6055d, 0xc2c4026d, 0x83002a5d, 0x82c4092b, 0x8300aa97, 0xc2c40a95, 0x82c40b4a,
    0x83008b5a, 0x82c60ad5, 0xc2c6055b, 0x830042b7, 0x82c40457, 0x82c4052b, 0xc3001d2b, 0x82c40695, 0x8300972d, 0x82c405aa,
    0xc2c60ab5, 0x830054ed, 0x82c404b6, 0x82c60a57, 0xc2ff344e, 0x82c40d26, 0x8301be92, 0x82c60d55, 0xc2c405aa, 0x830089ba,
    0x82c6096d, 0x82c404ae, 0xc3004a9d, 0x82c40a4d, 0x82c40d25, 0x83002f25, 0xc2c40b54, 0x8303ad69, 0x82c402da, 0x82c6095d,
    0xc301649b, 0x82c4049b, 0x82c40a4b, 0x83004b4b, 0xc2c406a5, 0x8300bb53, 0x82c406b4, 0x82c60ab6, 0xc3018956, 0x82c60997,
    0x82c40497, 0x83004697, 0xc2c4054b, 0x82fec6a5, 0x82c60da5, 0x82c405ac, 0xc303aab5, 0x82c4026e, 0x82c4092e, 0x83006cae,
    0xc2c40c96, 0x82c40d4a, 0x83002f4a, 0x82c60d55, 0xc300b56b, 0x82c6055b, 0x82c4025d, 0x8300793d, 0xc2c40927, 0x82c40a95,
    0x83015d15, 0x82c40b4a, 0xc2c60b55, 0x830112d5, 0x82c604db, 0x82fe925e, 0xc2c60a57, 0x82c4052b, 0x83006aab, 0x82c40695,
    0xc2c406aa, 0x83003baa, 0x82c60ab5, 0x8300b4b7, 0xc2c404ae, 0x82c60a57, 0x82fe752e, 0x82c40d26, 0xc2c60e93, 0x830056d5,
    0x82c405aa, 0x82c609b5, 0xc300256d, 0x82c404ae, 0x8301aa4d, 0x82c40a4d, 0xc2c40d26, 0x83006d65, 0x82c40b52, 0x82c60d6a,
    0xc30026da, 0x82c6095d, 0x8301c49d, 0x82c4049b, 0xc2c40a4b, 0x83008aab, 0x82c406a5, 0x82c40b54, 0xc3004bb4, 0x82c60ab6,
    0x82c6095b, 0x83002537, 0xc2c40497, 0x8300964f, 0x82c4054b, 0x82c406a5, 0xc30176c5, 0x82c405ac, 0x82c60ab6, 0x8301386e,
    0xc2c4092e, 0x8300cc97, 0x82c40c96, 0x82c40d4a, 0xc3008daa, 0x82c60b55, 0x82c4056a, 0x83025adb, 0xc2c4025d, 0x82c4092e,
    0x83002d2b, 0x82c40a95, 0xc3009d4d, 0x82c40b2a, 0x82c60b55, 0x83007575, 0xc2c404da, 0x82c60a5b, 0x83004557, 0x82c4052b,
    0xc301ca93, 0x82c40693, 0x82c406aa, 0x83008ada, 0xc2c60ae5, 0x82c404b6, 0x83004aae, 0x82c60a57, 0xc2c40527, 0x82ff2526,
    0x82c60e53, 0x8300a6cb, 0xc2c405aa, 0x82c605ad, 0x830164ad, 0x82c404ae, 0xc2c40a4e, 0x83004d4d, 0x82c40d26, 0x8300bd53,
    0xc2c40b52, 0x82c60b6a, 0x8301956a, 0x82c60557, 0xc2c4049d, 0x83015a1b, 0x82c40a4b, 0x82c40aa5, 0xc3001ea5, 0x82c40b52,
    0x8300bb5a, 0x82c60ab6, 0xc2c6095b, 0x830064b7, 0x82c40497, 0x82c4064b, 0xc300374b, 0x82c406a5, 0x8300b6b3, 0x82c405ac,
    0xc2c60ab6, 0x830182ad, 0x82c4049e, 0x82c40a4d, 0xc3005d4b, 0x82c40b25, 0x82c40b52, 0x83012e52, 0xc2c60b5a, 0x8300a95e,
    0x82c6095b, 0x82c4049b, 0xc3006a57, 0x82c40a4b, 0x82c40aa5, 0x83004ba5, 0xc2c406d4, 0x8300cad6, 0x82c60ab6, 0x82c60937,
    0x8300849f, 0x82c40497, 0x82c4064b, 0x82fe56ca, 0xc2c60da5, 0x82c405aa, 0x83001d6c, 0x82c60a6e, 0xc300b92f, 0x82c4092e,
    0x82c40c96, 0x83007d55, 0xc2c40d4a, 0x82c60d55, 0x83013555, 0x82c4056a, 0xc2c60a6d, 0x83001a5d, 0x82c4092b, 0x83008a5b,
    0xc2c40a95, 0x82c40b2a, 0x83015b2a, 0x82c60ad5, 0xc2c404da, 0x83001cba, 0x82c60a57, 0x8300952f, 0xc2c40527, 0x82c40693,
    0x830076b3, 0x82c406aa, 0xc2c60ab5, 0x83003575, 0x82c404b6, 0x8300ca67, 0xc2c40a2e, 0x82c40d16, 0x83008e96, 0x82c40d4a,
    0xc2c60daa, 0x830055ea, 0x82c6056d, 0x82c404ae, 0xc301285d, 0x82c40a2d, 0x8300ad17, 0x82c40aa5, 0xc2c40b52, 0x83007d74,
    0x82c60ada, 0x82c6055d, 0xc300353b, 0x82c4045b, 0x82c40a2b, 0x83011a2b, 0xc2c40aa5, 0x83009b55, 0x82c406b2, 0x82c60ad6,
    0xc3015536, 0x82c60937, 0x82c40457, 0x83003a57, 0xc2c4052b, 0x82feaaa6, 0x82c60d95, 0x82c405aa, 0xc3017aac, 0x82c60a6e,
    0x82c4052e, 0x83003cae, 0xc2c40a56, 0x8300bd2b, 0x82c40d2a, 0x82c60d55, 0xc30095ad, 0x82c4056a, 0x82c60a6d, 0x8300555d,
    0xc2c4052b, 0x82c40a8d, 0x83002e55, 0x82c40b2a, 0xc300ab56, 0x82c60ad5, 0x82c404da, 0x83006a7a, 0xc2c60a57, 0x82c4051b,
    0x83014a17, 0x82c40653, 0xc301c6a9, 0x82c405aa, 0x82c60ab5, 0x830092bd, 0xc2c402b6, 0x82c60a37, 0x82fe552e, 0x82c40d16,
    0x82c60e4b, 0x82fe3752, 0x82c60daa, 0x8301b5b4, 0xc2c6056d, 0x82c402ae, 0x83007a3d, 0x82c40a2d, 0xc2c40d15, 0x83004d95,
    0x82c40b52, 0x8300cb69, 0xc2c60ada, 0x82c6055d, 0x8301925b, 0x82c4045b, 0xc2c40a2b, 0x83005aab, 0x82c40a95, 0x82c40b52,
    0xc3001eaa, 0x82c60ab6, 0x8300c55b, 0x82c604b7, 0xc2c40457, 0x83007537, 0x82c4052b, 0x82c40695, 0xc3014695, 0x82c405aa,
    0x8300cab5, 0x82c60a6e, 0xc2c404ae, 0x83008a5e, 0x82c40a56, 0x82c40d2a, 0xc3006eaa, 0x82c60d55, 0x82c4056a, 0x8301295a,
    0xc2c6095d, 0x8300b4af, 0x82c4049b, 0x82c40a4d, 0xc3007d2d, 0x82c40b2a, 0x82c60b55, 0x830045d5, 0xc2c402da, 0x82c6095b,
    0x83011157, 0x82c4049b, 0xc3009a4f, 0x82c4064b, 0x82c406a9, 0x83006aea, 0xc2c606b5, 0x82c402b6, 0x83002aae, 0x82c60937,
    0xc2ffb496, 0x82c40c96, 0x82c60e4b, 0x82fe76b2, 0xc2c60daa, 0x82c605ad, 0x8300336d, 0x82c4026e, 0xc2c4092e, 0x83002d2d,
    0x82c40c95, 0x83009d4d, 0xc2c40b4a, 0x82c60b69, 0x8301655a, 0x82c6055b, 0xc2c4025d, 0x83002a5b, 0x82c4092b, 0x8300aa97,
    0xc2c40695, 0x82c4074a, 0x83008b5a, 0x82c60ab6, 0xc2c6053b, 0x830042b7, 0x82c40257, 0x82c4052b, 0xc3001d2b, 0x82c40695,
    0x830096ad, 0x82c405aa, 0xc2c60ab5, 0x830054ed, 0x82c404ae, 0x82c60a57, 0xc2ff344e, 0x82c40d2a, 0x8301bd94, 0x82c60b55,
    0x82c4056a, 0x8300797a, 0x82c6095d, 0x82c404ae, 0xc3004a9b, 0x82c40a4d, 0x82c40d25, 0x83011aaa, 0xc2c60b55, 0x8300956d,
    0x82c402da, 0x82c6095b, 0xc30054b7, 0x82c40497, 0x82c40a4b, 0x83004b4b, 0xc2c406a9, 0x8300cad5, 0x82c605b5, 0x82c402b6,
    0xc300895e, 0x82c6092f, 0x82c40497, 0x82fe4696, 0xc2c40d4a, 0x8300cea5, 0x82c60d69, 0x82c6056d, 0xc301a2b5, 0x82c4026e,
    0x82c4092e, 0x83006cad, 0xc2c40c95, 0x82c40d4a, 0x83002f4a, 0x82c60b59, 0xc300c56d, 0x82c6055b, 0x82c4025d, 0x8300793b,
    0xc2c4092b, 0x82c40a95, 0x83015b15, 0x82c406ca, 0xc2c60ad5, 0x830112b6, 0x82c604bb, 0x8300925f, 0xc2c40257, 0x82c4052b,
    0x82fe6aaa, 0x82c60e95, 0xc2c406aa, 0x83003baa, 0x82c60ab5, 0x8300b4b7, 0xc2c404ae, 0x82c60a57, 0x82fe752d, 0x82c40d26,
    0xc2c60d95, 0x830055d5, 0x82c4056a, 0x82c6096d, 0xc300255d, 0x82c404ae, 0x8300aa4f, 0x82c40a4d, 0xc2c40d25, 0x83006d69,
    0x82c60b55, 0x82c4035a, 0xc3002aba, 0x82c6095b, 0x8301c49b, 0x82c40497, 0xc2c40a4b, 0x83008b2b, 0x82c406a5, 0x82c406d4,
    0xc3034ab5, 0x82c402b6, 0x82c60937, 0x8300252f, 0xc2c40497, 0x82fe964e, 0x82c40d4a, 0x82c60ea5, 0xc30166a9, 0x82c6056d,
    0x82c402b6, 0x8301385e, 0xc2c4092e, 0x8300bc97, 0x82c40a95, 0x82c40d4a, 0xc3008daa, 0x82c60b4d, 0x82c6056b, 0x830042db,
    0xc2c4025d, 0x82c4092d, 0x83002d2b, 0x82c40a95, 0xc3009b4d, 0x82c406aa, 0x82c60ad5, 0x83006575, 0xc2c604bb, 0x82c4025b,
    0x83013457, 0x82c4052b, 0xc2ffba94, 0x82c60e95, 0x82c406aa, 0x83008ada, 0xc2c609b5, 0x82c404b6, 0x83004aae, 0x82c60a4f,
    0xc2c20526, 0x83012d26, 0x82c60d55, 0x8301a5a9, 0xc2c4056a, 0x82c6096d, 0x8301649d, 0x82c4049e, 0xc2c40a4d, 0x83004d4d,
    0x82c40d25, 0x8300bd53, 0xc2c40b54, 0x82c60b5a, 0x8301895a, 0x82c6095b, 0xc2c4049b, 0x83004a97, 0x82c40a4b, 0x82c40aa5,
    0xc3001ea5, 0x82c406d4, 0x8302badb, 0x82c402b6, 0xc2c60937, 0x830064af, 0x82c40497, 0x82c4064b, 0xc2fe374a, 0x82c60da5,
    0x8300b6b5, 0x82c6056d, 0xc2c402ae, 0x8300793e, 0x82c4092e, 0x82c40c96, 0xc3015d15, 0x82c40d4a, 0x82c60da5, 0x83013555,
    0xc2c4056a, 0x83007a7a, 0x82c60a5d, 0x82c4092d, 0xc3006aab, 0x82c40a95, 0x82c40b4a, 0x83004baa, 0xc2c60ad5, 0x82c4055a,
    0x830128ba, 0x82c60a5b, 0xc3007537, 0x82c4052b, 0x82c40693, 0x83015715, 0xc2c406aa, 0x82c60ad5, 0x830035b5, 0x82c404b6,
    0xc3008a5e, 0x82c40a4e, 0x82c40d26, 0x83006ea6, 0xc2c40d52, 0x82c60daa, 0x8301466a, 0x82c6056d, 0xc2c404ae, 0x83003a9d,
    0x82c40a4d, 0x83007d2b, 0xc2c40b25, 0x82c40d52, 0x83015d54, 0x82c60b5a, 0xc2c6055d, 0x8300355b, 0x82c4049b, 0x83007657,
    0x82c40a4b, 0x82c40aa5, 0x83006b65, 0x82c406d2, 0xc2c60ada, 0x830045b6, 0x82c60937, 0x82c40497, 0xc3003697, 0x82c4064d,
    0x82fe76aa, 0x82c60da5, 0xc2c405aa, 0x83005aec, 0x82c60aae, 0x82c4092e, 0xc3003d2e, 0x82c40c96, 0x83018d45, 0x82c40d4a,
    0xc2c60d55, 0x83016595, 0x82c4056a, 0x82c60a6d, 0xc300455d, 0x82c4052d, 0x82c40a95, 0x83013c95, 0xc2c40b4a, 0x83017b4a,
    0x82c60ad5, 0x82c4055a, 0xc3015a3a, 0x82c60a5b, 0x82c4052b, 0x83014a17, 0xc2c40693, 0x830096ab, 0x82c406aa, 0x82c60ab5,
    0xc30064f5, 0x82c404b6, 0x82c60a57, 0x82fe452e, 0xc2c40d16, 0x82c60e93, 0x82fe3752, 0x82c60daa, 0xc30175aa, 0x82c6056d,
    0x82c404ae, 0x83015a1d, 0xc2c40a2d, 0x82c40d15, 0x83004da5, 0x82c40b52, 0xc3009d6a, 0x82c60ada, 0x82c6055d, 0x8301629b,
    0xc2c4045b, 0x82c40a2b, 0x83005b2b, 0x82c40a95, 0xc2c40b52, 0x83012ab2, 0x82c60ad6, 0x83017556, 0xc2c60537, 0x82c40457,
    0x83005657, 0x82c4052b, 0xc2c40695, 0x83003795, 0x82c405aa, 0x8300aab6, 0xc2c60a6d, 0x82c404ae, 0x83006a6e, 0x82c40a56,
    0xc2c40d2a, 0x83005eaa, 0x82c60d55, 0x82c405aa, 0xc3003b6a, 0x82c60a6d, 0x830074bd, 0x82c404ab, 0xc2c40a8d, 0x83005d55,
    0x82c40b2a, 0x82c60b55, 0xc30045d5, 0x82c404da, 0x82c6095d, 0x83002557, 0xc2c4049b, 0x83006a97, 0x82c4064b, 0x82c406a9,
    0x83004baa, 0x82c606b5, 0x82c402ba, 0x83002ab6, 0xc2c60937, 0x82fe652e, 0x82c40d16, 0x82c60e4b, 0xc2fe56d2, 0x82c60da9,
    0x82c605b5, 0x8300336d, 0xc2c402ae, 0x82c40a2e, 0x83002e2d, 0x82c40c95, 0xc3006d55, 0x82c40b52, 0x82c60b69, 0x830045da,
    0xc2c6055d, 0x82c4025d, 0x83003a5b, 0x82c40a2b, 0xc3017a8b, 0x82c40a95, 0x82c40b4a, 0x83015b2a, 0xc2c60ad5, 0x82c6055b,
    0x830042b7, 0x82c40257, 0xc300952f, 0x82c4052b, 0x82c40695, 0x830066d5, 0xc2c405aa, 0x82c60ab5, 0x8300456d, 0x82c404ae,
    0xc2c60a57, 0x82ff3456, 0x82c40d2a, 0x83017e8a, 0xc2c60d55, 0x82c405aa, 0x83005ada, 0x82c6095d, 0xc2c404ae, 0x83004aab,
    0x82c40a4d, 0x83008d2b, 0xc2c40b29, 0x82c60b55, 0x83007575, 0x82c402da, 0xc2c6095d, 0x830054d7, 0x82c4049b, 0x82c40a4b,
    0xc3013a4b, 0x82c406a9, 0x83008ad9, 0x82c606b5, 0xc2c402b6, 0x83015936, 0x82c60937, 0x82c40497, 0xc2fe4696, 0x82c40e4a,
    0x8300aea6, 0x82c60da9, 0xc2c605ad, 0x830162ad, 0x82c402ae, 0x82c4092e, 0xc3005cad, 0x82c40c95, 0x82c40d4a, 0x83013d4a,
    0xc2c60b69, 0x8300757a, 0x82c6055b, 0x82c4025d, 0xc300595b, 0x82c4092b, 0x82c40a95, 0x83004d95, 0xc2c40b4a, 0x82c60b55,
    0x830026d5, 0x82c6055b, 0xc3006277, 0x82c40257, 0x82c4052b, 0x82fe5aaa, 0xc2c60e95, 0x82c406aa, 0x83003baa, 0x82c60ab5,
    0x830084bd, 0x82c404ae, 0x82c60a57, 0x82fe554d, 0xc2c40d26, 0x82c60d95, 0x83014655, 0x82c4056a, 0xc2c609ad, 0x8300255d,
    0x82c404ae, 0x83006a5b, 0xc2c40a4d, 0x82c40d25, 0x83005da9, 0x82c60b55, 0xc2c4056a, 0x83002ada, 0x82c6095d, 0x830074bb,
    0xc2c4049b, 0x82c40a4b, 0x83005b4b, 0x82c406a9, 0xc2c40ad4, 0x83024bb5, 0x82c402b6, 0x82c6095b, 0xc3002537, 0x82c40497,
    0x82fe6656, 0x82c40e4a, 0xc2c60ea5, 0x830156a9, 0x82c605b5, 0x82c402b6, 0xc30138ae, 0x82c4092e, 0x83017c8d, 0x82c40c95,
    0xc2c40d4a, 0x83016d8a, 0x82c60b69, 0x82c6056d, 0xc301425b, 0x82c4025d, 0x82c4092d, 0x83002d2b, 0xc2c40a95, 0x83007d55,
    0x82c40b4a, 0x82c60b55, 0xc3015555, 0x82c604db, 0x82c4025b, 0x83013857, 0xc2c4052b, 0x83008a9b, 0x82c40695, 0x82c406aa,
    0xc3006aea, 0x82c60ab5, 0x82c404b6, 0x83004aae, 0xc2c60a57, 0x82c40527, 0x82fe3726, 0x82c60d95, 0xc30076b5, 0x82c4056a,
    0x82c609ad, 0x830054dd, 0xc2c404ae, 0x82c40a4e, 0x83004d4d, 0x82c40d25, 0xc3008d59, 0x82c40b54, 0x82c60d6a, 0x8301695a,
    0xc2c6095b, 0x82c4049b, 0x83004a9b, 0x82c40a4b, 0xc300ab27, 0x82c406a5, 0x82c406d4, 0x83026b75, 0xc2c402b6, 0x82c6095b,
    0x830054b7, 0x82c40497, 0xc2c4064b, 0x82fe374a, 0x82c60ea5, 0x830086d9, 0xc2c605ad, 0x82c402b6, 0x8300596e, 0x82c4092e,
    0xc2c40c96, 0x83004e95, 0x82c40d4a, 0x82c60da5, 0xc3002755, 0x82c4056c, 0x83027abb, 0x82c4025d, 0xc2c4092d, 0x83005cab,
    0x82c40a95, 0x82c40b4a, 0xc3013b4a, 0x82c60b55, 0x8300955d, 0x82c404ba, 0xc2c60a5b, 0x83005557, 0x82c4052b, 0x82c40a95,
    0xc3004b95, 0x82c406aa, 0x82c60ad5, 0x830026b5, 0xc2c404b6, 0x83006a6e, 0x82c60a57, 0x82c40527, 0xc2fe56a6, 0x82c60d93,
    0x82c405aa, 0x83003b6a, 0xc2c6096d, 0x8300b4af, 0x82c404ae, 0x82c40a4d, 0xc3016d0d, 0x82c40d25, 0x82c40d52, 0x83005dd4,
    0xc2c60b6a, 0x82c6096d, 0x8300255b, 0x82c4049b, 0xc3007a57, 0x82c40a4b, 0x82c40b25, 0x83015b25, 0xc2c406d4, 0x82c60ada,
    0x830138b6,
  ];
  var LUNAR_CUM = (function () {
    var cum = [];
    var acc = 0;
    for (var i = 0; i < LUNAR_DATA.length; i++) {
      cum.push(acc);
      acc += (LUNAR_DATA[i] >>> 17) & 0x1FF;
    }
    cum.push(acc);
    return cum;
  })();

  function mod(a, n) { return ((a % n) + n) % n; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 날짜는 {y,m,d} 정수 객체로 다룬다 (시간대 영향 없음) */
  function dayNum(y, m, d) { return Math.floor(Date.UTC(y, m - 1, d) / 86400000); }
  function fromDayNum(n) {
    var dt = new Date(n * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function daysInMonth(y, m) {
    if (m === 2) return ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) ? 29 : 28;
    return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function validSolarDate(y, m, d) {
    if (!(y >= 1000 && y <= 2100)) return false;
    if (!(m >= 1 && m <= 12)) return false;
    return d >= 1 && d <= daysInMonth(y, m);
  }

  function termDay(year, name) {
    var t = (year <= 2000 ? TERMS_20 : TERMS_21)[name];
    var yy = year % 100;
    return Math.floor(yy * 0.2422 + t[1]) - Math.trunc((yy - 1) / 4);
  }
  function termDate(year, name) {
    var t = (year <= 2000 ? TERMS_20 : TERMS_21)[name];
    return { y: year, m: t[0], d: termDay(year, name) };
  }
  function dateLT(a, b) {
    if (a.y !== b.y) return a.y < b.y;
    if (a.m !== b.m) return a.m < b.m;
    return a.d < b.d;
  }

  /* ── 음력 → 양력 ── */
  function lunarData(y) {
    if (y < 1000 || y > 2050) throw new Error('음력 변환은 1000~2050년만 지원해요');
    return LUNAR_DATA[y - LUNAR_BASE_YEAR];
  }
  function lunarLeapMonth(y) { return (lunarData(y) >> 12) & 0x0F; }
  function lunarMonthDays(y, m, isLeap) {
    var ld = lunarData(y);
    if (isLeap && lunarLeapMonth(y) === m) return ((ld >> 16) & 1) ? 30 : 29;
    return ((ld >> (12 - m)) & 1) ? 30 : 29;
  }
  function lunarValid(y, m, d, leap) {
    try {
      if (y < 1000 || y > 2050 || m < 1 || m > 12 || d < 1) return false;
      if (leap && lunarLeapMonth(y) !== m) return false;
      return d <= lunarMonthDays(y, m, leap);
    } catch (e) { return false; }
  }
  function lunarToSolar(y, m, d, leap) {
    if (!lunarValid(y, m, d, leap)) throw new Error('음력 날짜를 변환하지 못했어요. 날짜/윤달을 확인해 주세요.');
    var abs = LUNAR_CUM[y - LUNAR_BASE_YEAR];             // 1000년 ~ (y-1)년 누적
    for (var mm = 1; mm < m; mm++) abs += lunarMonthDays(y, mm, false);
    var lp = lunarLeapMonth(y);
    if (lp > 0 && lp < m) abs += lunarMonthDays(y, lp, true);   // 앞선 달에 윤달이 끼어 있으면 윤달 일수도 더한다
    abs += d;
    if (leap && lp === m) abs += lunarMonthDays(y, m, false);
    var solarOrd = abs + 364920;                          // 양력 ordinal
    return fromDayNum(solarOrd - 719163);                 // 1970-01-01 = ordinal 719163
  }

  /* ── 사주 계산 ── */
  function jdn(dt) { return dayNum(dt.y, dt.m, dt.d) + 2440588; }

  function dayPillar(dt) {
    var idx = mod(jdn(dt) + 49, 60);
    return { gan: GAN[idx % 10], ji: JI[idx % 12] };
  }
  function yearPillar(dt) {
    var y = dt.y;
    if (dateLT(dt, termDate(y, '입춘'))) y -= 1;
    return { gan: GAN[mod(y - 4, 10)], ji: JI[mod(y - 4, 12)], year: y };
  }
  function monthPillar(dt, yearGanIdx) {
    var y = dt.y;
    var cands = [];
    for (var i = 0; i < TERM_ORDER.length; i++) {
      var n = TERM_ORDER[i];
      cands.push({ td: termDate(y, n), name: n });
    }
    cands.push({ td: termDate(y - 1, '대설'), name: '대설' });
    var best = null;
    for (var k = 0; k < cands.length; k++) {
      if (!dateLT(dt, cands[k].td)) {
        if (!best || dateLT(best.td, cands[k].td)) best = cands[k];
      }
    }
    var branch = BRANCH_BY_TERM[best.name];
    var seqFromIn = mod(branch - 2, 12);
    var base = [2, 4, 6, 8, 0][yearGanIdx % 5];
    return {
      gan: GAN[(base + seqFromIn) % 10], ji: JI[branch],
      name: best.name, date: best.td
    };
  }
  function hourPillar(dayGanIdx, hh, mm) {
    var minutes = hh * 60 + mm;
    var branch = Math.floor((minutes + 60) / 120) % 12;
    var gan = GAN[((dayGanIdx % 5) * 2 + branch) % 10];
    return { gan: gan, ji: JI[branch], branch: branch };
  }

  function tenGod(dayGanIdx, otherGanIdx) {
    var dOh = GAN_OH[dayGanIdx];
    var oOh = GAN_OH[otherGanIdx];
    var same = (dayGanIdx % 2) === (otherGanIdx % 2);
    if (oOh === dOh) return same ? '비견' : '겁재';
    if (OH_GEN[dOh] === oOh) return same ? '식신' : '상관';
    if (OH_CTL[dOh] === oOh) return same ? '편재' : '정재';
    if (OH_CTL[oOh] === dOh) return same ? '편관' : '정관';
    return same ? '편인' : '정인';
  }

  function roundPct(counts, total) {
    var raw = {}, out = {}, sum = 0;
    OH_ORDER.forEach(function (o) { raw[o] = counts[o] * 100 / Math.max(1, total); out[o] = Math.floor(raw[o]); sum += out[o]; });
    var rem = 100 - sum;
    var sorted = OH_ORDER.slice().sort(function (a, b) {
      var d = (raw[b] - Math.floor(raw[b])) - (raw[a] - Math.floor(raw[a]));
      if (d !== 0) return d;
      return OH_ORDER.indexOf(a) - OH_ORDER.indexOf(b);
    });
    for (var i = 0; i < rem; i++) out[sorted[i % 5]] += 1;
    return out;
  }

  function sipsungCounts(pillars) {
    var out = {};
    SIPSUNG_GROUPS.forEach(function (g) { out[g[0]] = 0; });
    pillars.forEach(function (p) {
      ['stem_ss', 'branch_ss'].forEach(function (key) {
        var ss = p[key];
        if (ss === '일간') return;
        var g = SIPSUNG_OF[ss];
        if (g) out[g] += 1;
      });
    });
    return out;
  }

  function judgeStrength(sipsung, dayOh, monthOh) {
    var support = sipsung['비겁'] + sipsung['인성'];
    var total = Math.max(1, sipsung['비겁'] + sipsung['식상'] + sipsung['재성'] + sipsung['관성'] + sipsung['인성']);
    var ratio = support / total;
    var deukryeong = (monthOh === dayOh) || (OH_GEN[monthOh] === dayOh);
    var monthPressure = (OH_CTL[monthOh] === dayOh) || (OH_GEN[dayOh] === monthOh);
    if (ratio >= 0.5 || (ratio >= 0.4 && deukryeong)) return '신강';
    if (ratio <= 0.3 || (ratio <= 0.4 && monthPressure && !deukryeong)) return '신약';
    return '중화';
  }

  function gauges(sipsung, ohCount, strength) {
    var bg = sipsung['비겁'], ss = sipsung['식상'], jae = sipsung['재성'], gwan = sipsung['관성'], inn = sipsung['인성'];
    function cl(v) { return Math.max(32, Math.min(96, Math.round(v))); }
    var bonus = { '신강': 6, '중화': 3, '신약': 0 }[strength];
    return [
      ['재물', cl(42 + 16 * jae + 5 * ss)],
      ['연애', cl(46 + 9 * gwan + 9 * jae + 5 * ss + 3 * ohCount['화'])],
      ['진로', cl(46 + 11 * gwan + 8 * inn + 5 * ss)],
      ['대인', cl(48 + 11 * bg + 7 * ss + 6 * inn)],
      ['집중력', cl(46 + 12 * inn + 8 * gwan + bonus)]
    ];
  }

  function flowLine(dgi) {
    var g26 = yearPillar({ y: 2026, m: 6, d: 1 });
    var g27 = yearPillar({ y: 2027, m: 6, d: 1 });
    var grp26 = SIPSUNG_OF[tenGod(dgi, GAN.indexOf(g26.gan))];
    var grp27 = SIPSUNG_OF[tenGod(dgi, GAN.indexOf(g27.gan))];
    return '2026 ' + g26.gan + g26.ji + ' ' + grp26 + ' · ' + FLOW_WORDS[grp26][0] +
      '  →  2027 ' + g27.gan + g27.ji + ' ' + grp27 + ' · ' + FLOW_WORDS[grp27][1];
  }

  function parseBirth(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((s || '').trim());
    if (!m) throw new Error('생년월일은 YYYY-MM-DD 형식이어야 해요.');
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (!validSolarDate(y, mo, d)) throw new Error('생년월일을 확인해 주세요.');
    return { y: y, m: mo, d: d };
  }
  function parseTime(s) {
    if (s === null || s === undefined) return null;
    s = String(s).trim();
    if (!s || s === '모름' || s === '미상' || s === 'unknown') return null;
    var m = /^(\d{1,2}):(\d{2})$/.exec(s);
    if (!m) throw new Error('시간은 HH:MM 형식이어야 해요.');
    var hh = Number(m[1]), mm = Number(m[2]);
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) throw new Error('시간 범위가 이상해요.');
    return { hh: hh, mm: mm };
  }

  /* build_data(args) 와 동일한 결과 객체를 만든다 */
  function computeSaju(input) {
    input = input || {};
    var birth = parseBirth(input.birth);
    var cal = (input.calendar || 'solar').toLowerCase();
    var isLunar = (cal === 'lunar' || cal === '음력' || cal === '음' || cal === 'l');
    var leap = !!input.leap && isLunar;
    var solar;
    if (isLunar) {
      solar = lunarToSolar(birth.y, birth.m, birth.d, leap);
    } else {
      solar = { y: birth.y, m: birth.m, d: birth.d };
    }

    var yp = yearPillar(solar);
    var mp = monthPillar(solar, GAN.indexOf(yp.gan));
    var dp = dayPillar(solar);
    var dgi = GAN.indexOf(dp.gan);
    var tm = parseTime(input.time);
    var hour = null;
    if (tm) {
      var hp = hourPillar(dgi, tm.hh, tm.mm);
      hour = { gan: hp.gan, ji: hp.ji, branch: hp.branch, hh: tm.hh, mm: tm.mm };
    }

    var raw = [];
    if (hour) raw.push({ label: '시주', g: hour.gan, j: hour.ji });
    raw.push({ label: '일주', g: dp.gan, j: dp.ji });
    raw.push({ label: '월주', g: mp.gan, j: mp.ji });
    raw.push({ label: '년주', g: yp.gan, j: yp.ji });

    var pillars = raw.map(function (r) {
      var gi = GAN.indexOf(r.g), ji = JI.indexOf(r.j);
      var isDay = (r.label === '일주');
      return {
        label: r.label,
        stem_han: r.g, stem_kr: GAN_KR[gi], stem_ss: isDay ? '일간' : tenGod(dgi, gi), stem_oh: GAN_OH[gi],
        branch_han: r.j, branch_kr: JI_KR[ji], branch_ss: tenGod(dgi, GAN.indexOf(BRANCH_MAIN[r.j])), branch_oh: JI_OH[ji]
      };
    });

    var ohCount = { '목': 0, '화': 0, '토': 0, '금': 0, '수': 0 };
    raw.forEach(function (r) {
      ohCount[GAN_OH[GAN.indexOf(r.g)]] += 1;
      ohCount[JI_OH[JI.indexOf(r.j)]] += 1;
    });
    var totalChars = ohCount['목'] + ohCount['화'] + ohCount['토'] + ohCount['금'] + ohCount['수'];
    var maxc = Math.max(ohCount['목'], ohCount['화'], ohCount['토'], ohCount['금'], ohCount['수']);
    var minc = Math.min(ohCount['목'], ohCount['화'], ohCount['토'], ohCount['금'], ohCount['수']);
    var strong = OH_ORDER.filter(function (o) { return ohCount[o] === maxc; });
    var zero = OH_ORDER.filter(function (o) { return ohCount[o] === 0; });
    var lacking = zero.length ? zero : OH_ORDER.filter(function (o) { return ohCount[o] === minc && minc <= 1; });
    var ohPct = roundPct(ohCount, totalChars);

    var sipsung = sipsungCounts(pillars);
    var sipsungTotal = 0, sipsungTop = 0;
    SIPSUNG_GROUPS.forEach(function (g) { sipsungTotal += sipsung[g[0]]; sipsungTop = Math.max(sipsungTop, sipsung[g[0]]); });

    var dgOh = GAN_OH[dgi];
    var monthOh = null, dayJiOh = null;
    pillars.forEach(function (p) { if (p.label === '월주') monthOh = p.branch_oh; if (p.label === '일주') dayJiOh = p.branch_oh; });
    var strength = judgeStrength(sipsung, dgOh, monthOh, dayJiOh);
    var dayInfo = DAY_STEM_TABLE[dp.gan];
    var gaugeArr = gauges(sipsung, ohCount, strength);

    var target = lacking.length ? lacking.slice() : OH_ORDER.filter(function (o) { return ohCount[o] === minc; });
    if (!target.length) {
      target = [OH_ORDER.slice().sort(function (a, b) { return ohCount[a] - ohCount[b]; })[0]];
    }
    var tt = target.slice(0, 3);
    var habitTxt = target.slice(0, 2).map(function (o) { return OH_TIP[o].habit; }).join(' · ');
    if (target.length > 2) habitTxt += ' 외 ' + (target.length - 2) + '가지';
    var tip = {
      badge: target.map(function (o) { return OH_HANJA[o] + ' ' + o; }).join(' · '),
      status: lacking.length ? '부족' : '약함',
      color: tt.map(function (o) { return OH_TIP[o].color; }).join(' / '),
      num: tt.map(function (o) { return OH_TIP[o].num; }).join(' / '),
      dir: tt.map(function (o) { return OH_TIP[o].dir; }).join(' / '),
      habit: habitTxt,
      short: target.map(function (o) { return OH_TIP[o].short; }).join('·'),
      first_oh: target[0]
    };

    var handle = String(input.nickname || '').trim().replace(/^@+/, '');
    var title = handle ? '@' + handle + '님 사주 요약표' : '사주 요약표';

    var dateLabel = isLunar
      ? '음력 ' + birth.y + '.' + pad2(birth.m) + '.' + pad2(birth.d) + (leap ? ' (윤달)' : '')
      : '양력 ' + solar.y + '.' + pad2(solar.m) + '.' + pad2(solar.d);

    var gm = {
      male: '남', m: '남', '남': '남', '남성': '남', '남자': '남',
      female: '여', f: '여', '여': '여', '여성': '여', '여자': '여',
      other: '기타', '기타': '기타'
    };
    var gRaw = String(input.gender || '').trim();
    var gender = gRaw ? (gm[gRaw.toLowerCase()] || gRaw) : '';

    var timeLabel = hour ? (pad2(hour.hh) + ':' + pad2(hour.mm) + ' · ' + JI_KR[hour.branch] + '시') : '시간 미상';

    var parts = [];
    if (isLunar) parts.push('음력 → 양력 ' + solar.y + '.' + pad2(solar.m) + '.' + pad2(solar.d));
    parts.push('절기 ' + mp.name + '(' + pad2(mp.date.m) + '.' + pad2(mp.date.d) + ') 이후 ' + JI_KR[JI.indexOf(mp.ji)] + '월');
    parts.push(ZODIAC[JI.indexOf(yp.ji)] + '띠');
    var footnote = parts.join(' · ');

    var line1 = '일간 ' + dp.gan + dgOh + '(' + GAN_IMAGE[dp.gan] + ')';
    if (lacking.length) line1 += ' · 부족한 오행: ' + lacking.map(function (o) { return o + '(' + OH_HANJA[o] + ')'; }).join('·');
    else line1 += ' · 오행 고루 균형';
    var line2 = strong.length >= 5 ? '오행 기운 고루 균형'
      : '가장 강한 기운: ' + strong.map(function (o) { return o + '(' + OH_HANJA[o] + ')'; }).join('·');

    return {
      title: title,
      handle: handle,
      date_label: dateLabel,
      gender: gender,
      topic: String(input.topic || '').trim(),
      time_label: timeLabel,
      has_time: hour !== null,
      pillars: pillars,
      ncol: pillars.length,
      oh_count: ohCount,
      oh_pct: ohPct,
      maxc: maxc,
      minc: minc,
      strong: strong,
      lacking: lacking,
      total_chars: totalChars,
      strength: strength,
      sipsung: sipsung,
      sipsung_total: sipsungTotal,
      sipsung_top: sipsungTop,
      day_han: dp.gan,
      day_kr: GAN_KR[dgi],
      day_oh: dgOh,
      day_image: GAN_IMAGE[dp.gan],
      day_info: dayInfo,
      gauges: gaugeArr,
      tip: tip,
      flow_line: flowLine(dgi),
      footnote: footnote,
      key_line: line1,
      sub_line: line2
    };
  }

  global.Saju = {
    computeSaju: computeSaju,
    lunarToSolar: lunarToSolar,
    lunarValid: lunarValid,
    lunarLeapMonth: lunarLeapMonth,
    termDate: termDate,
    tenGod: tenGod,
    constants: {
      GAN: GAN, GAN_KR: GAN_KR, GAN_OH: GAN_OH, JI: JI, JI_KR: JI_KR, JI_OH: JI_OH,
      ZODIAC: ZODIAC, OH_ORDER: OH_ORDER, OH_HANJA: OH_HANJA, OH_COLOR: OH_COLOR,
      GAN_IMAGE: GAN_IMAGE, DAY_STEM_TABLE: DAY_STEM_TABLE, OH_TIP: OH_TIP,
      STRENGTH_STYLE: STRENGTH_STYLE, SIPSUNG_GROUPS: SIPSUNG_GROUPS
    }
  };
})(typeof window !== 'undefined' ? window : this);
