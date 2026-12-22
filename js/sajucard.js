/* ═══════════════════════════════════════════════════════════════════════
   🌙 달빛사주방 — 사주 요약표 카드 (1080×1920) Canvas 실시간 렌더러
   · make_saju_card.py (PIL) 디자인을 브라우저 Canvas 2D로 1:1 이식
   · 다크 네이비 #0F172A × 골드 #EAB308/#FDE68A × 크림 #F8FAFC
   ═══════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';

  var W = 1080, H = 1920;

  var NAVY = [15, 23, 42];
  var NAVY_DEEP = [8, 12, 24];
  var NAVY_CARD = [22, 33, 58];
  var NAVY_DAY = [34, 42, 74];
  var GOLD = [234, 179, 8];
  var GOLD_SOFT = [253, 230, 138];
  var CREAM = [248, 250, 252];
  var MUTED = [148, 163, 184];
  var CORAL = [251, 146, 60];
  var MINT = [110, 231, 183];

  var OH_ORDER = ['목', '화', '토', '금', '수'];
  var OH_HANJA = { '목': '木', '화': '火', '토': '土', '금': '金', '수': '水' };
  var OH_COLOR = {
    '목': [74, 222, 128], '화': [248, 113, 113], '토': [250, 204, 21],
    '금': [226, 232, 240], '수': [96, 165, 250]
  };
  var SIPSUNG_GROUPS = [
    ['비겁', '자아·주관·경쟁심'], ['식상', '표현·재능·활동력'], ['재성', '현실·재물·결과'],
    ['관성', '책임·규율·직업'], ['인성', '학습·수용·보호']
  ];
  var STRENGTH_STYLE = {
    '신강': { hanja: '身强', color: GOLD_SOFT },
    '중화': { hanja: '中和', color: MINT },
    '신약': { hanja: '身弱', color: [251, 146, 60] }
  };

  /* 폰트 스택: 아이폰/안드로이드 기본 폰트 우선, 테스트 환경에서는 @font-face 대체 */
  var FONTS = {
    serif: '"AppleMyungjo","Nanum Myeongjo","Noto Serif KR","Noto Serif CJK KR","Batang",serif',
    sans: '"Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif',
    xb: '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif',
    blk: '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic",sans-serif',
    nsb: '"Noto Sans KR","Apple SD Gothic Neo","Noto Sans CJK KR","PingFang SC","Hiragino Sans","Malgun Gothic",sans-serif'
  };
  var WEIGHTS = { serif: 500, sans: 400, xb: 800, blk: 900, nsb: 900 };

  function rgba(c, a) {
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + ((a === undefined ? 255 : a) / 255).toFixed(4) + ')';
  }
  function lighten(c, f) {
    f = f === undefined ? 0.25 : f;
    return [Math.round(c[0] + (255 - c[0]) * f), Math.round(c[1] + (255 - c[1]) * f), Math.round(c[2] + (255 - c[2]) * f)];
  }
  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }

  function fontStr(kind, size) {
    return WEIGHTS[kind] + ' ' + size + 'px ' + FONTS[kind];
  }

  function measure(ctx, s, kind, size, tracking) {
    ctx.font = fontStr(kind, size);
    tracking = tracking || 0;
    if (!tracking) return ctx.measureText(s).width;
    var w = 0, chars = Array.from(String(s));
    for (var i = 0; i < chars.length; i++) w += ctx.measureText(chars[i]).width;
    return w + tracking * Math.max(0, chars.length - 1);
  }

  /* PIL anchor 2글자('la','mm','ls'…) 대응 */
  function text(ctx, s, x, y, kind, size, fill, anchor, tracking) {
    anchor = anchor || 'la';
    tracking = tracking || 0;
    s = String(s);
    ctx.font = fontStr(kind, size);
    ctx.fillStyle = fill;
    ctx.textAlign = 'left';
    ctx.textBaseline = anchor[1] === 'm' ? 'middle' : (anchor[1] === 's' ? 'alphabetic' : 'top');
    if (!tracking) {
      if (anchor[0] === 'm') { ctx.textAlign = 'center'; ctx.fillText(s, x, y); }
      else if (anchor[0] === 'r') { ctx.textAlign = 'right'; ctx.fillText(s, x, y); }
      else ctx.fillText(s, x, y);
      return;
    }
    var chars = Array.from(s);
    var widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0) + tracking * (chars.length - 1);
    var cx = anchor[0] === 'm' ? x - total / 2 : (anchor[0] === 'r' ? x - total : x);
    for (var i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += widths[i] + tracking;
    }
  }

  function fitSize(ctx, s, kind, size, maxW, tracking, minSize) {
    minSize = minSize || 13;
    while (size > minSize && measure(ctx, s, kind, size, tracking) > maxW) size -= 2;
    return size;
  }

  function wrapLines(ctx, s, kind, size, maxW) {
    var lines = [], cur = '';
    var words = String(s).split(' ');
    for (var wi = 0; wi < words.length; wi++) {
      var word = words[wi];
      var trial = (cur ? cur + ' ' : '') + word;
      if (cur && measure(ctx, trial, kind, size) > maxW) { lines.push(cur); cur = word; }
      else cur = trial;
      while (measure(ctx, cur, kind, size) > maxW && cur.length > 1) {
        var cut = cur.length - 1;
        while (cut > 1 && measure(ctx, cur.slice(0, cut), kind, size) > maxW) cut -= 1;
        lines.push(cur.slice(0, cut));
        cur = cur.slice(cut);
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function rrect(ctx, x0, y0, x1, y1, r, opts) {
    opts = opts || {};
    var w = x1 - x0, h = y1 - y0;
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x0 + r, y0);
    ctx.lineTo(x1 - r, y0);
    ctx.quadraticCurveTo(x1, y0, x1, y0 + r);
    ctx.lineTo(x1, y1 - r);
    ctx.quadraticCurveTo(x1, y1, x1 - r, y1);
    ctx.lineTo(x0 + r, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - r);
    ctx.lineTo(x0, y0 + r);
    ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
    ctx.closePath();
    if (opts.fill) { ctx.fillStyle = opts.fill; ctx.fill(); }
    if (opts.stroke) { ctx.strokeStyle = opts.stroke; ctx.lineWidth = opts.lineWidth || 1; ctx.stroke(); }
  }

  function line(ctx, x1, y1, x2, y2, fill, width) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = fill; ctx.lineWidth = width || 1; ctx.stroke();
  }

  function ellipseFill(ctx, cx, cy, rx, ry, fill) {
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  }

  function diamond(ctx, cx, cy, s, fill) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy); ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s, cy);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function sparkle(ctx, x, y, s, fill) {
    var k = 0.16;
    var pts = [[x, y - s], [x + s * k, y - s * k], [x + s, y], [x + s * k, y + s * k],
      [x, y + s], [x - s * k, y + s * k], [x - s, y], [x - s * k, y - s * k]];
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }

  function crescent(ctx, cx, cy, r, cutDx, cutDy, cutR, glow) {
    if (glow) {
      var gr = r * 1.55;
      var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
      rg.addColorStop(0, rgba(GOLD, 54));
      rg.addColorStop(1, rgba(GOLD, 0));
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.fill();
    }
    var grad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    grad.addColorStop(0, rgb(GOLD_SOFT));
    grad.addColorStop(1, rgb(GOLD));
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.arc(cx + cutDx, cy + cutDy, cutR, 0, Math.PI * 2, true);
    ctx.fillStyle = grad;
    ctx.fill('evenodd');
  }

  function gradBar(ctx, x0, y0, x1, y1, radius, colA, colB) {
    var w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    ctx.save();
    rrect(ctx, x0, y0, x1, y1, radius);
    ctx.clip();
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, rgb(colA)); g.addColorStop(1, rgb(colB));
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    ctx.restore();
  }

  function divider(ctx, cx, y, halfW, a) {
    line(ctx, cx - halfW, y, cx + halfW, y, rgba(GOLD, a === undefined ? 140 : a), 1.2);
    diamond(ctx, cx, y, 5, rgba(GOLD_SOFT, 235));
  }

  /* ── 배경 ── */
  function glare(ctx, gx, gy, gr, gs) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var cx = gx * W, cy = gy * H;
    var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, gr);
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      var k = gs * Math.pow(1 - t, 2.2);
      rg.addColorStop(t, 'rgba(234,179,8,' + k.toFixed(4) + ')');
    }
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function drawBackground(ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgb(18,27,52)');
    g.addColorStop(1, 'rgb(7,11,22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    glare(ctx, 0.5, 0.05, 900, 0.18);
    glare(ctx, 0.5, 0.99, 720, 0.08);
    /* 비네트 */
    var r0 = 0.45 * H, r1 = 1.10 * H;
    var vg = ctx.createRadialGradient(W / 2, H / 2, r0, W / 2, H / 2, r1);
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      var dv = 0.45 + 0.65 * t;
      var tt = Math.max(0, Math.min(1, (dv - 0.45) / 0.65));
      vg.addColorStop(t, 'rgba(0,0,0,' + (0.45 * tt * tt).toFixed(4) + ')');
    }
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function seededRandom(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawStars(ctx, seed, n, topRatio) {
    var rnd = seededRandom(seed);
    for (var i = 0; i < n; i++) {
      var x = rnd() * W, y = rnd() * H * topRatio;
      var k = Math.max(0.08, 1 - y / (H * topRatio));
      var a = Math.floor((24 + rnd() * (130 - 24)) * (0.35 + 0.65 * k));
      var r = [0.8, 0.8, 1.0, 1.2, 1.5][Math.floor(rnd() * 5)];
      var col = rnd() < 0.5 ? CREAM : GOLD_SOFT;
      ellipseFill(ctx, x, y, r, r, rgba(col, a));
    }
    for (var j = 0; j < 10; j++) {
      var sx = 40 + rnd() * (W - 80), sy = 24 + rnd() * (H * 0.5 - 24);
      var ss = 4 + rnd() * 5;
      sparkle(ctx, sx, sy, ss, rgba(GOLD_SOFT, Math.floor(100 + rnd() * 70)));
    }
  }

  /* ── 공통 그리기 도우미 ── */
  function sectionHeader(ctx, y, title, right) {
    var left = 84, rightX = 996;
    diamond(ctx, left + 5, y + 16, 5, rgba(GOLD_SOFT, 235));
    text(ctx, title, left + 20, y, 'xb', 28, rgba(GOLD, 255), 'la', 2);
    var tw = measure(ctx, title, 'xb', 28, 2);
    var rw = 0;
    if (right) {
      rw = measure(ctx, right, 'sans', 20);
      text(ctx, right, rightX, y + 5, 'sans', 20, rgba(CREAM, 150), 'ra');
    }
    var lx1 = left + 20 + tw + 16, lx2 = rightX - rw - 16;
    if (lx2 > lx1 + 20) line(ctx, lx1, y + 16, lx2, y + 16, rgba(GOLD, 60), 1);
  }

  function pill(ctx, x, cy, s, kind, size, fg, bg, outline, width, padX, h, anchor) {
    var tw = measure(ctx, s, kind, size);
    var w = tw + padX * 2;
    if (anchor === 'r') x -= w;
    else if (anchor === 'm') x -= w / 2;
    if (bg || outline) rrect(ctx, x, cy - h / 2, x + w, cy + h / 2, h / 2, { fill: bg, stroke: outline, lineWidth: width || 1.2 });
    text(ctx, s, x + w / 2, cy - 1, kind, size, fg, 'mm');
    return w;
  }

  function pillarCell(ctx, x, y, w, h, hanja, kr, sipseong, oh, isDay, ncol) {
    if (isDay) {
      rrect(ctx, x - 3, y - 3, x + w + 3, y + h + 3, 22, { stroke: rgba(GOLD, 85), lineWidth: 4 });
      rrect(ctx, x, y, x + w, y + h, 18, { fill: rgba(NAVY_DAY, 255), stroke: rgba(GOLD_SOFT, 255), lineWidth: 2.4 });
    } else {
      rrect(ctx, x, y, x + w, y + h, 18, { fill: rgba(NAVY_CARD, 250), stroke: rgba(GOLD, 72), lineWidth: 1.3 });
    }
    var big = ncol === 4 ? 78 : 90;
    text(ctx, hanja, x + w * 0.265, y + h * 0.47, 'nsb', big, rgba(isDay ? GOLD_SOFT : CREAM, 255), 'mm');
    var rx = x + w * 0.50;
    text(ctx, kr, rx, y + 14, 'xb', ncol === 4 ? 30 : 34, rgba(isDay ? GOLD_SOFT : CREAM, isDay ? 255 : 240), 'la');
    text(ctx, sipseong, rx, y + 54, 'xb', ncol === 4 ? 22 : 24, rgba(isDay ? GOLD : GOLD_SOFT, isDay ? 255 : 230), 'la');
    var bx0 = x + w * 0.475, by0 = y + h - 42, bx1 = x + w - 10, by1 = y + h - 10;
    var col = OH_COLOR[oh];
    rrect(ctx, bx0, by0, bx1, by1, (by1 - by0) / 2, { fill: rgba(col, 36), stroke: rgba(col, 205), lineWidth: 1.2 });
    text(ctx, OH_HANJA[oh] + ' ' + oh, (bx0 + bx1) / 2, (by0 + by1) / 2 - 1, 'nsb', ncol === 4 ? 19 : 21, rgba(col, 255), 'mm');
  }

  /* ── 메인 렌더 ── */
  function renderCard(canvas, d) {
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    drawBackground(ctx);
    drawStars(ctx, 29, 150, 0.98);

    var M = 84, R = 996, CW = R - M;

    /* 상단 헤더 */
    var brand = '달빛사주방';
    var brandW = measure(ctx, brand, 'serif', 30, 10);
    text(ctx, brand, 540, 26, 'serif', 30, rgba(GOLD_SOFT, 240), 'ma', 10);
    var mx = 540 - brandW / 2 - 32, my = 48;
    crescent(ctx, mx, my, 16, 6.5, -4.8, 14, false);
    sparkle(ctx, mx + 22, my - 16, 5, rgba(GOLD_SOFT, 205));

    var tsize = fitSize(ctx, d.title, 'serif', 48, 944);
    text(ctx, d.title, 540, 64, 'serif', tsize, rgba(CREAM, 255), 'ma');

    var items = [[d.date_label, 'normal']];
    if (d.gender) items.push([d.gender, 'normal']);
    if (d.topic) items.push(['고민 · ' + d.topic, 'gold']);
    if (d.time_label) items.push([d.time_label, 'time']);
    var ps = 24, ph = 38, pad = 20, pgap = 10, widths, totalW;
    while (true) {
      widths = items.map(function (it) { return measure(ctx, it[0], 'xb', ps) + pad * 2; });
      totalW = widths.reduce(function (a, b) { return a + b; }, 0) + pgap * (items.length - 1);
      if (totalW <= 960 || ps <= 17) break;
      ps -= 1;
    }
    var px = (W - totalW) / 2, py = 132;
    for (var ci = 0; ci < items.length; ci++) {
      var it = items[ci], w = widths[ci], kind = it[1], t = it[0];
      if (kind === 'gold') rrect(ctx, px, py, px + w, py + ph, ph / 2, { fill: rgba(GOLD, 255) });
      else if (kind === 'time') rrect(ctx, px, py, px + w, py + ph, ph / 2, { fill: rgba(NAVY_CARD, 255), stroke: rgba(GOLD_SOFT, 105), lineWidth: 1.2 });
      else rrect(ctx, px, py, px + w, py + ph, ph / 2, { fill: rgba(NAVY_CARD, 255), stroke: rgba(GOLD, 95), lineWidth: 1.2 });
      var col = kind === 'gold' ? rgba(NAVY, 255) : (kind === 'time' ? rgba(GOLD_SOFT, 235) : rgba(CREAM, 225));
      text(ctx, t, px + w / 2, py + ph / 2 - 1, 'xb', ps, col, 'mm');
      px += w + pgap;
    }

    /* ① 사주 원국 표 */
    var ncol = d.ncol;
    var h1 = 188;
    sectionHeader(ctx, h1, '사주 원국', !d.has_time ? '시간 미상 · 3주 표기' : '시주 · 일주 · 월주 · 년주');
    var tgap = ncol === 4 ? 14 : 18;
    var cw = (CW - tgap * (ncol - 1)) / ncol;
    var xs = [];
    for (var xi = 0; xi < ncol; xi++) xs.push(M + xi * (cw + tgap));
    var chipY = 224, chipH = 38, stemY = 270, cellH = 132, brY = stemY + cellH + 8;
    for (var pi = 0; pi < d.pillars.length; pi++) {
      var p = d.pillars[pi], x = xs[pi], isDayCol = (p.label === '일주');
      rrect(ctx, x, chipY, x + cw, chipY + chipH, 14, {
        fill: rgba(NAVY_CARD, 250),
        stroke: rgba(isDayCol ? GOLD_SOFT : GOLD, isDayCol ? 160 : 70),
        lineWidth: isDayCol ? 1.4 : 1.1
      });
      text(ctx, p.label, x + cw / 2, chipY + chipH / 2 - 1, 'xb', 23, rgba(isDayCol ? GOLD_SOFT : CREAM, isDayCol ? 255 : 205), 'mm', 2);
      pillarCell(ctx, x, stemY, cw, cellH, p.stem_han, p.stem_kr, p.stem_ss, p.stem_oh, isDayCol, ncol);
      pillarCell(ctx, x, brY, cw, cellH, p.branch_han, p.branch_kr, p.branch_ss, p.branch_oh, false, ncol);
    }
    var fs = fitSize(ctx, d.footnote, 'sans', 21, 900);
    text(ctx, d.footnote, 540, 550, 'sans', fs, rgba(CREAM, 150), 'ma');

    /* ② 오행 분포 + 신강/신약 배지 */
    var h2 = 590;
    sectionHeader(ctx, h2, '오행 분포');
    var b2Top = h2 + 40, b2Bot = b2Top + 232;
    rrect(ctx, M, b2Top, R, b2Bot, 24, { fill: rgba(NAVY_CARD, 235), stroke: rgba(GOLD, 55), lineWidth: 1.2 });
    var stripCy = b2Top + 28;
    text(ctx, '총 ' + d.total_chars + '자 · ' + ncol + '주 기준 · 일간 ' + d.day_han + d.day_oh, M + 28, stripCy, 'sans', 20, rgba(CREAM, 155), 'lm');
    var st = STRENGTH_STYLE[d.strength];
    pill(ctx, R - 18, stripCy, d.strength + ' ' + st.hanja, 'nsb', 20, rgba(lighten(st.color, 0.15), 255),
      rgba(st.color, 38), rgba(st.color, 200), 1.3, 14, 32, 'r');
    var rowTop = b2Top + 56, rh = 28, rgap = 6, trackX0 = 252, trackX1 = 640, trackW = trackX1 - trackX0;
    var denom = Math.max(1, d.maxc);
    for (var oi = 0; oi < OH_ORDER.length; oi++) {
      var o = OH_ORDER[oi];
      var cy = rowTop + rh / 2 + oi * (rh + rgap);
      var cnt = d.oh_count[o], pct = d.oh_pct[o], ocol = OH_COLOR[o];
      text(ctx, OH_HANJA[o] + ' ' + o, M + 28, cy - 1, 'nsb', 27, rgba(ocol, cnt > 0 ? 255 : 170), 'lm');
      rrect(ctx, trackX0, cy - 11, trackX1, cy + 11, 11, { fill: rgba(NAVY_DEEP, 235) });
      if (cnt > 0) {
        var bw = Math.max(22, trackW * cnt / denom);
        rrect(ctx, trackX0, cy - 11, trackX0 + bw, cy + 11, 11, { fill: rgba(ocol, 240) });
      }
      text(ctx, cnt + '개', 656, cy - 1, 'xb', 24, rgba(CREAM, cnt > 0 ? 245 : 115), 'lm');
      var cwCnt = measure(ctx, cnt + '개', 'xb', 24);
      text(ctx, pct + '%', 656 + cwCnt + 8, cy, 'sans', 20, rgba(CREAM, cnt > 0 ? 160 : 100), 'lm');
      var stx, stc;
      if (cnt === 0) { stx = '없음'; stc = CORAL; }
      else if (d.maxc === d.minc) { stx = '균형'; stc = MINT; }
      else if (cnt === d.maxc) { stx = '강'; stc = ocol; }
      else if (cnt === d.minc) { stx = '약'; stc = CORAL; }
      else { stx = '보통'; stc = MUTED; }
      pill(ctx, R - 18, cy - 0.5, stx, 'xb', 19, rgba(lighten(stc, 0.12), 255), rgba(stc, 34), rgba(stc, 170), 1.1, 12, 28, 'r');
    }

    /* ③ 십성 분포 미니 요약 */
    var h3 = b2Bot + 22;
    sectionHeader(ctx, h3, '십성 분포', '총 ' + d.sipsung_total + '개 · 일간 제외');
    var b3Top = h3 + 40, b3H = 124, b3Bot = b3Top + b3H, ngap = 10;
    var gw = (CW - ngap * 4) / 5, topN = d.sipsung_top;
    for (var si = 0; si < SIPSUNG_GROUPS.length; si++) {
      var gname = SIPSUNG_GROUPS[si][0], meaning = SIPSUNG_GROUPS[si][1];
      var gx = M + si * (gw + ngap);
      var gcnt = d.sipsung[gname];
      var isTop = (gcnt > 0 && gcnt === topN);
      var gfill, gout, nameCol, numCol, meanCol, glw;
      if (gcnt === 0) {
        gfill = rgba(NAVY_CARD, 200); gout = rgba(GOLD, 35); nameCol = rgba(CREAM, 110); numCol = nameCol; meanCol = rgba(CREAM, 100); glw = 1.1;
      } else if (isTop) {
        gfill = 'rgba(28,40,74,0.98)'; gout = rgba(GOLD, 150); nameCol = rgba(GOLD_SOFT, 255); numCol = rgba(GOLD, 255); meanCol = rgba(CREAM, 210); glw = 1.5;
      } else {
        gfill = rgba(NAVY_CARD, 240); gout = rgba(GOLD, 55); nameCol = rgba(CREAM, 225); numCol = rgba(CREAM, 245); meanCol = rgba(CREAM, 165); glw = 1.1;
      }
      rrect(ctx, gx, b3Top, gx + gw, b3Bot, 16, { fill: gfill, stroke: gout, lineWidth: glw });
      var gcx = gx + gw / 2;
      text(ctx, gname, gcx, b3Top + 22, 'xb', 22, nameCol, 'mm', 1);
      var numS = String(gcnt), unit = '개';
      var nw = measure(ctx, numS, 'blk', 36), uw = measure(ctx, unit, 'xb', 18);
      var sx = gcx - (nw + 3 + uw) / 2, baseY = b3Top + 78;
      text(ctx, numS, sx, baseY, 'blk', 36, numCol, 'ls');
      text(ctx, unit, sx + nw + 3, baseY, 'xb', 18, rgba(CREAM, gcnt > 0 ? 200 : 110), 'ls');
      var ms = fitSize(ctx, meaning, 'sans', 19, gw - 12);
      text(ctx, meaning, gcx, b3Top + 99, 'sans', ms, meanCol, 'mm');
    }

    /* ④ 일간 기질 & 핵심 특징 */
    var h4 = b3Bot + 22;
    sectionHeader(ctx, h4, '일간 기질 & 핵심 특징', '일간 ' + d.day_han + ' ' + d.day_kr + d.day_oh + ' · ' + d.day_image);
    var b4Top = h4 + 40, b4H = 218, b4Bot = b4Top + b4H;
    rrect(ctx, M, b4Top, R, b4Bot, 24, { fill: rgba(NAVY_CARD, 235), stroke: rgba(GOLD, 55), lineWidth: 1.2 });
    var tileX = M + 20, tileY = b4Top + 14, tileS = 78;
    rrect(ctx, tileX - 3, tileY - 3, tileX + tileS + 3, tileY + tileS + 3, 20, { stroke: rgba(GOLD, 85), lineWidth: 3 });
    rrect(ctx, tileX, tileY, tileX + tileS, tileY + tileS, 17, { fill: rgba(NAVY_DAY, 255), stroke: rgba(GOLD_SOFT, 255), lineWidth: 2.2 });
    text(ctx, d.day_han, tileX + tileS / 2, tileY + tileS / 2 - 1, 'nsb', 46, rgba(GOLD_SOFT, 255), 'mm');
    var tx = tileX + tileS + 18;
    var dayTitle = d.day_han + ' ' + d.day_info.title;
    var dts = fitSize(ctx, dayTitle, 'nsb', 24, R - 22 - tx);
    text(ctx, dayTitle, tx, tileY + 1, 'nsb', dts, rgba(CREAM, 255), 'la');
    var nat = d.day_info.nature, natW = R - 22 - tx, natSize = 20;
    var natLines = wrapLines(ctx, nat, 'sans', natSize, natW);
    while (natLines.length > 2 && natSize > 15) { natSize -= 1; natLines = wrapLines(ctx, nat, 'sans', natSize, natW); }
    if (natLines.length > 2) natLines = natLines.slice(0, 2);
    for (var li = 0; li < natLines.length; li++) {
      text(ctx, natLines[li], tx, tileY + 34 + li * (natSize + 8), 'sans', natSize, rgba(CREAM, 222), 'la');
    }
    divider(ctx, 540, b4Top + 102, 430, 70);
    var headY = b4Top + 112;
    diamond(ctx, M + 24, headY + 12, 5, rgba(GOLD_SOFT, 230));
    text(ctx, '강점', M + 38, headY, 'xb', 21, rgba(GOLD_SOFT, 255), 'la', 1);
    diamond(ctx, 556, headY + 12, 5, rgba(CORAL, 230));
    text(ctx, '주의할 점', 570, headY, 'xb', 21, rgba(lighten(CORAL, 0.18), 255), 'la', 1);
    var cols = [
      ['strengths', M + 46, 402, 0],
      ['cautions', 588, 384, 1]
    ];
    for (var cii = 0; cii < cols.length; cii++) {
      var key = cols[cii][0], xText = cols[cii][1], maxW = cols[cii][2], colIdx = cols[cii][3];
      var arr = d.day_info[key].slice(0, 2);
      for (var bi = 0; bi < arr.length; bi++) {
        var ly = headY + 32 + bi * 32;
        var dotCol = colIdx === 0 ? GOLD_SOFT : CORAL;
        ellipseFill(ctx, xText - 16, ly + 10, 3, 3, rgba(dotCol, 230));
        var bs = fitSize(ctx, arr[bi], 'sans', 21, maxW, 0, 15);
        text(ctx, arr[bi], xText, ly, 'sans', bs, colIdx === 0 ? rgba(CREAM, 232) : 'rgba(252,205,170,0.94)', 'la');
      }
    }

    /* ⑤ 운세 에너지 밸런스 게이지 */
    var h5 = b4Bot + 22;
    sectionHeader(ctx, h5, '운세 에너지 밸런스', '원국 십성·오행 기반 100점');
    var b5Top = h5 + 40, b5H = 190, b5Bot = b5Top + b5H;
    rrect(ctx, M, b5Top, R, b5Bot, 24, { fill: rgba(NAVY_CARD, 235), stroke: rgba(GOLD, 55), lineWidth: 1.2 });
    var gRowTop = b5Top + 12, gRh = 30, gRgap = 5, gx0 = 214, gx1 = 806, gTrackW = gx1 - gx0;
    for (var gi = 0; gi < d.gauges.length; gi++) {
      var lab = d.gauges[gi][0], score = d.gauges[gi][1];
      var gcy = gRowTop + gRh / 2 + gi * (gRh + gRgap);
      text(ctx, lab, M + 28, gcy - 1, 'xb', 23, rgba(CREAM, 235), 'lm');
      rrect(ctx, gx0, gcy - 10, gx1, gcy + 10, 10, { fill: rgba(NAVY_DEEP, 235) });
      var gbw = Math.max(20, gTrackW * score / 100);
      gradBar(ctx, gx0, gcy - 10, gx0 + gbw, gcy + 10, 10, GOLD_SOFT, GOLD);
      var scoreCol = score >= 80 ? rgba(GOLD_SOFT, 255) : (score >= 65 ? rgba(CREAM, 255) : 'rgba(251,170,120,1)');
      text(ctx, String(score), 900, gcy - 1, 'blk', 25, scoreCol, 'rm');
      text(ctx, '/100', 908, gcy, 'sans', 16, rgba(CREAM, 125), 'lm');
    }

    /* ⑥ 부족한 오행 개운 팁 */
    var h6 = b5Bot + 22;
    sectionHeader(ctx, h6, '개운 팁 · 부족한 오행');
    var b6Top = h6 + 40, b6H = 150, b6Bot = b6Top + b6H;
    rrect(ctx, M, b6Top, R, b6Bot, 24, { fill: rgba(NAVY_CARD, 235), stroke: rgba(GOLD, 55), lineWidth: 1.2 });
    var tip = d.tip, firstCol = OH_COLOR[tip.first_oh], rowACy = b6Top + 22;
    var badgeTxt = tip.badge + ' ' + tip.status;
    var bwPill = pill(ctx, M + 26, rowACy, badgeTxt, 'nsb', 20, rgba(lighten(firstCol, 0.15), 255),
      rgba(firstCol, 40), rgba(firstCol, 200), 1.4, 14, 32, 'l');
    text(ctx, tip.short + ' 기운을 채우면 흐름이 부드러워져요', M + 26 + bwPill + 14, rowACy, 'sans', 19, rgba(CREAM, 165), 'lm');
    var colXs = [M + 28, 402, 692], colWs = [378 - (M + 28), 672 - 402, R - 18 - 692];
    var labels = ['행운 색', '행운 숫자', '행운 방향'], values = [tip.color, tip.num, tip.dir], valY = b6Top + 76;
    for (var ti = 0; ti < 3; ti++) {
      var lx = colXs[ti], lw = colWs[ti], val = values[ti];
      text(ctx, labels[ti], lx, b6Top + 49, 'xb', 16, rgba(GOLD_SOFT, 190), 'la', 1);
      var vx = lx;
      if (ti === 0) {
        ellipseFill(ctx, lx + 7, valY + 12, 8, 8, rgba(firstCol, 255));
        vx = lx + 24; lw -= 24;
      }
      var vs = fitSize(ctx, val, 'xb', 22, lw, 0, 14);
      text(ctx, val, vx, valY, 'xb', vs, rgba(CREAM, 240), 'la');
    }
    var habitCy = b6Top + 122;
    diamond(ctx, M + 31, habitCy, 4, rgba(GOLD_SOFT, 220));
    text(ctx, '생활 습관', M + 42, habitCy, 'xb', 16, rgba(GOLD, 255), 'lm', 1);
    var hs = fitSize(ctx, tip.habit, 'sans', 20, R - 18 - (M + 132), 0, 14);
    text(ctx, tip.habit, M + 132, habitCy, 'sans', hs, rgba(CREAM, 232), 'lm');

    /* ⑦ 2026~2027 흐름 키워드 + 워터마크 */
    divider(ctx, 540, 1812, 280, 110);
    text(ctx, '2026~2027 흐름 키워드', 540, 1818, 'xb', 20, rgba(GOLD, 255), 'ma', 3);
    var flSize = fitSize(ctx, d.flow_line, 'serif', 28, 944);
    text(ctx, d.flow_line, 540, 1840, 'serif', flSize, rgba(CREAM, 255), 'ma');
    var handleLine = '@dalbit1900';
    var hw = measure(ctx, handleLine, 'xb', 22, 2);
    text(ctx, handleLine, 540, 1882, 'xb', 22, rgba(GOLD_SOFT, 235), 'ma', 2);
    sparkle(ctx, 540 - hw / 2 - 26, 1894, 5, rgba(GOLD_SOFT, 200));
    sparkle(ctx, 540 + hw / 2 + 26, 1894, 5, rgba(GOLD_SOFT, 200));

    return canvas;
  }

  /* JPEG 변환 + 350KB 이하 자동 품질 보정 (make_saju_card.py 와 동일 기준) */
  function toJpegBlob(canvas, maxBytes) {
    maxBytes = maxBytes || 350 * 1024;
    return new Promise(function (resolve, reject) {
      var q = 0.90;
      function attempt() {
        canvas.toBlob(function (blob) {
          if (!blob) { reject(new Error('이미지 변환에 실패했어요')); return; }
          if (blob.size <= maxBytes || q <= 0.76) {
            resolve({ blob: blob, quality: q, size: blob.size });
          } else {
            q = Math.round((q - 0.02) * 100) / 100;
            attempt();
          }
        }, 'image/jpeg', q);
      }
      attempt();
    });
  }

  global.SajuCard = { render: renderCard, toJpegBlob: toJpegBlob, WIDTH: W, HEIGHT: H };
})(typeof window !== 'undefined' ? window : this);
